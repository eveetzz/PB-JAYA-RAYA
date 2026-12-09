-- CreateEnum
CREATE TYPE "ArahTes" AS ENUM ('NAIK', 'TURUN');

-- CreateEnum
CREATE TYPE "ModeHitung" AS ENUM ('THRESHOLD', 'LOOKUP', 'FORMULA');

-- CreateTable
CREATE TABLE "MJenisTes" (
    "uidJenisTes" VARCHAR(36) NOT NULL,
    "kode" VARCHAR(50) NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "deskripsi" TEXT,
    "satuan" VARCHAR(50) NOT NULL,
    "arah" "ArahTes" NOT NULL DEFAULT 'NAIK',
    "butuhSubTes" BOOLEAN NOT NULL DEFAULT false,
    "mode" "ModeHitung",
    "parameterSchema" JSONB,
    "konfigurasi" JSONB,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" VARCHAR(36) NOT NULL,
    "updatedBy" VARCHAR(36) NOT NULL,
    "deletedBy" VARCHAR(36),

    CONSTRAINT "MJenisTes_pkey" PRIMARY KEY ("uidJenisTes")
);

-- CreateTable
CREATE TABLE "MSubTes" (
    "uidSubTes" VARCHAR(36) NOT NULL,
    "uidJenisTes" VARCHAR(36) NOT NULL,
    "kode" VARCHAR(50) NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "mode" "ModeHitung" NOT NULL,
    "parameterSchema" JSONB NOT NULL,
    "konfigurasi" JSONB,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" VARCHAR(36) NOT NULL,
    "updatedBy" VARCHAR(36) NOT NULL,
    "deletedBy" VARCHAR(36),

    CONSTRAINT "MSubTes_pkey" PRIMARY KEY ("uidSubTes")
);

-- CreateTable
CREATE TABLE "MStandarTesFisik" (
    "uidStandarTes" VARCHAR(36) NOT NULL,
    "uidJenisTes" VARCHAR(36) NOT NULL,
    "uidSubTes" VARCHAR(36),
    "jenisKelamin" "JenisKelamin" NOT NULL,
    "usiaMin" INTEGER NOT NULL,
    "usiaMax" INTEGER NOT NULL,
    "ambang" JSONB NOT NULL,
    "versi" VARCHAR(20) NOT NULL,
    "berlakuMulai" DATE NOT NULL,
    "berlakuSampai" DATE,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" VARCHAR(36) NOT NULL,
    "updatedBy" VARCHAR(36) NOT NULL,
    "deletedBy" VARCHAR(36),

    CONSTRAINT "MStandarTesFisik_pkey" PRIMARY KEY ("uidStandarTes")
);

-- CreateTable
CREATE TABLE "MPeriodeTes" (
    "uidPeriodeTes" VARCHAR(36) NOT NULL,
    "tahun" INTEGER NOT NULL,
    "periode" INTEGER NOT NULL,
    "jenisKelamin" "JenisKelamin" NOT NULL,
    "tanggalPelaksanaan" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" VARCHAR(36) NOT NULL,
    "updatedBy" VARCHAR(36) NOT NULL,
    "deletedBy" VARCHAR(36),

    CONSTRAINT "MPeriodeTes_pkey" PRIMARY KEY ("uidPeriodeTes")
);

-- CreateTable
CREATE TABLE "THasilTesFisik" (
    "uidHasilTes" VARCHAR(36) NOT NULL,
    "uidPeriodeTes" VARCHAR(36) NOT NULL,
    "uidAtlet" VARCHAR(36) NOT NULL,
    "uidJenisTes" VARCHAR(36) NOT NULL,
    "uidSubTes" VARCHAR(36),
    "subTesKey" VARCHAR(50) NOT NULL DEFAULT '',
    "uidStandarTes" VARCHAR(36) NOT NULL,
    "usia" INTEGER NOT NULL,
    "parameter" JSONB NOT NULL,
    "nilai" DOUBLE PRECISION NOT NULL,
    "kategori" VARCHAR(50) NOT NULL,
    "skor" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" VARCHAR(36) NOT NULL,
    "updatedBy" VARCHAR(36) NOT NULL,
    "deletedBy" VARCHAR(36),

    CONSTRAINT "THasilTesFisik_pkey" PRIMARY KEY ("uidHasilTes")
);

-- CreateIndex
CREATE UNIQUE INDEX "MJenisTes_kode_key" ON "MJenisTes"("kode");

