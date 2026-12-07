-- CreateTable
CREATE TABLE `MUser` (
    `uidUser` VARCHAR(36) NOT NULL,
    `email` VARCHAR(100) NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `role` ENUM('Admin', 'Manajemen', 'Atlet', 'Pelatih', 'Official') NOT NULL,
    `statusAkun` ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
    `mustChangePassword` BOOLEAN NOT NULL DEFAULT true,
    `passwordChangedAt` DATETIME(3) NULL,
    `uidAtlet` VARCHAR(36) NULL,
    `uidPelatih` VARCHAR(36) NULL,
    `uidOfficial` VARCHAR(36) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    UNIQUE INDEX `MUser_uidAtlet_key`(`uidAtlet`),
    UNIQUE INDEX `MUser_uidPelatih_key`(`uidPelatih`),
    UNIQUE INDEX `MUser_uidOfficial_key`(`uidOfficial`),
    PRIMARY KEY (`uidUser`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MAtlet` (
    `uidAtlet` VARCHAR(36) NOT NULL,
    `nik` VARCHAR(20) NOT NULL,
    `idPbsi` VARCHAR(20) NOT NULL,
    `namaLengkap` VARCHAR(100) NOT NULL,
    `namaIbu` VARCHAR(100) NOT NULL,
    `tempatLahir` VARCHAR(100) NOT NULL,
    `tanggalLahir` DATE NOT NULL,
    `alamat` TEXT NOT NULL,
    `jenisKelamin` ENUM('L', 'P') NOT NULL,
    `peganganRaket` ENUM('Kanan', 'Kiri') NOT NULL,
    `provinsi` VARCHAR(100) NOT NULL,
    `statusAtlet` ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
    `klubSaatIni` VARCHAR(100) NOT NULL,
    `asalKlubSebelumnya` VARCHAR(100) NULL,
    `gabungSatelitPada` INTEGER NULL,
    `gabungJayaRayaPada` INTEGER NULL,
    `foto` VARCHAR(255) NULL,
    `fileSttbSd` VARCHAR(255) NULL,
    `fileKk` VARCHAR(255) NULL,
    `fileNisnOnline` VARCHAR(255) NULL,
    `fileAkteKelahiran` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    PRIMARY KEY (`uidAtlet`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MPelatih` (
    `uidPelatih` VARCHAR(36) NOT NULL,
    `nik` VARCHAR(20) NOT NULL,
    `namaLengkap` VARCHAR(100) NOT NULL,
    `jenisKelamin` ENUM('L', 'P') NOT NULL,
    `tanggalLahir` DATE NOT NULL,
    `tahunBergabung` INTEGER NOT NULL,
    `kewarganegaraan` VARCHAR(50) NOT NULL DEFAULT 'Indonesia',
    `pernahMelatihSebelumnya` BOOLEAN NOT NULL DEFAULT false,
    `klubNegaraSebelumnya` VARCHAR(100) NULL,
    `statusPelatih` ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
    `foto` VARCHAR(255) NULL,
    `fileSertifikasiKota` VARCHAR(255) NULL,
    `fileSertifikasiProvinsi` VARCHAR(255) NULL,
    `fileSertifikasiNasional` VARCHAR(255) NULL,
    `fileSertifikasiBwf1` VARCHAR(255) NULL,
    `fileSertifikasiBwf2` VARCHAR(255) NULL,
    `fileSertifikasiSarjanaOlahraga` VARCHAR(255) NULL,
    `fileSertifikasiMasterOlahraga` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    PRIMARY KEY (`uidPelatih`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MOfficial` (
    `uidOfficial` VARCHAR(36) NOT NULL,
    `nik` VARCHAR(20) NOT NULL,
    `namaLengkap` VARCHAR(100) NOT NULL,
    `nomorTelp` VARCHAR(20) NOT NULL,
    `tempatLahir` VARCHAR(100) NOT NULL,
    `tanggalLahir` DATE NOT NULL,
    `jenisKelamin` ENUM('L', 'P') NOT NULL,
    `statusOfficial` ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
    `foto` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    PRIMARY KEY (`uidOfficial`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MSektor` (
    `uidSektor` VARCHAR(36) NOT NULL,
    `namaSektor` VARCHAR(50) NOT NULL,
    `kategori` ENUM('Fisik', 'Teknik') NOT NULL DEFAULT 'Teknik',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    PRIMARY KEY (`uidSektor`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RPelatihJenis` (
    `uidJenis` VARCHAR(36) NOT NULL,
    `uidPelatih` VARCHAR(36) NOT NULL,
    `jenisPelatih` ENUM('pelatih_teknik', 'pelatih_fisik') NOT NULL,
    `startDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `endDate` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    PRIMARY KEY (`uidJenis`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RPelatihSektor` (
    `uidRelasi` VARCHAR(36) NOT NULL,
    `uidPelatih` VARCHAR(36) NOT NULL,
    `uidSektor` VARCHAR(36) NOT NULL,
    `startDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `endDate` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    PRIMARY KEY (`uidRelasi`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MPertandingan` (
    `uidPertandingan` VARCHAR(191) NOT NULL,
    `namaPertandingan` VARCHAR(191) NOT NULL,
    `tanggalMulai` DATE NOT NULL,
    `tanggalBerakhir` DATE NOT NULL,
    `levelPertandingan` ENUM('Nasional', 'Internasional') NOT NULL,
    `lokasiPertandingan` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(191) NOT NULL,
    `updatedBy` VARCHAR(191) NOT NULL,
    `deletedBy` VARCHAR(191) NULL,

    INDEX `MPertandingan_tanggalMulai_idx`(`tanggalMulai`),
    INDEX `MPertandingan_tanggalBerakhir_idx`(`tanggalBerakhir`),
    INDEX `MPertandingan_levelPertandingan_idx`(`levelPertandingan`),
    PRIMARY KEY (`uidPertandingan`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `THistoriPertandingan` (
    `uidHistori` VARCHAR(191) NOT NULL,
    `uidAtlet` VARCHAR(191) NOT NULL,
    `uidPartnerAtlet` VARCHAR(191) NULL,
    `uidPertandingan` VARCHAR(191) NOT NULL,
    `sektor` ENUM('GTC', 'GRC', 'GTI', 'GRI', 'GPI', 'GTA', 'GRA', 'GPA', 'TTI', 'TRI', 'TPI', 'TTA', 'TRA', 'TPA') NOT NULL,
    `kelompokUsia` ENUM('U13', 'U15', 'U17', 'U19', 'Dewasa') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(191) NOT NULL,
    `updatedBy` VARCHAR(191) NOT NULL,
    `deletedBy` VARCHAR(191) NULL,

    INDEX `THistoriPertandingan_uidAtlet_idx`(`uidAtlet`),
    INDEX `THistoriPertandingan_uidPartnerAtlet_idx`(`uidPartnerAtlet`),
    INDEX `THistoriPertandingan_uidPertandingan_idx`(`uidPertandingan`),
    INDEX `THistoriPertandingan_sektor_idx`(`sektor`),
    INDEX `THistoriPertandingan_kelompokUsia_idx`(`kelompokUsia`),
    UNIQUE INDEX `THistoriPertandingan_uidPertandingan_uidAtlet_sektor_key`(`uidPertandingan`, `uidAtlet`, `sektor`),
    PRIMARY KEY (`uidHistori`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TBabakPertandingan` (
    `uidBabak` VARCHAR(191) NOT NULL,
    `uidHistori` VARCHAR(191) NOT NULL,
    `babak` ENUM('R512', 'R256', 'R128', 'R64', 'R32', 'R16', 'QF', 'SF', 'FINAL') NOT NULL,
    `tanggalBabak` DATE NULL,
    `namaLawan` VARCHAR(191) NOT NULL,
    `namaPasanganLawan` VARCHAR(191) NULL,
    `asalKlubLawan` VARCHAR(191) NULL,
    `skorSet1Kita` INTEGER NULL,
    `skorSet1Lawan` INTEGER NULL,
    `skorSet2Kita` INTEGER NULL,
    `skorSet2Lawan` INTEGER NULL,
    `skorSet3Kita` INTEGER NULL,
    `skorSet3Lawan` INTEGER NULL,
    `hasil` ENUM('Menang', 'Kalah', 'Walkover') NOT NULL,
    `catatan` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(191) NOT NULL,
    `updatedBy` VARCHAR(191) NOT NULL,
    `deletedBy` VARCHAR(191) NULL,

    INDEX `TBabakPertandingan_uidHistori_idx`(`uidHistori`),
    UNIQUE INDEX `TBabakPertandingan_uidHistori_babak_key`(`uidHistori`, `babak`),
    PRIMARY KEY (`uidBabak`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RPetugasLaporan` (
    `uidPetugasLaporan` VARCHAR(36) NOT NULL,
    `uidPertandingan` VARCHAR(36) NOT NULL,
    `uidPelatih` VARCHAR(36) NULL,
    `uidOfficial` VARCHAR(36) NULL,
    `nama` VARCHAR(100) NOT NULL,
    `jabatan` VARCHAR(50) NOT NULL,
    `urutan` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    INDEX `RPetugasLaporan_uidPertandingan_urutan_idx`(`uidPertandingan`, `urutan`),
    INDEX `RPetugasLaporan_uidPelatih_idx`(`uidPelatih`),
    INDEX `RPetugasLaporan_uidOfficial_idx`(`uidOfficial`),
    PRIMARY KEY (`uidPetugasLaporan`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TLaporanKegiatan` (
    `uidLaporanKegiatan` VARCHAR(36) NOT NULL,
    `uidPertandingan` VARCHAR(36) NOT NULL,
    `kesimpulan` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,

    UNIQUE INDEX `TLaporanKegiatan_uidPertandingan_key`(`uidPertandingan`),
    INDEX `TLaporanKegiatan_uidPertandingan_idx`(`uidPertandingan`),
    PRIMARY KEY (`uidLaporanKegiatan`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MJenisTes` (
    `uidJenisTes` VARCHAR(36) NOT NULL,
    `kode` VARCHAR(50) NOT NULL,
    `nama` VARCHAR(100) NOT NULL,
    `deskripsi` TEXT NULL,
    `satuan` VARCHAR(50) NOT NULL,
    `arah` ENUM('NAIK', 'TURUN') NOT NULL DEFAULT 'NAIK',
    `butuhSubTes` BOOLEAN NOT NULL DEFAULT false,
    `mode` ENUM('THRESHOLD', 'LOOKUP', 'FORMULA') NULL,
    `parameterSchema` JSON NULL,
    `konfigurasi` JSON NULL,
    `urutan` INTEGER NOT NULL DEFAULT 0,
    `aktif` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    UNIQUE INDEX `MJenisTes_kode_key`(`kode`),
    INDEX `MJenisTes_urutan_idx`(`urutan`),
    INDEX `MJenisTes_aktif_idx`(`aktif`),
    PRIMARY KEY (`uidJenisTes`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MSubTes` (
    `uidSubTes` VARCHAR(36) NOT NULL,
    `uidJenisTes` VARCHAR(36) NOT NULL,
    `kode` VARCHAR(50) NOT NULL,
    `nama` VARCHAR(100) NOT NULL,
    `mode` ENUM('THRESHOLD', 'LOOKUP', 'FORMULA') NOT NULL,
    `parameterSchema` JSON NOT NULL,
    `konfigurasi` JSON NULL,
    `urutan` INTEGER NOT NULL DEFAULT 0,
    `aktif` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    INDEX `MSubTes_uidJenisTes_urutan_idx`(`uidJenisTes`, `urutan`),
    INDEX `MSubTes_aktif_idx`(`aktif`),
    UNIQUE INDEX `MSubTes_uidJenisTes_kode_key`(`uidJenisTes`, `kode`),
    PRIMARY KEY (`uidSubTes`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MStandarTesFisik` (
    `uidStandarTes` VARCHAR(36) NOT NULL,
    `uidJenisTes` VARCHAR(36) NOT NULL,
    `uidSubTes` VARCHAR(36) NULL,
    `jenisKelamin` ENUM('L', 'P') NOT NULL,
    `usiaMin` INTEGER NOT NULL,
    `usiaMax` INTEGER NOT NULL,
    `ambang` JSON NOT NULL,
    `versi` VARCHAR(20) NOT NULL,
    `berlakuMulai` DATE NOT NULL,
    `berlakuSampai` DATE NULL,
    `aktif` BOOLEAN NOT NULL DEFAULT true,
    `catatan` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    INDEX `MStandarTesFisik_uidJenisTes_uidSubTes_jenisKelamin_usiaMin__idx`(`uidJenisTes`, `uidSubTes`, `jenisKelamin`, `usiaMin`, `usiaMax`),
    INDEX `MStandarTesFisik_berlakuMulai_berlakuSampai_idx`(`berlakuMulai`, `berlakuSampai`),
    INDEX `MStandarTesFisik_aktif_idx`(`aktif`),
    PRIMARY KEY (`uidStandarTes`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MPeriodeTes` (
    `uidPeriodeTes` VARCHAR(36) NOT NULL,
    `tahun` INTEGER NOT NULL,
    `periode` INTEGER NOT NULL,
    `jenisKelamin` ENUM('L', 'P') NOT NULL,
    `tanggalPelaksanaan` DATE NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    INDEX `MPeriodeTes_tahun_periode_idx`(`tahun`, `periode`),
    INDEX `MPeriodeTes_tanggalPelaksanaan_idx`(`tanggalPelaksanaan`),
    UNIQUE INDEX `MPeriodeTes_tahun_periode_jenisKelamin_key`(`tahun`, `periode`, `jenisKelamin`),
    PRIMARY KEY (`uidPeriodeTes`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `THasilTesFisik` (
    `uidHasilTes` VARCHAR(36) NOT NULL,
    `uidPeriodeTes` VARCHAR(36) NOT NULL,
    `uidAtlet` VARCHAR(36) NOT NULL,
    `uidJenisTes` VARCHAR(36) NOT NULL,
    `uidSubTes` VARCHAR(36) NULL,
    `subTesKey` VARCHAR(50) NOT NULL DEFAULT '',
    `uidStandarTes` VARCHAR(36) NOT NULL,
    `usia` INTEGER NOT NULL,
    `parameter` JSON NOT NULL,
    `nilai` DOUBLE NOT NULL,
    `kategori` VARCHAR(50) NOT NULL,
    `skor` DOUBLE NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    INDEX `THasilTesFisik_uidPeriodeTes_idx`(`uidPeriodeTes`),
    INDEX `THasilTesFisik_uidAtlet_idx`(`uidAtlet`),
    INDEX `THasilTesFisik_uidJenisTes_idx`(`uidJenisTes`),
    INDEX `THasilTesFisik_uidSubTes_idx`(`uidSubTes`),
    UNIQUE INDEX `THasilTesFisik_uidPeriodeTes_uidAtlet_uidJenisTes_subTesKey_key`(`uidPeriodeTes`, `uidAtlet`, `uidJenisTes`, `subTesKey`),
    PRIMARY KEY (`uidHasilTes`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TAntropometriTesFisik` (
    `uidAntropometri` VARCHAR(36) NOT NULL,
    `uidPeriodeTes` VARCHAR(36) NOT NULL,
    `uidAtlet` VARCHAR(36) NOT NULL,
    `tinggiBadan` DOUBLE NULL,
    `beratBadan` DOUBLE NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    INDEX `TAntropometriTesFisik_uidPeriodeTes_idx`(`uidPeriodeTes`),
    INDEX `TAntropometriTesFisik_uidAtlet_idx`(`uidAtlet`),
    UNIQUE INDEX `TAntropometriTesFisik_uidPeriodeTes_uidAtlet_key`(`uidPeriodeTes`, `uidAtlet`),
    PRIMARY KEY (`uidAntropometri`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TRanking` (
    `uidRanking` VARCHAR(36) NOT NULL,
    `kategori` ENUM('ASIA', 'NASIONAL', 'INTERNASIONAL') NOT NULL,
    `kelompokUsia` ENUM('U13', 'U15', 'U17', 'U19', 'Dewasa') NOT NULL,
    `sektor` ENUM('TUNGGAL_PUTRA', 'TUNGGAL_PUTRI', 'GANDA_PUTRA', 'GANDA_PUTRI', 'GANDA_CAMPURAN') NOT NULL,
    `uidAtlet` VARCHAR(36) NOT NULL,
    `uidPasangan` VARCHAR(36) NULL,
    `tanggalUpdate` DATE NOT NULL,
    `rank` INTEGER NOT NULL,
    `skorTotal` DOUBLE NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(36) NOT NULL,
    `updatedBy` VARCHAR(36) NOT NULL,
    `deletedBy` VARCHAR(36) NULL,

    INDEX `TRanking_kategori_kelompokUsia_sektor_deletedAt_idx`(`kategori`, `kelompokUsia`, `sektor`, `deletedAt`),
    INDEX `TRanking_uidAtlet_deletedAt_idx`(`uidAtlet`, `deletedAt`),
    INDEX `TRanking_uidPasangan_deletedAt_idx`(`uidPasangan`, `deletedAt`),
    INDEX `TRanking_tanggalUpdate_idx`(`tanggalUpdate`),
    PRIMARY KEY (`uidRanking`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `MUser` ADD CONSTRAINT `MUser_uidAtlet_fkey` FOREIGN KEY (`uidAtlet`) REFERENCES `MAtlet`(`uidAtlet`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MUser` ADD CONSTRAINT `MUser_uidPelatih_fkey` FOREIGN KEY (`uidPelatih`) REFERENCES `MPelatih`(`uidPelatih`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MUser` ADD CONSTRAINT `MUser_uidOfficial_fkey` FOREIGN KEY (`uidOfficial`) REFERENCES `MOfficial`(`uidOfficial`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RPelatihJenis` ADD CONSTRAINT `RPelatihJenis_uidPelatih_fkey` FOREIGN KEY (`uidPelatih`) REFERENCES `MPelatih`(`uidPelatih`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RPelatihSektor` ADD CONSTRAINT `RPelatihSektor_uidPelatih_fkey` FOREIGN KEY (`uidPelatih`) REFERENCES `MPelatih`(`uidPelatih`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RPelatihSektor` ADD CONSTRAINT `RPelatihSektor_uidSektor_fkey` FOREIGN KEY (`uidSektor`) REFERENCES `MSektor`(`uidSektor`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `THistoriPertandingan` ADD CONSTRAINT `THistoriPertandingan_uidAtlet_fkey` FOREIGN KEY (`uidAtlet`) REFERENCES `MAtlet`(`uidAtlet`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `THistoriPertandingan` ADD CONSTRAINT `THistoriPertandingan_uidPartnerAtlet_fkey` FOREIGN KEY (`uidPartnerAtlet`) REFERENCES `MAtlet`(`uidAtlet`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `THistoriPertandingan` ADD CONSTRAINT `THistoriPertandingan_uidPertandingan_fkey` FOREIGN KEY (`uidPertandingan`) REFERENCES `MPertandingan`(`uidPertandingan`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TBabakPertandingan` ADD CONSTRAINT `TBabakPertandingan_uidHistori_fkey` FOREIGN KEY (`uidHistori`) REFERENCES `THistoriPertandingan`(`uidHistori`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RPetugasLaporan` ADD CONSTRAINT `RPetugasLaporan_uidPertandingan_fkey` FOREIGN KEY (`uidPertandingan`) REFERENCES `MPertandingan`(`uidPertandingan`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RPetugasLaporan` ADD CONSTRAINT `RPetugasLaporan_uidPelatih_fkey` FOREIGN KEY (`uidPelatih`) REFERENCES `MPelatih`(`uidPelatih`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RPetugasLaporan` ADD CONSTRAINT `RPetugasLaporan_uidOfficial_fkey` FOREIGN KEY (`uidOfficial`) REFERENCES `MOfficial`(`uidOfficial`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TLaporanKegiatan` ADD CONSTRAINT `TLaporanKegiatan_uidPertandingan_fkey` FOREIGN KEY (`uidPertandingan`) REFERENCES `MPertandingan`(`uidPertandingan`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MSubTes` ADD CONSTRAINT `MSubTes_uidJenisTes_fkey` FOREIGN KEY (`uidJenisTes`) REFERENCES `MJenisTes`(`uidJenisTes`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MStandarTesFisik` ADD CONSTRAINT `MStandarTesFisik_uidJenisTes_fkey` FOREIGN KEY (`uidJenisTes`) REFERENCES `MJenisTes`(`uidJenisTes`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MStandarTesFisik` ADD CONSTRAINT `MStandarTesFisik_uidSubTes_fkey` FOREIGN KEY (`uidSubTes`) REFERENCES `MSubTes`(`uidSubTes`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `THasilTesFisik` ADD CONSTRAINT `THasilTesFisik_uidPeriodeTes_fkey` FOREIGN KEY (`uidPeriodeTes`) REFERENCES `MPeriodeTes`(`uidPeriodeTes`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `THasilTesFisik` ADD CONSTRAINT `THasilTesFisik_uidAtlet_fkey` FOREIGN KEY (`uidAtlet`) REFERENCES `MAtlet`(`uidAtlet`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `THasilTesFisik` ADD CONSTRAINT `THasilTesFisik_uidJenisTes_fkey` FOREIGN KEY (`uidJenisTes`) REFERENCES `MJenisTes`(`uidJenisTes`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `THasilTesFisik` ADD CONSTRAINT `THasilTesFisik_uidSubTes_fkey` FOREIGN KEY (`uidSubTes`) REFERENCES `MSubTes`(`uidSubTes`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `THasilTesFisik` ADD CONSTRAINT `THasilTesFisik_uidStandarTes_fkey` FOREIGN KEY (`uidStandarTes`) REFERENCES `MStandarTesFisik`(`uidStandarTes`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TAntropometriTesFisik` ADD CONSTRAINT `TAntropometriTesFisik_uidPeriodeTes_fkey` FOREIGN KEY (`uidPeriodeTes`) REFERENCES `MPeriodeTes`(`uidPeriodeTes`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TAntropometriTesFisik` ADD CONSTRAINT `TAntropometriTesFisik_uidAtlet_fkey` FOREIGN KEY (`uidAtlet`) REFERENCES `MAtlet`(`uidAtlet`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TRanking` ADD CONSTRAINT `TRanking_uidAtlet_fkey` FOREIGN KEY (`uidAtlet`) REFERENCES `MAtlet`(`uidAtlet`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TRanking` ADD CONSTRAINT `TRanking_uidPasangan_fkey` FOREIGN KEY (`uidPasangan`) REFERENCES `MAtlet`(`uidAtlet`) ON DELETE SET NULL ON UPDATE CASCADE;
