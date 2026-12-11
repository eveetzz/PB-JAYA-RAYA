# Peta API Sidebar

Dokumen ini memetakan setiap menu di sidebar ke alamat API yang dipakai. Tujuannya memudahkan pelacakan saat menambah atau mengubah menu. **Dokumen ini tidak mengubah alamat API.**

## 1. Konvensi alamat

- Frontend memakai satu instance Axios dengan `baseURL: '/api'` (`frontend/src/services/api.js`).
- Saat dev, Vite membuang prefix `/api` sebelum meneruskan request ke backend (`frontend/src/vite.config.js`).
- Backend **tidak** memakai prefix `/api`. Router di-mount langsung: `/auth`, `/athlete`, `/user`, `/coach`, `/official`, `/pelatih-official`, `/sektor`, `/competition`, `/match-report`, `/event-report`, `/physical-test`, `/ranking` (`backend/src/server.js`).
- Semua endpoint pada tabel berikut ditulis **verbatim**, termasuk prefix `/api`. Nama endpoint, permission, dan path file tidak diterjemahkan. Penjelasan ditulis dalam bahasa Indonesia.

## 2. Pemetaan menu

| Menu (UI) | Route UI | File API FE | Endpoint | Backend route | Permission | Role UI | Catatan |
|---|---|---|---|---|---|---|---|
| `Dashboard` | `/dashboard` | `useDashboardData.js` (memakai `athlete.api.js`, `coach-official.api.js`, `competition.api.js`, `ranking.api.js`) | Atlet: `GET /api/ranking/atlet/:uidAtlet`; Pelatih/Official: `GET /api/athlete`; Admin/Manajemen: `GET /api/athlete`, `GET /api/pelatih-official`, `GET /api/ranking`, `GET /api/competition` | `athlete.routes.js`, `pelatih-official.routes.js`, `ranking.routes.js`, `competition.routes.js` | `protect()`; `pelatih-official:read`; `ranking:read`; `competition:read` | Semua role | Tiga varian: Atlet, Pelatih/Official, Admin/Manajemen. Atlet 1 request, staf 1 request, admin/manajemen 4 request paralel. `GET /api/pelatih-official?limit=100` dipakai sekali untuk `TOTAL PELATIH`, `Daftar Pelatih`, dan `Daftar Official`. Tanpa panel `Daftar User` (endpoint `/api/user` terlalu berat dan Admin-only). |
| `Data Atlet` | `/atlet` | `athlete.api.js` | `GET /api/athlete`; `GET /api/athlete/:id`; `POST /api/athlete/import-data`; `PATCH /api/athlete/edit/:id`; `DELETE /api/athlete/delete/:id`; `POST /api/athlete/import-excel`; `GET /api/athlete/import-template`; `GET /api/export?type=atlet` | `athlete.routes.js` (mount `/athlete`), `export.routes.js` (mount `/export`) | list/detail `protect()`; manage `admin:athlete:manage`; delete `admin:athlete:delete`; export `data:export` | Semua role | Role Atlet difilter backend ke `uidAtlet` sendiri. Role lain melihat semua atlet. Tombol `Export Excel` di samping Tambah (Admin/Manajemen). |
| `Data Pelatih & Official` | `/pelatih-official` | `coach-official.api.js` | `GET /api/pelatih-official`; `GET /api/sektor`; `GET /api/coach/detail/:id`; `POST /api/coach/import-data`; `PUT /api/coach/edit/:id`; `DELETE /api/coach/delete/:id`; `POST /api/coach/import-excel`; `GET /api/coach/import-template`; pola sama untuk `/api/official/*`; `GET /api/export?type=pelatih`; `GET /api/export?type=official` | `pelatih-official.routes.js`, `sektor.routes.js`, `coach.routes.js`, `official.routes.js`, `export.routes.js` | `pelatih-official:read`; `admin:coach:manage`; `admin:coach:delete`; `admin:official:manage`; `admin:official:delete`; `data:export` | Admin, Manajemen, Pelatih, Official | Satu menu memakai lima modul backend. Detail coach/official menolak role Atlet dengan `403`. Tombol `Export Excel` mengikuti filter kartu; filter `Semua` membuka dropdown Pelatih/Official. |
| `Tes Fisik` | `/tes-fisik` | `physical-test.api.js` | `GET /api/physical-test/tests`; `/standards`; `/periods`; `POST`/`PATCH`/`DELETE` untuk tests, sub-tests, standards, periods | `physical-test.routes.js` (mount `/physical-test`) | `physical-test:read`; `physical-test:input`; `physical-test:standard:manage`; `physical-test:period:manage` | Admin, Manajemen, Pelatih, Official | Permission `read` juga mencakup Atlet, tetapi menu dan route UI tidak. |
| `Laporan Tes Fisik` | `/tes-fisik/laporan` | `physical-test.api.js` | `GET /api/physical-test/periods`; `GET /api/physical-test/periods/:uid/athletes`; `GET /api/physical-test/periods/:uid/results`; `GET /api/physical-test/periods/:uid/anthropometry` | `physical-test.routes.js` | `physical-test:read` + `physical-test:input` | Admin, Manajemen, Pelatih, Official | Memakai namespace yang sama dengan menu `Tes Fisik`. Tidak ada endpoint `/physical-test/report`. |
| `Turnamen` | `/turnamen` | `competition.api.js` | `GET /api/competition`; `POST /api/competition`; `PATCH /api/competition/:id`; `DELETE /api/competition/:id` | `competition.routes.js` (mount `/competition`) | `competition:read`; `admin:competition:manage` | Admin, Manajemen, Pelatih, Official | Backend `competition:read` juga mengizinkan Atlet, tetapi UI tidak. Pelatih/Official melihat daftar read-only; klik kartu membuka `/turnamen/:uidTurnamen`. |
| `Laporan Pertandingan` | `/laporan-kegiatan` | `event-report.api.js` | `GET /api/event-report`; `GET /api/event-report/:uid`; `GET /api/event-report/:uid/petugas-options`; `PUT /api/event-report/:uid` | `event-report.routes.js` (mount `/event-report`) | `event-report:read`; `event-report:manage` | Admin, Manajemen, Pelatih, Official | Pasangan UI/API: `Laporan Pertandingan` → `/laporan-kegiatan` → `/event-report`. Modul `/match-report` terpisah dengan header `Laporan Hasil Pertandingan`. |
| `Ranking` | `/ranking` | `ranking.api.js` | `GET /api/ranking`; `GET /api/ranking/atlet/:uid`; `GET /api/ranking/atlet-options`; `POST /api/ranking`; `PATCH /api/ranking/:uid`; `DELETE /api/ranking/:uid` | `ranking.routes.js` (mount `/ranking`) | `ranking:read`; `ranking:input`; `admin:ranking:manage` | Semua role | Role Atlet difilter ke `uidAtlet` sendiri. Tambah ranking: Admin/Manajemen/Pelatih/Official. Edit & hapus: Admin/Manajemen. |
| `Konfigurasi Role Akses` | `/manajemen-user` | `user-management.api.js` | `GET /api/user`; `POST /api/user/register`; `PATCH /api/user/:uid/email`; `PATCH /api/user/:uid/status`; `POST /api/user/add-roles?type=...` | `user-management.routes.js` (mount `/user`) | `admin:user:manage` (Admin); `admin:user:assign-roles` (Admin + Manajemen) | Admin (UI) | Label menyebut "Role Akses", tetapi halaman mengelola user. Manajemen memiliki permission `add-roles` tanpa UI. |
| `Settings` | `/settings` | `auth.api.js` | `GET /api/auth/me`; `POST /api/auth/change-password` | `auth.routes.js` (mount `/auth`) | `protect()` | Semua role | `401` dengan pesan `Password lama salah` tidak memicu redirect `/login`. |
| `Logout` | — (`FOOTER_NAV`) | `auth.api.js` | `POST /api/auth/logout` | `auth.routes.js` | `protect()` | Semua role | Setelah logout, frontend melakukan redirect penuh ke `/login`. |

