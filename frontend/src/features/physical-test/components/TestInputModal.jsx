import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from '../../../components/common/Modal';
import { controlClass } from '../../../components/common/formStyles';
import { physicalTestApi } from '../api/physical-test.api';
import {
  KATEGORI_STYLE,
  buildParameterDefaults,
  formatNilai,
} from '../constants';

const buildSchema = (test, subTest) =>
  subTest?.parameterSchema || test?.parameterSchema || [];

const isVisible = (field, parameter) => {
  if (!field.tampilJika) return true;
  return (
    String(parameter[field.tampilJika.field]) ===
    String(field.tampilJika.value)
  );
};

export default function TestInputModal({
  open,
  onClose,
  period,
  test,
  tests = [],
  athletes,
  initialAthlete,
  initialSubTes,
  onSaved,
}) {
  const [uidJenisTes, setUidJenisTes] = useState('');
  const [uidAtlet, setUidAtlet] = useState('');
  const [uidSubTes, setUidSubTes] = useState('');
  const [parameter, setParameter] = useState({});
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [tinggiBadan, setTinggiBadan] = useState('');
  const [beratBadan, setBeratBadan] = useState('');

  const canPickTest = tests.length > 0;
  const activeTest =
    (canPickTest
      ? tests.find((item) => item.uidJenisTes === uidJenisTes)
      : test) || null;

  const subTests = activeTest?.subTesList || [];
  const subTest = subTests.find((item) => item.uidSubTes === uidSubTes) || null;
  const schema = useMemo(
    () => buildSchema(activeTest, subTest),
    [activeTest, subTest],
  );

  useEffect(() => {
    if (!open) return;
    (async () => {
      const initialTest = test || tests[0] || null;
      setUidJenisTes(initialTest?.uidJenisTes || '');
      setUidAtlet(initialAthlete?.uidAtlet || '');
      setTinggiBadan(initialAthlete?.antropometri?.tinggiBadan ?? '');
      setBeratBadan(initialAthlete?.antropometri?.beratBadan ?? '');
      const initialSubs = initialTest?.subTesList || [];
      const firstActive =
        initialSubs.find((item) => item.aktif) || initialSubs[0];
      setUidSubTes(
        initialTest?.butuhSubTes
          ? initialSubTes || firstActive?.uidSubTes || ''
          : '',
      );
      setPreview(null);
      setPreviewError('');
      setError('');
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, test, initialAthlete, initialSubTes]);

  useEffect(() => {
    (async () => {
      setParameter(buildParameterDefaults(schema));
      setPreview(null);
      setPreviewError('');
    })();
  }, [schema]);

  const requiredFilled = useMemo(() => {
    return schema.every((field) => {
      if (!field.wajib || !isVisible(field, parameter)) return true;
      const value = parameter[field.key];
      return value !== '' && value !== null && value !== undefined;
    });
  }, [schema, parameter]);

  useEffect(() => {
    if (
      !open ||
      !uidAtlet ||
      !activeTest ||
      !requiredFilled ||
      (activeTest.butuhSubTes && !uidSubTes)
    ) {
      (async () => {
        setPreview(null);
      })();
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      setPreviewError('');
      try {
        const res = await physicalTestApi.previewResult(
          period.uidPeriodeTes,
          {
            uidAtlet,
            uidJenisTes: activeTest.uidJenisTes,
            uidSubTes: uidSubTes || null,
            parameter,
          },
        );
        if (!cancelled) setPreview(res.data.data);
      } catch (err) {
        if (!cancelled) {
          setPreview(null);
          setPreviewError(
            err.response?.data?.message || 'Gagal menghitung hasil tes.',
          );
        }
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    open,
    uidAtlet,
    uidSubTes,
    activeTest,
    period?.uidPeriodeTes,
    requiredFilled,
    parameter,
  ]);

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!uidAtlet) {
      setError('Pilih atlet terlebih dahulu.');
      return;
    }
    if (!preview) {
      setError('Lengkapi parameter agar hasil dapat dihitung.');
      return;
    }

    setSaving(true);
    try {
      await physicalTestApi.saveResult(period.uidPeriodeTes, {
        uidAtlet,
        uidJenisTes: activeTest.uidJenisTes,
        uidSubTes: uidSubTes || null,
        parameter,
        tinggiBadan,
        beratBadan,
      });
      await onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan hasil tes.');
    } finally {
      setSaving(false);
    }
  };

  if (!activeTest) return null;

  return (
    <Modal
      open={open}
      onClose={saving ? () => {} : onClose}
      title={`Input ${activeTest.nama}`}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2.5 rounded border border-line text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="submit"
            form="test-input-form"
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded bg-brand text-white text-sm font-bold hover:bg-brand-dark disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Simpan Hasil
          </button>
        </>
      }
    >
      <form id="test-input-form" onSubmit={submit} className="space-y-5">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {canPickTest && (
          <div>
            <label
              htmlFor="test-jenis"
              className="block mb-2 text-sm font-semibold text-ink"
            >
              Jenis Tes
            </label>
            <select
              id="test-jenis"
              value={uidJenisTes}
              onChange={(event) => {
                const next = tests.find(
                  (item) => item.uidJenisTes === event.target.value,
                );
                setUidJenisTes(event.target.value);
                const nextSubs = next?.subTesList || [];
                const firstActive =
                  nextSubs.find((item) => item.aktif) || nextSubs[0];
                setUidSubTes(next?.butuhSubTes ? firstActive?.uidSubTes || '' : '');
              }}
              className={controlClass}
            >
              {tests.map((item) => (
                <option key={item.uidJenisTes} value={item.uidJenisTes}>
                  {item.nama}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label
            htmlFor="test-atlet"
            className="block mb-2 text-sm font-semibold text-ink"
          >
            Atlet
          </label>
          <select
            id="test-atlet"
            value={uidAtlet}
            onChange={(event) => {
              const uid = event.target.value;
              const athlete = athletes.find(
                (item) => item.uidAtlet === uid,
              );
              setUidAtlet(uid);
              setTinggiBadan(athlete?.antropometri?.tinggiBadan ?? '');
              setBeratBadan(athlete?.antropometri?.beratBadan ?? '');
            }}
            className={controlClass}
          >
            <option value="">Pilih atlet</option>
            {athletes.map((athlete) => (
              <option key={athlete.uidAtlet} value={athlete.uidAtlet}>
                {athlete.namaLengkap} ({athlete.idPbsi}) • {athlete.usia} tahun
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">
            {period.jenisKelamin === 'L' ? 'Putra' : 'Putri'} • Pelaksanaan{' '}
            {period.tanggalPelaksanaan}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="antropometri-tinggi"
              className="block mb-2 text-sm font-semibold text-ink"
            >
              Tinggi Badan (cm)
            </label>
            <input
              id="antropometri-tinggi"
              type="number"
              min="0"
              max="250"
              step="0.1"
              placeholder="Contoh: 172"
              value={tinggiBadan}
              onChange={(event) => setTinggiBadan(event.target.value)}
              className={controlClass}
            />
          </div>
          <div>
            <label
              htmlFor="antropometri-berat"
              className="block mb-2 text-sm font-semibold text-ink"
            >
              Berat Badan (kg)
            </label>
            <input
              id="antropometri-berat"
              type="number"
              min="0"
              max="300"
              step="0.1"
              placeholder="Contoh: 58"
              value={beratBadan}
              onChange={(event) => setBeratBadan(event.target.value)}
              className={controlClass}
            />
          </div>
          <p className="sm:col-span-2 text-xs text-muted">
            Tinggi dan berat badan dicatat sekali per periode. Data ini hanya
            untuk pemantauan perkembangan dan tidak memengaruhi hasil tes.
          </p>
        </div>

        {activeTest.butuhSubTes && (
          <div>
            <span className="block mb-2 text-sm font-semibold text-ink">
              Metode Tes
            </span>
            <div className="flex flex-wrap gap-2">
              {subTests.map((item) => (
                <button
                  key={item.uidSubTes}
                  type="button"
                  disabled={!item.aktif}
                  onClick={() => setUidSubTes(item.uidSubTes)}
                  className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                    uidSubTes === item.uidSubTes
                      ? 'border-brand bg-brand/5 text-brand'
                      : 'border-line text-ink hover:bg-surface'
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  {item.nama}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {schema
            .filter((field) => isVisible(field, parameter))
            .map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`param-${field.key}`}
                  className="block mb-2 text-sm font-semibold text-ink"
                >
                  {field.label}
                  {field.satuan ? ` (${field.satuan})` : ''}
                </label>
                {field.tipe === 'select' ? (
                  <select
                    id={`param-${field.key}`}
                    value={parameter[field.key] ?? ''}
                    onChange={(event) =>
                      setParameter((prev) => ({
                        ...prev,
                        [field.key]: event.target.value,
                      }))
                    }
                    className={controlClass}
                  >
                    {(field.opsi || []).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`param-${field.key}`}
                    type={field.tipe === 'text' ? 'text' : 'number'}
                    inputMode="decimal"
                    step={field.step ?? (field.tipe === 'integer' ? 1 : 'any')}
                    min={field.min}
                    max={field.max}
                    value={parameter[field.key] ?? ''}
                    onChange={(event) =>
                      setParameter((prev) => ({
                        ...prev,
                        [field.key]: event.target.value,
                      }))
                    }
                    className={controlClass}
                  />
                )}
              </div>
            ))}
        </div>

        <div className="rounded-xl border border-line bg-surface px-4 py-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">Hasil</span>
            {previewLoading && (
              <Loader2 className="w-4 h-4 animate-spin text-muted" />
            )}
          </div>

          {previewError && (
            <p className="mt-2 text-sm text-red-700">{previewError}</p>
          )}

          {preview ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-xl font-bold text-ink">
                {formatNilai(preview.nilai, preview.satuan)}
              </span>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${
                  KATEGORI_STYLE[preview.kategori] ||
                  'border-line bg-white text-ink'
                }`}
              >
                {preview.kategori}
              </span>
              {preview.skor !== null && preview.skor !== undefined && (
                <span className="text-sm text-muted">
                  Skor {preview.skor}
                </span>
              )}
              <span className="text-xs text-muted">
                Standar usia {preview.standar?.usiaMin}-
                {preview.standar?.usiaMax} • {preview.usia} tahun
              </span>
            </div>
          ) : (
            !previewError && (
              <p className="mt-2 text-sm text-muted">
                Isi parameter untuk melihat hasil dan kategori secara langsung.
              </p>
            )
          )}
        </div>
      </form>
    </Modal>
  );
}
