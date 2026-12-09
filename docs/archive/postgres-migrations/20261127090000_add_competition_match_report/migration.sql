-- CreateEnum
CREATE TYPE "SektorPertandingan" AS ENUM ('GTC', 'GRC', 'GTI', 'GRI', 'GPI', 'GTA', 'GRA', 'GPA', 'TTI', 'TRI', 'TPI', 'TTA', 'TRA', 'TPA');

-- CreateEnum
CREATE TYPE "LevelPertandingan" AS ENUM ('Nasional', 'Internasional');

-- CreateEnum
CREATE TYPE "BabakPertandingan" AS ENUM ('R512', 'R256', 'R128', 'R64', 'R32', 'R16', 'QF', 'SF', 'FINAL');

-- CreateEnum
CREATE TYPE "HasilBabak" AS ENUM ('Menang', 'Kalah', 'Walkover');

-- CreateEnum
CREATE TYPE "KelompokUsia" AS ENUM ('U13', 'U15', 'U17', 'U19', 'Dewasa');

-- CreateTable
CREATE TABLE "MPertandingan" (
    "uidPertandingan" TEXT NOT NULL,
    "namaPertandingan" TEXT NOT NULL,
    "tanggalMulai" DATE NOT NULL,
    "tanggalBerakhir" DATE NOT NULL,
    "levelPertandingan" "LevelPertandingan" NOT NULL,
    "lokasiPertandingan" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT NOT NULL,
    "deletedBy" TEXT,

    CONSTRAINT "MPertandingan_pkey" PRIMARY KEY ("uidPertandingan")
);

-- CreateTable
CREATE TABLE "THistoriPertandingan" (
    "uidHistori" TEXT NOT NULL,
    "uidAtlet" TEXT NOT NULL,
    "uidPartnerAtlet" TEXT,
    "uidPertandingan" TEXT NOT NULL,
    "sektor" "SektorPertandingan" NOT NULL,
    "kelompokUsia" "KelompokUsia" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT NOT NULL,
    "deletedBy" TEXT,

    CONSTRAINT "THistoriPertandingan_pkey" PRIMARY KEY ("uidHistori")
);

-- CreateTable
CREATE TABLE "TBabakPertandingan" (
    "uidBabak" TEXT NOT NULL,
    "uidHistori" TEXT NOT NULL,
    "babak" "BabakPertandingan" NOT NULL,
    "tanggalBabak" DATE,
    "namaLawan" TEXT NOT NULL,
    "namaPasanganLawan" TEXT,
    "asalKlubLawan" TEXT,
    "skorSet1Kita" INTEGER NOT NULL,
    "skorSet1Lawan" INTEGER NOT NULL,
    "skorSet2Kita" INTEGER NOT NULL,
    "skorSet2Lawan" INTEGER NOT NULL,
    "skorSet3Kita" INTEGER,
    "skorSet3Lawan" INTEGER,
    "hasil" "HasilBabak" NOT NULL,
    "catatan" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT NOT NULL,
    "deletedBy" TEXT,

    CONSTRAINT "TBabakPertandingan_pkey" PRIMARY KEY ("uidBabak")
);

-- CreateIndex
CREATE INDEX "MPertandingan_tanggalMulai_idx" ON "MPertandingan"("tanggalMulai");

-- CreateIndex
CREATE INDEX "MPertandingan_tanggalBerakhir_idx" ON "MPertandingan"("tanggalBerakhir");

-- CreateIndex
CREATE INDEX "MPertandingan_levelPertandingan_idx" ON "MPertandingan"("levelPertandingan");

-- CreateIndex
CREATE INDEX "THistoriPertandingan_uidAtlet_idx" ON "THistoriPertandingan"("uidAtlet");

-- CreateIndex
CREATE INDEX "THistoriPertandingan_uidPartnerAtlet_idx" ON "THistoriPertandingan"("uidPartnerAtlet");

-- CreateIndex
CREATE INDEX "THistoriPertandingan_uidPertandingan_idx" ON "THistoriPertandingan"("uidPertandingan");

-- CreateIndex
CREATE INDEX "THistoriPertandingan_sektor_idx" ON "THistoriPertandingan"("sektor");

-- CreateIndex
CREATE INDEX "THistoriPertandingan_kelompokUsia_idx" ON "THistoriPertandingan"("kelompokUsia");

-- CreateIndex
CREATE UNIQUE INDEX "THistoriPertandingan_uidPertandingan_uidAtlet_sektor_key" ON "THistoriPertandingan"("uidPertandingan", "uidAtlet", "sektor");

-- CreateIndex
CREATE INDEX "TBabakPertandingan_uidHistori_idx" ON "TBabakPertandingan"("uidHistori");

-- CreateIndex
CREATE UNIQUE INDEX "TBabakPertandingan_uidHistori_babak_key" ON "TBabakPertandingan"("uidHistori", "babak");

-- AddForeignKey
ALTER TABLE "THistoriPertandingan" ADD CONSTRAINT "THistoriPertandingan_uidAtlet_fkey" FOREIGN KEY ("uidAtlet") REFERENCES "MAtlet"("uidAtlet") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "THistoriPertandingan" ADD CONSTRAINT "THistoriPertandingan_uidPartnerAtlet_fkey" FOREIGN KEY ("uidPartnerAtlet") REFERENCES "MAtlet"("uidAtlet") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "THistoriPertandingan" ADD CONSTRAINT "THistoriPertandingan_uidPertandingan_fkey" FOREIGN KEY ("uidPertandingan") REFERENCES "MPertandingan"("uidPertandingan") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TBabakPertandingan" ADD CONSTRAINT "TBabakPertandingan_uidHistori_fkey" FOREIGN KEY ("uidHistori") REFERENCES "THistoriPertandingan"("uidHistori") ON DELETE RESTRICT ON UPDATE CASCADE;
