export const KATEGORI_RANKING = [
  { value: 'ASIA', label: 'ASIA' },
  { value: 'NASIONAL', label: 'NASIONAL' },
  { value: 'INTERNASIONAL', label: 'INTERNASIONAL' },
];

export const SEKTOR_RANKING = [
  {
    value: 'TUNGGAL_PUTRA',
    label: 'Tunggal Putra',
    subtitle: 'Tunggal • Putra',
    ganda: false,
    imageClass: 'bg-gradient-to-br from-red-100 via-white to-red-50',
  },
  {
    value: 'TUNGGAL_PUTRI',
    label: 'Tunggal Putri',
    subtitle: 'Tunggal • Putri',
    ganda: false,
    imageClass: 'bg-gradient-to-br from-rose-100 via-white to-red-50',
  },
  {
    value: 'GANDA_PUTRA',
    label: 'Ganda Putra',
    subtitle: 'Ganda • Putra',
    ganda: true,
    imageClass: 'bg-gradient-to-br from-slate-100 via-white to-red-50',
  },
  {
    value: 'GANDA_PUTRI',
    label: 'Ganda Putri',
    subtitle: 'Ganda • Putri',
    ganda: true,
    imageClass: 'bg-gradient-to-br from-orange-100 via-white to-red-50',
  },
  {
    value: 'GANDA_CAMPURAN',
    label: 'Ganda Campuran',
    subtitle: 'Ganda • Campuran',
    ganda: true,
    imageClass: 'bg-gradient-to-br from-amber-100 via-white to-red-50',
  },
];

export const KELOMPOK_USIA_RANKING = [
  { value: 'U13', label: 'U-13' },
  { value: 'U15', label: 'U-15' },
  { value: 'U17', label: 'U-17' },
  { value: 'U19', label: 'U-19' },
  { value: 'DEWASA', label: 'Dewasa' },
];

export const CHART_COLOR = '#DC142C';

export const isSektorGanda = (sektor) =>
  String(sektor || '').startsWith('GANDA_');

export const labelSektor = (sektor) =>
  SEKTOR_RANKING.find((item) => item.value === sektor)?.label || sektor || '-';

export const labelKategori = (kategori) =>
  KATEGORI_RANKING.find((item) => item.value === kategori)?.label || kategori || '-';

export const labelUsia = (usia) =>
  KELOMPOK_USIA_RANKING.find((item) => item.value === usia)?.label || usia || '-';

export const formatTanggal = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const todayIso = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

// Rank lebih kecil berarti posisi lebih baik, kebalikan dari nilai tes fisik.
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
    return { label: 'Stabil', arrow: '—', baik: null };
  }
  return delta > 0
    ? { label: 'Naik', arrow: '↑', baik: true }
    : { label: 'Turun', arrow: '↓', baik: false };
};

export const TREND_STYLE = {
  Naik: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Turun: 'border-red-200 bg-red-50 text-red-700',
  Stabil: 'border-line bg-gray-50 text-muted',
};
