-- Tahun bergabung disimpan sebagai tahun (Int), bukan tanggal penuh.
-- Data lama dikonversi dengan mengambil bagian tahun dari kolom DATE.
ALTER TABLE "MAtlet"
  ALTER COLUMN "gabungSatelitPada" TYPE INTEGER
    USING EXTRACT(YEAR FROM "gabungSatelitPada")::integer,
  ALTER COLUMN "gabungJayaRayaPada" TYPE INTEGER
    USING EXTRACT(YEAR FROM "gabungJayaRayaPada")::integer;
