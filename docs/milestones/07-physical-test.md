# MS-07 — Tes Fisik

Status: ✅ Completed

Modul ini mengelola periode tes fisik, jenis tes, standar penilaian, input hasil,
dan riwayat hasil per atlet. Perhitungan nilai dan kategori dilakukan di server
agar hasil konsisten di semua klien.

---

## 1. Scope

- 3 periode per tahun per jenis kelamin. Total 6 baris per tahun.
- Periode didaftarkan dengan radio `Periode 1-3`, radio `Putra/Putri`, dan
  `tanggalPelaksanaan`.
- `tahun` diturunkan dari `tanggalPelaksanaan`, bukan diinput manual.
- Periode membuka grid tes: VO2 Max, Vertical Jump, Sit Up, Push Up, Back Up,
  Agility, Sprint.
- VO2 Max memiliki sub tes: Beep Test, Yo-Yo Test, Cooper Test.
- Sit and Reach dan Cooper Test tidak aktif pada baseline. Keduanya tetap
  tersimpan sebagai data agar dapat diaktifkan lewat UI.
- Gender periode membatasi daftar atlet dan standar penilaian.
- Usia atlet dihitung sebagai tahun penuh pada `tanggalPelaksanaan`.
- Retest pada periode, atlet, tes, dan sub tes yang sama menimpa hasil lama.
- Tab `Hasil Tes Fisik` pada detail atlet aktif dan menampilkan riwayat.
- Official memiliki akses input dan baca yang sama dengan Pelatih.

---

## 2. Data Model

### `MJenisTes`

| Field | Tipe | Catatan |
|---|---|---|
| `uidJenisTes` | `String` | Primary key UUID |
| `kode` | `String` | Unique, contoh `VO2MAX` |
| `nama`, `deskripsi`, `satuan` | `String` | Label UI |
| `arah` | `ArahTes` | `NAIK` atau `TURUN` |
| `butuhSubTes` | `Boolean` | `true` untuk VO2 Max |
| `mode` | `ModeHitung?` | `THRESHOLD`, `LOOKUP`, `FORMULA` |
| `parameterSchema` | `Json?` | Definisi field input dinamis |
| `konfigurasi` | `Json?` | Konfigurasi kalkulasi |
| `urutan`, `aktif` | `Int`, `Boolean` | Urutan grid dan visibilitas |
| Audit | Standar | Soft delete |

### `MSubTes`

| Field | Tipe | Catatan |
|---|---|---|
| `uidSubTes` | `String` | Primary key UUID |
| `uidJenisTes` | `String` | Relasi ke jenis tes |
| `kode`, `nama` | `String` | Unique per jenis tes |
| `mode` | `ModeHitung` | Wajib |
| `parameterSchema` | `Json` | Field input sub tes |
| `konfigurasi` | `Json?` | Tabel/rumus |
| `urutan`, `aktif` | `Int`, `Boolean` | Urutan dan visibilitas |
| Audit | Standar | Soft delete |

### `MStandarTesFisik`

| Field | Tipe | Catatan |
|---|---|---|
| `uidStandarTes` | `String` | Primary key UUID |
| `uidJenisTes` | `String` | Relasi ke jenis tes |
| `uidSubTes` | `String?` | Null berarti berlaku untuk semua sub tes |
| `jenisKelamin` | `JenisKelamin` | `L` atau `P` |
| `usiaMin`, `usiaMax` | `Int` | Rentang usia inklusif |
| `ambang` | `Json` | Array tingkat penilaian berurutan |
| `versi` | `String` | Versi standar |
| `berlakuMulai`, `berlakuSampai` | `Date`, `Date?` | Masa berlaku |
| `aktif` | `Boolean` | Standar nonaktif tidak dipakai |
| `catatan` | `Text?` | Catatan admin |
| Audit | Standar | Soft delete |

Format `ambang`:

