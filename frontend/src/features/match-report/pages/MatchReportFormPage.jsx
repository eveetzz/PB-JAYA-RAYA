import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Info,
  Layers,
  Loader2,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { athleteApi } from '../../athlete/api/athlete.api';
import { competitionApi } from '../../competition/api/competition.api';
import { formatDateRange } from '../../competition/constants';
import { matchReportApi } from '../api/match-report.api';
import {
  SECTOR_OPTIONS,
  getSectorMeta,
  isDoublesSector,
} from '../constants';

const controlClass =
  'w-full h-11 px-3.5 text-sm bg-surface/50 border border-brand/25 rounded-lg text-ink placeholder:text-muted/70 transition focus:bg-white focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-surface disabled:text-muted';

export default function MatchReportFormPage() {
  const { athleteId, uidPertandingan } = useParams();
  const navigate = useNavigate();
  const isTournamentFlow = Boolean(uidPertandingan);

  const [athlete, setAthlete] = useState(null);
  const [competitions, setCompetitions] = useState([]);
  const [athletes, setAthletes] = useState([]);

  const [form, setForm] = useState({
    uidPertandingan: uidPertandingan || '',
    uidAtlet: athleteId || '',
    sektor: '',
    uidPartnerAtlet: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const [athleteRes, competitionRes, athleteListRes] = await Promise.all([
          athleteId
            ? athleteApi.fetchAthleteById(athleteId)
            : Promise.resolve(null),
          competitionApi.fetchCompetitions({ status: 'semua', limit: 100 }),
          athleteApi.fetchAthletes({ status: 'Aktif', limit: 100, page: 1 }),
        ]);
        if (cancelled) return;

        setAthlete(athleteRes?.data?.data || null);
        setCompetitions(competitionRes.data.data?.data || []);
        setAthletes(athleteListRes.data.data?.data || []);
        if (uidPertandingan) {
          setForm((prev) => ({ ...prev, uidPertandingan }));
        }
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message || 'Gagal memuat data pendukung laporan.',
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [athleteId, uidPertandingan]);

  const selectedAthlete = isTournamentFlow
    ? athletes.find((item) => item.uidAtlet === form.uidAtlet) || null
    : athlete;
  const sectorMeta = getSectorMeta(form.sektor);
  const doubles = isDoublesSector(form.sektor);

  // Pasangan disaring menurut jenis kelamin sektor. Ganda campuran wajib
  // berpasangan putra-putri; ganda putra/putri wajib sesama jenis.
  const partnerOptions = useMemo(() => {
    if (!selectedAthlete || !sectorMeta || !doubles) return [];

    return athletes.filter((item) => {
      if (item.uidAtlet === selectedAthlete.uidAtlet) return false;
      if (item.statusAtlet !== 'Aktif') return false;

      if (sectorMeta.gender === 'Campuran') {
        return item.jenisKelamin !== selectedAthlete.jenisKelamin;
      }
      if (sectorMeta.gender === 'Putra') return item.jenisKelamin === 'L';
      if (sectorMeta.gender === 'Putri') return item.jenisKelamin === 'P';
      return true;
    });
  }, [athletes, selectedAthlete, sectorMeta, doubles]);

  const handleChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'sektor' && !isDoublesSector(value)) {
        next.uidPartnerAtlet = '';
      }
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (isTournamentFlow && !form.uidAtlet) {
      setError('Pilih atlet terlebih dahulu.');
      return;
    }
    if (!form.uidPertandingan) {
      setError('Pilih pertandingan terlebih dahulu.');
      return;
    }
    if (!form.sektor) {
      setError('Pilih sektor pertandingan terlebih dahulu.');
      return;
    }
    if (doubles && !form.uidPartnerAtlet) {
      setError('Sektor ganda wajib memilih pasangan.');
      return;
    }

    setSaving(true);
    try {
      const targetAthleteId = isTournamentFlow ? form.uidAtlet : athleteId;
      const res = await matchReportApi.createReport(targetAthleteId, {
        uidPertandingan: form.uidPertandingan,
        sektor: form.sektor,
        uidPartnerAtlet: form.uidPartnerAtlet || null,
      });

      const notice = 'Laporan pertandingan berhasil dibuat.';
      if (isTournamentFlow) {
        navigate(`/laporan-pertandingan/${res.data.data?.uidHistori}`, {
          state: { notice, from: 'tournament' },
        });
      } else {
        navigate(`/atlet/${athleteId}?tab=pertandingan`, { state: { notice } });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.message ||
          'Gagal membuat laporan pertandingan.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted">
        <Loader2 className="w-5 h-5 animate-spin" />
        Memuat data laporan...
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-6 bg-surface px-4 md:px-6 py-6">
      {/* Header Halaman */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() =>
            navigate(
              isTournamentFlow
                ? '/pertandingan'
                : `/atlet/${athleteId}?tab=pertandingan`,
            )
          }
          className="flex items-center gap-1.5 self-start text-brand font-semibold text-sm hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          {isTournamentFlow
            ? 'Kembali ke Daftar Turnamen'
            : 'Kembali ke Riwayat Pertandingan'}
        </button>
        <div>
          <h1 className="text-2xl md:text-[32px] font-bold tracking-tight leading-tight text-ink">
            Tambah Laporan Pertandingan
          </h1>
          <p className="mt-1 text-sm text-muted">
            {isTournamentFlow
              ? 'Pilih atlet dan sektor. Kelompok usia mengikuti sektor secara otomatis.'
              : 'Pilih turnamen dan sektor. Kelompok usia mengikuti sektor secara otomatis.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 items-start">
        {/* FORM UTAMA */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-8 rounded-2xl border border-line bg-white p-5 md:p-7 shadow-xs"
        >
          {/* SECTION 1: Turnamen */}
          <section className="space-y-4">
            <SectionHeader icon={Trophy} title="Turnamen" />
            <Field label="Pertandingan" required>
              <select
                value={form.uidPertandingan}
                onChange={(e) => handleChange('uidPertandingan', e.target.value)}
                disabled={isTournamentFlow}
                className={controlClass}
              >
                <option value="">Pilih pertandingan...</option>
                {competitions.map((competition) => (
                  <option
                    key={competition.uidPertandingan}
                    value={competition.uidPertandingan}
                  >
                    {competition.namaPertandingan} (
                    {formatDateRange(
                      competition.tanggalMulai,
                      competition.tanggalBerakhir,
                    )}
                    )
                  </option>
                ))}
              </select>
            </Field>

            {isTournamentFlow && (
              <Field label="Nama Atlet" required>
                <select
                  value={form.uidAtlet}
                  onChange={(e) => handleChange('uidAtlet', e.target.value)}
                  className={controlClass}
                >
                  <option value="">Pilih atlet...</option>
                  {athletes.map((item) => (
                    <option key={item.uidAtlet} value={item.uidAtlet}>
                      {item.namaLengkap} - {item.idPbsi || '-'}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </section>

          {/* SECTION 2: Kategori & Sektor */}
          <section className="space-y-4">
            <SectionHeader icon={Layers} title="Kategori Pertandingan" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field label="Sektor" required>
                <select
                  value={form.sektor}
                  onChange={(e) => handleChange('sektor', e.target.value)}
                  className={controlClass}
                >
                  <option value="">Pilih sektor...</option>
                  {SECTOR_OPTIONS.map((sector) => (
                    <option key={sector.value} value={sector.value}>
                      {sector.value} - {sector.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Kelompok Usia" hint="Otomatis dari sektor">
                <input
                  type="text"
                  value={sectorMeta?.kelompokUsia || ''}
                  placeholder="-"
                  readOnly
                  disabled
                  className={controlClass}
                />
              </Field>
            </div>
          </section>

          {/* SECTION 3: Pasangan (Khusus Sektor Ganda) */}
          {doubles && (
            <section className="space-y-4">
              <SectionHeader icon={Users} title="Pasangan Ganda" />
              <Field label="Pasangan" required>
                <select
                  value={form.uidPartnerAtlet}
                  onChange={(e) =>
                    handleChange('uidPartnerAtlet', e.target.value)
                  }
                  className={controlClass}
                >
                  <option value="">Pilih pasangan...</option>
                  {partnerOptions.map((partner) => (
                    <option key={partner.uidAtlet} value={partner.uidAtlet}>
                      {partner.namaLengkap} - {partner.idPbsi}
                    </option>
                  ))}
                </select>
              </Field>

              {partnerOptions.length === 0 && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Tidak ada atlet aktif yang cocok sebagai pasangan untuk sektor ini.
                </p>
              )}
            </section>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-line pt-5">
            <button
              type="button"
              onClick={() =>
                navigate(
                  isTournamentFlow
                    ? '/pertandingan'
                    : `/atlet/${athleteId}?tab=pertandingan`,
                )
              }
              className="rounded-lg border border-brand/40 px-7 py-2.5 text-sm font-bold text-brand transition hover:bg-brand/5"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-lg bg-brand px-8 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-dark disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan Laporan
            </button>
          </div>
        </form>

        {/* PANEL DATA ATLET (Sticky di desktop) */}
        <aside className="xl:sticky xl:top-6 flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 md:p-6 shadow-xs">
          <SectionHeader icon={UserCheck} title="Data Atlet" />

          <div className="flex flex-col divide-y divide-line">
            <InfoRow label="Nama" value={selectedAthlete?.namaLengkap} />
            <InfoRow label="ID PBSI" value={selectedAthlete?.idPbsi} />
            <InfoRow
              label="Jenis Kelamin"
              value={
                selectedAthlete?.jenisKelamin === 'L'
                  ? 'Laki-laki'
                  : selectedAthlete?.jenisKelamin === 'P'
                    ? 'Perempuan'
                    : '-'
              }
            />
            <InfoRow label="Klub" value={selectedAthlete?.klubSaatIni} />
          </div>

          <div className="flex gap-2.5 rounded-xl border border-brand/15 bg-surface/70 p-3.5 text-xs leading-relaxed text-muted">
            <Info className="w-4 h-4 flex-shrink-0 text-brand mt-0.5" />
            <span>
              Kelompok usia tidak dihitung dari tanggal lahir. Nilai ini mengikuti
              sektor pertandingan dan dikunci otomatis.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* --- Sub-Komponen --- */

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2 border-b border-brand/25 pb-2.5 text-brand">
      {Icon && <Icon className="h-4 w-4 flex-shrink-0" />}
      <h2 className="text-xs font-extrabold tracking-wider uppercase">
        {title}
      </h2>
    </div>
  );
}

function Field({ label, required = false, hint, children }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-bold text-ink">
        {label} {required && <span className="text-brand">*</span>}
        {hint && (
          <span className="ml-1 font-normal text-muted">({hint})</span>
        )}
      </span>
      {children}
    </label>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0">
      <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
        {label}
      </span>
      <span className="text-sm font-semibold text-ink">{value || '-'}</span>
    </div>
  );
}