-- CreateIndex
CREATE INDEX "MJenisTes_urutan_idx" ON "MJenisTes"("urutan");

-- CreateIndex
CREATE INDEX "MJenisTes_aktif_idx" ON "MJenisTes"("aktif");

-- CreateIndex
CREATE INDEX "MSubTes_uidJenisTes_urutan_idx" ON "MSubTes"("uidJenisTes", "urutan");

-- CreateIndex
CREATE INDEX "MSubTes_aktif_idx" ON "MSubTes"("aktif");

-- CreateIndex
CREATE UNIQUE INDEX "MSubTes_uidJenisTes_kode_key" ON "MSubTes"("uidJenisTes", "kode");

-- CreateIndex
CREATE INDEX "MStandarTesFisik_uidJenisTes_uidSubTes_jenisKelamin_usiaMin_idx" ON "MStandarTesFisik"("uidJenisTes", "uidSubTes", "jenisKelamin", "usiaMin", "usiaMax");

-- CreateIndex
CREATE INDEX "MStandarTesFisik_berlakuMulai_berlakuSampai_idx" ON "MStandarTesFisik"("berlakuMulai", "berlakuSampai");

-- CreateIndex
CREATE INDEX "MStandarTesFisik_aktif_idx" ON "MStandarTesFisik"("aktif");

-- CreateIndex
CREATE INDEX "MPeriodeTes_tahun_periode_idx" ON "MPeriodeTes"("tahun", "periode");

-- CreateIndex
CREATE INDEX "MPeriodeTes_tanggalPelaksanaan_idx" ON "MPeriodeTes"("tanggalPelaksanaan");

-- CreateIndex
CREATE UNIQUE INDEX "MPeriodeTes_tahun_periode_jenisKelamin_key" ON "MPeriodeTes"("tahun", "periode", "jenisKelamin");

-- CreateIndex
CREATE INDEX "THasilTesFisik_uidPeriodeTes_idx" ON "THasilTesFisik"("uidPeriodeTes");

-- CreateIndex
CREATE INDEX "THasilTesFisik_uidAtlet_idx" ON "THasilTesFisik"("uidAtlet");

-- CreateIndex
CREATE INDEX "THasilTesFisik_uidJenisTes_idx" ON "THasilTesFisik"("uidJenisTes");

-- CreateIndex
CREATE INDEX "THasilTesFisik_uidSubTes_idx" ON "THasilTesFisik"("uidSubTes");

-- CreateIndex
CREATE UNIQUE INDEX "THasilTesFisik_uidPeriodeTes_uidAtlet_uidJenisTes_subTesKey_key" ON "THasilTesFisik"("uidPeriodeTes", "uidAtlet", "uidJenisTes", "subTesKey");

-- AddForeignKey
ALTER TABLE "MSubTes" ADD CONSTRAINT "MSubTes_uidJenisTes_fkey" FOREIGN KEY ("uidJenisTes") REFERENCES "MJenisTes"("uidJenisTes") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MStandarTesFisik" ADD CONSTRAINT "MStandarTesFisik_uidJenisTes_fkey" FOREIGN KEY ("uidJenisTes") REFERENCES "MJenisTes"("uidJenisTes") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MStandarTesFisik" ADD CONSTRAINT "MStandarTesFisik_uidSubTes_fkey" FOREIGN KEY ("uidSubTes") REFERENCES "MSubTes"("uidSubTes") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "THasilTesFisik" ADD CONSTRAINT "THasilTesFisik_uidPeriodeTes_fkey" FOREIGN KEY ("uidPeriodeTes") REFERENCES "MPeriodeTes"("uidPeriodeTes") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "THasilTesFisik" ADD CONSTRAINT "THasilTesFisik_uidAtlet_fkey" FOREIGN KEY ("uidAtlet") REFERENCES "MAtlet"("uidAtlet") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "THasilTesFisik" ADD CONSTRAINT "THasilTesFisik_uidJenisTes_fkey" FOREIGN KEY ("uidJenisTes") REFERENCES "MJenisTes"("uidJenisTes") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "THasilTesFisik" ADD CONSTRAINT "THasilTesFisik_uidSubTes_fkey" FOREIGN KEY ("uidSubTes") REFERENCES "MSubTes"("uidSubTes") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "THasilTesFisik" ADD CONSTRAINT "THasilTesFisik_uidStandarTes_fkey" FOREIGN KEY ("uidStandarTes") REFERENCES "MStandarTesFisik"("uidStandarTes") ON DELETE RESTRICT ON UPDATE CASCADE;
