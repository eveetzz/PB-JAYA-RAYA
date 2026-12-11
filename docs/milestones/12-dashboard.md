# MS-12 — Dashboard per Role

## Tujuan

Mengganti halaman `DashboardPage` yang masih placeholder dengan dashboard
ringkas yang berbeda per kelompok role:

- Atlet
- Pelatih / Official (satu varian)
- Admin / Manajemen (satu varian)

Prinsip: tipis, hemat request, tanpa endpoint backend baru.

## Ruang Lingkup

### Atlet — 1 request

- Hero: nama atlet dari `user.atlet.namaLengkap`.
- Stat `CURRENT RANK` dari `GET /ranking/atlet/:uidAtlet?limit=1`.
  Rank diambil dari grup dengan `currentRank` terkecil.
  Label kategori, sektor, dan usia grup tersebut ikut ditampilkan.
- Akses Cepat:
  - `Biodata` → `/atlet/:uidAtlet`
  - `Laporan Pertandingan` → `/atlet/:uidAtlet?tab=pertandingan`
  - `Tes Fisik` → `/atlet/:uidAtlet?tab=tes-fisik`
  - `Ranking` → `/atlet/:uidAtlet?tab=ranking`

Dua CTA laporan dan tes fisik tidak memanggil API dari dashboard. Panel di
halaman detail yang memuat data saat tab dibuka.

### Pelatih / Official — 1 request

- Hero: nama dari `user.pelatih` atau `user.official`.
- Stat `TOTAL ATLET` dan `ATLET AKTIF` dari `summary` pada
  `GET /athlete?limit=1`. Angka bersifat global, bukan atlet binaan.
- Badge status dari `statusPelatih`, `statusOfficial`, atau `statusAkun`.
- Akses Cepat:
  - `Biodata` → detail diri (`/pelatih-official/pelatih/:uid` atau
    `/pelatih-official/official/:uid`)
  - `Tes Fisik` → `/tes-fisik/laporan`
  - `Ranking` → `/ranking`
- Panel `Program Latihan` → `/tes-fisik`.

### Admin / Manajemen — 4 request paralel

- Hero: `TOTAL ATLET` dari `GET /athlete?limit=1` dan `TOTAL PELATIH` dari
  `summary.totalPelatih` pada `GET /pelatih-official?limit=100`.
- `Agenda Mendatang`: 2 turnamen dari
  `GET /competition?status=aktif&limit=5`, difilter client menjadi
  `status === "Akan Datang"`.
- `Ranking Atlet`: 3 teratas dari `GET /ranking?limit=3`.
- `Daftar Pelatih`: 3 baris dari response yang sama, difilter `tipe === "Pelatih"`.
- `Daftar Official`: 3 baris dari response yang sama, difilter `tipe === "Official"`.

Tidak ada panel `Daftar User`. Endpoint `GET /user` memakai permission
`admin:user:manage` (Admin saja) dan memuat seluruh master data sebelum
dipotong. Beban itu tidak sepadan untuk overview dashboard.

## Gaya Visual

- Latar halaman `#FAFAFA`, konten lebar penuh tanpa batas `max-w-5xl`.
- Agenda menjadi tiga kolom pada layar `xl`. Tabel dan kartu orang ikut lebar penuh.
- Hero `bg-gradient-to-r from-[#8B0000] via-[#C8102E] to-[#E31837]`,
  padding `p-7 sm:p-9`, dekorasi lingkaran `bg-white/5` di kanan bawah.
- Kotak statistik `bg-white/10 border border-white/20 backdrop-blur-[2px]`,
  label `text-[11px] uppercase tracking-wider`.
- Kartu section `bg-white rounded-xl border border-[#F3D8D8] p-6` dengan
  shadow tipis.
- Ikon section `text-[#C8102E]`. Judul `text-[17px] font-bold text-[#1E293B]`.
- Agenda memakai aksen `border-l-4` sesuai `levelTurnamen`:
  `Nasional` merah (`border-brand`), `Internasional` biru (`border-blue-600`).
- Tabel ranking: header `#EEF2F7`, garis `#EED6D6`, empat kolom
  `RANK`, `NAMA ATLET`, `KATEGORI`, `POIN`.
- Kartu orang: ikon `User` dalam kotak `bg-[#D8E6FB] rounded-xl`.
- Semua CTA tetap navigasi asli. Toast tidak dipakai.

## Keputusan Teknis

- Tidak ada endpoint backend baru.
- Tidak ada perubahan `navigation.js`, guard route, atau permission.
- `useDashboardData(user)` hanya memanggil endpoint sesuai role.
- Request admin dijalankan dengan `Promise.allSettled`. Satu bagian gagal tidak
  mengosongkan seluruh halaman.
- Dependensi effect berupa scalar `role` dan `uidAtlet`, bukan objek `user`.
- `GET /pelatih-official?limit=100` tetap mengambil seluruh baris di server.
  Dua panel (pelatih dan official) memakai satu request agar tidak memanggil
  endpoint dua kali.

## Checklist

- [x] Hook `useDashboardData` untuk tiga varian role.
- [x] `DashboardHero`, `QuickAccess`, `DashboardPanels`.
- [x] `AthleteDashboard`, `StaffDashboard`, `AdminDashboard`.
- [x] `DashboardPage` memilih varian berdasarkan `user.role`.
- [x] Restyle visual mengikuti konsep hero, section, tabel, dan kartu orang.
- [x] `npm run lint` bersih.
- [x] `npm run build` sukses.
- [ ] Uji UI manual role Atlet: hero, rank, empat CTA, tab detail.
- [ ] Uji UI manual role Pelatih dan Official: stat atlet, badge status,
      CTA, panel Program Latihan.
- [ ] Uji UI manual role Admin dan Manajemen: lima panel, empty state.
- [ ] Cek devtools: request dashboard tidak berulang saat render ulang.

## Catatan

- `user.role` bersifat tunggal pada `MUser`, sehingga pemilihan varian memakai
  satu nilai role.
- `MUser` tidak menyimpan nama. Hero Admin/Manajemen memakai label role.
- `availableGroups` dari endpoint ranking diurutkan menurut kategori, sektor,
  dan usia, bukan menurut rank. Pemilihan rank terbaik dilakukan di frontend.