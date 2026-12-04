import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ClipboardCheck,
  FileText,
  Info,
  Loader2,
  Swords,
  Trophy,
} from 'lucide-react';
import { matchReportApi } from '../api/match-report.api';
import {
  ROUND_LABEL,
  formatDate,
  formatDateRange,
  getSectorMeta,
  toDateInputValue,
} from '../constants';

const controlClass =
  'w-full h-11 px-3.5 text-sm bg-surface/50 border border-brand/25 rounded-lg text-ink placeholder:text-muted/70 transition focus:bg-white focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-surface disabled:text-muted';

const EMPTY_FORM = {
  babak: '',
  tanggalBabak: '',
  namaLawan: '',
  namaPasanganLawan: '',
  asalKlubLawan: '',
  walkover: false,
  skorSet1Kita: '',
  skorSet1Lawan: '',
  skorSet2Kita: '',
  skorSet2Lawan: '',
  skorSet3Kita: '',
  skorSet3Lawan: '',
  catatan: '',
};

const toNullableNumber = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

export default function MatchRoundFormPage() {
  const { athleteId, uidHistori, uidBabak } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isEdit = Boolean(uidBabak);
  const originState = location.state || null;

  const [report, setReport] = useState(null);
  const [round, setRound] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const detailPath = athleteId
    ? `/atlet/${athleteId}/laporan/${uidHistori}`
    : `/laporan-pertandingan/${uidHistori}`;

  const backPath = isEdit
    ? detailPath
    : athleteId
      ? `/atlet/${athleteId}?tab=pertandingan`
      : detailPath;

  const goBack = () => {
    if (originState) navigate(backPath, { state: originState });
    else navigate(backPath);
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = athleteId
          ? await matchReportApi.fetchAthleteReport(athleteId, uidHistori)
          : await matchReportApi.fetchReport(uidHistori);
        if (cancelled) return;

        const data = res.data.data;
        setReport(data);

        if (isEdit) {
          const found = (data.babakList || []).find(
            (item) => item.uidBabak === uidBabak,
          );
          if (!found) {
            setError('Data babak tidak ditemukan pada laporan ini.');
          } else {
            setRound(found);
            setForm({
              babak: found.babak,
              tanggalBabak: toDateInputValue(found.tanggalBabak),
              namaLawan: found.namaLawan || '',
              namaPasanganLawan: found.namaPasanganLawan || '',
              asalKlubLawan: found.asalKlubLawan || '',
              walkover: found.hasil === 'Walkover',
              skorSet1Kita: String(found.skorSet1Kita ?? ''),
              skorSet1Lawan: String(found.skorSet1Lawan ?? ''),
              skorSet2Kita: String(found.skorSet2Kita ?? ''),
              skorSet2Lawan: String(found.skorSet2Lawan ?? ''),
              skorSet3Kita:
                found.skorSet3Kita === null || found.skorSet3Kita === undefined
                  ? ''
                  : String(found.skorSet3Kita),
              skorSet3Lawan:
                found.skorSet3Lawan === null || found.skorSet3Lawan === undefined
                  ? ''
                  : String(found.skorSet3Lawan),
              catatan: found.catatan || '',
            });
          }
        } else {
          const available = data.availableRounds || [];
          setForm((prev) => ({ ...prev, babak: available[0] || '' }));
        }
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message || 'Gagal memuat data laporan pertandingan.',
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [athleteId, uidHistori, uidBabak, isEdit]);

  const sectorMeta = getSectorMeta(report?.sektor);
  const availableRounds = report?.availableRounds || [];
  const noAvailableRound = !isEdit && availableRounds.length === 0;

  const minDate = toDateInputValue(report?.pertandingan?.tanggalMulai);
  const maxDate = toDateInputValue(report?.pertandingan?.tanggalBerakhir);

  const setInfo = useMemo(() => {
    if (!report) return '';
    return report.pasangan
      ? `${report.atletUtama?.namaLengkap || '-'} / ${report.pasangan.namaLengkap}`
      : report.atletUtama?.namaLengkap || '-';
  }, [report]);

  const scoreState = useMemo(() => {
    const set1Kita = toNullableNumber(form.skorSet1Kita);
    const set1Lawan = toNullableNumber(form.skorSet1Lawan);
    const set2Kita = toNullableNumber(form.skorSet2Kita);
    const set2Lawan = toNullableNumber(form.skorSet2Lawan);
    const set3Kita = toNullableNumber(form.skorSet3Kita);
    const set3Lawan = toNullableNumber(form.skorSet3Lawan);

    const set1Ready = set1Kita !== null && set1Lawan !== null;
    const set2Ready = set2Kita !== null && set2Lawan !== null;
    const set1Tie = set1Ready && set1Kita === set1Lawan;
    const set2Tie = set2Ready && set2Kita === set2Lawan;
    const set1Won = set1Ready && set1Kita > set1Lawan;
    const set2Won = set2Ready && set2Kita > set2Lawan;
    const needSet3 =
      set1Ready &&
      set2Ready &&
      !set1Tie &&
      !set2Tie &&
      set1Won !== set2Won;

    const set3Ready = set3Kita !== null && set3Lawan !== null;
    const set3Tie = set3Ready && set3Kita === set3Lawan;

    let result = null;
    if (form.walkover) {
      result = 'Walkover';
    } else if (set1Ready && set2Ready && !set1Tie && !set2Tie) {
      if (set1Won === set2Won) {
        result = set1Won ? 'Menang' : 'Kalah';
      } else if (set3Ready && !set3Tie) {
        result = set3Kita > set3Lawan ? 'Menang' : 'Kalah';
      }
    }

    return {
      set1Ready,
      set2Ready,
      set1Tie,
      set2Tie,
      needSet3,
      set3Ready,
      set3Tie,
      result,
    };
  }, [form]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleScoreChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      const set1Kita = toNullableNumber(next.skorSet1Kita);
      const set1Lawan = toNullableNumber(next.skorSet1Lawan);
      const set2Kita = toNullableNumber(next.skorSet2Kita);
      const set2Lawan = toNullableNumber(next.skorSet2Lawan);
      const set1Ready = set1Kita !== null && set1Lawan !== null;
      const set2Ready = set2Kita !== null && set2Lawan !== null;
      const split =
        set1Ready &&
        set2Ready &&
        set1Kita !== set1Lawan &&
        set2Kita !== set2Lawan &&
        set1Kita > set1Lawan !== set2Kita > set2Lawan;

      if (!split) {
        next.skorSet3Kita = '';
        next.skorSet3Lawan = '';
      }
      return next;
    });
  };

  const handleWalkover = (checked) => {
    setForm((prev) => ({
      ...prev,
      walkover: checked,
      ...(checked
        ? {
            skorSet1Kita: '',
            skorSet1Lawan: '',
            skorSet2Kita: '',
            skorSet2Lawan: '',
            skorSet3Kita: '',
            skorSet3Lawan: '',
          }
        : {}),
    }));
  };

  const validateScores = () => {
    if (form.walkover) return '';
    if (!scoreState.set1Ready || !scoreState.set2Ready) {
      return 'Skor set 1 dan set 2 wajib diisi.';
    }
    if (scoreState.set1Tie || scoreState.set2Tie) {
      return 'Skor set tidak boleh seri.';
    }
    if (scoreState.needSet3) {
      if (!scoreState.set3Ready) {
        return 'Skor set 3 wajib diisi karena kedudukan 1-1.';
      }
      if (scoreState.set3Tie) {
        return 'Skor set tidak boleh seri.';
      }
    }
    return '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!isEdit && !form.babak) {
      setError('Pilih babak yang akan diinput.');
      return;
    }
    if (!form.namaLawan.trim()) {
      setError('Nama lawan wajib diisi.');
      return;
    }

    const scoreError = validateScores();
    if (scoreError) {
      setError(scoreError);
      return;
    }

    const payload = {
      tanggalBabak: form.tanggalBabak || null,
      namaLawan: form.namaLawan.trim(),
      namaPasanganLawan: form.namaPasanganLawan.trim() || null,
      asalKlubLawan: form.asalKlubLawan.trim() || null,
      walkover: form.walkover,
      skorSet1Kita: form.walkover
        ? null
        : toNullableNumber(form.skorSet1Kita),
      skorSet1Lawan: form.walkover
        ? null
        : toNullableNumber(form.skorSet1Lawan),
      skorSet2Kita: form.walkover
        ? null
        : toNullableNumber(form.skorSet2Kita),
      skorSet2Lawan: form.walkover
        ? null
        : toNullableNumber(form.skorSet2Lawan),
      skorSet3Kita:
        form.walkover || !scoreState.needSet3
          ? null
          : toNullableNumber(form.skorSet3Kita),
      skorSet3Lawan:
        form.walkover || !scoreState.needSet3
          ? null
          : toNullableNumber(form.skorSet3Lawan),
      catatan: form.catatan,
    };

    setSaving(true);
    try {
      if (isEdit) {
        await matchReportApi.updateRound(uidHistori, uidBabak, payload);
      } else {
        await matchReportApi.addRound(uidHistori, {
          ...payload,
          babak: form.babak,
        });
      }

      if (isEdit) {
        navigate(detailPath, {
          state: { ...originState, notice: 'Babak pertandingan berhasil diperbarui.' },
        });
      } else if (athleteId) {
        navigate(`/atlet/${athleteId}?tab=pertandingan`, {
          state: { notice: 'Babak pertandingan berhasil disimpan.' },
        });
      } else {
        navigate(detailPath, {
          state: { ...originState, notice: 'Babak pertandingan berhasil disimpan.' },
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.message ||
          'Gagal menyimpan babak pertandingan.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted">
        <Loader2 className="w-5 h-5 animate-spin" />
        Memuat data babak...
      </div>
    );
  }

  if (!report) {
    return (
      <div className="bg-surface px-4 md:px-6 py-6">
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error || 'Laporan pertandingan tidak ditemukan.'}
        </div>
        <button
          type="button"
          onClick={goBack}
          className="mt-4 flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-6 bg-surface px-4 md:px-6 py-6">
      {/* Header Halaman */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={goBack}
          className="flex items-center gap-1.5 self-start text-brand font-semibold text-sm hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>
        <div>
          <h1 className="text-2xl md:text-[32px] font-bold tracking-tight leading-tight text-ink">
            {isEdit ? 'Edit Babak Pertandingan' : 'Input Babak Pertandingan'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Data turnamen dan atlet bersifat tetap. Isi detail lawan dan hasil babak di lapangan.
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
          {/* SECTION 1: Jadwal & Babak */}
          <section className="space-y-4">
            <SectionHeader icon={Calendar} title="Informasi Babak" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field label="Babak" required={!isEdit}>
                {isEdit ? (
                  <input
                    type="text"
                    value={ROUND_LABEL[form.babak] || form.babak}
                    readOnly
                    disabled
                    className={controlClass}
                  />
                ) : (
                  <select
                    value={form.babak}
                    onChange={(e) => handleChange('babak', e.target.value)}
                    disabled={noAvailableRound}
                    className={controlClass}
                  >
                    <option value="">Pilih babak...</option>
                    {availableRounds.map((babak) => (
                      <option key={babak} value={babak}>
                        {ROUND_LABEL[babak] || babak}
                      </option>
                    ))}
                  </select>
                )}
              </Field>

              <Field label="Tanggal Babak">
                <input
                  type="date"
                  value={form.tanggalBabak}
                  min={minDate || undefined}
                  max={maxDate || undefined}
                  onChange={(e) => handleChange('tanggalBabak', e.target.value)}
                  className={controlClass}
                />
              </Field>
            </div>
          </section>

          {/* SECTION 2: Data Lawan */}
          <section className="space-y-4">
            <SectionHeader icon={Swords} title="Identitas Lawan" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field label="Nama Lawan" required>
                <input
                  type="text"
                  value={form.namaLawan}
                  onChange={(e) => handleChange('namaLawan', e.target.value)}
                  placeholder="Nama pemain lawan"
                  className={controlClass}
                />
              </Field>
              <Field label="Nama Pasangan Lawan">
                <input
                  type="text"
                  value={form.namaPasanganLawan}
                  onChange={(e) =>
                    handleChange('namaPasanganLawan', e.target.value)
                  }
                  placeholder="Kosongkan untuk tunggal"
                  className={controlClass}
                />
              </Field>
            </div>

            <Field label="Asal Klub Lawan">
              <input
                type="text"
                value={form.asalKlubLawan}
                onChange={(e) => handleChange('asalKlubLawan', e.target.value)}
                placeholder="Nama klub lawan"
                className={controlClass}
              />
            </Field>
          </section>

          {/* SECTION 3: Skor Pertandingan (Matriks Horizontal seperti Gambar) */}
          <section className="space-y-4">
            <SectionHeader icon={Trophy} title="Skor Pertandingan" />

            <label className="flex items-center gap-2.5 rounded-lg border border-brand/25 bg-surface/50 px-3.5 py-3 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={form.walkover}
                onChange={(e) => handleWalkover(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
              Walkover (lawan tidak hadir / atlet mundur)
            </label>

            {form.walkover ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Walkover dicatat sebagai kalah. Skor tidak perlu diisi.
              </p>
            ) : (
              <div className="space-y-3.5 pt-1">
                {/* Header Kolom ATLET KITA vs LAWAN */}
                <div className="hidden sm:grid sm:grid-cols-[170px_1fr_36px_1fr] sm:items-center sm:gap-5">
                  <div />
                  <p className="text-center text-[11px] font-bold tracking-wider text-ink uppercase">
                    Atlet Kita
                  </p>
                  <div />
                  <p className="text-center text-[11px] font-bold tracking-wider text-ink uppercase">
                    Lawan
                  </p>
                </div>

                <ScoreRow
                  label="Skor Set 1"
                  kitaField="skorSet1Kita"
                  lawanField="skorSet1Lawan"
                  kita={form.skorSet1Kita}
                  lawan={form.skorSet1Lawan}
                  onChange={handleScoreChange}
                />
                <ScoreRow
                  label="Skor Set 2"
                  kitaField="skorSet2Kita"
                  lawanField="skorSet2Lawan"
                  kita={form.skorSet2Kita}
                  lawan={form.skorSet2Lawan}
                  onChange={handleScoreChange}
                />

                {scoreState.needSet3 ? (
                  <ScoreRow
                    label="Skor Set 3"
                    kitaField="skorSet3Kita"
                    lawanField="skorSet3Lawan"
                    kita={form.skorSet3Kita}
                    lawan={form.skorSet3Lawan}
                    onChange={handleScoreChange}
                  />
                ) : (
                  <p className="text-xs text-muted">
                    Set 3 hanya dibutuhkan bila kedudukan set 1 dan set 2 imbang
                    1-1.
                  </p>
                )}
              </div>
            )}
          </section>

          {/* SECTION 4: Hasil & Evaluasi */}
          <section className="space-y-4">
            <SectionHeader icon={ClipboardCheck} title="Hasil & Evaluasi" />

            <Field label="Hasil Babak">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex h-11 items-center rounded-lg border px-5 text-sm font-bold ${
                    scoreState.result
                      ? 'border-brand bg-brand text-white shadow-xs'
                      : 'border-brand/25 bg-surface/50 text-muted'
                  }`}
                >
                  {scoreState.result || 'Belum ditentukan'}
                </span>
                <span className="text-xs text-muted">
                  Hasil dihitung otomatis dari skor.
                </span>
              </div>
            </Field>

            <Field label="Catatan Evaluasi">
              <textarea
                value={form.catatan}
                onChange={(e) => handleChange('catatan', e.target.value)}
                rows={4}
                placeholder="Catatan evaluasi babak (boleh kosong)"
                className="w-full rounded-lg border border-brand/25 bg-surface/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
            </Field>
          </section>

          {noAvailableRound && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Tidak ada babak tersisa. Babak final sudah tercatat, seluruh babak
              sudah diinput, atau babak terakhir berakhir kalah/walkover.
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-line pt-5">
            <button
              type="button"
              onClick={goBack}
              className="rounded-lg border border-brand/40 px-7 py-2.5 text-sm font-bold text-brand transition hover:bg-brand/5"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || noAvailableRound}
              className="flex items-center justify-center gap-2 rounded-lg bg-brand px-8 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-dark disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan Babak
            </button>
          </div>
        </form>

        {/* PANEL INFORMASI TETAP (Sticky di desktop) */}
        <aside className="xl:sticky xl:top-6 flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 md:p-6 shadow-xs">
          <SectionHeader icon={FileText} title="Informasi Tetap" />

          <div className="flex flex-col divide-y divide-line">
            <InfoRow
              label="Turnamen"
              value={report.pertandingan?.namaPertandingan}
            />
            <InfoRow
              label="Tanggal"
              value={formatDateRange(
                report.pertandingan?.tanggalMulai,
                report.pertandingan?.tanggalBerakhir,
              )}
            />
            <InfoRow
              label="Level"
              value={report.pertandingan?.levelPertandingan}
            />
            <InfoRow
              label="Lokasi"
              value={report.pertandingan?.lokasiPertandingan}
            />
            <InfoRow label="Atlet" value={setInfo} />
            <InfoRow
              label="Sektor"
              value={`${report.sektor} - ${sectorMeta?.label || '-'}`}
            />
            <InfoRow label="Kelompok Usia" value={report.kelompokUsia} />
            <InfoRow
              label="Babak Terakhir"
              value={
                report.babakTerakhir
                  ? ROUND_LABEL[report.babakTerakhir] || report.babakTerakhir
                  : 'Belum ada'
              }
            />
            {isEdit && round?.tanggalBabak && (
              <InfoRow
                label="Tanggal Tersimpan"
                value={formatDate(round.tanggalBabak)}
              />
            )}
          </div>

          <div className="flex gap-2.5 rounded-xl border border-brand/15 bg-surface/70 p-3.5 text-xs leading-relaxed text-muted">
            <Info className="w-4 h-4 flex-shrink-0 text-brand mt-0.5" />
            <span>
              Walkover dicatat sebagai kalah dan menutup babak berikutnya. Hasil
              babak dihitung dari skor set.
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

function ScoreRow({ label, kita, lawan, onChange, kitaField, lawanField }) {
  return (
    <div className="flex flex-col gap-2 sm:grid sm:grid-cols-[170px_1fr_36px_1fr] sm:items-center sm:gap-5">
      <label
        htmlFor={kitaField}
        className="text-xs font-bold text-ink sm:text-sm"
      >
        {label}
      </label>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:contents">
        <input
          id={kitaField}
          type="number"
          min="0"
          max="30"
          value={kita}
          onChange={(e) => onChange(kitaField, e.target.value)}
          placeholder="0"
          className="h-11 sm:h-12 w-full rounded-lg border border-brand/25 bg-surface/50 px-3 text-center text-base sm:text-lg font-bold text-ink transition focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
        />

        <span className="text-center text-xs font-extrabold tracking-wider text-ink">
          VS
        </span>

        <input
          id={lawanField}
          type="number"
          min="0"
          max="30"
          value={lawan}
          onChange={(e) => onChange(lawanField, e.target.value)}
          placeholder="0"
          className="h-11 sm:h-12 w-full rounded-lg border border-brand/25 bg-surface/50 px-3 text-center text-base sm:text-lg font-bold text-ink transition focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
        />
      </div>
    </div>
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