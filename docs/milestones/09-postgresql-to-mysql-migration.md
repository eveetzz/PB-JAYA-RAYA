# MS-09 — Migrasi Database PostgreSQL → MySQL

## 1. Tujuan & Keputusan

Mengganti database utama dari PostgreSQL (Neon) ke MySQL 8.0 untuk fase development, tanpa memindahkan data lama.

Keputusan yang disepakati:

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Data lama | Ditinggalkan (fresh DB) | Tidak perlu ETL/CSV; schema saja yang dibuat ulang |
| PostgreSQL lama | Tetap hidup, tidak dipakai aplikasi | Menyediakan jalur rollback tanpa instalasi ulang |
| Dependensi Postgres | Dibongkar dari `package.json` | Production tidak membawa dependency mati; versi dicatat di dokumen ini |
| Migrasi lama | Diarsipkan, bukan dihapus | Bisa dipulihkan saat rollback |
| Tool development | Docker Compose (`mysql:8.0` + `phpmyadmin`) | Versi DB terkunci, reset cepat, tidak mengotori service Windows |
| GUI | phpMyAdmin di `http://localhost:8080` | Development only; hosting produksi memakai managed MySQL |

---

## 2. Prasyarat & Environment

- Docker Desktop terpasang dan berjalan.
- Versi saat eksekusi: Docker `29.10.1`, Docker Compose `v5.8.1`.
- Backend dijalankan dari `backend/`, port aplikasi `5001` (`PORT = 5001` di `backend/.env`).

### Docker Compose

File: `docker-compose.yml` di root repository.

- Service `db`: `mysql:8.0`, container `pbjr-mysql`, port host `3306`, database `pbjr_apps`, user `pbjr`, password `pbjr`, named volume `db_data`.
- Service `phpmyadmin`: image `phpmyadmin`, container `pbjr-phpmyadmin`, port host `8080`, `PMA_HOST=db`.
- Healthcheck MySQL memakai `mysqladmin ping`.

Perintah dari root repo:

```bash
docker compose up -d
docker compose ps
```

Alias dari folder `backend` (ditambahkan di `backend/package.json`):

```bash
npm run db:up
npm run db:ps
npm run db:down
npm run db:studio
```

Script di atas memanggil compose file dengan `-f ../docker-compose.yml`, sehingga bisa dijalankan langsung dari `backend`. Tidak ada script `db:reset` sengaja, karena `down -v` menghapus seluruh data.

Reset total (menghapus seluruh data):

```bash
docker compose down -v
docker compose up -d
```

phpMyAdmin: `http://localhost:8080`, login `pbjr` / `pbjr`.

---

## 3. Perubahan File

### `backend/.env`

Sebelum:

```dotenv
DATABASE_URL="postgresql://..."
```

Sesudah:

```dotenv
DATABASE_URL="mysql://pbjr:pbjr@localhost:3306/pbjr_apps"
```

Nama env var tidak berubah. `prisma.config.ts` dan seed tetap membaca `DATABASE_URL`.

### `backend/prisma/schema.prisma`

- Komentar datasource diperbarui.
- `datasource db { provider = "mysql" }`.
- Dua field `<Int?>` pada `MAtlet` diubah dari `@db.Integer` menjadi `@db.Int`.
  - `@db.Integer` hanya didukung connector PostgreSQL (`P1012` saat validasi MySQL).
  - Mapping MySQL untuk `Int` adalah `@db.Int`.
- Generator tetap `prisma-client-js` dengan `engineType = "library"`. Tidak perlu diubah; `prisma generate` berhasil.

### `backend/prisma/migrations/`

- Seluruh 19 folder migrasi Postgres beserta `migration_lock.toml` lama dipindah ke `docs/archive/postgres-migrations/`.
- Folder `backend/prisma/migrations/` hanya berisi:
  - `migration_lock.toml` dengan `provider = "mysql"`.
  - `20261207140009_init/` hasil `prisma migrate dev --name init`.

### `backend/src/config/db.js`

Adapter diganti:

```js
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const dbUrl = new URL(process.env.DATABASE_URL);

const adapter = new PrismaMariaDb({
  host: dbUrl.hostname,
  port: Number(dbUrl.port) || 3306,
  user: decodeURIComponent(dbUrl.username),
  password: decodeURIComponent(dbUrl.password),
  database: dbUrl.pathname.slice(1),
  connectionLimit: 10,
});

const prisma = new PrismaClient({ adapter });
```

`connectDB`, `disconnectDB`, dan konfigurasi `log` tidak berubah.

Versi yang dicopot (dicatat untuk rollback):

- `@prisma/adapter-pg`: `^7.8.0`
- `pg`: `^8.22.0`