```json
[
  { "kategori": "Excellent", "operator": ">=", "nilai": 66, "skor": 4.5 },
  { "kategori": "Very Good", "operator": ">=", "nilai": 65, "skor": 4 },
  { "kategori": "Good", "operator": ">=", "nilai": 60, "skor": 3.5 },
  { "kategori": "Average", "operator": ">=", "nilai": 55, "skor": 3 },
  { "kategori": "Poor", "operator": "ELSE", "nilai": null, "skor": 2.5 }
]
```

Aturan:

- Operator: `>=`, `>`, `<=`, `<`, `ELSE`.
- Tingkat terakhir wajib `ELSE`.
- Kategori tidak boleh duplikat.
- Urutan wajib dari kategori terbaik ke terburuk.
- Standar aktif tidak boleh bentrok pada kombinasi tes, sub tes, gender, usia,
  dan tanggal berlaku yang sama.

### `MPeriodeTes`

| Field | Tipe | Catatan |
|---|---|---|
| `uidPeriodeTes` | `String` | Primary key UUID |
| `tahun` | `Int` | Diturunkan dari tanggal pelaksanaan |
| `periode` | `Int` | 1, 2, atau 3 |
| `jenisKelamin` | `JenisKelamin` | `L` atau `P` |
| `tanggalPelaksanaan` | `Date` | Acuan usia dan standar |
| Audit | Standar | Soft delete |

Unique: `(tahun, periode, jenisKelamin)`.

### `THasilTesFisik`

| Field | Tipe | Catatan |
|---|---|---|
| `uidHasilTes` | `String` | Primary key UUID |
| `uidPeriodeTes`, `uidAtlet` | `String` | Relasi periode dan atlet |
| `uidJenisTes`, `uidSubTes` | `String`, `String?` | Tes dan sub tes |
| `subTesKey` | `String` | `""` untuk tes tanpa sub tes |
| `uidStandarTes` | `String` | Snapshot standar yang dipakai |
| `usia` | `Int` | Usia saat tes |
| `parameter` | `Json` | Input mentah |
| `nilai`, `skor` | `Float`, `Float?` | Nilai akhir dan skor kategori |
| `kategori` | `String` | Label kategori |
| Audit | Standar | Soft delete |

Unique: `(uidPeriodeTes, uidAtlet, uidJenisTes, subTesKey)`. Retest memakai
`upsert`, sehingga hanya ada satu hasil per atlet, tes, sub tes, dan periode.
Baris yang pernah dihapus dihidupkan kembali saat retest.

### `TAntropometriTesFisik`

| Field | Tipe | Catatan |
|---|---|---|
| `uidAntropometri` | `String` | Primary key UUID |
| `uidPeriodeTes`, `uidAtlet` | `String` | Relasi periode dan atlet |
| `tinggiBadan` | `Float?` | cm, opsional |
| `beratBadan` | `Float?` | kg, opsional |
| Audit | Standar | Soft delete |

Unique: `(uidPeriodeTes, uidAtlet)`. Satu baris per atlet per periode, bukan
per jenis tes. Tinggi dan berat badan hanya untuk track record. Tidak
memengaruhi parameter, nilai, kategori, atau skor tes.

---

## 3. Mode Perhitungan

### `THRESHOLD`

Nilai diambil langsung dari satu parameter. Sumber parameter berasal dari
`konfigurasi.parameterSumber`. Bila kosong, field pertama `parameterSchema`
dipakai.

Untuk tes dengan beberapa percobaan, `konfigurasi.agregasi` dipakai:

```json
{
  "agregasi": {
    "mode": "MAX",
    "fields": ["lompatan1", "lompatan2"]
  }
}
```

Mode agregasi:

- `MAX`: ambil nilai terbesar. Dipakai Vertical Jump.
- `MIN`: ambil nilai terkecil. Dipakai Sprint.
- `AVERAGE`: rata-rata, dibulatkan 2 desimal. Dipakai Agility.

Semua field wajib terisi. Satu field kosong menghasilkan `400`. Parameter mentah
tetap disimpan di `THasilTesFisik.parameter`. Nilai agregat masuk ke ambang
existing, sehingga kategori dan skor tetap `Excellent 4.5`, `Very Good 4`,
`Good 3.5`, `Average 3`, dan `Poor 2.5`.

