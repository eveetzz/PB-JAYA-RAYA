# MS-11 — Export Data Master (Excel) & Pratinjau Berkas

Status: ✅ Selesai (uji UI manual menyusul)

Milestone ini menambah dua fitur lintas modul: **export data master** ke
spreadsheet dan **modal pratinjau berkas** global untuk atlet, pelatih, dan
official.

---

## 1. Scope

### Export data

- Endpoint tunggal `GET /export?type=atlet|pelatih|official`.
- Satu file `.xlsx` per master (bukan satu workbook multi-sheet).
- Kolom mengikuti template import masing-masing modul, sehingga hasil export
  dapat dipakai ulang sebagai dasar input massal.
- Data yang diekspor adalah **seluruh data aktif** (`deletedAt: null`), tanpa
  pagination, tanpa filter pencarian, dan tanpa filter status.
- Akses hanya Admin dan Manajemen lewat permission `data:export`.
- Tombol `Export Excel` diletakkan di toolbar daftar, di samping tombol Tambah.
- Di mobile, tombol Tambah dan Export sejajar dalam satu baris. Teks dipendek
  jadi `Tambah` dan `Export`; mulai breakpoint `sm` memakai teks lengkap.

### Pratinjau berkas

- `FileViewerModal` global di `src/components/common/`.
- Tombol mata di samping tautan centang pada tabel berkas halaman detail.
- Jenis berkas dideteksi dari path URL Cloudinary (`/image/upload/` atau
  `/raw/upload/`), bukan dari ekstensi.
- Ekstensi diambil hanya dari segmen terakhir path, bukan dari seluruh URL.
  Titik pada domain `res.cloudinary.com` tidak boleh dianggap ekstensi.
- `public_id` hasil upload tanpa ekstensi, sehingga image asset tanpa ekstensi
  tetap dirender lewat `<img src={url}>`.
- `<img onError>` mencoba sekali URL PDF halaman 1 sebelum menampilkan panel
  fallback. Ini menutup PDF yang tersimpan sebagai image asset tanpa ekstensi.
- PDF tampil sebagai gambar halaman 1 (transformasi `pg_1,w_1200,f_jpg`).
  Tombol `Lihat PDF Penuh` mengganti isi modal dengan iframe tanpa tab baru.
- Format lain menampilkan panel fallback dan tombol Unduh.
- Tautan centang lama tetap ada dan tetap membuka berkas di tab baru.

---

## 2. Data & Kolom

### Atlet — `ATHLETE_EXCEL_COLUMNS`

`nik`, `idPbsi`, `namaLengkap`, `namaIbu`, `tempatLahir`, `tanggalLahir`,
`alamat`, `jenisKelamin`, `peganganRaket`, `provinsi`, `klubSaatIni`,
`asalKlubSebelumnya`, `gabungSatelitPada`, `gabungJayaRayaPada`.

### Pelatih — `COACH_EXCEL_COLUMNS`

`nik`, `namaLengkap`, `jenisKelamin`, `tanggalLahir`, `tahunBergabung`,
`kewarganegaraan`, `statusPelatih`, `pernahMelatihSebelumnya`,
`klubNegaraSebelumnya`, `sektor`.

Kolom `sektor` berisi **nama sektor aktif**, digabung dengan `, ` bila lebih
dari satu. Format ini sama dengan yang dibaca importer Pelatih.

### Official — `OFFICIAL_EXCEL_COLUMNS`

`nik`, `namaLengkap`, `nomorTelp`, `tempatLahir`, `tanggalLahir`,
`jenisKelamin`, `statusOfficial`.

### Aturan format

- `tanggalLahir` ditulis `dd-mm-yyyy`, konsisten dengan template import.
- `pernahMelatihSebelumnya` ditulis `true` / `false`.
- Nilai kosong ditulis sebagai string kosong, bukan `null`.
- Header baris pertama tebal dengan isian `FFD3E4FE`, sama seperti template.

---

## 3. API

| Method | Endpoint | Permission | Fungsi |
|---|---|---|---|
| GET | `/export?type=atlet` | `data:export` | Unduh `data-atlet.xlsx` |
| GET | `/export?type=pelatih` | `data:export` | Unduh `data-pelatih.xlsx` |
| GET | `/export?type=official` | `data:export` | Unduh `data-official.xlsx` |

Response: berkas biner dengan `Content-Type`
`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` dan
`Content-Disposition: attachment; filename="data-<type>.xlsx"`.

Validasi `type` memakai Joi (`exportQuerySchema`). Nilai di luar enum ditolak
`400`.

---

## 4. File

Backend:

- `backend/src/modules/export/export.constants.js`
- `backend/src/modules/export/export.validation.js`
- `backend/src/modules/export/export.repository.js`
- `backend/src/modules/export/export.service.js`
- `backend/src/modules/export/export.controller.js`
- `backend/src/modules/export/export.routes.js`
- `backend/src/middlewares/permissions.js` (`data:export`)
- `backend/src/server.js` (mount `/export`)
- `backend/src/modules/athlete/athlete.repository.js` (`findAllForExport`)
- `backend/src/modules/coach/coach.repository.js` (`findAllForExport`)
- `backend/src/modules/official/official.repository.js` (`findAllForExport`)

Frontend:

- `frontend/src/features/export/api/export.api.js`
- `frontend/src/features/export/components/ExportButton.jsx`
- `frontend/src/components/common/FileViewerModal.jsx`
- `frontend/src/features/athlete/pages/AthleteListPage.jsx`
- `frontend/src/features/coach-official/pages/CoachOfficialListPage.jsx`
- `frontend/src/features/athlete/components/AthleteProfileSummary.jsx`
- `frontend/src/features/coach-official/components/CoachProfileSummary.jsx`
- `frontend/src/features/coach-official/components/OfficialProfileSummary.jsx`

---

## 5. Keputusan Arsitektur

1. **Kolom dari importer, bukan didefinisikan ulang.** Array kolom di-import
   dari `*.importer.js` agar export dan import tidak menyimpang.
2. **Satu file per master.** Halaman Pelatih & Official memakai dropdown saat
   filter kartu `Semua`, dan tombol langsung saat filter Pelatih atau Official.
3. **Repository export terpisah dari repository daftar.** `findAllForExport`
   tidak menerima `search`, `status`, atau pagination.
4. **Nama file dari header.** Frontend membaca `Content-Disposition` dengan
   fallback `data-<type>.xlsx`.
5. **Modal pratinjau memakai `Modal` yang sudah ada.** Tidak ada wrapper modal
   baru; `FileViewerModal` hanya mengisi body dan footer.
6. **Tautan lama tidak dihapus.** Tombol mata adalah tambahan, bukan pengganti.

---

## 6. Verifikasi

- [x] `node --check` seluruh file backend baru dan yang diubah.
- [x] `npm run lint` di `frontend/` bersih.
- [x] `npm run build` di `frontend/` sukses.
- [ ] Uji export tiap tipe: header sesuai kolom, jumlah baris = seluruh data
      aktif, tanggal `dd-mm-yyyy`, sektor pelatih terbaca sebagai nama.
- [ ] Uji matrix akses export: Admin/Manajemen `200`, Atlet/Pelatih/Official
      `403`, tanpa cookie `401`.
- [ ] Uji data ter-soft-delete tidak ikut ter-export.
- [ ] Uji modal pratinjau: gambar, PDF halaman 1, tombol `Lihat PDF Penuh`,
      tombol Unduh, Escape, dan klik backdrop.
- [ ] Uji toolbar mobile: Tambah dan Export sejajar, teks pendek di bawah
      `sm`, teks lengkap di `sm` ke atas.
