export const PERMISSIONS = {
  // --- COACH SPECIFIC ---
  "coach:medical-data:read": { jenis: "pelatih_fisik" },
  "coach:conditioning:manage": { jenis: "pelatih_fisik" },
  "coach:match-analysis:read": { jenis: "pelatih_teknik" },
  "coach:tactics:manage": { jenis: "pelatih_teknik" },

  // --- GENERAL COACH ---
  "coach:dashboard:view": { jenis: ["pelatih_teknik", "pelatih_fisik"] },
  "coach:profile:update": { jenis: ["pelatih_teknik", "pelatih_fisik"] },

  // --- ADMIN/MANAGEMENT ---
  "admin:coach:manage": { role: ["Admin", "Manajemen"] },
  "admin:coach:delete": { role: ["Admin"] },
  
  "admin:athlete:manage": { role: ["Admin", "Manajemen"] },
  "admin:athlete:delete": { role: ["Admin"] },

  "admin:official:manage": { role: ["Admin", "Manajemen"] },
  "admin:official:delete": { role: ["Admin"] },

  // Export master data (atlet, pelatih, official) ke spreadsheet.
  "data:export": { role: ["Admin", "Manajemen"] },

  "admin:user:manage": { role: ["Admin"] },
  "admin:user:assign-roles": { role: ["Admin", "Manajemen"] },

  // Daftar gabungan Pelatih/Official. `jenis` wajib ada agar role Pelatih
  // lolos pemeriksaan authorize() (lihat auth.middleware.js).
  "pelatih-official:read": {
    role: ["Admin", "Manajemen", "Pelatih", "Official"],
    jenis: ["pelatih_teknik", "pelatih_fisik"],
  },

  // --- COMPETITION & MATCH REPORT ---
  // `jenis` wajib diisi agar role Pelatih tetap lolos pemeriksaan authorize().
  "competition:read": {
    role: ["Admin", "Manajemen", "Pelatih", "Official", "Atlet"],
    jenis: ["pelatih_teknik", "pelatih_fisik"],
  },
  "admin:competition:manage": { role: ["Admin", "Manajemen"] },
  "match-report:read": {
    role: ["Admin", "Manajemen", "Pelatih", "Official", "Atlet"],
    jenis: ["pelatih_teknik", "pelatih_fisik"],
  },
  "match-report:manage": {
    role: ["Admin", "Manajemen", "Pelatih", "Official"],
    jenis: ["pelatih_teknik", "pelatih_fisik"],
  },
  "event-report:read": {
    role: ["Admin", "Manajemen", "Pelatih", "Official"],
    jenis: ["pelatih_teknik", "pelatih_fisik"],
  },
  "event-report:manage": { role: ["Admin", "Manajemen"] },

  // --- TES FISIK ---
  "physical-test:read": {
    role: ["Admin", "Manajemen", "Pelatih", "Official", "Atlet"],
    jenis: ["pelatih_teknik", "pelatih_fisik"],
  },
  "physical-test:input": {
    role: ["Admin", "Manajemen", "Pelatih", "Official"],
    jenis: ["pelatih_teknik", "pelatih_fisik"],
  },
  "physical-test:standard:manage": { role: ["Admin", "Manajemen"] },
  "physical-test:period:manage": { role: ["Admin", "Manajemen"] },

  // --- RANKING ---
  "ranking:read": {
    role: ["Admin", "Manajemen", "Pelatih", "Official", "Atlet"],
    jenis: ["pelatih_teknik", "pelatih_fisik"],
  },
  "ranking:input": {
    role: ["Admin", "Manajemen", "Pelatih", "Official"],
    jenis: ["pelatih_teknik", "pelatih_fisik"],
  },
  "admin:ranking:manage": { role: ["Admin", "Manajemen"] },
};
