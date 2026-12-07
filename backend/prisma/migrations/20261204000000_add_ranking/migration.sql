-- CreateEnum
CREATE TYPE "KategoriRanking" AS ENUM ('ASIA', 'NASIONAL', 'INTERNASIONAL');

-- CreateEnum
CREATE TYPE "SektorRanking" AS ENUM ('TUNGGAL_PUTRA', 'TUNGGAL_PUTRI', 'GANDA_PUTRA', 'GANDA_PUTRI', 'GANDA_CAMPURAN');

-- CreateTable
CREATE TABLE "TRanking" (
    "uidRanking" VARCHAR(36) NOT NULL,
    "kategori" "KategoriRanking" NOT NULL,
    "kelompokUsia" "KelompokUsia" NOT NULL,
    "sektor" "SektorRanking" NOT NULL,
    "uidAtlet" VARCHAR(36) NOT NULL,
    "uidPasangan" VARCHAR(36),
    "tanggalUpdate" DATE NOT NULL,
    "rank" INTEGER NOT NULL,
    "skorTotal" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" VARCHAR(36) NOT NULL,
    "updatedBy" VARCHAR(36) NOT NULL,
    "deletedBy" VARCHAR(36),

    CONSTRAINT "TRanking_pkey" PRIMARY KEY ("uidRanking")
);

-- CreateIndex
CREATE INDEX "TRanking_kategori_kelompokUsia_sektor_deletedAt_idx" ON "TRanking"("kategori", "kelompokUsia", "sektor", "deletedAt");

-- CreateIndex
CREATE INDEX "TRanking_uidAtlet_deletedAt_idx" ON "TRanking"("uidAtlet", "deletedAt");

-- CreateIndex
CREATE INDEX "TRanking_uidPasangan_deletedAt_idx" ON "TRanking"("uidPasangan", "deletedAt");

-- CreateIndex
CREATE INDEX "TRanking_tanggalUpdate_idx" ON "TRanking"("tanggalUpdate");

-- AddForeignKey
ALTER TABLE "TRanking" ADD CONSTRAINT "TRanking_uidAtlet_fkey" FOREIGN KEY ("uidAtlet") REFERENCES "MAtlet"("uidAtlet") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TRanking" ADD CONSTRAINT "TRanking_uidPasangan_fkey" FOREIGN KEY ("uidPasangan") REFERENCES "MAtlet"("uidAtlet") ON DELETE SET NULL ON UPDATE CASCADE;
