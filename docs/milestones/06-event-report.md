# MS-06 — Laporan Seluruh Pertandingan (Cetak A4)

Status: ✅ Completed

Modul ini mencetak satu laporan lengkap per master turnamen. Sumber data
adalah laporan pertandingan yang sudah ada. Tidak ada tabel hasil baru dan tidak
ada duplikasi data babak.

---

## 1. Scope

- Admin, Manajemen, Pelatih, dan Official dapat membuka halaman cetak.
- Atlet tidak dapat membuka laporan seluruh pertandingan karena laporan memuat
  data semua atlet.
- Halaman cetak memakai A4 portrait dan `window.print()`.
- Struktur dokumen: HEADER → JUDUL → META → A → B → C → D → E.
- A dan E disimpan di database.
- B, C, dan D dihitung saat request. Perubahan laporan babak langsung terlihat
  pada cetakan berikutnya.
- Tahun dokumen memakai tahun saat cetak. Tahun kegiatan memakai tahun
  `tanggalMulai` turnamen.

---

## 2. Data Model

### `RPetugasLaporan`

| Field | Tipe | Catatan |
|---|---|---|
| `uidPetugasLaporan` | `String` | Primary key UUID |
| `uidTurnamen` | `String` | Relasi ke master turnamen |
| `uidPelatih` | `String?` | Diisi bila petugas dipilih dari master pelatih |
| `uidOfficial` | `String?` | Diisi bila petugas dipilih dari master official |
| `nama` | `String` | Snapshot nama saat disimpan |
| `jabatan` | `String` | Salah satu nilai `JABATAN_PETUGAS` |
| `urutan` | `Int` | Urutan tampil pada bagian A |
| Audit | Standar | `createdBy`, `updatedBy`, `deletedBy`, soft delete |

Aturan:

- Maksimal satu dari `uidPelatih` atau `uidOfficial` terisi.
- Bila keduanya kosong, petugas adalah input manual dan `nama` wajib diisi.
- Nama dari master disalin ke `nama` agar laporan historis tidak berubah saat
  master diperbarui.
- Input manual tidak masuk ke master `MPelatih` atau `MOfficial`.

### `TLaporanKegiatan`

| Field | Tipe | Catatan |
|---|---|---|
| `uidLaporanKegiatan` | `String` | Primary key UUID |
| `uidTurnamen` | `String` | Unique, satu laporan per turnamen |
| `kesimpulan` | `Text` | Multiline, paragraf dan bullet dipertahankan |
| Audit | Standar | `createdBy`, `updatedBy` |

---

## 3. API

Base path: `/event-report`.

| Method | Path | Permission | Fungsi |
|---|---|---|---|
| GET | `/` | `event-report:read` | Daftar kartu turnamen |
| GET | `/:uidTurnamen` | `event-report:read` | Payload cetak lengkap |
| GET | `/:uidTurnamen/petugas-options` | `event-report:manage` | Pilihan pelatih, official, jabatan |
| PUT | `/:uidTurnamen` | `event-report:manage` | Simpan seluruh petugas dan kesimpulan |

Simpan memakai pola rewrite dalam satu transaksi:

- Soft-delete semua petugas aktif lama.
- Buat ulang petugas dari array. `urutan` diambil dari posisi array.
- Upsert kesimpulan.
- Nama master di-resolve ulang di server. Input manual wajib berisi nama.
- Duplikat `uidPelatih`/`uidOfficial` ditolak `400`.

Payload `PUT /:uidTurnamen`:

```json
{
  "petugas": [
    {
      "uidPelatih": "uuid-atau-null",
      "uidOfficial": "uuid-atau-null",
      "nama": "Nama snapshot",
      "jabatan": "Pelatih"
    }
  ],
  "kesimpulan": "Teks bebas"
}
```

Response berisi `petugas` tersimpan dengan ID baru dan `kesimpulan`.

Permission:

- `event-report:read`: Admin, Manajemen, Pelatih, Official.
- `event-report:manage`: Admin, Manajemen.

Payload GET daftar:

