-- Rename master turnamen: MPertandingan -> MTurnamen
ALTER TABLE `MPertandingan` RENAME TO `MTurnamen`;

ALTER TABLE `MTurnamen`
  RENAME COLUMN `uidPertandingan` TO `uidTurnamen`,
  RENAME COLUMN `namaPertandingan` TO `namaTurnamen`,
  RENAME COLUMN `levelPertandingan` TO `levelTurnamen`,
  RENAME COLUMN `lokasiPertandingan` TO `lokasiTurnamen`;

ALTER TABLE `MTurnamen`
  RENAME INDEX `MPertandingan_tanggalMulai_idx` TO `MTurnamen_tanggalMulai_idx`,
  RENAME INDEX `MPertandingan_tanggalBerakhir_idx` TO `MTurnamen_tanggalBerakhir_idx`,
  RENAME INDEX `MPertandingan_levelPertandingan_idx` TO `MTurnamen_levelTurnamen_idx`;

-- THistoriPertandingan
ALTER TABLE `THistoriPertandingan` DROP FOREIGN KEY `THistoriPertandingan_uidPertandingan_fkey`;

ALTER TABLE `THistoriPertandingan`
  RENAME COLUMN `uidPertandingan` TO `uidTurnamen`;

ALTER TABLE `THistoriPertandingan`
  RENAME INDEX `THistoriPertandingan_uidPertandingan_idx` TO `THistoriPertandingan_uidTurnamen_idx`,
  RENAME INDEX `THistoriPertandingan_uidPertandingan_uidAtlet_sektor_key` TO `THistoriPertandingan_uidTurnamen_uidAtlet_sektor_key`;

ALTER TABLE `THistoriPertandingan`
  ADD CONSTRAINT `THistoriPertandingan_uidTurnamen_fkey`
  FOREIGN KEY (`uidTurnamen`) REFERENCES `MTurnamen`(`uidTurnamen`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- RPetugasLaporan
ALTER TABLE `RPetugasLaporan` DROP FOREIGN KEY `RPetugasLaporan_uidPertandingan_fkey`;

ALTER TABLE `RPetugasLaporan`
  RENAME COLUMN `uidPertandingan` TO `uidTurnamen`;

ALTER TABLE `RPetugasLaporan`
  RENAME INDEX `RPetugasLaporan_uidPertandingan_urutan_idx` TO `RPetugasLaporan_uidTurnamen_urutan_idx`;

ALTER TABLE `RPetugasLaporan`
  ADD CONSTRAINT `RPetugasLaporan_uidTurnamen_fkey`
  FOREIGN KEY (`uidTurnamen`) REFERENCES `MTurnamen`(`uidTurnamen`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- TLaporanKegiatan
ALTER TABLE `TLaporanKegiatan` DROP FOREIGN KEY `TLaporanKegiatan_uidPertandingan_fkey`;

ALTER TABLE `TLaporanKegiatan`
  RENAME COLUMN `uidPertandingan` TO `uidTurnamen`;

ALTER TABLE `TLaporanKegiatan`
  RENAME INDEX `TLaporanKegiatan_uidPertandingan_idx` TO `TLaporanKegiatan_uidTurnamen_idx`,
  RENAME INDEX `TLaporanKegiatan_uidPertandingan_key` TO `TLaporanKegiatan_uidTurnamen_key`;

ALTER TABLE `TLaporanKegiatan`
  ADD CONSTRAINT `TLaporanKegiatan_uidTurnamen_fkey`
  FOREIGN KEY (`uidTurnamen`) REFERENCES `MTurnamen`(`uidTurnamen`)
  ON DELETE RESTRICT ON UPDATE CASCADE;