### `LOOKUP`

Nilai dicari dari tabel konversi.

```json
{
  "kunci": ["level", "shuttle"],
  "tabel": [{ "level": 12, "shuttle": 6, "nilai": 55.4 }]
}
```

Kombinasi kunci yang tidak ditemukan ditolak `400`.

### `FORMULA`

```json
{
  "sumberNilai": "PARAMETER",
  "parameterSumber": "jarak",
  "koefisien": 0.02236,
  "konstanta": -11.288,
  "pembulatan": 1
}
```

`sumberNilai` yang didukung:

- `PARAMETER`: nilai diambil dari satu field.
- `JARAK_SHUTTLE`: jarak dihitung dari level/shuttle atau total shuttle memakai
  `tabelJarak`.

Rumus: `nilai = basis * koefisien + konstanta`.

### Baseline Sub Tes VO2 Max

- **Beep Test** memakai `LOOKUP` tabel level/shuttle.
- **Yo-Yo Test** memakai `FORMULA` `JARAK_SHUTTLE` dengan
  `nilai = jarak * 0.0084 + 36.4`.
- **Cooper Test** memakai `FORMULA` `PARAMETER` dengan
  `nilai = jarak * 0.02236 - 11.288`. Sub tes ini nonaktif.

---

## 4. API

Base path: `/physical-test`.

| Method | Path | Permission | Fungsi |
|---|---|---|---|
| GET | `/tests` | `physical-test:read` | Daftar jenis tes dan sub tes |
| POST | `/tests` | `physical-test:standard:manage` | Tambah jenis tes |
| PATCH | `/tests/:uidJenisTes` | `physical-test:standard:manage` | Ubah jenis tes |
| DELETE | `/tests/:uidJenisTes` | `physical-test:standard:manage` | Hapus jenis tes |
| POST | `/tests/sub-tests` | `physical-test:standard:manage` | Tambah sub tes |
| PATCH | `/sub-tests/:uidSubTes` | `physical-test:standard:manage` | Ubah sub tes |
| DELETE | `/sub-tests/:uidSubTes` | `physical-test:standard:manage` | Hapus sub tes |
| GET | `/standards` | `physical-test:read` | Daftar standar |
| POST | `/standards` | `physical-test:standard:manage` | Tambah standar |
| PATCH | `/standards/:uidStandarTes` | `physical-test:standard:manage` | Ubah standar |
| DELETE | `/standards/:uidStandarTes` | `physical-test:standard:manage` | Hapus standar |
| GET | `/periods` | `physical-test:read` | Daftar periode |
| GET | `/periods/:uidPeriodeTes` | `physical-test:read` | Detail periode |
| POST | `/periods` | `physical-test:period:manage` | Daftar periode |
| PATCH | `/periods/:uidPeriodeTes` | `physical-test:period:manage` | Ubah periode |
| DELETE | `/periods/:uidPeriodeTes` | `physical-test:period:manage` | Hapus periode |
| GET | `/periods/:uidPeriodeTes/athletes` | `physical-test:input` | Atlet aktif + usia + antropometri |
| GET | `/periods/:uidPeriodeTes/anthropometry` | `physical-test:read` | Antropometri seluruh atlet pada periode |
| POST | `/periods/:uidPeriodeTes/anthropometry` | `physical-test:input` | Simpan antropometri satu atlet |
| GET | `/athletes/:uidAtlet/anthropometry` | `physical-test:read` | Riwayat antropometri atlet |
| GET | `/periods/:uidPeriodeTes/results` | `physical-test:read` | Hasil periode + summary |
| POST | `/periods/:uidPeriodeTes/results/preview` | `physical-test:input` | Hitung tanpa simpan |
| POST | `/periods/:uidPeriodeTes/results` | `physical-test:input` | Simpan atau retest |
| DELETE | `/results/:uidHasilTes` | `physical-test:input` | Hapus hasil |
| GET | `/athletes/:uidAtlet/results` | `physical-test:read` | Riwayat atlet |

