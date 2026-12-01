import { useState } from 'react';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import Modal from '../../../components/common/Modal';
import { controlClass } from '../../../components/common/formStyles';
import { physicalTestApi } from '../api/physical-test.api';
import { ARAH_LABEL, MODE_LABEL } from '../constants';

const emptyTest = {
  kode: '',
  nama: '',
  deskripsi: '',
  satuan: '',
  arah: 'NAIK',
  urutan: 0,
  butuhSubTes: false,
  mode: 'THRESHOLD',
  aktif: true,
  parameterSchema: '[]',
  konfigurasi: '{}',
};

const stringify = (value, fallback) =>
  value ? JSON.stringify(value, null, 2) : fallback;

const parseJson = (value, label, fallback) => {
  if (!value || !value.trim()) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${label} bukan JSON yang valid.`);
  }
};

const emptySubTest = {
  kode: '',
  nama: '',
  mode: 'LOOKUP',
  urutan: 0,
  aktif: true,
  parameterSchema: '[]',
  konfigurasi: '{}',
};

export default function TestTypeManager({ tests, onChanged }) {
  const [testModal, setTestModal] = useState(false);
  const [editingTest, setEditingTest] = useState(null);
  const [testForm, setTestForm] = useState(emptyTest);
  const [testSaving, setTestSaving] = useState(false);
  const [testError, setTestError] = useState('');

  const [subTestOwner, setSubTestOwner] = useState(null);
  const [subTestForm, setSubTestForm] = useState(emptySubTest);
  const [editingSubTest, setEditingSubTest] = useState(null);
  const [subTestSaving, setSubTestSaving] = useState(false);
  const [subTestError, setSubTestError] = useState('');

  const [deletingTest, setDeletingTest] = useState(null);
  const [deletingSubTest, setDeletingSubTest] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const openTestCreate = () => {
    setEditingTest(null);
    setTestForm(emptyTest);
    setTestError('');
    setTestModal(true);
  };

  const openTestEdit = (test) => {
    setEditingTest(test);
    setTestForm({
      kode: test.kode,
      nama: test.nama,
      deskripsi: test.deskripsi || '',
      satuan: test.satuan,
      arah: test.arah,
      urutan: test.urutan,
      butuhSubTes: test.butuhSubTes,
      mode: test.mode || 'THRESHOLD',
      aktif: test.aktif,
      parameterSchema: stringify(test.parameterSchema, '[]'),
      konfigurasi: stringify(test.konfigurasi, '{}'),
    });
    setTestError('');
    setTestModal(true);
  };

  const submitTest = async (event) => {
    event.preventDefault();
    setTestError('');

    try {
      const payload = {
        kode: testForm.kode.trim().toUpperCase(),
        nama: testForm.nama,
        deskripsi: testForm.deskripsi,
        satuan: testForm.satuan,
        arah: testForm.arah,
        urutan: Number(testForm.urutan) || 0,
        butuhSubTes: testForm.butuhSubTes,
        mode: testForm.butuhSubTes ? null : testForm.mode,
        aktif: testForm.aktif,
        parameterSchema: parseJson(testForm.parameterSchema, 'Parameter', []),
        konfigurasi: parseJson(testForm.konfigurasi, 'Konfigurasi', null),
      };

      setTestSaving(true);
      if (editingTest) {
        await physicalTestApi.updateTest(editingTest.uidJenisTes, payload);
      } else {
        await physicalTestApi.createTest(payload);
      }
      setTestModal(false);
      setEditingTest(null);
      await onChanged();
    } catch (err) {
      setTestError(
        err.message ||
          err.response?.data?.message ||
          'Gagal menyimpan jenis tes.',
      );
    } finally {
      setTestSaving(false);
    }
  };

  const openSubTestCreate = (test) => {
    setSubTestOwner(test);
    setEditingSubTest(null);
    setSubTestForm(emptySubTest);
    setSubTestError('');
  };

  const openSubTestEdit = (test, subTest) => {
    setSubTestOwner(test);
    setEditingSubTest(subTest);
    setSubTestForm({
      kode: subTest.kode,
      nama: subTest.nama,
      mode: subTest.mode,
      urutan: subTest.urutan,
      aktif: subTest.aktif,
      parameterSchema: stringify(subTest.parameterSchema, '[]'),
      konfigurasi: stringify(subTest.konfigurasi, '{}'),
    });
    setSubTestError('');
  };

  const submitSubTest = async (event) => {
    event.preventDefault();
    setSubTestError('');

    try {
      const payload = {
        uidJenisTes: subTestOwner.uidJenisTes,
        kode: subTestForm.kode.trim().toUpperCase(),
        nama: subTestForm.nama,
        mode: subTestForm.mode,
        urutan: Number(subTestForm.urutan) || 0,
        aktif: subTestForm.aktif,
        parameterSchema: parseJson(
          subTestForm.parameterSchema,
          'Parameter',
          [],
        ),
        konfigurasi: parseJson(subTestForm.konfigurasi, 'Konfigurasi', null),
      };

      setSubTestSaving(true);
      if (editingSubTest) {
        await physicalTestApi.updateSubTest(
          editingSubTest.uidSubTes,
          payload,
        );
      } else {
        await physicalTestApi.createSubTest(payload);
      }
      await onChanged();
      setSubTestOwner(null);
      setEditingSubTest(null);
    } catch (err) {
      setSubTestError(
        err.message ||
          err.response?.data?.message ||
          'Gagal menyimpan sub tes.',
      );
    } finally {
      setSubTestSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteLoading(true);
    try {
      if (deletingTest) {
        await physicalTestApi.deleteTest(deletingTest.uidJenisTes);
      }
      if (deletingSubTest) {
        await physicalTestApi.deleteSubTest(deletingSubTest.uidSubTes);
      }
      setDeletingTest(null);
      setDeletingSubTest(null);
      await onChanged();
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Atur jenis tes, sub tes, parameter input, dan konfigurasi perhitungan.
        </p>
        <button
          type="button"
          onClick={openTestCreate}
          aria-label="Tambah Jenis Tes"
          className="flex items-center gap-2 self-start rounded bg-brand px-3 py-2.5 text-sm font-bold text-white hover:bg-brand-dark sm:px-4"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Jenis Tes</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {tests.map((test) => (
          <div
            key={test.uidJenisTes}
            className="flex flex-col gap-3 rounded-xl border border-line bg-white p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs font-bold uppercase tracking-wide text-brand">
                  {test.kode}
                </span>
                <h3 className="mt-1 truncate text-lg font-bold text-ink">
                  {test.nama}
                </h3>
                <p className="text-xs text-muted mt-1">
                  {test.satuan} • {ARAH_LABEL[test.arah] || test.arah}
                  {test.mode ? ` • ${MODE_LABEL[test.mode] || test.mode}` : ''}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                  test.aktif
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {test.aktif ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {(test.subTesList || []).map((subTest) => (
                <span
                  key={subTest.uidSubTes}
                  className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink"
                >
                  {subTest.nama}
                  <button
                    type="button"
                    onClick={() => openSubTestEdit(test, subTest)}
                    aria-label={`Ubah ${subTest.nama}`}
                    className="text-muted hover:text-brand"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingSubTest(subTest)}
                    aria-label={`Hapus ${subTest.nama}`}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
              <button
                type="button"
                onClick={() => openTestEdit(test)}
                aria-label={`Ubah ${test.nama}`}
                className="flex items-center gap-1.5 rounded border border-line px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-surface sm:px-3"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ubah Tes</span>
              </button>
              {test.butuhSubTes && (
                <button
                  type="button"
                  onClick={() => openSubTestCreate(test)}
                  aria-label={`Tambah sub tes pada ${test.nama}`}
                  className="flex items-center gap-1.5 rounded border border-brand/30 bg-brand/5 px-2.5 py-1.5 text-xs font-bold text-brand hover:bg-brand/10 sm:px-3"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tambah Sub Tes</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setDeletingTest(test)}
                aria-label={`Hapus ${test.nama}`}
                className="ml-auto flex items-center gap-1.5 rounded border border-line px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 sm:px-3"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Hapus</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal jenis tes */}
      <Modal
        open={testModal}
        onClose={testSaving ? () => {} : () => setTestModal(false)}
        title={editingTest ? 'Ubah Jenis Tes' : 'Tambah Jenis Tes'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setTestModal(false)}
              disabled={testSaving}
              className="rounded border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              form="test-type-form"
              disabled={testSaving}
              className="flex items-center gap-2 rounded bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {testSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan
            </button>
          </>
        }
      >
        <form id="test-type-form" onSubmit={submitTest} className="space-y-4">
          {testError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {testError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Kode
              </label>
              <input
                value={testForm.kode}
                onChange={(event) =>
                  setTestForm((prev) => ({ ...prev, kode: event.target.value }))
                }
                className={controlClass}
                placeholder="VERTICAL_JUMP"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Nama
              </label>
              <input
                value={testForm.nama}
                onChange={(event) =>
                  setTestForm((prev) => ({ ...prev, nama: event.target.value }))
                }
                className={controlClass}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Satuan Hasil
              </label>
              <input
                value={testForm.satuan}
                onChange={(event) =>
                  setTestForm((prev) => ({
                    ...prev,
                    satuan: event.target.value,
                  }))
                }
                className={controlClass}
                placeholder="cm / detik / repetisi"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Arah Penilaian
              </label>
              <select
                value={testForm.arah}
                onChange={(event) =>
                  setTestForm((prev) => ({ ...prev, arah: event.target.value }))
                }
                className={controlClass}
              >
                {Object.entries(ARAH_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Mode Hitung
              </label>
              <select
                value={testForm.mode}
                disabled={testForm.butuhSubTes}
                onChange={(event) =>
                  setTestForm((prev) => ({ ...prev, mode: event.target.value }))
                }
                className={controlClass}
              >
                {Object.entries(MODE_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Urutan
              </label>
              <input
                type="number"
                min={0}
                value={testForm.urutan}
                onChange={(event) =>
                  setTestForm((prev) => ({
                    ...prev,
                    urutan: event.target.value,
                  }))
                }
                className={controlClass}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={testForm.butuhSubTes}
              onChange={(event) =>
                setTestForm((prev) => ({
                  ...prev,
                  butuhSubTes: event.target.checked,
                }))
              }
              className="accent-brand"
            />
            Tes memakai sub tes (contoh: VO2 Max)
          </label>

          <label className="flex items-center gap-2 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={testForm.aktif}
              onChange={(event) =>
                setTestForm((prev) => ({
                  ...prev,
                  aktif: event.target.checked,
                }))
              }
              className="accent-brand"
            />
            Tes aktif dan tampil pada periode
          </label>

          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Deskripsi
            </label>
            <textarea
              rows={2}
              value={testForm.deskripsi}
              onChange={(event) =>
                setTestForm((prev) => ({
                  ...prev,
                  deskripsi: event.target.value,
                }))
              }
              className={`${controlClass} h-auto py-2`}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Parameter Input (JSON)
            </label>
            <textarea
              rows={6}
              value={testForm.parameterSchema}
              onChange={(event) =>
                setTestForm((prev) => ({
                  ...prev,
                  parameterSchema: event.target.value,
                }))
              }
              className="w-full rounded-lg border border-brand/25 bg-surface/50 px-3.5 py-2.5 font-mono text-xs text-ink focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
            <p className="mt-1 text-xs text-muted">
              Setiap field: key, label, tipe, satuan, wajib, min, max, step.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Konfigurasi Perhitungan (JSON)
            </label>
            <textarea
              rows={6}
              value={testForm.konfigurasi}
              onChange={(event) =>
                setTestForm((prev) => ({
                  ...prev,
                  konfigurasi: event.target.value,
                }))
              }
              className="w-full rounded-lg border border-brand/25 bg-surface/50 px-3.5 py-2.5 font-mono text-xs text-ink focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
            <p className="mt-1 text-xs text-muted">
              Dipakai mode THRESHOLD (parameterSumber), LOOKUP (kunci, tabel),
              atau FORMULA (sumberNilai, koefisien, konstanta).
            </p>
          </div>
        </form>
      </Modal>

      {/* Modal sub tes */}
      <Modal
        open={Boolean(subTestOwner)}
        onClose={subTestSaving ? () => {} : () => setSubTestOwner(null)}
        title={
          editingSubTest
            ? `Ubah Sub Tes ${editingSubTest.nama}`
            : `Tambah Sub Tes ${subTestOwner?.nama || ''}`
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setSubTestOwner(null)}
              disabled={subTestSaving}
              className="rounded border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              form="sub-test-form"
              disabled={subTestSaving}
              className="flex items-center gap-2 rounded bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {subTestSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan
            </button>
          </>
        }
      >
        <form id="sub-test-form" onSubmit={submitSubTest} className="space-y-4">
          {subTestError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {subTestError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Kode
              </label>
              <input
                value={subTestForm.kode}
                onChange={(event) =>
                  setSubTestForm((prev) => ({
                    ...prev,
                    kode: event.target.value,
                  }))
                }
                className={controlClass}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Nama
              </label>
              <input
                value={subTestForm.nama}
                onChange={(event) =>
                  setSubTestForm((prev) => ({
                    ...prev,
                    nama: event.target.value,
                  }))
                }
                className={controlClass}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Mode Hitung
              </label>
              <select
                value={subTestForm.mode}
                onChange={(event) =>
                  setSubTestForm((prev) => ({
                    ...prev,
                    mode: event.target.value,
                  }))
                }
                className={controlClass}
              >
                {Object.entries(MODE_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Urutan
              </label>
              <input
                type="number"
                min={0}
                value={subTestForm.urutan}
                onChange={(event) =>
                  setSubTestForm((prev) => ({
                    ...prev,
                    urutan: event.target.value,
                  }))
                }
                className={controlClass}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={subTestForm.aktif}
              onChange={(event) =>
                setSubTestForm((prev) => ({
                  ...prev,
                  aktif: event.target.checked,
                }))
              }
              className="accent-brand"
            />
            Sub tes aktif dan dapat dipilih
          </label>

          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Parameter Input (JSON)
            </label>
            <textarea
              rows={6}
              value={subTestForm.parameterSchema}
              onChange={(event) =>
                setSubTestForm((prev) => ({
                  ...prev,
                  parameterSchema: event.target.value,
                }))
              }
              className="w-full rounded-lg border border-brand/25 bg-surface/50 px-3.5 py-2.5 font-mono text-xs text-ink focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Konfigurasi Perhitungan (JSON)
            </label>
            <textarea
              rows={6}
              value={subTestForm.konfigurasi}
              onChange={(event) =>
                setSubTestForm((prev) => ({
                  ...prev,
                  konfigurasi: event.target.value,
                }))
              }
              className="w-full rounded-lg border border-brand/25 bg-surface/50 px-3.5 py-2.5 font-mono text-xs text-ink focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingTest || deletingSubTest)}
        title="Hapus Data Tes"
        message={`Data ${
          deletingTest?.nama || deletingSubTest?.nama || ''
        } akan dihapus. Lanjutkan?`}
        loading={deleteLoading}
        onClose={() => {
          setDeletingTest(null);
          setDeletingSubTest(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
