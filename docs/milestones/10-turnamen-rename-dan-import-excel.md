# MS-10 — Rename Master Turnamen & Import Excel Laporan Pertandingan

Status: 🔄 Sebagian selesai (rename ✅, perbaikan pencarian ✅, import Excel 📋 rencana)

Milestone ini mencatat dua pekerjaan yang saling terkait: penyeragaman istilah
**Turnamen** pada data master, dan rencana input massal laporan pertandingan
lewat file Excel.

---

## 1. Scope

### Sudah selesai

- Rename model master `MPertandingan` menjadi `MTurnamen`.
- Rename field master: `uidPertandingan` → `uidTurnamen`, `namaPertandingan` →
  `namaTurnamen`, `levelPertandingan` → `levelTurnamen`, `lokasiPertandingan` →
  `lokasiTurnamen`.
- Rename foreign key `uidPertandingan` → `uidTurnamen` pada
  `THistoriPertandingan`, `RPetugasLaporan`, dan `TLaporanKegiatan`.
- Rename route frontend `/pertandingan*` menjadi `/turnamen*`.
- Perbaikan bug pencarian: opsi `mode: "insensitive"` dihapus dari seluruh
  repository karena tidak didukung MySQL.

### Rencana

- Endpoint import Excel laporan pertandingan per turnamen.
- Modal upload + dry-run di halaman detail turnamen.

---

## 2. Latar Belakang

Data master menaungi rangkaian pertandingan, sehingga istilah yang tepat adalah
**Turnamen**. Istilah "pertandingan" tetap dipakai untuk laporan dan babak:

| Level | Tabel | Istilah |
|---|---|---|
| Induk | `MTurnamen` | Turnamen |
| Laporan atlet | `THistoriPertandingan` | Laporan pertandingan |
| Satu laga | `TBabakPertandingan` | Babak pertandingan |

Rename dilakukan saat data masih kosong, sehingga tidak perlu migrasi data.

---

## 3. Data Model

### `MTurnamen`

| Field | Tipe | Catatan |
|---|---|---|
| `uidTurnamen` | `String` | Primary key UUID |
| `namaTurnamen` | `String` | Nama turnamen |
| `tanggalMulai` | `DateTime @db.Date` | Tanggal mulai |
| `tanggalBerakhir` | `DateTime @db.Date` | Tanggal selesai |
| `levelTurnamen` | `LevelPertandingan` | `Nasional` / `Internasional` |
| `lokasiTurnamen` | `String` | Kota atau venue |
| Audit | Standar | `createdBy`, `updatedBy`, `deletedBy`, soft delete |

Relasi: `historiList` (`TurnamenHistori`), `petugasLaporan`
(`TurnamenPetugasLaporan`), `laporanKegiatan` (`TurnamenLaporanKegiatan`).

Nama enum `LevelPertandingan` tidak diubah karena hanya menyatakan nilai level,
bukan nama tabel.

---

## 4. Migrasi

File: `backend/prisma/migrations/20261209000000_rename_pertandingan_to_turnamen/migration.sql`

Isi ringkas:

1. `RENAME TABLE MPertandingan TO MTurnamen`.
2. Rename empat kolom master dan tiga kolom FK.
3. Rename index dan unique constraint yang memakai nama lama.
4. Drop lalu add ulang FK ke `MTurnamen(uidTurnamen)`.

Catatan operasional: `prisma migrate dev` gagal karena shadow database, jadi
migrasi dijalankan lewat `prisma migrate deploy`. Setelah itu
`prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma`
menghasilkan `This is an empty migration`, tanda schema dan database sinkron.

---

## 5. API

Path `/competition` dan `/event-report` tidak berubah. Yang berubah hanya nama
parameter dan field payload:

| Sebelum | Sesudah |
|---|---|
| `GET /event-report/:uidPertandingan` | `GET /event-report/:uidTurnamen` |
| `uidPertandingan` di payload | `uidTurnamen` |
| `namaPertandingan` di payload | `namaTurnamen` |
| `levelPertandingan` di payload | `levelTurnamen` |
| `lokasiPertandingan` di payload | `lokasiTurnamen` |

Payload `POST /match-report/athlete/:uidAtlet` memakai `uidTurnamen` sebagai
pengganti `uidPertandingan`.

---

## 6. Frontend

| Sebelum | Sesudah |
|---|---|
| `/pertandingan` | `/turnamen` |
| `/pertandingan/:uidPertandingan` | `/turnamen/:uidTurnamen` |
| `/pertandingan/:uidPertandingan/laporan/tambah` | `/turnamen/:uidTurnamen/laporan/tambah` |
| `/laporan-kegiatan/:uidPertandingan` | `/laporan-kegiatan/:uidTurnamen` |
| `/pertandingan/:uidPertandingan/cetak` | `/turnamen/:uidTurnamen/cetak` (alias redirect) |