```json
{
  "data": [
    {
      "uidTurnamen": "...",
      "namaTurnamen": "...",
      "tanggalMulai": "2026-10-12",
      "tanggalBerakhir": "2026-10-18",
      "tanggalTeks": "12 - 18 Oktober 2026",
      "levelTurnamen": "Nasional",
      "lokasiTurnamen": "...",
      "status": "Berlangsung",
      "jumlahPetugas": 3,
      "jumlahLaporan": 12,
      "punyaKesimpulan": true,
      "lengkap": true
    }
  ],
  "meta": {
    "totalItems": 1,
    "page": 1,
    "limit": 9,
    "totalPages": 1
  }
}
```

Query daftar: `search`, `status` (`aktif`, `selesai`, `semua`), `page`, `limit`.

Payload GET detail:

```json
{
  "meta": {
    "uidTurnamen": "...",
    "namaTurnamen": "...",
    "tanggalMulai": "2026-10-12",
    "tanggalBerakhir": "2026-10-18",
    "tanggalTeks": "12 - 18 Oktober 2026",
    "tahunDokumen": 2026,
    "tahunKegiatan": 2026,
    "levelTurnamen": "Nasional",
    "lokasiTurnamen": "...",
    "jumlahLaporan": 12
  },
  "petugas": [],
  "atlet": [],
  "rekapan": [],
  "matrix": [],
  "kesimpulan": ""
}
```

---

## 4. Aturan Derivasi

### Bagian B — Daftar Atlet

- Union distinct `uidAtlet` dan `uidPartnerAtlet` dari seluruh histori aktif.
- Diurutkan nama ascending, lalu `uidAtlet`.
- Nomor `1..N` berkelanjutan.
- Frontend membagi menjadi tiga tabel dengan isi kolom-major.

### Bagian C — Rekapan Eliminasi

| Kondisi babak terakhir | Kategori |
|---|---|
| Tidak ada babak | `Qual` → `256 ke atas` |
| `Kalah` atau `Walkover` di `R512`/`R256` | `256 ke atas` |
| `Kalah` atau `Walkover` di `R128` sampai `SF` | Babak tersebut |
| `Kalah` atau `Walkover` di `FINAL` | `Final` (Perak) |
| `Menang` di `FINAL` | `Juara` (Emas) |
| `Menang` selain `FINAL` | Belum selesai, tidak dihitung |

`count256Keatas = Qual + R512 + R256`.

### Bagian D — Matriks per Sektor

- Satu tabel per sektor yang memiliki entry.
- Urutan sektor: `TPA, TRA, TTA, TPI, TRI, TTI, GPA, GRA, GTA, GPI, GRI, GTI, GRC, GTC`.
- `bagan` diambil dari babak terawal. Tanpa babak, dipakai pangkat dua jumlah
  entry dengan minimum 2.
- Satu baris per entry. Ganda memakai label `NamaA/NamaB`.
- Tanda `✓` hanya satu per baris, mengikuti babak terakhir yang diinput:
  - `Juara` bila `FINAL` menang.
  - `Final` bila `FINAL` kalah/walkover.
  - `SF` sampai `R128` sesuai babak terakhir, menang atau kalah.
  - `Qual` untuk `R512`/`R256` atau tanpa babak.

---

## 5. Frontend

- Sidebar `Laporan Seluruh Pertandingan` menuju `/laporan-kegiatan`.
- Route daftar: `/laporan-kegiatan`, di dalam `AdminLayout`.
- Route editor: `/laporan-kegiatan/:uidTurnamen`.
- Route cetak: `/laporan-kegiatan/:uidTurnamen/cetak`, di luar `AdminLayout`.
- Route lama `/turnamen/:uidTurnamen/cetak` dialihkan ke editor baru.
- Halaman laporan per atlet tetap di `/laporan-pertandingan` tanpa menu sidebar.

Halaman daftar:

- Search nama/lokasi.
- Filter status: Aktif, Selesai, Semua.
- Grid kartu turnamen.
- Kartu menampilkan level, tanggal, lokasi, jumlah petugas, jumlah laporan,
  badge `Lengkap`/`Belum lengkap`.
