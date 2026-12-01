import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, MapPin, Trophy } from 'lucide-react';
import SearchInput from '../../../components/common/SearchInput';
import { matchReportApi } from '../api/match-report.api';
import {
  HASIL_STYLE,
  ROUND_LABEL,
  formatDateRange,
  getSectorMeta,
} from '../constants';

const PAGE_SIZE = 9;

export default function MatchReportListPage() {
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const isFirstPage = page === 1;
      if (isFirstPage) setLoading(true);
      else setLoadingMore(true);
      setError('');

      try {
        const params = { page, limit: PAGE_SIZE };
        if (search) params.search = search;

        const res = await matchReportApi.fetchReports(params);
        if (cancelled) return;

        const payload = res.data.data || {};
        const rows = payload.data || [];
        setReports((prev) => (isFirstPage ? rows : [...prev, ...rows]));
        setMeta(
          payload.meta || {
            page: 1,
            totalPages: 1,
            totalItems: rows.length,
          },
        );
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message || 'Gagal memuat laporan pertandingan.',
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [search, page]);

  const hasMore = meta.page < meta.totalPages;

  return (
    <div className="w-full flex flex-col gap-6 bg-surface px-4 md:px-6 py-6">
      <div className="flex flex-col gap-4">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-1 self-start text-brand font-semibold text-sm hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-[32px] font-bold leading-tight text-ink">
              Laporan Seluruh Pertandingan
            </h1>
            <p className="text-sm md:text-base text-muted">
              Seluruh laporan yang tercatat, termasuk laporan pasangan ganda.
            </p>
          </div>
          <span className="rounded bg-brand-light px-4 py-2 text-sm font-bold text-brand">
            {meta.totalItems || 0} laporan
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="max-w-md">
        <SearchInput
          placeholder="Cari turnamen, atlet, atau lawan..."
          value={searchInput}
          onChange={setSearchInput}
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted">
          <Loader2 className="w-5 h-5 animate-spin" />
          Memuat laporan...
        </div>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line bg-white py-16 text-center">
          <Trophy className="h-10 w-10 text-brand/40" />
          <div>
            <p className="font-semibold text-ink">Belum ada laporan</p>
            <p className="text-sm text-muted">
              Tambahkan laporan dari profil atlet pada tab Lap Pertandingan.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {reports.map((report) => {
            const sector = getSectorMeta(report.sektor);
            return (
              <button
                key={report.uidHistori}
                type="button"
                onClick={() =>
                  navigate(`/laporan-pertandingan/${report.uidHistori}`)
                }
                className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4 text-left transition hover:border-brand hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-ink">
                      {report.pertandingan?.namaPertandingan || 'Pertandingan'}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                      <MapPin className="w-3.5 h-3.5" />
                      <span className="truncate">
                        {report.pertandingan?.lokasiPertandingan || '-'}
                      </span>
                    </p>
                  </div>
                  <span className="flex-shrink-0 rounded bg-brand-light px-2.5 py-1 text-[11px] font-bold text-brand">
                    {report.pertandingan?.levelPertandingan || '-'}
                  </span>
                </div>

                <p className="text-xs text-muted">
                  {formatDateRange(
                    report.pertandingan?.tanggalMulai,
                    report.pertandingan?.tanggalBerakhir,
                  )}
                </p>

                <div className="border-t border-line pt-3">
                  <p className="text-sm font-bold text-ink">
                    {report.atletUtama?.namaLengkap || '-'}
                    {report.pasangan ? ` / ${report.pasangan.namaLengkap}` : ''}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {report.sektor} - {sector?.label || '-'} •{' '}
                    {report.kelompokUsia}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-xs text-muted">
                    {report.lawanTerakhir
                      ? `Lawan: ${report.lawanTerakhir}`
                      : 'Belum ada babak'}
                  </span>
                  <div className="flex flex-shrink-0 items-center gap-2">
                    {report.hasilTerakhir && (
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          HASIL_STYLE[report.hasilTerakhir] ||
                          'bg-surface text-ink'
                        }`}
                      >
                        {report.hasilTerakhir}
                      </span>
                    )}
                    <span className="text-xs font-bold text-brand">
                      {report.babakTerakhir
                        ? ROUND_LABEL[report.babakTerakhir] ||
                          report.babakTerakhir
                        : '-'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {!loading && hasMore && (
        <button
          type="button"
          onClick={() => setPage((current) => current + 1)}
          disabled={loadingMore}
          className="mx-auto flex items-center gap-2 rounded border border-brand px-6 py-2.5 text-sm font-bold text-brand hover:bg-red-50 disabled:opacity-60"
        >
          {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
          Tampilkan Lebih Banyak
        </button>
      )}
    </div>
  );
}
