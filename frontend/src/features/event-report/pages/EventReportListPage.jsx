import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  FileText,
  Loader2,
  MapPin,
  Printer,
  Users,
} from 'lucide-react';
import SearchInput from '../../../components/common/SearchInput';
import { getLevelTheme } from '../../../constants/competition';
import { eventReportApi } from '../api/event-report.api';

const PAGE_SIZE = 9;

const STATUS_FILTERS = [
  { value: 'aktif', label: 'Aktif' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'semua', label: 'Semua' },
];

const STATUS_STYLE = {
  'Akan Datang': 'bg-green-100 text-green-800',
  Berlangsung: 'bg-amber-100 text-amber-800',
  Selesai: 'bg-gray-100 text-gray-700',
};

export default function EventReportListPage() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [status, setStatus] = useState('aktif');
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
        const params = { status, page, limit: PAGE_SIZE };
        if (search) params.search = search;

        const res = await eventReportApi.fetchReports(params);
        if (cancelled) return;

        const payload = res.data.data || {};
        const rows = payload.data || [];
        setEvents((prev) => (isFirstPage ? rows : [...prev, ...rows]));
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
          err.response?.data?.message ||
            'Gagal memuat daftar laporan pertandingan.',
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
  }, [status, search, page]);

  const hasMore = meta.page < meta.totalPages;

  return (
    <div className="flex w-full flex-col gap-6 bg-surface px-4 py-6 md:px-6">
      <div className="flex flex-col gap-4">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-1 self-start text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </button>

        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <h1 className="text-2xl font-bold leading-tight text-ink md:text-[32px]">
              Laporan Pertandingan
            </h1>
            <p className="text-sm text-muted md:text-base">
              Pilih pertandingan untuk melengkapi petugas dan kesimpulan.
            </p>
          </div>
          <span className="self-start rounded bg-brand-light px-4 py-2 text-sm font-bold text-brand md:self-auto">
            {meta.totalItems || 0} pertandingan
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="max-w-md">
          <SearchInput
            placeholder="Cari nama pertandingan atau lokasi..."
            value={searchInput}
            onChange={setSearchInput}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => {
                setStatus(filter.value);
                setPage(1);
              }}
              className={`rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                status === filter.value
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-ink hover:border-brand'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted">
          <Loader2 className="h-5 w-5 animate-spin" />
          Memuat pertandingan...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-white py-16 text-center">
          <FileText className="mx-auto mb-3 h-10 w-10 text-brand/40" />
          <p className="font-semibold text-ink">
            Tidak ada pertandingan pada filter ini
          </p>
          <p className="text-sm text-muted">
            Ubah filter status atau tambahkan pertandingan terlebih dahulu.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <ReportCard
              key={event.uidPertandingan}
              event={event}
              onOpen={() =>
                navigate(`/laporan-kegiatan/${event.uidPertandingan}`)
              }
              onPrint={() =>
                navigate(`/laporan-kegiatan/${event.uidPertandingan}/cetak`)
              }
            />
          ))}
        </div>
      )}

      {!loading && hasMore && (
        <button
          type="button"
          onClick={() => setPage((current) => current + 1)}
          disabled={loadingMore}
          className="mx-auto flex items-center gap-2 rounded border border-brand px-6 py-2.5 text-sm font-bold text-brand hover:bg-brand/5 disabled:opacity-60"
        >
          {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
          Tampilkan Lebih Banyak
        </button>
      )}
    </div>
  );
}

function ReportCard({ event, onOpen, onPrint }) {
  const levelTheme = getLevelTheme(event.levelPertandingan);

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(keyEvent) => {
        if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
          keyEvent.preventDefault();
          onOpen();
        }
      }}
      className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 ${levelTheme.hoverBorder} hover:shadow-md focus:outline-none focus:ring-2 ${levelTheme.focusRing}`}
    >
      {/* Aksen garis vertikal klub di sisi kiri */}
      <div
        className={`absolute inset-y-0 left-0 w-1 transition-all duration-200 group-hover:w-1.5 ${levelTheme.accent}`}
      />

      <div>
        {/* ZONA 1: Konteks Waktu, Lokasi & Status */}
        <div className="flex items-start justify-between gap-2.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5 flex-shrink-0 text-muted/75" />
              {event.tanggalTeks}
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-muted/75" />
              <span className="truncate">
                {event.lokasiPertandingan || '-'}
              </span>
            </span>
          </p>

          <span
            className={`flex-shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${
              STATUS_STYLE[event.status] || 'bg-surface text-ink'
            }`}
          >
            {event.status}
          </span>
        </div>

        {/* ZONA 2: Subjek Utama & Statistik Petugas/Laporan */}
        <div className="my-4">
          <h3
            className={`line-clamp-1 text-base md:text-lg font-bold tracking-tight text-ink transition-colors ${levelTheme.hoverText}`}
          >
            {event.namaPertandingan}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span
              className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold ${levelTheme.badge}`}
            >
              {event.levelPertandingan || '-'}
            </span>
            <span className="text-muted/50">•</span>
            <span className="inline-flex items-center gap-1 font-medium text-ink/80">
              <Users className="h-3.5 w-3.5 text-muted" />
              {event.jumlahPetugas} petugas
            </span>
            <span className="text-muted/50">•</span>
            <span className="inline-flex items-center gap-1 font-medium text-ink/80">
              <FileText className="h-3.5 w-3.5 text-muted" />
              {event.jumlahLaporan} laporan
            </span>
          </div>
        </div>
      </div>

      {/* ZONA 3: Footer Kelengkapan & Tombol Aksi */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface/70 px-3 py-2">
        <span
          className={`inline-flex items-center gap-1.5 px-1 text-xs font-semibold ${
            event.lengkap ? 'text-emerald-700' : 'text-amber-700'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" />
          {event.lengkap ? 'Lengkap' : 'Belum lengkap'}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(clickEvent) => {
              clickEvent.stopPropagation();
              onPrint();
            }}
            className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-2xs transition hover:border-brand/40 hover:text-brand"
          >
            <Printer className="h-3.5 w-3.5 text-brand" />
            Cetak
          </button>
          <button
            type="button"
            onClick={(clickEvent) => {
              clickEvent.stopPropagation();
              onOpen();
            }}
            className="rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-brand-dark"
          >
            Kelola
          </button>
        </div>
      </div>
    </article>
  );
}
