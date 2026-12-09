# MS-05 — Master Turnamen & Laporan Pertandingan

Status: ✅ Completed

Modul ini mencatat sejauh mana atlet melaju pada sebuah turnamen. Sistem tidak
menjalankan logika bracket otomatis dan tidak mengatur bagan pertandingan.

---

## 1. Scope

### Master Turnamen

- Admin dan Manajemen dapat menambah, mengubah, dan menghapus turnamen.
- Pelatih dan Official melihat daftar turnamen tanpa tombol kelola.
- Pelatih dan Official mengklik kartu turnamen untuk melihat daftar laporan
  atlet yang terdaftar. Tombol `Buat Laporan` hanya ada pada halaman detail
  turnamen dan menuju form yang meminta nama atlet.
- Status turnamen dihitung dari tanggal, bukan kolom database:
  - `Akan Datang`: `tanggalMulai > hari ini`
  - `Berlangsung`: `tanggalMulai <= hari ini <= tanggalBerakhir`
  - `Selesai`: `tanggalBerakhir < hari ini`
- Perbandingan tanggal memakai zona waktu `Asia/Jakarta` dan inklusif.
- Filter daftar: `aktif` (akan datang + berlangsung), `selesai`, `semua`.

### Laporan Pertandingan

- Laporan dimiliki satu atlet utama dan opsional satu pasangan untuk sektor ganda.
- Laporan ganda dipakai bersama oleh kedua atlet. Konteks atlet yang sedang
  dibuka menentukan siapa yang tampil sebagai atlet utama.
- Setiap laporan menyimpan daftar babak yang sudah dilalui atlet.
- Babak pertama bebas dipilih dalam satu laporan.
- Babak berikutnya hanya boleh dari babak setelah babak terakhir yang tersimpan.
- Babak yang sudah tersimpan dapat diedit, tetapi jenis babaknya tidak dapat
  dipindahkan.
- Walkover dicatat sebagai kalah. Skor set dikosongkan dan tidak disimpan.
- Walkover dan kalah menutup input babak berikutnya.
- Hasil babak (`Menang` / `Kalah` / `Walkover`) dihitung backend dari skor set,
  bukan dikirim klien.
- Set 1 dan set 2 wajib diisi untuk pertandingan normal. Set 3 hanya wajib saat
  kedudukan 1-1. Skor 2-0 atau 0-2 menutup set 3.
- Babak terakhir dapat dihapus dengan soft delete. Babak tengah harus dihapus
  dari yang terakhir terlebih dahulu.
- Edit babak lama menjadi kalah atau walkover ditolak bila sudah ada babak
  setelahnya.
- Catatan evaluasi per babak boleh kosong.

---

## 2. Data Model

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

### `THistoriPertandingan`

| Field | Tipe | Catatan |
|---|---|---|
| `uidHistori` | `String` | Primary key UUID |
| `uidAtlet` | `String` | Atlet pemilik kanonik laporan |
| `uidPartnerAtlet` | `String?` | Pasangan untuk sektor ganda |
| `uidTurnamen` | `String` | Relasi ke master turnamen |
| `sektor` | `SektorPertandingan` | 14 sektor pertandingan |
| `kelompokUsia` | `KelompokUsia` | Dihitung backend dari sektor |
| Audit | Standar | `createdBy` dipakai sebagai evaluator laporan |

Unique: `(uidTurnamen, uidAtlet, sektor)`. Service juga mencegah duplikat
dengan urutan pasangan terbalik.

### `TBabakPertandingan`

| Field | Tipe | Catatan |
|---|---|---|
| `uidBabak` | `String` | Primary key UUID |
| `uidHistori` | `String` | Relasi ke laporan |
| `babak` | `BabakPertandingan` | `R512` sampai `FINAL` |
| `tanggalBabak` | `DateTime? @db.Date` | Harus dalam rentang turnamen |
| `namaLawan` | `String` | Wajib |
| `namaPasanganLawan` | `String?` | Opsional |
| `asalKlubLawan` | `String?` | Opsional |
| `skorSet1Kita` / `skorSet1Lawan` | `Int?` | Wajib kecuali walkover |
| `skorSet2Kita` / `skorSet2Lawan` | `Int?` | Wajib kecuali walkover |
| `skorSet3Kita` / `skorSet3Lawan` | `Int?` | Wajib saat kedudukan 1-1 |
| `hasil` | `HasilBabak` | Dihitung backend: `Menang` / `Kalah` / `Walkover` |
| `catatan` | `String` | Boleh kosong |
| Audit | Standar | `createdBy` dan `updatedBy` per babak |

