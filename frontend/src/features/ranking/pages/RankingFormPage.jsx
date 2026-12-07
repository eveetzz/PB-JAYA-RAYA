import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Loader2, Trash2 } from "lucide-react";
import ConfirmDialog from "../../../components/common/ConfirmDialog";
import { controlClass } from "../../../components/common/formStyles";
import { ROLES } from "../../../constants/role";
import { useAuth } from "../../../context/AuthContext";
import { rankingApi } from "../api/ranking.api";
import {
  KATEGORI_RANKING,
  KELOMPOK_USIA_RANKING,
  SEKTOR_RANKING,
  isSektorGanda,
  todayIso,
} from "../constants";

function Field({ label, children, hint }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold text-muted">
      {label}
      {children}
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export default function RankingFormPage() {
  const navigate = useNavigate();
  const { uidRanking } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const canManage =
    user?.role === ROLES.ADMIN || user?.role === ROLES.MANAJEMEN;
  const isEdit = Boolean(uidRanking);

  const defaultKategori = searchParams.get("kategori") || "NASIONAL";
  const defaultUsia = searchParams.get("usia") || "U15";
  const defaultSektor = searchParams.get("sektor") || "";

  const [form, setForm] = useState({
    kategori: defaultKategori,
    kelompokUsia: defaultUsia === "Semua" ? "U15" : defaultUsia,
    sektor: defaultSektor,
    uidAtlet: "",
    uidPasangan: "",
    tanggalUpdate: todayIso(),
    rank: "",
    skorTotal: "",
  });
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError("");
      try {
        const requests = [rankingApi.fetchAthleteOptions({ limit: 200 })];
        if (isEdit) requests.push(rankingApi.fetchRanking(uidRanking));
        const results = await Promise.all(requests);
        if (cancelled) return;

        setOptions(results[0].data.data.data || []);
        if (isEdit) {
          const detail = results[1].data.data || {};
          setForm({
            kategori: detail.kategori || "NASIONAL",
            kelompokUsia: detail.kelompokUsia || "U15",
            sektor: detail.sektor || "",
            uidAtlet: detail.uidAtlet || "",
            uidPasangan: detail.uidPasangan || "",
            tanggalUpdate: detail.tanggalUpdate
              ? String(detail.tanggalUpdate).slice(0, 10)
              : todayIso(),
            rank: detail.rank ?? "",
            skorTotal: detail.skorTotal ?? "",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Gagal memuat data form.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [uidRanking, isEdit]);

  const butuhPasangan = isSektorGanda(form.sektor);
  const atletOptions = useMemo(() => options, [options]);

  const updateField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "sektor" && !isSektorGanda(value)) next.uidPasangan = "";
      return next;
    });
  };

  const kembali = () => {
    const params = new URLSearchParams({
      kategori: form.kategori || "NASIONAL",
      usia: form.kelompokUsia || "U15",
    });
    if (form.sektor) params.set("sektor", form.sektor);
    navigate(`/ranking?${params.toString()}`);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (
      !form.kategori ||
      !form.kelompokUsia ||
      !form.sektor ||
      !form.uidAtlet ||
      !form.tanggalUpdate ||
      form.rank === "" ||
      form.skorTotal === ""
    ) {
      setError("Lengkapi seluruh kolom wajib terlebih dahulu.");
      return;
    }
    if (butuhPasangan && !form.uidPasangan) {
      setError("Pasangan wajib diisi untuk sektor ganda.");
      return;
    }
    if (Number(form.rank) < 1 || Number(form.skorTotal) < 0) {
      setError("Rank minimal 1 dan skor total tidak boleh negatif.");
      return;
    }

    const payload = {
      kategori: form.kategori,
      kelompokUsia: form.kelompokUsia,
      sektor: form.sektor,
      uidAtlet: form.uidAtlet,
      uidPasangan: butuhPasangan ? form.uidPasangan : null,
      tanggalUpdate: form.tanggalUpdate,
      rank: Number(form.rank),
      skorTotal: Number(form.skorTotal),
    };

    setSaving(true);
    try {
      if (isEdit) await rankingApi.updateRanking(uidRanking, payload);
      else await rankingApi.createRanking(payload);
      kembali();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menyimpan data ranking.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError("");
    try {
      await rankingApi.deleteRanking(uidRanking);
      setDeleteOpen(false);
      kembali();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menghapus data ranking.");
    } finally {
      setDeleting(false);
    }
  };

  const renderAthleteOptions = () => (
    <>
      <option value="">Pilih atlet...</option>
      {atletOptions.map((atlet) => (
        <option key={atlet.uidAtlet} value={atlet.uidAtlet}>
          {atlet.namaLengkap} • {atlet.idPbsi}
        </option>
      ))}
    </>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted">
        <Loader2 className="h-5 w-5 animate-spin" />
        Menyiapkan form ranking...
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-6 bg-surface px-4 md:px-6 py-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={kembali}
            className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </button>
          <h1 className="mt-3 text-xl font-bold text-ink md:text-2xl">
            {isEdit ? "Edit Ranking" : "Update Rank"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Catat peringkat dan skor total atlet sesuai data resmi PBSI.
          </p>
        </div>
        {isEdit && canManage && (
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            aria-label="Hapus data ranking"
            className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline">Hapus</span>
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-white p-4 md:grid-cols-2 md:p-6"
      >
        <Field label="Kategori Ranking">
          <select
            value={form.kategori}
            onChange={(event) => updateField("kategori", event.target.value)}
            className={controlClass}
          >
            {KATEGORI_RANKING.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Kategori Usia">
          <select
            value={form.kelompokUsia}
            onChange={(event) =>
              updateField("kelompokUsia", event.target.value)
            }
            className={controlClass}
          >
            {KELOMPOK_USIA_RANKING.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Sektor Atlet">
          <select
            value={form.sektor}
            onChange={(event) => updateField("sektor", event.target.value)}
            className={controlClass}
          >
            <option value="">Pilih sektor...</option>
            {SEKTOR_RANKING.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Tanggal Update">
          <input
            type="date"
            value={form.tanggalUpdate}
            onChange={(event) =>
              updateField("tanggalUpdate", event.target.value)
            }
            className={controlClass}
          />
        </Field>

        <Field label="Nama Atlet">
          <select
            value={form.uidAtlet}
            onChange={(event) => updateField("uidAtlet", event.target.value)}
            className={controlClass}
          >
            {renderAthleteOptions()}
          </select>
        </Field>

        {butuhPasangan && (
          <Field
            label="Nama Pasangan"
            hint="Sektor ganda memakai satu rank dan satu skor untuk pasangan."
          >
            <select
              value={form.uidPasangan}
              onChange={(event) =>
                updateField("uidPasangan", event.target.value)
              }
              className={controlClass}
            >
              <option value="">Pilih pasangan...</option>
              {atletOptions
                .filter((atlet) => atlet.uidAtlet !== form.uidAtlet)
                .map((atlet) => (
                  <option key={atlet.uidAtlet} value={atlet.uidAtlet}>
                    {atlet.namaLengkap} • {atlet.idPbsi}
                  </option>
                ))}
            </select>
          </Field>
        )}

        {/* Baris dedicated untuk Rank & Skor Total */}
        <div className="grid grid-cols-1 gap-4 border-t border-line pt-4 sm:grid-cols-2 md:col-span-2">
          <Field label="Rank">
            <input
              type="number"
              min="1"
              value={form.rank}
              onChange={(event) => updateField("rank", event.target.value)}
              placeholder="Contoh: 12"
              className={controlClass}
            />
          </Field>

          <Field label="Skor Total">
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.skorTotal}
              onChange={(event) => updateField("skorTotal", event.target.value)}
              placeholder="Contoh: 15420.5"
              className={controlClass}
            />
          </Field>
        </div>

        <div className="flex items-center gap-3 pt-2 md:col-span-2">
          <button
            type="button"
            onClick={kembali}
            className="rounded-lg border border-muted px-6 py-2.5 text-sm font-semibold text-muted hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-brand px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Simpan Ranking
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Hapus Data Ranking"
        message="Data ranking ini akan disembunyikan dan tidak lagi tampil di klasemen."
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  );
}
