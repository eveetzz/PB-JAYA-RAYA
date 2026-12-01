import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Dumbbell,
  Loader2,
  Minus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import SearchInput from '../../../components/common/SearchInput';
import { physicalTestApi } from '../api/physical-test.api';
import {
  CHART_COLOR,
  CHART_FILL_COLOR,
  GENDER_LABEL,
  KATEGORI_STYLE,
  formatNilai,
  formatTanggal,
  getTrend,
} from '../constants';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
);

const metricKeyOf = (row) => {
  const kode = row.jenisTes?.kode || row.uidJenisTes || '';
  const subKode = row.subTes?.kode;
  return subKode ? `${kode}:${subKode}` : kode;
};

const periodeLabel = (periode) =>
  `P${periode?.periode ?? '-'}/${String(periode?.tahun ?? '-').slice(-2)}`;

const trentClass = (baik) => {
  if (baik === null || baik === undefined) {
    return 'border-line bg-white text-muted';
  }
  return baik
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : 'border-red-200 bg-red-50 text-red-700';
};

export default function PhysicalTestHistoryPanel({ athleteId }) {
  const [results, setResults] = useState([]);
  const [antropometri, setAntropometri] = useState([]);
  const [selectedPeriodUid, setSelectedPeriodUid] = useState(null);
  const [activeMetric, setActiveMetric] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const [resultRes, antropometriRes] = await Promise.all([
          physicalTestApi.fetchAthleteResults(athleteId),
          physicalTestApi.fetchAthleteAnthropometry(athleteId),
        ]);
        if (!cancelled) {
          setResults(resultRes.data.data.data || []);
          setAntropometri(antropometriRes.data.data.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || 'Gagal memuat riwayat tes fisik.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [athleteId]);

  const periods = useMemo(() => {
    const map = new Map();
    for (const row of results) {
      const uid = row.uidPeriodeTes;
      if (!map.has(uid)) {
        map.set(uid, { uid, periode: row.periode, rows: [] });
      }
      map.get(uid).rows.push(row);
    }
    for (const row of antropometri) {
      const uid = row.uidPeriodeTes;
      if (!map.has(uid)) {
        map.set(uid, { uid, periode: row.periode, rows: [] });
      }
    }
    return [...map.values()].sort((a, b) =>
      String(b.periode?.tanggalPelaksanaan || '').localeCompare(
        String(a.periode?.tanggalPelaksanaan || ''),
      ),
    );
  }, [results, antropometri]);

  const metrics = useMemo(() => {
    const map = new Map();
    for (const row of results) {
      const key = metricKeyOf(row);
      if (!map.has(key)) {
        map.set(key, {
          key,
          label: row.subTes?.nama
            ? `${row.jenisTes?.nama || 'Tes'} • ${row.subTes.nama}`
            : row.jenisTes?.nama || 'Tes',
          satuan: row.jenisTes?.satuan || '',
          arah: row.jenisTes?.arah || 'NAIK',
        });
      }
    }
    map.set('TINGGI_BADAN', {
      key: 'TINGGI_BADAN',
      label: 'Tinggi Badan',
      satuan: 'cm',
      arah: 'NETRAL',
    });
    map.set('BERAT_BADAN', {
      key: 'BERAT_BADAN',
      label: 'Berat Badan',
      satuan: 'kg',
      arah: 'NETRAL',
    });
    return map;
  }, [results]);

  useEffect(() => {
    (async () => {
      const daftar = [...metrics.values()];
      if (daftar.length === 0) {
        setActiveMetric('');
        return;
      }
      const utama =
        daftar.find((item) => item.key === 'VO2MAX:BEEP')?.key || daftar[0].key;
      setActiveMetric((prev) =>
        daftar.some((item) => item.key === prev) ? prev : utama,
      );
    })();
  }, [metrics]);

  const selectedPeriod = periods.find(
    (item) => item.uid === selectedPeriodUid,
  );

  const filteredPeriods = periods.filter((item) => {
    const teks = [
      `Periode ${item.periode?.periode ?? ''}`,
      item.periode?.tahun ?? '',
      GENDER_LABEL[item.periode?.jenisKelamin] || '',
      formatTanggal(item.periode?.tanggalPelaksanaan),
    ]
      .join(' ')
      .toLowerCase();
    return teks.includes(search.trim().toLowerCase());
  });

  const metricInfo = metrics.get(activeMetric) || null;

  const series = useMemo(() => {
    if (!activeMetric) return [];
    return [...periods].reverse().map((item) => {
      let row = item.rows.find((baris) => metricKeyOf(baris) === activeMetric);

      if (!row && (activeMetric === 'TINGGI_BADAN' || activeMetric === 'BERAT_BADAN')) {
        const data = antropometri.find(
          (baris) => baris.uidPeriodeTes === item.uid,
        );
        const nilaiAntropometri =
          activeMetric === 'TINGGI_BADAN'
            ? data?.tinggiBadan
            : data?.beratBadan;
        if (nilaiAntropometri !== null && nilaiAntropometri !== undefined) {
          row = { nilai: nilaiAntropometri, kategori: null, skor: null, usia: null };
        }
      }

      return {
        periode: item.periode,
        uidPeriodeTes: item.uid,
        row,
        nilai: row && row.nilai !== null ? Number(row.nilai) : null,
      };
    });
  }, [periods, activeMetric, antropometri]);

  const currentEntry = series.find(
    (item) => item.uidPeriodeTes === selectedPeriodUid,
  );
  const currentRow = currentEntry?.row || null;

  let previousEntry = null;
  if (currentEntry) {
    const index = series.findIndex(
      (item) => item.uidPeriodeTes === currentEntry.uidPeriodeTes,
    );
    for (let i = index - 1; i >= 0; i -= 1) {
      if (series[i].nilai !== null) {
        previousEntry = series[i];
        break;
      }
    }
  }

  const tren = getTrend(
    currentEntry?.nilai,
    previousEntry?.nilai,
    metricInfo?.arah,
  );

  const riwayat = useMemo(
    () => series.filter((item) => item.row).reverse(),
    [series],
  );

  const chartData = {
    labels: series.map((item) => periodeLabel(item.periode)),
    datasets: [
      {
        data: series.map((item) => item.nilai),
        borderColor: CHART_COLOR,
        backgroundColor: CHART_FILL_COLOR,
        borderWidth: 3,
        tension: 0.4,
        fill: true,
        spanGaps: false,
        pointBackgroundColor: CHART_COLOR,
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 5,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: 'index' },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => {
            const entry = series[context.dataIndex];
            if (!entry?.row) return 'Belum ada hasil';
            return formatNilai(entry.row.nilai, metricInfo?.satuan);
          },
        },
      },
    },
    scales: {
      y: { grid: { color: '#F1F5F9' } },
      x: { grid: { display: false } },
    },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-muted">
        <Loader2 className="w-5 h-5 animate-spin" />
        Memuat riwayat tes fisik...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (periods.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-white px-6 py-12 text-center text-sm text-muted">
        Belum ada hasil tes fisik untuk atlet ini.
      </div>
    );
  }

  if (selectedPeriod) {
    return (
      <section className="flex flex-col gap-4">
        <button
          type="button"
          onClick={() => setSelectedPeriodUid(null)}
          aria-label="Kembali ke daftar periode"
          className="flex items-center gap-1 self-start text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Kembali</span>
        </button>

        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-ink">
                Periode {selectedPeriod.periode?.periode ?? '-'} •{' '}
                {selectedPeriod.periode?.tahun ?? '-'}
              </h3>
              <p className="mt-0.5 text-sm text-muted">
                {GENDER_LABEL[selectedPeriod.periode?.jenisKelamin] || '-'} •{' '}
                {formatTanggal(selectedPeriod.periode?.tanggalPelaksanaan)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[...metrics.values()].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveMetric(item.key)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                activeMetric === item.key
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-ink hover:border-brand/40 hover:bg-brand/5'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {!currentRow ? (
          <div className="rounded-xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm text-muted">
            {metricInfo?.label || 'Metrik ini'} belum tercatat pada periode ini.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-5">
              <div>
                <p className="text-xs text-muted">
                  {metricInfo?.label} ({metricInfo?.satuan})
                </p>
                <p className="mt-1 text-2xl font-extrabold text-ink">
                  {formatNilai(currentRow.nilai, metricInfo?.satuan)}
                </p>
                {currentRow.usia !== null && currentRow.usia !== undefined && (
                  <p className="mt-1 text-xs text-muted">
                    Skor {currentRow.skor ?? '-'} • Usia {currentRow.usia} tahun
                  </p>
                )}
              </div>
              {currentRow.kategori && (
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${
                    KATEGORI_STYLE[currentRow.kategori] ||
                    'border-line bg-white text-ink'
                  }`}
                >
                  {currentRow.kategori}
                </span>
              )}
            </div>

            <div className="rounded-2xl border border-line bg-white p-5">
              <div className="h-60 w-full">
                <Line data={chartData} options={chartOptions} />
              </div>
              <div
                className={`mt-3 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${trentClass(tren?.baik)}`}
              >
                {tren?.baik === true ? (
                  <TrendingUp className="h-4 w-4 shrink-0" />
                ) : tren?.baik === false ? (
                  <TrendingDown className="h-4 w-4 shrink-0" />
                ) : (
                  <Minus className="h-4 w-4 shrink-0" />
                )}
                <span>
                  {tren
                    ? `${tren.label} ${Math.abs(tren.delta).toFixed(2)} dari periode sebelumnya`
                    : 'Belum ada data sebelumnya'}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-ink">
                  Riwayat Tes Sebelumnya
                </h3>
                <span className="text-xs font-bold text-muted">
                  {riwayat.length} ENTRI
                </span>
              </div>
              <div className="overflow-hidden rounded-2xl border border-line bg-white">
                {riwayat.map((entry, index) => {
                  const row = entry.row;
                  const entryTren = getTrend(
                    entry.nilai,
                    riwayat[index + 1]?.nilai,
                    metricInfo?.arah,
                  );
                  return (
                    <div
                      key={entry.uidPeriodeTes}
                      className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${
                        index === riwayat.length - 1
                          ? ''
                          : 'border-b border-line'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-ink">
                          Periode {entry.periode?.periode ?? '-'} •{' '}
                          {entry.periode?.tahun ?? '-'}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          Nilai:{' '}
                          <strong className="text-ink">
                            {formatNilai(row.nilai, metricInfo?.satuan)}
                          </strong>
                          {row.kategori && (
                            <>
                              {' '}•{' '}
                              <span className="font-semibold text-emerald-700">
                                {row.kategori}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${trentClass(entryTren?.baik)}`}
                      >
                        {entryTren
                          ? `${entryTren.arrow} ${entryTren.label}`
                          : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-bold text-ink">Riwayat Tes Fisik</h2>
        <p className="mt-1 text-sm text-muted">
          Pilih periode untuk melihat perkembangan hasil tes atlet.
        </p>
      </div>

      <div className="max-w-md">
        <SearchInput
          placeholder="Cari periode tes..."
          value={search}
          onChange={setSearch}
        />
      </div>

      {filteredPeriods.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-white px-6 py-12 text-center text-sm text-muted">
          Tidak ada periode yang cocok dengan pencarian.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredPeriods.map((item) => (
            <button
              key={item.uid}
              type="button"
              onClick={() => setSelectedPeriodUid(item.uid)}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <div className="absolute inset-y-0 left-0 w-1 bg-brand transition-all duration-200 group-hover:w-1.5" />
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                  <Dumbbell className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-ink">
                    Periode {item.periode?.periode ?? '-'} •{' '}
                    {item.periode?.tahun ?? '-'}
                  </h3>
                  <p className="mt-0.5 text-sm text-muted">
                    {GENDER_LABEL[item.periode?.jenisKelamin] || '-'} •{' '}
                    {formatTanggal(item.periode?.tanggalPelaksanaan)}
                  </p>
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-surface/70 px-3.5 py-2.5 text-xs text-muted">
                {item.rows.length} hasil tercatat
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
