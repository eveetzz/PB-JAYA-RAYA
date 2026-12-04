import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Loader2,
  MapPin,
  Pencil,
  Printer,
  Trash2,
} from 'lucide-react';
import SearchInput from '../../../components/common/SearchInput';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import { controlClass } from '../../../components/common/formStyles';
import { useAuth } from '../../../context/AuthContext';
import { ROLES } from '../../../constants/role';
import { getLevelTheme } from '../../../constants/competition';
import { competitionApi } from '../api/competition.api';
import {
  LEVEL_OPTIONS,
  STATUS_FILTERS,
  STATUS_STYLE,
  formatDateRange,
  toDateInputValue,
} from '../constants';

const PAGE_SIZE = 9;

const EMPTY_FORM = {
  namaPertandingan: '',
  tanggalMulai: '',
  tanggalBerakhir: '',
  levelPertandingan: 'Nasional',
  lokasiPertandingan: '',
};

export default function CompetitionListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const role = user?.role;
  const canManage = role === ROLES.ADMIN || role === ROLES.MANAJEMEN;

  const [competitions, setCompetitions] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [summary, setSummary] = useState({
    total: 0,
    aktif: 0,
    mendatang: 0,
    berlangsung: 0,
    selesai: 0,
  });

  const [status, setStatus] = useState('aktif');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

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

        const res = await competitionApi.fetchCompetitions(params);
        if (cancelled) return;

        const payload = res.data.data || {};
        const rows = payload.data || [];
        setCompetitions((prev) => (isFirstPage ? rows : [...prev, ...rows]));
        setMeta(
          payload.meta || {
            page: 1,
            totalPages: 1,
            totalItems: rows.length,
          },
        );
        setSummary(
          payload.summary || {
            total: 0,
            aktif: 0,
            mendatang: 0,
            berlangsung: 0,
            selesai: 0,
          },
        );
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message || 'Gagal memuat daftar pertandingan.',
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
  }, [status, search, page, refreshKey]);

  const hasMore = meta.page < meta.totalPages;

  const formTitle = useMemo(
    () => (editingId ? 'Edit Pertandingan' : 'Tambah Pertandingan'),
    [editingId],
  );

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleEdit = (competition) => {
    setEditingId(competition.uidPertandingan);
    setForm({
      namaPertandingan: competition.namaPertandingan || '',
      tanggalMulai: toDateInputValue(competition.tanggalMulai),
      tanggalBerakhir: toDateInputValue(competition.tanggalBerakhir),
      levelPertandingan: competition.levelPertandingan || 'Nasional',
      lokasiPertandingan: competition.lokasiPertandingan || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.namaPertandingan.trim()) {
      setError('Nama pertandingan wajib diisi.');
      return;
    }
    if (!form.tanggalMulai || !form.tanggalBerakhir) {
      setError('Tanggal mulai dan tanggal berakhir wajib diisi.');
      return;
    }
    if (form.tanggalBerakhir < form.tanggalMulai) {
      setError('Tanggal berakhir tidak boleh sebelum tanggal mulai.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        namaPertandingan: form.namaPertandingan.trim(),
        tanggalMulai: form.tanggalMulai,
        tanggalBerakhir: form.tanggalBerakhir,
        levelPertandingan: form.levelPertandingan,
        lokasiPertandingan: form.lokasiPertandingan.trim(),
      };

      if (editingId) {
        await competitionApi.updateCompetition(editingId, payload);
        setNotice({ type: 'success', message: 'Pertandingan berhasil diperbarui.' });
      } else {
        await competitionApi.createCompetition(payload);
        setNotice({ type: 'success', message: 'Pertandingan berhasil ditambahkan.' });
      }

      resetForm();
      setPage(1);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.message ||
          'Gagal menyimpan pertandingan.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setError('');
    try {
      await competitionApi.deleteCompetition(deleteTarget.uidPertandingan);
      setDeleteTarget(null);
      setNotice({ type: 'success', message: 'Pertandingan berhasil dihapus.' });
      if (editingId === deleteTarget.uidPertandingan) resetForm();
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Gagal menghapus pertandingan.',
      );
    } finally {
      setDeleteLoading(false);
    }
  };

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

        <div>
          <h1 className="text-2xl md:text-[32px] font-bold leading-tight text-ink">
            Daftar Turnamen
          </h1>
          <p className="text-sm md:text-base text-muted">
            Kelola master turnamen
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {notice.message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-6 items-start">
        {canManage && (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 shadow-xs md:p-5 xl:sticky xl:top-6"
          >
            <h2 className="border-b border-brand/25 pb-2.5 text-xs font-extrabold uppercase tracking-wider text-brand">
              {formTitle}
            </h2>

            <Field label="Nama Pertandingan" required>
              <input
                type="text"
                value={form.namaPertandingan}
                onChange={(e) =>
                  handleChange('namaPertandingan', e.target.value)
                }
                placeholder="Contoh: Kejurnas Junior 2026"
                className={controlClass}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Tanggal Mulai" required>
                <input
                  type="date"
                  value={form.tanggalMulai}
                  onChange={(e) =>
                    handleChange('tanggalMulai', e.target.value)
                  }
                  className={controlClass}
                />
              </Field>
              <Field label="Tanggal Berakhir" required>
                <input
                  type="date"
                  value={form.tanggalBerakhir}
                  min={form.tanggalMulai || undefined}
                  onChange={(e) =>
                    handleChange('tanggalBerakhir', e.target.value)
                  }
                  className={controlClass}
                />
              </Field>
            </div>

            <Field label="Level" required>
              <select
                value={form.levelPertandingan}
                onChange={(e) =>
                  handleChange('levelPertandingan', e.target.value)
                }
                className={controlClass}
              >
                {LEVEL_OPTIONS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Lokasi">
              <input
                type="text"
                value={form.lokasiPertandingan}
                onChange={(e) =>
                  handleChange('lokasiPertandingan', e.target.value)
                }
                placeholder="Kota / venue"
                className={controlClass}
              />
            </Field>

            <div className="flex justify-end gap-3 border-t border-line pt-4">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-brand/40 px-5 py-2.5 text-sm font-bold text-brand transition hover:bg-brand/5"
              >
                {editingId ? 'Batal Edit' : 'Reset'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-dark disabled:opacity-60"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingId ? 'Simpan Perubahan' : 'Simpan'}
              </button>
            </div>
          </form>
        )}

        <div className={`flex flex-col gap-5 ${canManage ? '' : 'xl:col-span-2'}`}>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <SummaryCard label="Total" value={summary.total} />
            <SummaryCard label="Aktif" value={summary.aktif} />
            <SummaryCard label="Akan Datang" value={summary.mendatang} />
            <SummaryCard label="Berlangsung" value={summary.berlangsung} />
            <SummaryCard label="Selesai" value={summary.selesai} />
          </div>

          <div className="flex flex-col gap-3">
            <div className="max-w-md">
              <SearchInput
                placeholder="Cari nama turnamen atau lokasi..."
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
              <Loader2 className="w-5 h-5 animate-spin" />
              Memuat pertandingan...
            </div>
          ) : competitions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-white py-16 text-center">
              <p className="font-semibold text-ink">
                Tidak ada pertandingan pada filter ini
              </p>
              <p className="text-sm text-muted">
                Ubah filter status atau tambahkan pertandingan baru.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {competitions.map((competition) => (
                <CompetitionCard
                  key={competition.uidPertandingan}
                  competition={competition}
                  canManage={canManage}
                  onEdit={handleEdit}
                  onDelete={setDeleteTarget}
                />
              ))}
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
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pertandingan"
        message={
          deleteTarget
            ? `Hapus ${deleteTarget.namaPertandingan}? Data laporan yang terkait dapat kehilangan referensi turnamen.`
            : ''
        }
        confirmLabel="Hapus"
        loading={deleteLoading}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

function CompetitionCard({ competition, canManage, onEdit, onDelete }) {
  const navigate = useNavigate();
  const canPrint = competition.status !== 'Akan Datang';
  const levelTheme = getLevelTheme(competition.levelPertandingan);

  const openReports = () => {
    if (canManage) return;
    navigate(`/pertandingan/${competition.uidPertandingan}`, {
      state: { competition },
    });
  };

  const handleCardKeyDown = (event) => {
    if (canManage) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openReports();
    }
  };

  return (
    <article
      role={canManage ? undefined : 'button'}
      tabIndex={canManage ? undefined : 0}
      onClick={canManage ? undefined : openReports}
      onKeyDown={canManage ? undefined : handleCardKeyDown}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 ${levelTheme.hoverBorder} hover:shadow-md ${canManage ? '' : 'cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand/20'}`}
    >
      {/* Aksen garis vertikal klub di sisi kiri */}
      <div
        className={`absolute inset-y-0 left-0 w-1 transition-all duration-200 group-hover:w-1.5 ${levelTheme.accent}`}
      />

      <div>
        {/* ZONA 1: Tanggal & Grouping Level + Status */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
            <CalendarDays className="h-3.5 w-3.5 flex-shrink-0 text-muted/80" />
            <span>
              {formatDateRange(
                competition.tanggalMulai,
                competition.tanggalBerakhir,
              )}
            </span>
          </p>

          <div className="flex items-center gap-1.5">
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${levelTheme.badge}`}
            >
              {competition.levelPertandingan || '-'}
            </span>
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${
                STATUS_STYLE[competition.status] || 'bg-surface text-ink'
              }`}
            >
              {competition.status}
            </span>
          </div>
        </div>

        {/* ZONA 2: Subjek Utama (Nama Pertandingan & Lokasi) */}
        <div className="my-4">
          <h3
            className={`line-clamp-1 text-base md:text-lg font-bold tracking-tight text-ink transition-colors ${levelTheme.hoverText}`}
          >
            {competition.namaPertandingan}
          </h3>

          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-ink/80">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-brand/75" />
            <span className="truncate">
              {competition.lokasiPertandingan || '-'}
            </span>
          </p>
        </div>
      </div>

      {/* ZONA 3: Footer Action Panel (Murni Aksi) */}
      {canManage && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-surface/70 px-3 py-2">
          {canPrint ? (
            <button
              type="button"
              onClick={() =>
                navigate(`/laporan-kegiatan/${competition.uidPertandingan}`)
              }
              className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-brand-dark"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak Laporan
            </button>
          ) : (
            <span className="px-1 text-[11px] font-medium text-muted" />
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onEdit(competition)}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-2xs transition hover:border-ink/30 hover:bg-surface/60"
            >
              <Pencil className="h-3.5 w-3.5 text-muted" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(competition)}
              aria-label="Hapus pertandingan"
              title="Hapus pertandingan"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-100/70"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

function SummaryCard({ label, value }) {
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
        {label}
      </p>
      <p className="text-xl font-bold text-brand">{value ?? 0}</p>
    </div>
  );
}

function Field({ label, required = false, children }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-bold text-ink">
        {label} {required && <span className="text-brand">*</span>}
      </span>
      {children}
    </label>
  );
}