Permission:

- `physical-test:read`: Admin, Manajemen, Pelatih, Official, Atlet.
- `physical-test:input`: Admin, Manajemen, Pelatih, Official.
- `physical-test:standard:manage`: Admin, Manajemen.
- `physical-test:period:manage`: Admin, Manajemen.
- Atlet hanya dapat membaca hasil miliknya sendiri.

Validasi penting:

- Gender atlet harus sama dengan gender periode, jika tidak `400`.
- Standar yang tidak ditemukan untuk usia berjalan menghasilkan `422` dengan
  pesan yang mengarahkan admin menambah standar lewat UI.
- Sub tes wajib untuk jenis tes `butuhSubTes`, dan ditolak untuk tes tanpa sub tes.

---

## 5. Seed Baseline

Perintah: `npm run seed:tes-fisik`.

Isi seed:

- 8 jenis tes.
- 3 sub tes VO2 Max.
- 56 standar: 7 tes aktif x 2 gender x 4 rentang usia (11-12, 13-14, 15-16,
  17-18).
- `SIT_AND_REACH` dan sub tes `COOPER` tidak aktif.

Seed idempotent. Data dicocokkan dengan kode unik atau kombinasi kunci, sehingga
menjalankan ulang tidak membuat duplikat. Perubahan berikutnya dilakukan lewat
menu `Tes Fisik → Standar & Jenis Tes`.

Revisi parameter agregasi untuk data yang sudah ada memakai:

```bash
npm run seed:revisi-tes-fisik
```

Script hanya mengubah `VERTICAL_JUMP`, `AGILITY`, dan `SPRINT` yang masih
memakai `parameterSumber` lama `lompatan` atau `waktu`. Baris yang sudah punya
`agregasi` atau sudah diubah admin dilewati. Ambang, versi, status aktif, dan
hasil lama tidak disentuh. Script idempotent.

---

## 6. Frontend

- Sidebar `Tes Fisik` menuju `/tes-fisik` untuk Admin, Manajemen, Pelatih, dan
  Official.
- Route `/tes-fisik` menampilkan kartu periode, filter tahun dan gender. Seluruh
  kartu periode dapat diklik untuk membuka detail. Tidak ada CTA `Buka Tes`.
- Route `/tes-fisik/:uidPeriodeTes` hanya menampilkan header periode dan kartu
  tes. Kartu tes dapat diklik seluruhnya. Tidak ada CTA `Input Hasil`.
- Klik kartu VO2 Max membuka modal dengan sub tes aktif pertama. Metode Beep,
  Yo-Yo, atau Cooper dipilih di dalam modal.
- Route `/tes-fisik/pengaturan` menampilkan pengelolaan standar dan jenis tes.
  Hanya Admin dan Manajemen.
- Tab `Hasil Tes Fisik` pada detail atlet memakai alur dua tingkat seperti
  laporan pertandingan. Tampilan awal berisi kartu periode yang seluruhnya
  dapat diklik. Klik kartu membuka detail periode.
- Detail periode menampilkan pill metrik. Setiap pill mengganti ringkasan nilai,
  grafik perkembangan lintas periode, dan daftar riwayat.
- Grafik memakai `chart.js` dan `react-chartjs-2`. Warna garis memakai brand
  merah `#DC142C`.
- Sub tes VO2 Max menjadi metrik terpisah, misal `VO2MAX:BEEP` dan
  `VO2MAX:YOYO`.
- Arah baik ditentukan dari `jenisTes.arah`. Untuk Sprint dan Agility, angka
  yang turun ditandai membaik.
- Input tinggi badan dan berat badan berada di modal input tes. Data diambil
  sebagai prefill dari antropometri periode yang sudah ada. Satu kali input
  berlaku untuk seluruh tes pada periode itu.
- Pill `Tinggi Badan` dan `Berat Badan` ditambahkan pada detail periode panel
  riwayat atlet. Grafik, ringkasan, dan daftar riwayat mengikuti pola metrik
  tes. Kategori dan skor tidak ditampilkan. Tren bersifat netral.