## 3. Route yang ada tetapi tidak di menu

| Halaman | Route UI | Endpoint | Permission / guard | Catatan |
|---|---|---|---|---|
| Pengaturan Tes Fisik | `/tes-fisik/pengaturan` | `GET`/`POST`/`PATCH`/`DELETE /api/physical-test/tests`, `/standards`, `/standards/validate` | `allowedRoles: Admin, Manajemen` | Diakses lewat tombol Pengaturan di halaman Tes Fisik. |
| Laporan Hasil Pertandingan | `/laporan-pertandingan` | `GET /api/match-report`; `GET/POST /api/match-report/athlete/:uid`; `GET /api/match-report/:uidHistori`; `POST /api/match-report/:uidHistori/round`; `PUT`/`DELETE /api/match-report/:uidHistori/round/:uidBabak`; serta `GET /api/competition` | `match-report:read`; `match-report:manage`; guard UI Admin/Manajemen/Pelatih/Official | Modul terpisah dari `/event-report`. Header halaman `Laporan Hasil Pertandingan` agar tidak sama dengan menu `Laporan Pertandingan`. |
| Daftar Laporan Turnamen | `/turnamen/:uidTurnamen` | `GET /api/competition`; `GET /api/match-report?uidTurnamen=...` | `competition:read`; `match-report:read` | Dibuka dari kartu daftar turnamen. Menampilkan satu kartu per laporan/sektor dengan filter sektor; klik kartu membuka `MatchReportActionModal`. Admin/Manajemen mendapat CTA `Buat Laporan`. |
| Tambah Laporan dari Turnamen | `/turnamen/:uidTurnamen/laporan/tambah` | `GET /api/competition`; `GET /api/athlete`; `POST /api/match-report/athlete/:uid` | `match-report:manage` | Form memilih atlet. Setelah simpan, redirect ke `/laporan-pertandingan/:uidHistori` dengan `state.from = 'tournament'`. |
| Tambah/Edit Ranking | `/ranking/tambah`, `/ranking/:uidRanking/edit` | `POST /api/ranking`; `PATCH /api/ranking/:uid` | `ranking:input`; `admin:ranking:manage` | Form ranking tidak punya menu sendiri. |