Label UI memakai kata **Turnamen** untuk data master. Nama komponen dan file
tidak diwajibkan berubah.

---

## 7. Perbaikan Pencarian MySQL

Repository sebelumnya memakai `{ contains: search, mode: "insensitive" }`.
MySQL tidak mengenal opsi `mode`, sehingga setiap request dengan `search`
gagal `PrismaClientValidationError`. Opsi `mode` dihapus dari seluruh
repository; pencarian mengandalkan collation `utf8mb4_unicode_ci` yang sudah
case-insensitive.

File terdampak: `athlete`, `coach`, `official`, `pelatih-official`,
`competition`, `event-report`, `match-report`, `physical-test`, `ranking`.

---

## 8. Rencana Import Excel Laporan Pertandingan

### Format file

Header baris pertama, boleh berulang per blok; baris header yang berulang
dilewati:

```txt
Nama Atlet / Pasangan | Sektor | Usia | Lawan | Asal Klub Lawan | Round | Skor Set 1 | Skor Set 2 | Skor Set 3
```

### Keputusan

- **Identitas atlet memakai nama saja**, dicocokkan persis setelah trim dan
  case-insensitive. Baris ditolak bila nama tidak ditemukan atau duplikat.
- **Bye dianggap Menang** tanpa skor. Skor `0` pada baris Bye diabaikan.
- **Laporan existing ditambah babak**, bukan ditimpa.
- Upload dijalankan dari halaman detail turnamen, sehingga `uidTurnamen`
  diambil dari route.

### Mapping sektor dan usia

| Sektor + Usia | Kode |
|---|---|
| Tunggal Putra U15/U17/U19 | `TPA` / `TRA` / `TTA` |
| Tunggal Putri U15/U17/U19 | `TPI` / `TRI` / `TTI` |
| Ganda Putra U15/U17/U19 | `GPA` / `GRA` / `GTA` |
| Ganda Putri U15/U17/U19 | `GPI` / `GRI` / `GTI` |
| Ganda Campuran U17/U19 | `GRC` / `GTC` |

- `U 15` dinormalisasi menjadi `U15`. Ganda campuran U15 ditolak karena tidak
  ada kodenya.
- `R 16` → `R16`, `R 128` → `R128`, `SF`, `QF`, `FINAL` dipakai langsung.
- Skor `6 - 15` dibaca `[6, 15]`.

### Aturan proses

- Grup per `(uidAtlet, uidPartnerAtlet, sektor)`.
- Babak diurutkan ascending `R128 → R64 → R32 → R16 → QF → SF → FINAL` agar
  aturan babak berurutan terpenuhi, walaupun urutan baris di sheet acak.
- Cari laporan existing. Ada → tambah babak. Tidak ada → buat laporan lalu
  tambah babak.
- Satu transaksi untuk seluruh import.
- Aturan yang sudah ada tetap berlaku: babak setelah `Kalah`/`Walkover`
  ditolak, dan set 3 wajib saat kedudukan 1-1.
- `tanggalBabak` dan `namaPasanganLawan` dikosongkan karena tidak ada di sheet.

### API rencana

| Method | Endpoint | Fungsi |
|---|---|---|
| `POST` | `/match-report/import-excel` | Upload `multipart/form-data`: `file`, `uidTurnamen`, `dryRun` |
| `GET` | `/match-report/import-template` | Unduh template `.xlsx` berisi header dan satu baris contoh |

Permission: `match-report:manage`. Dry-run mengembalikan baris tervalidasi,
jumlah laporan/babak yang akan dibuat, dan daftar error per baris. Commit
ditolak bila masih ada baris error.

### Frontend rencana

- `MatchReportImportModal.jsx` mengikuti pola `AthleteImportModal`: unduh
  template, upload, preview dry-run, lalu commit.
- Tombol `Import Excel` di `TournamentReportListPage.jsx` di sebelah
  `Buat Laporan`.
- Setelah commit: tutup modal, muat ulang daftar, tampilkan notifikasi.

---

## 9. Verifikasi

Rename dan perbaikan pencarian:

- [x] `prisma migrate deploy` menerapkan migrasi rename.
- [x] `prisma migrate diff` menghasilkan empty migration.
- [x] `prisma generate` ulang.
- [x] `node --check` seluruh file backend.
- [x] `npm run lint` dan `npm run build` frontend.
- [x] Smoke test: buat turnamen, daftar + pencarian, buat laporan, tambah babak,
      detail laporan membawa `turnamen.levelTurnamen`, simpan dan baca laporan
      kegiatan.
- [ ] Uji UI manual per role.

Import Excel:

- [ ] Importer dan endpoint.
- [ ] Dry-run contoh data dengan Bye.
- [ ] Commit dan verifikasi babak tersimpan berurutan.