- Route `/tes-fisik/laporan` menampilkan laporan hasil tes fisik seluruh atlet
  untuk satu periode. Periode wajib dipilih dan defaultnya periode terbaru.
- Route laporan berada di dalam `AdminLayout`, sehingga tampilan frontend tetap
  konsisten dengan menu lain. Saat halaman laporan dibuka, `AdminLayout` diberi
  class `admin-print-clean`. Aturan `@media print` menyembunyikan sidebar,
  header mobile, dan footer admin hanya saat cetak. Hanya lembar laporan yang
  tercetak.
- Filter laporan: nama/ID PBSI, gender, periode, usia minimum, dan usia
  maksimum. Atlet tanpa hasil tetap tampil dengan sel `-`.
- Kolom laporan: `Tinggi Badan (cm)`, `Berat Badan (kg)`, VO2 Max per sub tes
  (`Beep`, `Yo-Yo`, `Cooper`), Vertical Jump `1`/`2`, Sit Up, Push Up, Back Up,
  Agility `Kanan`/`Kiri`/`Bebas`, dan Sprint `1`/`2`.
- Nilai percobaan diambil dari `parameter` hasil tes. Bila tidak ada, pakai
  `nilai` akhir.
- Tombol `Cetak / Simpan PDF` memanggil `window.print()`. Lembar cetak memakai
  A4 landscape. Toolbar dan filter disembunyikan saat cetak. Tidak ada
  pagination agar semua baris ikut tercetak.
- Tampilan mobile memakai card list untuk laporan dan standar. Tabel tetap
  dipakai pada layar `md` ke atas dan saat cetak.
- Modal umum memakai tinggi maksimal `100dvh`, scroll internal, serta header
  dan footer sticky agar tombol aksi tetap terjangkau di HP.
- Tombol aksi utama memakai ikon saja di mobile dan teks di desktop, dengan
  `aria-label` tetap tersedia. Berlaku pada laporan, daftar periode, detail
  periode, dan panel riwayat atlet.
- Filter memakai lebar penuh dan bertumpuk di mobile, lalu sejajar kembali di
  breakpoint. Filter lanjutan laporan memakai dua kolom untuk input usia dan
  tombol reset lebar penuh di mobile.
- Card atlet pada laporan dikelompokkan per tes: VO2 Max, Vertical Jump, Sit
  Up/Push Up/Back Up, Agility, dan Sprint.
- Halaman pengaturan memakai tab dua kolom penuh di mobile. Tombol kembali,
  tambah standar, tambah jenis tes, dan aksi kartu memakai ikon saja di mobile
  dengan `aria-label`. Judul kartu dipangkas bila terlalu panjang, badge status
  tetap terlihat.

Alur input:

1. Klik kartu periode.
2. Klik kartu tes yang diinginkan.
3. Pilih atlet pada modal. Daftar atlet otomatis difilter sesuai gender periode,
   usia dihitung otomatis pada tanggal pelaksanaan.
4. Untuk VO2 Max pilih metode Beep, Yo-Yo, atau Cooper di dalam modal.
5. Isi parameter dinamis sesuai `parameterSchema`.
6. Kotak hasil menampilkan nilai, kategori, dan skor secara langsung.
7. Simpan. Retest menimpa hasil lama pada periode, atlet, tes, dan sub tes yang
   sama.

Field input agregat:

| Tes | Field | Agregasi |
|---|---|---|
| Vertical Jump | `lompatan1`, `lompatan2` | `MAX` |
| Agility | `kanan`, `kiri`, `bebas` | `AVERAGE` |
| Sprint | `waktu1`, `waktu2` | `MIN` |

Pengaturan:

- Standar memiliki editor tingkat kategori dengan operator dan skor.
- Jenis tes dan sub tes memiliki editor parameter JSON dan konfigurasi JSON.
- Penambahan jenis tes, sub tes, rentang usia, dan ambang tidak memerlukan
  perubahan skema database.

---

## 7. File

