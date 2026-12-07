import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Loader2,
  Plus,
  Trophy,
  Users,
} from 'lucide-react';
import SearchInput from '../../../components/common/SearchInput';
import { ROLES } from '../../../constants/role';
import { useAuth } from '../../../context/AuthContext';
import { rankingApi } from '../api/ranking.api';
import {
  KATEGORI_RANKING,
  KELOMPOK_USIA_RANKING,
  SEKTOR_RANKING,
  formatTanggal,
  isSektorGanda,
  labelKategori,
} from '../constants';

export default function RankingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canInput = [
    ROLES.ADMIN,
    ROLES.MANAJEMEN,
    ROLES.PELATIH,
    ROLES.OFFICIAL,
  ].includes(user?.role);

  const [searchParams, setSearchParams] = useSearchParams();
  const kategori = searchParams.get('kategori') || 'NASIONAL';
  const sektor = searchParams.get('sektor') || '';
  const kelompokUsia = searchParams.get('usia') || 'U15';
  const query = searchParams.get('q') || '';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(query);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey] = useState(0);

  const setParam = (key, value, replace = false) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, String(value));
        else next.delete(key);
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace },
    );
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput === query) return;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (searchInput) next.set('q', searchInput);
          else next.delete('q');
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, query, setSearchParams]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const params = { kategori, page, limit: 10 };
        if (sektor) params.sektor = sektor;
        if (kelompokUsia && kelompokUsia !== 'Semua') {
          params.kelompokUsia = kelompokUsia;
        }
        if (query) params.search = query;
        const res = await rankingApi.fetchRankings(params);
        const payload = res.data.data || {};
        if (cancelled) return;
        const incoming = payload.data || [];
        setRows((prev) => (page > 1 ? [...prev, ...incoming] : incoming));
        setSummary(payload.summary || null);
        setHasMore(page < (payload.meta?.totalPages || 1));
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Gagal memuat data ranking.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [kategori, sektor, kelompokUsia, query, page, refreshKey]);

  const bukaForm = () => {
    const params = new URLSearchParams({ kategori, usia: kelompokUsia });
    if (sektor) params.set('sektor', sektor);
    navigate(`/ranking/tambah?${params.toString()}`);
  };

  const bukaHistori = (row) => {
    const params = new URLSearchParams({
      tab: 'ranking',
      from: 'ranking',
      kategori: row.kategori || kategori,
      usia: row.kelompokUsia || kelompokUsia,
    });
    if (row.sektor) params.set('sektor', row.sektor);
    navigate(`/atlet/${row.uidAtlet}?${params.toString()}`);
  };

  const activeSektor = SEKTOR_RANKING.find((item) => item.value === sektor);

  return (
    <div className="w-full flex flex-col gap-6 bg-surface px-4 md:px-6 py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink md:text-2xl">Ranking</h1>
          <p className="mt-1 text-sm text-muted">
            Dokumentasi peringkat atlet PBSI: Asia, Nasional, dan Internasional.
          </p>
        </div>
        {canInput && (
          <button
            type="button"
            onClick={bukaForm}
            className="flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" />
            Update Rank
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!activeSektor && (
        <>
          {/* 3 kartu kategori hanya tampil pada tahap pilih sektor */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {KATEGORI_RANKING.map((item) => {
              const active = item.value === kategori;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setParam('kategori', item.value)}
                  className={`rounded-xl border px-4 py-5 text-center text-sm font-bold tracking-wide transition-colors ${
                    active
                      ? 'border-brand bg-brand text-white shadow-md'
                      : 'border-line bg-white text-ink hover:border-brand/40'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </>
      )}

      {!activeSektor ? (
        <>
          <div>
            <h2 className="mb-1 text-base font-bold text-ink">Pilih Sektor</h2>
            <p className="text-sm text-muted">
              Tampilkan klasemen {labelKategori(kategori)} untuk sektor yang dipilih.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SEKTOR_RANKING.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setParam('sektor', item.value);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group overflow-hidden rounded-2xl border border-line bg-white p-3 text-left shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div
                  className={`flex h-36 w-full items-center justify-center rounded-xl ${item.imageClass}`}
                >
                  {isSektorGanda(item.value) ? (
                    <Users className="h-12 w-12 text-brand/70" />
                  ) : (
                    <Trophy className="h-12 w-12 text-brand/70" />
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between px-1 pb-1">
                  <span className="text-sm font-bold text-ink">{item.label}</span>
                  <ChevronRight className="h-4 w-4 text-muted group-hover:text-brand" />
                </div>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => setParam('sektor', '')}
              className="flex items-center gap-1 self-start text-sm font-semibold text-brand hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Pilih Sektor Lain
            </button>
            <div className="w-full sm:max-w-xs">
              <SearchInput
                placeholder="Cari nama atlet..."
                value={searchInput}
                onChange={setSearchInput}
              />
            </div>
          </div>

          <div>
            <h2 className="text-base font-bold text-ink">
              PERINGKAT {activeSektor.label.toUpperCase()}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {labelKategori(kategori)} • klasemen terbaru per atlet/pasangan
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setParam('usia', 'Semua')}
              className={`px-4 py-2 rounded-full text-sm font-semibold border ${
                kelompokUsia === 'Semua'
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-muted'
              }`}
            >
              Semua Usia
            </button>
            {KELOMPOK_USIA_RANKING.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setParam('usia', item.value)}
                className={`px-4 py-2 rounded-full text-sm font-semibold border ${
                  kelompokUsia === item.value
                    ? 'border-brand bg-brand text-white'
                    : 'border-line bg-white text-muted'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {loading && !rows.length ? (
            <div className="flex items-center justify-center gap-2 py-16 text-muted">
              <Loader2 className="h-5 w-5 animate-spin" />
              Memuat klasemen...
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-xl border border-line bg-white px-4 py-12 text-center text-sm text-muted">
              Belum ada data ranking untuk filter ini.
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto rounded-xl border border-line bg-white md:block">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr className="bg-surface text-left text-[11px] font-bold uppercase tracking-wide text-muted">
                      <th className="px-4 py-3">Tgl Update</th>
                      <th className="px-4 py-3">
                        {isSektorGanda(sektor) ? 'Pasangan Atlet' : 'Atlet'}
                      </th>
                      <th className="px-4 py-3 text-center">Rank</th>
                      <th className="px-4 py-3 text-right">Skor Total</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.uidRanking} className="border-t border-line">
                        <td className="px-4 py-3 whitespace-nowrap text-muted">
                          {formatTanggal(row.tanggalUpdate)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-ink">{row.namaAtlet}</div>
                          {isSektorGanda(row.sektor) && (
                            <div className="text-xs text-muted">
                              / {row.namaPasangan || '-'}
                            </div>
                          )}
                          <div className="text-xs text-muted">
                            {row.idPbsi || '-'}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-block min-w-9 rounded-full bg-brand-light px-3 py-1 font-bold text-brand">
                            #{row.rank}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-ink">
                          {row.skorTotal}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => bukaHistori(row)}
                            className="rounded-full border border-line px-3 py-1.5 text-xs font-bold text-brand hover:bg-brand-light"
                          >
                            Lihat Histori
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-3 md:hidden">
                {rows.map((row) => (
                  <div key={row.uidRanking} className="rounded-xl border border-line bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-muted">{formatTanggal(row.tanggalUpdate)}</div>
                        <div className="mt-1 truncate font-bold text-ink">{row.namaAtlet}</div>
                        {isSektorGanda(row.sektor) && (
                          <div className="truncate text-xs text-muted">
                            / {row.namaPasangan || '-'}
                          </div>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full bg-brand-light px-3 py-1 text-sm font-bold text-brand">
                        #{row.rank}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                      <span className="text-sm font-semibold text-ink">
                        Skor {row.skorTotal}
                      </span>
                      <button
                        type="button"
                        onClick={() => bukaHistori(row)}
                        className="rounded-full border border-line px-3 py-1.5 text-xs font-bold text-brand"
                      >
                        Lihat Histori
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-sm text-muted">
                <span>{summary?.total ?? rows.length} entri ditemukan</span>
                {hasMore && (
                  <button
                    type="button"
                    onClick={() => setParam('page', page + 1)}
                    disabled={loading}
                    className="rounded-full border border-line bg-white px-5 py-2 font-bold text-brand hover:bg-brand-light disabled:opacity-50"
                  >
                    Tampilkan Lebih Banyak
                  </button>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