Unique: `(uidHistori, babak)`.

---

## 3. Pemetaan Sektor ke Kelompok Usia

Kelompok usia tidak dihitung dari umur atlet. Nilai diturunkan dari sektor:

| Sektor | Label | Usia |
|---|---|---|
| `GTC` | Ganda Taruna Campuran | U19 |
| `GTI` | Ganda Taruna Putri | U19 |
| `GTA` | Ganda Taruna Putra | U19 |
| `TTI` | Tunggal Taruna Putri | U19 |
| `TTA` | Tunggal Taruna Putra | U19 |
| `GRC` | Ganda Remaja Campuran | U17 |
| `GRI` | Ganda Remaja Putri | U17 |
| `GRA` | Ganda Remaja Putra | U17 |
| `TRI` | Tunggal Remaja Putri | U17 |
| `TRA` | Tunggal Remaja Putra | U17 |
| `GPI` | Ganda Pemula Putri | U15 |
| `GPA` | Ganda Pemula Putra | U15 |
| `TPI` | Tunggal Pemula Putri | U15 |
| `TPA` | Tunggal Pemula Putra | U15 |

Frontend mengisi dan mengunci field kelompok usia. Backend menghitung ulang dan
mengabaikan nilai dari body.

Validasi pasangan:

- Sektor `T*`: pasangan harus kosong.
- Sektor `G*`: pasangan wajib.
- `*C`: pasangan harus lawan jenis.
- `*A`: pasangan harus putra.
- `*I`: pasangan harus putri.
- Pasangan tidak boleh sama dengan atlet utama.

---

## 4. API

| Method | Endpoint | Akses |
|---|---|---|
| `GET` | `/competition` | Semua role terautentikasi |
| `POST` | `/competition` | Admin, Manajemen |
| `PATCH` | `/competition/:id` | Admin, Manajemen |
| `DELETE` | `/competition/:id` | Admin, Manajemen |
| `GET` | `/match-report` | Semua role; Atlet hanya laporan sendiri |
| `GET` | `/match-report/athlete/:uidAtlet` | Semua role; Atlet hanya dirinya |
| `POST` | `/match-report/athlete/:uidAtlet` | Admin, Manajemen, Pelatih, Official |
| `GET` | `/match-report/:uidHistori` | Semua role; Atlet hanya laporan terkait |
| `GET` | `/match-report/athlete/:uidAtlet/:uidHistori` | Konteks atlet untuk laporan |
| `POST` | `/match-report/:uidHistori/round` | Admin, Manajemen, Pelatih, Official |
| `PUT` | `/match-report/:uidHistori/round/:uidBabak` | Admin, Manajemen, Pelatih, Official |
| `DELETE` | `/match-report/:uidHistori/round/:uidBabak` | Admin, Manajemen, Pelatih, Official |

Delete hanya menerima babak terakhir. Babak lain ditolak `400`. Baris dihapus
memakai soft delete. Bila babak yang sama diinput ulang, baris lama dihidupkan
kembali agar unique `(uidHistori, babak)` tetap terjaga.

`GET /match-report` menerima filter opsional `uidTurnamen` untuk daftar laporan
per turnamen. Tidak ada endpoint daftar atlet khusus turnamen; halaman turnamen
memakai filter ini.

Detail laporan mengembalikan:

- `babakList` terurut sesuai enum babak, lengkap dengan `setList` dan `evaluator`.
- `availableRounds` dan `nextBabak`.
- `babakTerakhir`, `hasilTerakhir`, dan `lawanTerakhir`.
- `atletUtama` dan `pasangan` sesuai konteks atlet yang dibuka.

---

## 5. Frontend