- Klik kartu membuka editor. Tombol `Cetak` membuka preview.

Halaman editor:

- Dropdown turnamen untuk pindah event.
- Lokasi dan rentang tanggal read-only dari master.
- Card `PELATIH / OFFICIAL YANG BERTUGAS`:
  - Pilih nama dari master pelatih/official atau `Input Manual`.
  - Jabatan memakai dropdown tetap: `Pelatih`, `Official`, `Manager`, `Wasit`.
  - Tabel `No`, `Nama Petugas`, `Jabatan`, `Aksi`.
  - Edit dan hapus baris. Urutan mengikuti urutan tambah.
- Textarea kesimpulan multiline.
- Footer `Preview Laporan PDF` dan `Simpan Laporan Kegiatan`.
- Tambah, edit, dan hapus petugas hanya mengubah draft lokal.
- `Simpan Laporan Kegiatan` mengirim seluruh petugas + kesimpulan dalam satu
  `PUT`. Ini satu-satunya gerbang tulis ke database.
- `Print Laporan` dan `Preview Laporan PDF` tidak menulis database. Keduanya
  membawa draft lewat navigation state.
- Halaman cetak menimpa `petugas` dan `kesimpulan` hasil GET dengan draft.
- Refresh halaman cetak mengembalikan tampilan ke data tersimpan.
- Pelatih/Official hanya dapat melihat, preview, dan mencetak.

Halaman cetak:

- Toolbar: `Kembali ke Editor`, `Cetak`.
- Dokumen A4 memakai `EventReportDocument`.
- CSS cetak: `@page { size: A4 portrait; margin: 12mm; }`.

---

## 6. File

Backend:

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20261127120000_add_event_report_document/migration.sql`
- `backend/src/modules/event-report/event-report.constants.js`
- `backend/src/modules/event-report/event-report.repository.js`
- `backend/src/modules/event-report/event-report.service.js`
- `backend/src/modules/event-report/event-report.validation.js`
- `backend/src/modules/event-report/event-report.controller.js`
- `backend/src/modules/event-report/event-report.routes.js`
- `backend/src/middlewares/permissions.js`
- `backend/src/server.js`

Frontend:

- `frontend/src/features/event-report/api/event-report.api.js`
- `frontend/src/features/event-report/pages/EventReportListPage.jsx`
- `frontend/src/features/event-report/pages/EventReportEditorPage.jsx`
- `frontend/src/features/event-report/pages/EventReportPrintPage.jsx`
- `frontend/src/features/event-report/components/EventReportDocument.jsx`
- `frontend/src/features/event-report/event-report-print.css`
- `frontend/src/features/competition/pages/CompetitionListPage.jsx`
- `frontend/src/constants/navigation.js`
- `frontend/src/App.jsx`

---

## 7. Verifikasi

- `npx prisma validate` lulus.
- `npx prisma generate` lulus.
- Migrasi `20261127120000_add_event_report_document` diterapkan ke database.
- `node --check` untuk seluruh file backend baru lulus.
- Uji derivasi service lulus: format tanggal, outcome babak, dedup atlet, rekapan,
  bagan, dan tanda matrix.
- Uji payload langsung ke database lulus.
- Uji endpoint daftar lulus: filter status, hitungan petugas/laporan, badge lengkap.
- Uji CRUD petugas dan kesimpulan lulus.
- Uji rewrite petugas + kesimpulan satu endpoint lulus.
- Uji preview dan print tanpa simpan tidak mengubah database.
- `npm run lint` frontend lulus.
- `npm run build` frontend lulus.

## 8. Catatan

- Label `Qual` dipakai sebagai bucket gugur sebelum `R128`, termasuk tanpa babak.
- Entry tanpa babak dianggap gugur kualifikasi. Laporan yang baru dibuat tetapi
  belum diisi babak akan ikut terhitung pada `256 ke atas`.
- Cetak PDF sisi server belum termasuk. MVP memakai dialog print browser.