Backend:

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20261130000000_add_physical_test/migration.sql`
- `backend/prisma/migrations/20261201000000_add_physical_anthropometry/migration.sql`
- `backend/src/modules/physical-test/physical-test.constants.js`
- `backend/src/modules/physical-test/physical-test.evaluator.js`
- `backend/src/modules/physical-test/physical-test.repository.js`
- `backend/src/modules/physical-test/physical-test.service.js`
- `backend/src/modules/physical-test/physical-test.validation.js`
- `backend/src/modules/physical-test/physical-test.controller.js`
- `backend/src/modules/physical-test/physical-test.routes.js`
- `backend/src/seed/seedPhysicalTest.js`
- `backend/src/seed/revisiAggregasiTesFisik.js`
- `backend/src/middlewares/permissions.js`
- `backend/src/server.js`

Frontend:

- `frontend/src/features/physical-test/api/physical-test.api.js`
- `frontend/src/features/physical-test/constants.js`
- `frontend/src/features/physical-test/pages/PhysicalTestPage.jsx`
- `frontend/src/features/physical-test/pages/PhysicalTestDetailPage.jsx`
- `frontend/src/features/physical-test/pages/PhysicalTestSettingsPage.jsx`
- `frontend/src/features/physical-test/pages/PhysicalTestReportPage.jsx`
- `frontend/src/features/physical-test/physical-test-report.css`
- `frontend/src/features/physical-test/components/PeriodFormModal.jsx`
- `frontend/src/features/physical-test/components/TestInputModal.jsx`
- `frontend/src/features/physical-test/components/StandardManager.jsx`
- `frontend/src/features/physical-test/components/TestTypeManager.jsx`
- `frontend/src/features/physical-test/components/PhysicalTestHistoryPanel.jsx`
- `frontend/src/features/athlete/pages/AthleteDetailPage.jsx`
- `frontend/src/constants/navigation.js`
- `frontend/src/App.jsx`

---

## 8. Verifikasi

- `npx prisma validate` lulus.
- `npx prisma generate` lulus.
- Migrasi `20261130000000_add_physical_test` diterapkan ke database.
- Migrasi `20261201000000_add_physical_anthropometry` diterapkan ke database
  lewat `prisma db execute` + `prisma migrate resolve --applied`.
- `node --check` untuk seluruh file backend baru lulus.
- Uji evaluator: threshold, agregasi `MAX`/`MIN`/`AVERAGE`, lookup Beep,
  formula, dan batas usia lulus.
- Uji field agregasi kurang satu menghasilkan `400`.
- `npm run seed:tes-fisik` membuat 56 standar baseline dan idempotent.
- `npm run seed:revisi-tes-fisik` dua kali berturut-turut: pertama memperbarui,
  kedua hanya `Dilewati`.
- `npm run lint` frontend lulus.
- `npm run build` frontend lulus.
- Panel `Hasil Tes Fisik` menampilkan kartu periode, pill metrik, grafik, dan
  riwayat. Badge kategori mengikuti `KATEGORI_STYLE`.
- Periode tanpa nilai pada grafik direpresentasikan sebagai `null`, sehingga
  garis tidak menghubungkan titik kosong.
- Route `/tes-fisik/laporan` tidak tertangkap sebagai rute dinamis
  `/tes-fisik/:uidPeriodeTes`.
- Tabel laporan memetakan `parameter.lompatan1`, `parameter.lompatan2`,
  `parameter.kanan`, `parameter.kiri`, `parameter.bebas`, `parameter.waktu1`,
  dan `parameter.waktu2` ke kolom yang benar.
- Print preview laporan memakai A4 landscape, toolbar tersembunyi, dan header
  tabel berulang pada halaman berikutnya.

---

## 9. Catatan

- Hasil tes menyimpan snapshot `uidStandarTes`, `usia`, `nilai`, `kategori`, dan
  `skor`. Perubahan standar setelahnya tidak mengubah hasil lama.
- Menghapus periode men-soft-delete seluruh hasil di dalamnya.
- Standar yang dinonaktifkan tidak dipakai untuk input baru, tetapi tetap
  tersimpan untuk audit.
