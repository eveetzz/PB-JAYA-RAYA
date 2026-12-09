-- Skor boleh kosong saat pertandingan berakhir walkover.
ALTER TABLE "TBabakPertandingan" ALTER COLUMN "skorSet1Kita" DROP NOT NULL;
ALTER TABLE "TBabakPertandingan" ALTER COLUMN "skorSet1Lawan" DROP NOT NULL;
ALTER TABLE "TBabakPertandingan" ALTER COLUMN "skorSet2Kita" DROP NOT NULL;
ALTER TABLE "TBabakPertandingan" ALTER COLUMN "skorSet2Lawan" DROP NOT NULL;