## 4. Catatan pelacakan

- **Satu menu, banyak modul**: `Data Pelatih & Official` menyentuh `pelatih-official`, `coach`, `official`, dan `sektor`. Perubahan field pada menu ini harus dicek ke keempat modul.
- **Dua domain laporan**: `/event-report` (laporan kegiatan) dan `/match-report` (laporan pertandingan). Keduanya punya halaman daftar tersendiri.
- **Impor API lintas fitur**:
  - `features/match-report/pages/MatchReportFormPage.jsx` memakai `athleteApi` dan `competitionApi`.
  - `features/match-report/pages/TournamentReportListPage.jsx` memakai `competitionApi`.
  - `features/event-report/pages/EventReportEditorPage.jsx` memakai `competitionApi`.
  - `features/settings/components/ChangePasswordForm.jsx` memakai `authApi`.
- **Envelope response tidak seragam**: modul auth memakai `status: "success"` atau `{ data, message }`, modul lain memakai `successResponse` (`success: true, message, data`). Frontend konsisten membaca `res.data.data`, tetapi debug lintas modul perlu memperhatikan beda ini.
- **Pratinjau berkas global**: `src/components/common/FileViewerModal.jsx` dipakai tiga halaman detail (`AthleteProfileSummary`, `CoachProfileSummary`, `OfficialProfileSummary`). Modal ini hanya butuh `{ url, name, label }`; tidak ada endpoint backend baru.
- **Urutan route sudah aman**: `/athlete/import-template` sebelum `/athlete/:id`; `/ranking/atlet-options` sebelum `/ranking/:uidRanking`; `/physical-test/standards/validate` sebelum `/standards/:uidStandarTes`.

## 5. Pembaruan dokumen

Setiap kali menu sidebar atau endpoint ditambah/diubah, perbarui tabel di atas. Perubahan label saja tidak memerlukan perubahan endpoint. Perubahan path atau permission wajib dicatat di sini dan di milestone terkait.
