# MS-08 — Ranking

Status: ✅ Completed (uji UI manual menyusul)

Modul ini mereplikasi sistem input ranking website PBSI sebagai dokumentasi
track record. Sistem tidak menghitung poin dan tidak menentukan juara. Satu
entri ranking adalah satu baris. Untuk sektor ganda, pasangan memakai satu
`rank` dan satu `skorTotal` yang sama.

---

## 1. Scope

### View

- Menu `Ranking` tersedia untuk semua role terautentikasi.
- Tiga kartu filter atas: `ASIA`, `NASIONAL`, `INTERNASIONAL`. Default `NASIONAL`.
- Lima kartu sektor: Tunggal Putra, Tunggal Putri, Ganda Putra, Ganda Putri,
  Ganda Campuran.
- Tombol `Update Rank` tersedia untuk Admin, Manajemen, Pelatih, dan Official.
- Klik kartu sektor membuka klasemen: tabel dengan kolom tanggal update,
  nama atlet, rank, skor total, dan tombol `Lihat Histori`.
- Filter kelompok usia: `U-13`, `U-15`, `U-17`, `U-19`, `Dewasa`, plus
  `Semua Usia` lewat sentinel `?usia=Semua`. Default `U-15`.
- Pencarian nama atlet/pasangan dan pagination `Tampilkan Lebih Banyak`
  diproses server-side.
- Klasemen memakai entri terakhir per kombinasi kategori, usia, sektor,
  atlet, dan pasangan. Entri lama tetap tersimpan sebagai histori.
- Role Atlet hanya melihat entri yang terkait dengan `uidAtlet`-nya.

### Input

- Form: kategori ranking, kategori usia, sektor atlet, nama atlet, tanggal
  update, rank, skor total.
- Nama atlet dan nama pasangan memakai dropdown dari `MAtlet`.
- Kolom pasangan muncul hanya untuk sektor ganda.
- Tanggal update default hari ini dan dapat diubah.
- Setiap simpan menambah baris baru, bukan menimpa entri lama.
- Edit dan soft delete hanya untuk Admin dan Manajemen.

### Progres per atlet

- Tombol `Lihat Histori` menuju
  `/atlet/:uidAtlet?tab=ranking&from=ranking&kategori=...&sektor=...&usia=...`.
- Tidak ada halaman histori mandiri. Panel dipakai langsung di tab `Ranking`
  pada detail atlet, sehingga identitas atlet tampil seperti halnya akses
  lewat data atlet.
- Tombol `Kembali` memakai `from=ranking` untuk pulang ke klasemen dengan
  filter yang sama.
- Panel memakai sticky filter kategori, sektor, dan usia di bagian atas.
  Query URL terpisah: `fKategori`, `fSektor`, `fUsia`. Opsi `Semua` tersedia
  dan nilai filter hanya berisi data yang benar-benar dimiliki atlet.
- Layer pertama menampilkan satu kartu per kombinasi
  `kategori + sektor + usia`, diambil dari `availableGroups`. Kartu
  menampilkan rank terkini, skor, tanggal, tren, dan jumlah entri.
- Klik kartu menggantikan daftar dengan detail kombinasi tersebut. Query URL
  `kategori`, `sektor`, `usia` menandai kartu aktif. Tombol
  `Kembali ke Daftar Ranking` menghapus ketiga query itu dan mempertahankan
  filter sticky.
- Mengubah filter sticky saat detail aktif memilih kartu pertama yang cocok
  dengan filter baru. Bila tidak ada yang cocok, tampilan kembali ke daftar
  kartu. Saat masih di daftar, filter hanya menyaring kartu.
- URL dari klasemen sudah memuat `kategori`, `sektor`, `usia`, jadi langsung
  membuka layer detail.
- Tidak ada kolom pencarian pada panel.
- Kartu ringkasan pada layer detail: `Rank Terbaik`, `Skor Tertinggi`, dan
  `Current Rank` (peringkat entri terakhir pada kombinasi aktif). Tidak ada
  `Total Entri`.
- Setiap baris riwayat memiliki badge tren: `↑ Naik` bila angka rank
  mengecil, `↓ Turun` bila membesar, `— Stabil` bila sama, dan `-` bila
  tidak ada entri sebelumnya. Perbandingan dilakukan dalam grup
  `kategori + sektor + kelompokUsia` yang sama.
- Grafik memakai `chart.js` + `react-chartjs-2`. Sumbu Y dibalik sehingga
  peringkat 1 berada di atas. Garis tanpa area isian agar tidak menutup
  bagian lain.

---

## 2. Data Model

### `TRanking`

| Field | Tipe | Catatan |
|---|---|---|
| `uidRanking` | `String` | Primary key UUID `VarChar(36)` |
| `kategori` | `KategoriRanking` | `ASIA` / `NASIONAL` / `INTERNASIONAL` |
| `kelompokUsia` | `KelompokUsia` | Enum yang sudah dipakai modul pertandingan |
| `sektor` | `SektorRanking` | 5 sektor ranking |
| `uidAtlet` | `String` | Atlet utama, relasi `MAtlet` |
| `uidPasangan` | `String?` | Pasangan ganda, relasi `MAtlet` |
| `tanggalUpdate` | `DateTime @db.Date` | Tanggal entri ranking |
| `rank` | `Int` | Peringkat, minimal 1 |
| `skorTotal` | `Float` | Skor total, minimal 0 |
| Audit | Standar | `createdBy`, `updatedBy`, `deletedBy`, soft delete |

Index: `(kategori, kelompokUsia, sektor, deletedAt)`,
`(uidAtlet, deletedAt)`, `(uidPasangan, deletedAt)`, `(tanggalUpdate)`.

