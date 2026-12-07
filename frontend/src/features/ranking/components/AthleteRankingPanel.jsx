import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import {
  ArrowLeft,
  Loader2,
  Pencil,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import { ROLES } from '../../../constants/role';
import { useAuth } from '../../../context/AuthContext';
import { rankingApi } from '../api/ranking.api';
import {
  CHART_COLOR,
  TREND_STYLE,
  formatTanggal,
  getRankTrend,
  isSektorGanda,
  labelKategori,
  labelSektor,
  labelUsia,
} from '../constants';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
);

const EMPTY_FILTERS = { kategori: [], sektor: [], kelompokUsia: [] };
const EMPTY_GROUPS = [];

const cocokGroup = (group, filter) =>
  (!filter.kategori || group.kategori === filter.kategori) &&
  (!filter.sektor || group.sektor === filter.sektor) &&
  (!filter.usia || group.kelompokUsia === filter.usia);

const filterSelectClass =
  'h-10 w-full rounded-lg border border-brand/25 bg-surface/60 px-3 text-xs font-semibold text-ink transition focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15 sm:text-sm';

export default function AthleteRankingPanel({ athleteId }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage =
    user?.role === ROLES.ADMIN || user?.role === ROLES.MANAJEMEN;
  const [searchParams, setSearchParams] = useSearchParams();

  const kategori = searchParams.get('kategori') || '';
  const sektor = searchParams.get('sektor') || '';
  const usiaParam = searchParams.get('usia') || '';
  const kelompokUsia = usiaParam === 'Semua' ? '' : usiaParam;
  const activeGroup =
    kategori && sektor && kelompokUsia
      ? { kategori, sektor, kelompokUsia }
      : null;

  const fKategori = searchParams.get('fKategori') || '';
  const fSektor = searchParams.get('fSektor') || '';
  const fUsia = searchParams.get('fUsia') || '';

  const [availableFilters, setAvailableFilters] = useState(EMPTY_FILTERS);
  const [availableGroups, setAvailableGroups] = useState(EMPTY_GROUPS);
  const [rows, setRows] = useState([]);
  const [trend, setTrend] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const setStickyFilter = (key, value) => {
    const filterBaru = {
      kategori: key === 'fKategori' ? value : fKategori,
      sektor: key === 'fSektor' ? value : fSektor,
      usia: key === 'fUsia' ? value : fUsia,
    };
    const grupCocok = activeGroup
      ? availableGroups.find((group) => cocokGroup(group, filterBaru))
      : null;

    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);

      // Saat detail aktif, filter memilih kartu pertama yang cocok.
      // Bila tidak ada, kembali ke daftar kartu.
      if (activeGroup) {
        if (grupCocok) {
          next.set('kategori', grupCocok.kategori);
          next.set('sektor', grupCocok.sektor);
          next.set('usia', grupCocok.kelompokUsia);
        } else {
          next.delete('kategori');
          next.delete('sektor');
          next.delete('usia');
        }
      }
      return next;
    });
  };

  const openGroup = (group) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('kategori', group.kategori);
      next.set('sektor', group.sektor);
      next.set('usia', group.kelompokUsia);
      return next;
    });
  };

  const backToList = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('kategori');
      next.delete('sektor');
      next.delete('usia');
      return next;
    });
  };

  useEffect(() => {
    if (!athleteId) return undefined;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const params = { limit: 100 };
        if (kategori) params.kategori = kategori;
        if (sektor) params.sektor = sektor;
        if (kelompokUsia) params.kelompokUsia = kelompokUsia;
        const res = await rankingApi.fetchAthleteRanking(athleteId, params);
        const payload = res.data.data || {};
        if (cancelled) return;
        setRows(payload.data || []);
        setTrend(payload.trend || []);
        setSummary(payload.summary || null);
        setAvailableFilters(payload.availableFilters || EMPTY_FILTERS);
        setAvailableGroups(payload.availableGroups || EMPTY_GROUPS);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Gagal memuat riwayat ranking.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [athleteId, kategori, sektor, kelompokUsia, reloadKey]);

  const filteredGroups = useMemo(
    () =>
      availableGroups.filter((group) =>
        cocokGroup(group, {
          kategori: fKategori,
          sektor: fSektor,
          usia: fUsia,
        }),
      ),
    [availableGroups, fKategori, fSektor, fUsia],
  );

  const rowsWithTrend = useMemo(() => {
    const lastRank = new Map();
    const previousRank = new Map();
    const ascending = [...rows].sort((a, b) => {
      const tanggal = String(a.tanggalUpdate).localeCompare(
        String(b.tanggalUpdate),
      );
      return tanggal || String(a.uidRanking).localeCompare(String(b.uidRanking));
    });

    for (const row of ascending) {
      const key = [row.kategori, row.sektor, row.kelompokUsia].join('|');
      previousRank.set(row.uidRanking, lastRank.get(key) ?? null);
      lastRank.set(key, row.rank);
    }

    return rows.map((row) => ({
      ...row,
      tren: getRankTrend(row.rank, previousRank.get(row.uidRanking)),
    }));
  }, [rows]);

  const chartData = useMemo(
    () => ({
      labels: trend.map((item) => formatTanggal(item.tanggal)),
      datasets: [
        {
          data: trend.map((item) => item.rank),
          borderColor: CHART_COLOR,
          borderWidth: 2.5,
          tension: 0.35,
          fill: false,
          pointRadius: 3.5,
          pointHoverRadius: 5,
          pointBackgroundColor: CHART_COLOR,
        },
      ],
    }),
    [trend],
  );

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: {
          reverse: true,
          min: 1,
          ticks: { stepSize: 1, precision: 0, font: { size: 11 } },
          border: { display: false },
        },
        x: {
          grid: { display: false },
          ticks: { font: { size: 11 } },
          border: { display: false },
        },
      },
    }),
    [],
  );

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await rankingApi.deleteRanking(deleteTarget.uidRanking);
      setDeleteTarget(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus data ranking.');
    } finally {
      setDeleting(false);
    }
  };

  const renderTrend = (tren) => {
    if (!tren) return <span className="text-xs text-muted">-</span>;
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${TREND_STYLE[tren.label]}`}
      >
        {tren.arrow} {tren.label}
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Header Utama di Atas Filter */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold tracking-tight text-ink sm:text-xl">
            Ranking History
          </h2>
          {loading && (
            <span
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted"
              role="status"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
              Memuat...
            </span>
          )}
        </div>
        <p className="text-xs text-muted">
          Pilih kategori, sektor, atau kelompok usia untuk melihat riwayat dan grafik peringkat atlet.
        </p>
      </div>

      {/* Sticky Filter Toolbar */}
      <div className="sticky top-14 z-20 -mx-4 border-y border-line bg-surface/95 px-4 py-3 backdrop-blur-xs md:top-0 md:-mx-6 md:px-6">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <select
            aria-label="Filter kategori ranking"
            value={fKategori}
            onChange={(event) => setStickyFilter('fKategori', event.target.value)}
            className={filterSelectClass}
          >
            <option value="">Semua Kategori</option>
            {availableFilters.kategori.map((value) => (
              <option key={value} value={value}>
                {labelKategori(value)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter sektor ranking"
            value={fSektor}
            onChange={(event) => setStickyFilter('fSektor', event.target.value)}
            className={filterSelectClass}
          >
            <option value="">Semua Sektor</option>
            {availableFilters.sektor.map((value) => (
              <option key={value} value={value}>
                {labelSektor(value)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter kelompok usia ranking"
            value={fUsia}
            onChange={(event) => setStickyFilter('fUsia', event.target.value)}
            className={filterSelectClass}
          >
            <option value="">Semua Usia</option>
            {availableFilters.kelompokUsia.map((value) => (
              <option key={value} value={value}>
                {labelUsia(value)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Konten Utama */}
      <div
        className={`flex flex-col gap-6 transition-opacity ${
          loading ? 'opacity-60' : 'opacity-100'
        }`}
      >
        {!activeGroup ? (
          /* VIEW 1: Daftar Kombinasi Kategori Ranking */
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold tracking-wider text-brand uppercase">
                Kategori Terdaftar ({filteredGroups.length})
              </h3>
            </div>

            {filteredGroups.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredGroups.map((group) => {
                  const SektorIcon = isSektorGanda(group.sektor)
                    ? Users
                    : Trophy;
                  return (
                    <button
                      key={group.key}
                      type="button"
                      onClick={() => openGroup(group)}
                      className="group relative flex h-full flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-line bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/60 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      {/* Aksen garis top */}
                      <div className="absolute inset-x-0 top-0 h-1 bg-brand transition-all duration-200 group-hover:h-1.5" />

                      {/* Top: Kicker, Judul Sektor & Rank Anchor */}
                      <div className="flex items-start justify-between gap-3 pt-0.5">
                        <div className="min-w-0 space-y-1">
                          <div className="text-[11px] font-bold tracking-wider text-muted uppercase">
                            {labelKategori(group.kategori)} •{' '}
                            {labelUsia(group.kelompokUsia)}
                          </div>
                          <div className="flex items-center gap-2">
                            <SektorIcon className="h-4 w-4 shrink-0 text-brand" />
                            <span className="truncate text-base font-extrabold tracking-tight text-ink transition-colors group-hover:text-brand">
                              {labelSektor(group.sektor)}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end">
                          <span className="text-xl font-extrabold tracking-tight text-brand">
                            #{group.currentRank}
                          </span>
                          <span className="text-[11px] font-semibold text-muted">
                            {group.skorTotal} pts
                          </span>
                        </div>
                      </div>

                      {/* Bottom Seamless: Tren & Metadata */}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div>{renderTrend(group.tren)}</div>
                        <span className="text-[11px] font-medium text-muted">
                          {formatTanggal(group.tanggalUpdate)} ({group.jumlahEntri})
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-line bg-white px-4 py-12 text-center text-sm text-muted">
                Tidak ada kombinasi ranking untuk filter ini.
              </div>
            )}
          </section>
        ) : (
          /* VIEW 2: Detail Grafik & Riwayat Entri untuk Kombinasi Terpilih */
          <div className="flex flex-col gap-6">
            {/* Sub-header navigasi kembali */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={backToList}
                className="flex items-center gap-1.5 self-start text-xs font-bold tracking-wide text-brand uppercase hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Semua Kategori
              </button>
              <h3 className="text-lg font-extrabold tracking-tight text-ink">
                {labelKategori(activeGroup.kategori)} •{' '}
                {labelSektor(activeGroup.sektor)} •{' '}
                {labelUsia(activeGroup.kelompokUsia)}
              </h3>
            </div>

            {/* Unified Performance Card (KPI + Grafik Tren) */}
            <section className="relative overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-xs">
              <div className="absolute inset-x-0 top-0 h-1 bg-brand" />

              <div className="flex items-center gap-2 border-b border-brand/20 pb-3 text-brand">
                <Trophy className="h-4 w-4 flex-shrink-0" />
                <h4 className="text-xs font-extrabold tracking-wider uppercase">
                  Ringkasan & Tren Peringkat
                </h4>
              </div>

              {/* 3 KPI dalam 1 Surface Terpadu */}
              <div className="mt-4 grid grid-cols-3 divide-x divide-line rounded-xl bg-surface/60 py-3">
                <div className="px-3 text-center">
                  <div className="text-[10px] font-bold tracking-wider text-muted uppercase sm:text-[11px]">
                    Rank Terbaik
                  </div>
                  <div className="mt-0.5 text-xl font-extrabold tracking-tight text-brand sm:text-2xl">
                    {summary?.rankTerbaik ? `#${summary.rankTerbaik}` : '-'}
                  </div>
                </div>
                <div className="px-3 text-center">
                  <div className="text-[10px] font-bold tracking-wider text-muted uppercase sm:text-[11px]">
                    Current Rank
                  </div>
                  <div className="mt-0.5 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                    {rows[0]?.rank ? `#${rows[0].rank}` : '-'}
                  </div>
                </div>
                <div className="px-3 text-center">
                  <div className="text-[10px] font-bold tracking-wider text-muted uppercase sm:text-[11px]">
                    Skor Tertinggi
                  </div>
                  <div className="mt-0.5 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                    {summary?.skorTertinggi ?? '-'}
                  </div>
                </div>
              </div>

              {/* Grafik Tren */}
              <div className="mt-5">
                {trend.length ? (
                  <div className="h-52">
                    <Line data={chartData} options={chartOptions} />
                  </div>
                ) : (
                  <p className="py-10 text-center text-sm text-muted">
                    Belum ada data ranking untuk kombinasi ini.
                  </p>
                )}
              </div>
            </section>

            {/* Riwayat Entri Ranking */}
            <section className="space-y-3">
              <h4 className="text-xs font-extrabold tracking-wider text-brand uppercase">
                Riwayat Pembaruan ({rows.length})
              </h4>

              {!rows.length ? (
                <div className="rounded-2xl border border-line bg-white px-4 py-10 text-center text-sm text-muted">
                  Belum ada entri ranking.
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto rounded-2xl border border-line bg-white shadow-xs md:block">
                    <table className="w-full min-w-[700px] border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-line bg-surface/60 text-left text-[11px] font-extrabold tracking-wider text-muted uppercase">
                          <th className="px-4 py-3.5">Tgl Update</th>
                          <th className="px-4 py-3.5">Kategori / Usia</th>
                          <th className="px-4 py-3.5">Sektor</th>
                          <th className="px-4 py-3.5 text-center">Rank</th>
                          <th className="px-4 py-3.5 text-center">Tren</th>
                          <th className="px-4 py-3.5 text-right">Skor Total</th>
                          {canManage && (
                            <th className="px-4 py-3.5 text-right">Aksi</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {rowsWithTrend.map((row) => (
                          <tr
                            key={row.uidRanking}
                            className="transition-colors hover:bg-surface/40"
                          >
                            <td className="px-4 py-3.5 whitespace-nowrap text-xs font-medium text-muted">
                              {formatTanggal(row.tanggalUpdate)}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-bold text-ink">
                                {labelKategori(row.kategori)}
                              </div>
                              <div className="text-xs text-muted">
                                {labelUsia(row.kelompokUsia)}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-ink">
                                {labelSektor(row.sektor)}
                              </div>
                              {isSektorGanda(row.sektor) &&
                                row.namaPasangan && (
                                  <div className="text-xs text-muted">
                                    / {row.namaPasangan}
                                  </div>
                                )}
                            </td>
                            <td className="px-4 py-3.5 text-center text-base font-extrabold text-brand">
                              #{row.rank}
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              {renderTrend(row.tren)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-bold text-ink">
                              {row.skorTotal}
                            </td>
                            {canManage && (
                              <td className="px-4 py-3.5">
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      navigate(
                                        `/ranking/${row.uidRanking}/edit`,
                                      )
                                    }
                                    aria-label="Edit ranking"
                                    title="Edit ranking"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/20 bg-surface/50 text-ink transition hover:border-brand hover:bg-white hover:text-brand"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(row)}
                                    aria-label="Hapus ranking"
                                    title="Hapus ranking"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/50 text-red-600 transition hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Seamless Cards */}
                  <div className="flex flex-col gap-3 md:hidden">
                    {rowsWithTrend.map((row) => (
                      <div
                        key={row.uidRanking}
                        className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className="text-[11px] font-medium text-muted">
                              {formatTanggal(row.tanggalUpdate)}
                            </span>
                            <h5 className="mt-0.5 text-base font-extrabold tracking-tight text-ink">
                              {labelSektor(row.sektor)}
                              {isSektorGanda(row.sektor) &&
                                row.namaPasangan && (
                                  <span className="font-semibold text-muted">
                                    {' '}
                                    / {row.namaPasangan}
                                  </span>
                                )}
                            </h5>
                            <p className="mt-0.5 text-xs text-muted">
                              {labelKategori(row.kategori)} •{' '}
                              {labelUsia(row.kelompokUsia)}
                            </p>
                          </div>

                          <div className="flex flex-col items-end">
                            <span className="text-xl font-extrabold tracking-tight text-brand">
                              #{row.rank}
                            </span>
                            <span className="text-[11px] font-semibold text-muted">
                              {row.skorTotal} pts
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div>{renderTrend(row.tren)}</div>

                          {canManage && (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(`/ranking/${row.uidRanking}/edit`)
                                }
                                aria-label="Edit ranking"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/20 bg-surface/50 text-ink transition hover:border-brand hover:text-brand"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(row)}
                                aria-label="Hapus ranking"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/50 text-red-600 transition hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Data Ranking"
        message={`Hapus ranking #${deleteTarget?.rank ?? ''} tanggal ${formatTanggal(deleteTarget?.tanggalUpdate)}? Data akan disembunyikan, bukan dihapus permanen.`}
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  );
}