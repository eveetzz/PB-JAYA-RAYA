-- CreateTable
CREATE TABLE "RPetugasLaporan" (
    "uidPetugasLaporan" VARCHAR(36) NOT NULL,
    "uidPertandingan" VARCHAR(36) NOT NULL,
    "uidPelatih" VARCHAR(36),
    "uidOfficial" VARCHAR(36),
    "nama" VARCHAR(100) NOT NULL,
    "jabatan" VARCHAR(50) NOT NULL,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" VARCHAR(36) NOT NULL,
    "updatedBy" VARCHAR(36) NOT NULL,
    "deletedBy" VARCHAR(36),

    CONSTRAINT "RPetugasLaporan_pkey" PRIMARY KEY ("uidPetugasLaporan")
);

-- CreateTable
CREATE TABLE "TLaporanKegiatan" (
    "uidLaporanKegiatan" VARCHAR(36) NOT NULL,
    "uidPertandingan" VARCHAR(36) NOT NULL,
    "kesimpulan" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" VARCHAR(36) NOT NULL,
    "updatedBy" VARCHAR(36) NOT NULL,

    CONSTRAINT "TLaporanKegiatan_pkey" PRIMARY KEY ("uidLaporanKegiatan")
);

-- CreateIndex
CREATE INDEX "RPetugasLaporan_uidPertandingan_urutan_idx" ON "RPetugasLaporan"("uidPertandingan", "urutan");

-- CreateIndex
CREATE INDEX "RPetugasLaporan_uidPelatih_idx" ON "RPetugasLaporan"("uidPelatih");

-- CreateIndex
CREATE INDEX "RPetugasLaporan_uidOfficial_idx" ON "RPetugasLaporan"("uidOfficial");

-- CreateIndex
CREATE UNIQUE INDEX "TLaporanKegiatan_uidPertandingan_key" ON "TLaporanKegiatan"("uidPertandingan");

-- CreateIndex
CREATE INDEX "TLaporanKegiatan_uidPertandingan_idx" ON "TLaporanKegiatan"("uidPertandingan");

-- AddForeignKey
ALTER TABLE "RPetugasLaporan" ADD CONSTRAINT "RPetugasLaporan_uidPertandingan_fkey" FOREIGN KEY ("uidPertandingan") REFERENCES "MPertandingan"("uidPertandingan") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RPetugasLaporan" ADD CONSTRAINT "RPetugasLaporan_uidPelatih_fkey" FOREIGN KEY ("uidPelatih") REFERENCES "MPelatih"("uidPelatih") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RPetugasLaporan" ADD CONSTRAINT "RPetugasLaporan_uidOfficial_fkey" FOREIGN KEY ("uidOfficial") REFERENCES "MOfficial"("uidOfficial") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TLaporanKegiatan" ADD CONSTRAINT "TLaporanKegiatan_uidPertandingan_fkey" FOREIGN KEY ("uidPertandingan") REFERENCES "MPertandingan"("uidPertandingan") ON DELETE RESTRICT ON UPDATE CASCADE;
