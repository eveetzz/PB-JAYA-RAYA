export const KATEGORI_RANKING = ["ASIA", "NASIONAL", "INTERNASIONAL"];

export const SEKTOR_RANKING = [
  "TUNGGAL_PUTRA",
  "TUNGGAL_PUTRI",
  "GANDA_PUTRA",
  "GANDA_PUTRI",
  "GANDA_CAMPURAN",
];

export const SEKTOR_GANDA = [
  "GANDA_PUTRA",
  "GANDA_PUTRI",
  "GANDA_CAMPURAN",
];

export const KELOMPOK_USIA_RANKING = ["U13", "U15", "U17", "U19", "DEWASA"];

// Jenis kelamin atlet dan pasangan yang diharapkan untuk setiap sektor.
// Ganda campuran tidak memakai aturan ini karena pasangan harus lawan jenis.
export const SEKTOR_JENIS_KELAMIN = {
  TUNGGAL_PUTRA: "L",
  GANDA_PUTRA: "L",
  TUNGGAL_PUTRI: "P",
  GANDA_PUTRI: "P",
};

export const isSektorGanda = (sektor) => SEKTOR_GANDA.includes(sektor);

export const formatTanggal = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
};

// Rank lebih kecil berarti posisi lebih baik. Sama dengan helper frontend.
export const getRankTrend = (rank, previousRank) => {
  if (
    rank === null ||
    rank === undefined ||
    previousRank === null ||
    previousRank === undefined
  ) {
    return null;
  }
  const delta = Number(previousRank) - Number(rank);
  if (!Number.isFinite(delta) || delta === 0) {
    return { label: "Stabil", arrow: "—", baik: null };
  }
  return delta > 0
    ? { label: "Naik", arrow: "↑", baik: true }
    : { label: "Turun", arrow: "↓", baik: false };
};
