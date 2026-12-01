import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  ChevronDown,
  ClipboardList,
  FileBarChart,
  Loader2,
  Pencil,
  Plus,
  Settings,
  Trash2,
  Users,
} from "lucide-react";
import ConfirmDialog from "../../../components/common/ConfirmDialog";
import Pagination from "../../../components/common/Pagination";
import { controlClass } from "../../../components/common/formStyles";
import { useAuth } from "../../../context/AuthContext";
import { ROLES } from "../../../constants/role";
import { physicalTestApi } from "../api/physical-test.api";
import { GENDER_LABEL, GENDER_OPTIONS, formatTanggal } from "../constants";
import PeriodFormModal from "../components/PeriodFormModal";

const PAGE_SIZE = 9;

const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from(
  { length: 6 },
  (_, index) => currentYear - index,
);

export default function PhysicalTestPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const role = user?.role;
  const canManagePeriod = role === ROLES.ADMIN || role === ROLES.MANAJEMEN;
  const canManageStandard = canManagePeriod;

  const [periods, setPeriods] = useState([]);
  const [meta, setMeta] = useState({ totalItems: 0, totalPages: 1, page: 1 });
  const [page, setPage] = useState(1);
  const [tahun, setTahun] = useState("");
  const [jenisKelamin, setJenisKelamin] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await physicalTestApi.fetchPeriods({
        tahun: tahun || undefined,
        jenisKelamin: jenisKelamin || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setPeriods(res.data.data.data);
      setMeta(res.data.data.meta);
    } catch (err) {
      setError(
        err.response?.data?.message || "Gagal memuat daftar periode tes.",
      );
    } finally {
      setLoading(false);
    }
  }, [tahun, jenisKelamin, page]);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (period) => {
    setEditing(period);
    setFormOpen(true);
  };

  const submitForm = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await physicalTestApi.updatePeriod(editing.uidPeriodeTes, payload);
      } else {
        await physicalTestApi.createPeriod(payload);
      }
      setFormOpen(false);
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await physicalTestApi.deletePeriod(deleting.uidPeriodeTes);
      setDeleting(null);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menghapus periode tes.");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 bg-surface px-4 md:px-6 py-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-ink">Tes Fisik</h1>
          <p className="text-sm text-muted mt-1">
            Kelola periode, hasil, dan standar penilaian tes fisik atlet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/tes-fisik/laporan")}
            aria-label="Laporan Tes Fisik"
            className="flex items-center gap-2 rounded border border-line bg-white px-3 py-2.5 text-sm font-semibold text-ink hover:bg-surface sm:px-4"
          >
            <FileBarChart className="w-4 h-4" />
            <span className="hidden sm:inline">Laporan Tes Fisik</span>
          </button>
          {canManageStandard && (
            <button
              type="button"
              onClick={() => navigate("/tes-fisik/pengaturan")}
              aria-label="Standar & Jenis Tes"
              className="flex items-center gap-2 rounded border border-line bg-white px-3 py-2.5 text-sm font-semibold text-ink hover:bg-surface sm:px-4"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Standar & Jenis Tes</span>
            </button>
          )}
          {canManagePeriod && (
            <button
              type="button"
              onClick={openCreate}
              aria-label="Daftarkan Periode"
              className="flex items-center gap-2 rounded bg-brand px-3 py-2.5 text-sm font-bold text-white hover:bg-brand-dark sm:px-4"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Daftarkan Periode</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative w-full md:w-auto md:min-w-44">
          <select
            value={tahun}
            onChange={(event) => {
              setPage(1);
              setTahun(event.target.value);
            }}
            className={`${controlClass} w-full appearance-none pr-9 cursor-pointer`}
          >
            <option value="">Semua Tahun</option>
            {YEAR_OPTIONS.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          <ChevronDown
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
          />
        </div>

        <div className="relative w-full md:w-auto md:min-w-48">
          <select
            value={jenisKelamin}
            onChange={(event) => {
              setPage(1);
              setJenisKelamin(event.target.value);
            }}
            className={`${controlClass} w-full appearance-none pr-9 cursor-pointer`}
          >
            <option value="">Semua Jenis Kelamin</option>
            {GENDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-muted">
          <Loader2 className="w-5 h-5 animate-spin" />
          Memuat periode tes...
        </div>
      ) : periods.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-line bg-white px-6 py-16 text-center">
          <ClipboardList className="w-10 h-10 text-muted" />
          <p className="text-sm text-muted">
            Belum ada periode tes pada filter ini.
          </p>
          {canManagePeriod && (
            <button
              type="button"
              onClick={openCreate}
              className="text-sm font-semibold text-brand hover:underline"
            >
              Daftarkan periode pertama
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {periods.map((period) => (
            <div
              key={period.uidPeriodeTes}
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/tes-fisik/${period.uidPeriodeTes}`)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate(`/tes-fisik/${period.uidPeriodeTes}`);
                }
              }}
              className="flex flex-col gap-4 rounded-xl border border-line bg-white p-5 cursor-pointer transition hover:border-brand/40 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wide text-brand">
                    Periode {period.periode}
                  </span>
                  <h2 className="text-lg font-bold text-ink mt-1">
                    {GENDER_LABEL[period.jenisKelamin] || period.jenisKelamin}
                  </h2>
                </div>
                <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted">
                  {period.tahun}
                </span>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted">
                <CalendarDays className="w-4 h-4" />
                {formatTanggal(period.tanggalPelaksanaan)}
              </div>

              <div className="flex items-center gap-2 text-sm text-muted">
                <Users className="w-4 h-4" />
                {period.jumlahHasil || 0} hasil tercatat
              </div>

              {canManagePeriod && (
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      openEdit(period);
                    }}
                    onKeyDown={(event) => event.stopPropagation()}
                    aria-label="Ubah periode"
                    className="rounded border border-line p-2 text-muted hover:bg-surface"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setDeleting(period);
                    }}
                    onKeyDown={(event) => event.stopPropagation()}
                    aria-label="Hapus periode"
                    className="rounded border border-line p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!loading && meta.totalItems > PAGE_SIZE && (
        <div className="rounded-lg border border-line bg-white overflow-hidden">
          <Pagination
            currentPage={meta.page || page}
            totalPages={meta.totalPages || 1}
            totalItems={meta.totalItems}
            itemsPerPage={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="periode"
          />
        </div>
      )}

      <PeriodFormModal
        open={formOpen}
        initial={editing}
        loading={saving}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={submitForm}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus Periode Tes"
        message={`Periode ${deleting?.periode || ""} tahun ${deleting?.tahun || ""} beserta seluruh hasil tesnya akan dihapus. Lanjutkan?`}
        loading={deleteLoading}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