Versi yang dipakai sekarang:

- `@prisma/adapter-mariadb`: `^7.10.1`
- `mariadb`: `^3.5.5`
- `@prisma/client`: `7.10.1` (dinaikkan dari `7.8.0` agar sinkron dengan adapter dan CLI)
- `prisma` (CLI): `7.10.1`

---

## 4. Urutan Eksekusi

```bash
# 1. Dependency
cd backend
npm uninstall pg @prisma/adapter-pg
npm install mariadb @prisma/adapter-mariadb
npm install @prisma/client@7.10.1

# 2. Hak create database untuk shadow DB (development)
docker exec pbjr-mysql mysql -uroot -proot \
  -e "GRANT ALL PRIVILEGES ON *.* TO 'pbjr'@'%'; FLUSH PRIVILEGES;"

# 3. Generate client + init migration
npx prisma generate
npx prisma migrate dev --name init

# 4. Seed
npm run seed:sektor
npm run seed:tes-fisik
node src/seed/seedAdmin.js
npm run seed:revisi-tes-fisik

# 5. Verifikasi
npm run dev
```

Catatan shadow DB: tanpa grant `CREATE` untuk user `pbjr`, `prisma migrate dev` gagal dengan `P3014` / `P1010`. Grant di atas hanya untuk development. Di managed MySQL produksi, gunakan user dengan hak migrasi atau `prisma migrate deploy`.

---

## 5. Hasil Verifikasi

- `prisma generate`: berhasil, client v7.10.1.
- `prisma migrate dev --name init`: migration `20261207140009_init` diterapkan.
- Seed: `MSektor`, tes fisik (56 standar), admin `admin@gmail.com`, revisi agregasi selesai.
- `POST /auth/login` dengan `admin@gmail.com` / `12345`: `HTTP 200`, cookie `token` diterbitkan, payload berisi `statusAkun` dan `mustChangePassword`.
- `GET /athlete` dengan cookie tersebut: `HTTP 200`, response paginated kosong.
- Query Prisma terlihat memakai backtick MySQL (`` `MUser` ``), bukan double quote PostgreSQL.

---

## 6. Prosedur Rollback ke PostgreSQL

PostgreSQL lama (Neon) sengaja dibiarkan hidup dan tidak ditulis aplikasi. Rollback murni terjadi bila belum ada perubahan schema baru setelah migrasi ini.

Langkah:

1. Matikan backend.
2. Kembalikan `DATABASE_URL` di `backend/.env` ke connection string Neon lama.
   - Nilai lama tersimpan di riwayat git dan tidak dihapus dari `.env.example` bila ada.
3. Kembalikan `provider = "postgresql"` di `schema.prisma`, dan kembalikan `@db.Integer` pada dua field `MAtlet`.
4. Install ulang dependency lama:
   ```bash
   npm install pg@^8.22.0 @prisma/adapter-pg@^7.8.0
   npm uninstall mariadb @prisma/adapter-mariadb
   npm install @prisma/client@7.8.0
   ```
5. Kembalikan `src/config/db.js` ke `pg.Pool` + `PrismaPg`.
6. Pindahkan isi `docs/archive/postgres-migrations/` kembali ke `backend/prisma/migrations/`, timpa `migration_lock.toml` dengan `provider = "postgresql"`, hapus folder `20261207140009_init`.
7. Jalankan `npx prisma generate`.
8. `npm run dev`.

Jika sudah ada model/field baru yang dibuat setelah migrasi ini, folder migrasi lama saja tidak cukup. Schema Postgres harus di-regenerate atau migrasi baru dibuat dari schema terkini.

---

## 7. Catatan Hosting

- Produksi tetap memakai `provider = "mysql"`; hanya `DATABASE_URL` yang diganti.
- Rekomendasi: managed MySQL (AWS RDS, Google Cloud SQL, DigitalOcean Managed MySQL, PlanetScale).
- `prisma migrate deploy` dipakai untuk produksi, bukan `migrate dev`.
- PlanetScale perlu perhatian khusus: default-nya memakai `relationMode = "prisma"` dan `prisma db push`, kecuali foreign key diaktifkan.
- TiDB Cloud baru dipertimbangkan saat kebutuhan skala horizontal/HTAP muncul. Sebelum pakai, uji koneksi Prisma + `@prisma/adapter-mariadb` ke endpoint TiDB.

---

## 8. Status

- Backend: ✅ Selesai
- Frontend: ✅ Tidak ada perubahan (memakai API yang sama)
- Data legacy: ⚠️ Ditinggalkan sesuai keputusan
- Postgres lama: ✅ Masih hidup, read-only secara konvensi