### Route

| Route | Halaman |
|---|---|
| `/turnamen` | Daftar dan form master turnamen |
| `/turnamen/:uidTurnamen` | Daftar laporan atlet pada satu turnamen |
| `/turnamen/:uidTurnamen/laporan/tambah` | Form tambah laporan dari daftar turnamen |
| `/laporan-pertandingan` | Laporan seluruh pertandingan |
| `/laporan-pertandingan/:uidHistori` | Detail laporan dari daftar agregat |
| `/laporan-pertandingan/:uidHistori/babak/tambah` | Input babak dari daftar agregat |
| `/laporan-pertandingan/:uidHistori/babak/:uidBabak/edit` | Edit babak dari daftar agregat |
| `/atlet/:athleteId/laporan/tambah` | Tambah laporan dari profil atlet |
| `/atlet/:athleteId/laporan/:uidHistori` | Detail laporan dalam konteks atlet |
| `/atlet/:athleteId/laporan/:uidHistori/babak/tambah` | Input babak dalam konteks atlet |
| `/atlet/:athleteId/laporan/:uidHistori/babak/:uidBabak/edit` | Edit babak dalam konteks atlet |

### Alur

1. Buka profil atlet, pilih tab `Lap Pertandingan`.
2. Klik `Tambah Laporan`, pilih turnamen dan sektor.
3. Kelompok usia terisi otomatis dan read-only.
4. Simpan, lalu kembali ke riwayat.
5. Klik kartu laporan, pilih `Input Babak` atau `Lihat Laporan`.
6. Input babak menampilkan data turnamen dan atlet sebagai informasi tetap.
7. Form skor menghitung hasil otomatis. Toggle walkover mengosongkan skor.
8. Setelah simpan, kembali ke riwayat. Ulangi untuk babak berikutnya.
9. Halaman detail menampilkan tombol seluruh babak; hanya babak terisi yang aktif.
10. Tombol `Hapus Babak` hanya muncul untuk babak terakhir dan memakai dialog konfirmasi.
11. Pelatih/Official mengklik kartu turnamen, lalu melihat daftar laporan atlet
    pada turnamen itu. Tersedia pencarian dan filter sektor. Satu kartu
    mewakili satu laporan per sektor.
12. Klik kartu atlet membuka modal laporan pertandingan yang sama seperti saat
    diakses dari profil atlet: `Lihat Laporan` atau `Input Babak`.
    Tombol Kembali dari detail/form babak pulang ke halaman turnamen asal.
13. Tombol `Buat Laporan` pada halaman turnamen tetap menuju form dengan nama
    atlet bisa dipilih; setelah simpan menuju detail laporan baru.
14. Halaman turnamen meneruskan state `{ from: 'tournament', uidTurnamen }` ke
    detail, form babak, edit, dan tambah babak agar tombol Kembali konsisten.
15. Halaman daftar turnamen menampilkan satu kartu per laporan/sektor, filter
    sektor (14 sektor + `Semua sektor`), dan empty state khusus filter.

---

## 6. Verifikasi

- [x] `prisma validate` dan `prisma generate`.
- [x] Migrasi `20261127090000_add_competition_match_report`.
- [x] Migrasi `20261128120000_nullable_round_scores_walkover`.
- [x] Lint frontend.
- [x] Build frontend.
- [x] Seluruh file backend lolos `node --check`.
- [x] Uji service: 14 sektor, duplikat, batas babak, edit, walkover, FINAL, konteks pasangan, akses atlet.
- [x] Uji derivasi babak: 2-0, 0-2, 1-1 plus set 3, walkover.
- [x] Uji HTTP role matrix baca/tulis untuk Admin, Manajemen, Pelatih, Official, Atlet.
- [ ] Uji UI manual: form tambah, input babak, detail, dan responsivitas.
- [ ] Uji laporan pasangan dari kedua profil atlet melalui UI.

---

## 7. Di Luar Scope

- Bracket otomatis dan penentuan juara.
- Walkover menang. Walkover selalu dicatat sebagai kalah.
- Ranking dan poin turnamen.
- Penjadwalan turnamen dan latihan.