---

## 3. Aturan Bisnis

- Satu baris mewakili satu entitas ranking. Ganda tidak dibuat dua baris.
- Urutan pasangan diurutkan berdasarkan UID saat disimpan. Input A/B dan B/A
  menghasilkan satu entitas yang sama.
- Sektor `TUNGGAL_PUTRA` dan `GANDA_PUTRA` hanya untuk atlet putra.
- Sektor `TUNGGAL_PUTRI` dan `GANDA_PUTRI` hanya untuk atlet putri.
- `GANDA_CAMPURAN` wajib memakai pasangan lawan jenis.
- Pasangan wajib untuk ganda dan ditolak untuk tunggal.
- Pasangan tidak boleh sama dengan atlet utama.
- Query selalu memfilter `deletedAt: null`.
- Perubahan data memakai edit, bukan penghapusan permanen.

---

## 4. API

Base path: `/ranking`.

| Method | Path | Permission | Fungsi |
|---|---|---|---|
| GET | `/` | `ranking:read` | Klasemen + `meta` + `summary` |
| GET | `/atlet-options` | `ranking:input` | Dropdown atlet aktif |
| GET | `/atlet/:uidAtlet` | `ranking:read` | Riwayat, `summary`, `trend`, `availableFilters`, `availableGroups` |
| GET | `/:uidRanking` | `ranking:read` | Detail satu entri |
| POST | `/` | `ranking:input` | Tambah entri |
| PATCH | `/:uidRanking` | `admin:ranking:manage` | Edit entri |
| DELETE | `/:uidRanking` | `admin:ranking:manage` | Soft delete entri |

Permission:

- `ranking:read`: semua role, dengan `jenis` pelatih teknik dan fisik.
- `ranking:input`: Admin, Manajemen, Pelatih, Official.
- `admin:ranking:manage`: Admin, Manajemen.

Role Atlet ditolak `403` bila membuka `GET /ranking/atlet/:uidAtlet` milik
 orang lain. `GET /ranking` otomatis membatasi hasil ke atlet yang login.

Query `GET /ranking`: `kategori`, `sektor`, `kelompokUsia`, `search`, `page`,
`limit`. Response `{ data, meta, summary }` dengan `summary: { total, tunggal,
ganda }`.

Query `GET /ranking/atlet/:uidAtlet`: `kategori`, `sektor`, `kelompokUsia`,
`search`, `page`, `limit`. Response `{ data, meta, summary, trend,
availableFilters, availableGroups }` dengan `summary: { total, rankTerbaik,
skorTertinggi }`. `availableFilters` berisi `{ kategori, sektor,
kelompokUsia }`, nilai unik dari seluruh entri atlet tanpa filter.
`availableGroups` berisi satu entri per kombinasi `kategori + sektor +
kelompokUsia`, dengan `currentRank`, `skorTotal`, `tanggalUpdate`,
`jumlahEntri`, dan `tren`. Panel frontend tidak memakai `search`, tetapi query
tetap didukung API.

---

## 5. File

Backend:

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20261204000000_add_ranking/migration.sql`
- `backend/src/modules/ranking/ranking.constants.js`
- `backend/src/modules/ranking/ranking.validation.js`
- `backend/src/modules/ranking/ranking.repository.js`
- `backend/src/modules/ranking/ranking.service.js`
- `backend/src/modules/ranking/ranking.controller.js`
- `backend/src/modules/ranking/ranking.routes.js`
- `backend/src/middlewares/permissions.js`
- `backend/src/server.js`

Frontend:

- `frontend/src/features/ranking/constants.js`
- `frontend/src/features/ranking/api/ranking.api.js`
- `frontend/src/features/ranking/pages/RankingPage.jsx`
- `frontend/src/features/ranking/pages/RankingFormPage.jsx`
- `frontend/src/features/ranking/components/AthleteRankingPanel.jsx`
- `frontend/src/features/athlete/pages/AthleteDetailPage.jsx`
- `frontend/src/App.jsx`

Sidebar `Ranking` sudah tersedia di `frontend/src/constants/navigation.js`
sejak milestone sebelumnya, sehingga tidak diubah.

---

## 6. Verifikasi

- [x] `npx prisma validate` lulus.
- [x] `npx prisma generate` lulus.
- [x] Migrasi `20261204000000_add_ranking` diterapkan ke database.
- [x] `node --check` untuk seluruh file backend modul ranking lulus.
- [x] `npm run lint` dan `npm run build` pada `frontend/` lulus.
- [x] Uji runtime service: klasemen kosong, meta, summary, dan dropdown atlet
      (21 atlet aktif) lulus.
- [x] Smoke test `GET /ranking` tanpa cookie menghasilkan `401`.
- [ ] Uji API penuh: tambah tunggal/ganda, edit, soft delete, pencarian,
      pagination, dan matrix akses per role.
- [ ] Uji pasangan A/B versus B/A menghasilkan satu entitas.
- [ ] Uji validasi: ganda tanpa pasangan, tunggal dengan pasangan, pasangan sama,
      dan gender tidak sesuai sektor.
- [ ] Uji UI manual: form, klasemen, filter, dan panel riwayat atlet.

---

## 7. Catatan

- Data ranking tidak dihubungkan ke master pertandingan maupun tes fisik.
  Satu-satunya relasi adalah ke `MAtlet`.
- Modul ini tidak menghitung poin otomatis. `skorTotal` diisi manual.
- Tab `Ranking` pada detail atlet sebelumnya berupa placeholder disabled
  sejak MS-03 dan sekarang aktif.
