export const GENDER_OPTIONS = [
  { value: 'L', label: 'Putra' },
  { value: 'P', label: 'Putri' },
];

export const GENDER_LABEL = {
  L: 'Putra',
  P: 'Putri',
};

export const PERIODE_OPTIONS = [1, 2, 3];

export const KATEGORI_ORDER = [
  'Poor',
  'Average',
  'Good',
  'Very Good',
  'Excellent',
];

export const KATEGORI_STYLE = {
  Poor: 'bg-red-50 text-red-700 border-red-200',
  Average: 'bg-orange-50 text-orange-700 border-orange-200',
  Good: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  'Very Good': 'bg-sky-50 text-sky-700 border-sky-200',
  Excellent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const OPERATOR_OPTIONS = ['>=', '>', '<=', '<', 'ELSE'];

export const ARAH_LABEL = {
  NAIK: 'Makin besar makin baik',
  TURUN: 'Makin kecil makin baik',
};

export const MODE_LABEL = {
  THRESHOLD: 'Ambang langsung',
  LOOKUP: 'Tabel konversi',
  FORMULA: 'Rumus',
};

export const CHART_COLOR = '#DC142C';
export const CHART_FILL_COLOR = 'rgba(220, 20, 44, 0.16)';

export const getTrend = (nilai, nilaiSebelumnya, arah = 'NAIK') => {
  if (
    nilai === null ||
    nilai === undefined ||
    nilaiSebelumnya === null ||
    nilaiSebelumnya === undefined
  ) {
    return null;
  }

  const delta = Number(nilai) - Number(nilaiSebelumnya);
  if (!Number.isFinite(delta) || Math.abs(delta) < 0.000001) {
    return { label: 'Stabil', arrow: '—', baik: null, delta: 0 };
  }

  const naik = delta > 0;
  return {
    label: naik ? 'Naik' : 'Turun',
    arrow: naik ? '↑' : '↓',
    baik: arah === 'NETRAL' ? null : arah === 'TURUN' ? !naik : naik,
    delta,
  };
};

export const TIPE_PARAMETER_LABEL = {
  number: 'Angka desimal',
  integer: 'Angka bulat',
  select: 'Pilihan',
  text: 'Teks',
};

export const formatTanggal = (value) => {
  if (!value) return '-';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export const formatNilai = (nilai, satuan) => {
  if (nilai === null || nilai === undefined) return '-';
  const angka = Number(nilai);
  const teks = Number.isInteger(angka) ? String(angka) : angka.toFixed(2);
  return satuan ? `${teks} ${satuan}` : teks;
};

export const todayInputValue = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60 * 1000)
    .toISOString()
    .slice(0, 10);
};

export const EMPTY_PARAMETER = {};

export const buildParameterDefaults = (schema = []) => {
  const values = {};
  for (const field of schema) {
    if (field.tipe === 'select') {
      values[field.key] = field.opsi?.[0]?.value || '';
    } else {
      values[field.key] = '';
    }
  }
  return values;
};
