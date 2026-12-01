import { useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import Modal from '../../../components/common/Modal';
import Pagination from '../../../components/common/Pagination';
import { controlClass } from '../../../components/common/formStyles';
import { physicalTestApi } from '../api/physical-test.api';
import {
  GENDER_OPTIONS,
  KATEGORI_ORDER,
  OPERATOR_OPTIONS,
  formatTanggal,
  todayInputValue,
} from '../constants';

const PAGE_SIZE = 20;

const emptyTier = () => ({
  kategori: 'Average',
  operator: '>=',
  nilai: '',
  skor: '',
});

const emptyForm = () => ({
  uidJenisTes: '',
  uidSubTes: '',
  jenisKelamin: 'L',
  usiaMin: '',
  usiaMax: '',
  versi: String(new Date().getFullYear()),
  berlakuMulai: todayInputValue(),
  berlakuSampai: '',
  aktif: true,
  catatan: '',
  ambang: [emptyTier()],
});

const toForm = (row) => ({
  uidJenisTes: row.uidJenisTes,
  uidSubTes: row.uidSubTes || '',
  jenisKelamin: row.jenisKelamin,
  usiaMin: row.usiaMin,
  usiaMax: row.usiaMax,
  versi: row.versi,
  berlakuMulai: row.berlakuMulai,
  berlakuSampai: row.berlakuSampai || '',
  aktif: row.aktif,
  catatan: row.catatan || '',
  ambang: (row.ambang || []).map((tier) => ({
    kategori: tier.kategori,
    operator: tier.operator,
    nilai: tier.nilai ?? '',
    skor: tier.skor ?? '',
  })),
});

const toPayload = (form) => ({
  uidJenisTes: form.uidJenisTes,
  uidSubTes: form.uidSubTes || null,
  jenisKelamin: form.jenisKelamin,
  usiaMin: Number(form.usiaMin),
  usiaMax: Number(form.usiaMax),
  versi: form.versi,
  berlakuMulai: form.berlakuMulai,
  berlakuSampai: form.berlakuSampai || null,
  aktif: form.aktif,
  catatan: form.catatan,
  ambang: form.ambang.map((tier) => ({
    kategori: tier.kategori,
    operator: tier.operator,
    nilai: tier.operator === 'ELSE' ? null : Number(tier.nilai),
    skor: tier.skor === '' ? null : Number(tier.skor),
  })),
});

export default function StandardManager({ tests }) {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ totalItems: 0, totalPages: 1, page: 1 });
  const [page, setPage] = useState(1);
  const [filterTest, setFilterTest] = useState('');
  const [filterGender, setFilterGender] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await physicalTestApi.fetchStandards({
        uidJenisTes: filterTest || undefined,
        jenisKelamin: filterGender || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setRows(res.data.data.data);
      setMeta(res.data.data.meta);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Gagal memuat standar penilaian.',
      );
    } finally {
      setLoading(false);
    }
  }, [filterTest, filterGender, page]);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm(),
      uidJenisTes: filterTest || tests[0]?.uidJenisTes || '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm(toForm(row));
    setFormError('');
    setFormOpen(true);
  };

  const selectedTest = tests.find((test) => test.uidJenisTes === form.uidJenisTes);
  const subTestOptions = selectedTest?.subTesList || [];

  const updateTier = (index, patch) => {
    setForm((prev) => ({
      ...prev,
      ambang: prev.ambang.map((tier, tierIndex) =>
        tierIndex === index ? { ...tier, ...patch } : tier,
      ),
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!form.uidJenisTes) {
      setFormError('Jenis tes wajib dipilih.');
      return;
    }
    if (form.usiaMin === '' || form.usiaMax === '') {
      setFormError('Rentang usia wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      const payload = toPayload(form);
      if (editing) {
        await physicalTestApi.updateStandard(editing.uidStandarTes, payload);
      } else {
        await physicalTestApi.createStandard(payload);
      }
      setFormOpen(false);
      setEditing(null);
      await load();
    } catch (err) {
      const details = err.response?.data?.errors;
      setFormError(
        details?.map((item) => item.message).join(', ') ||
          err.response?.data?.message ||
          'Gagal menyimpan standar.',
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await physicalTestApi.deleteStandard(deleting.uidStandarTes);
      setDeleting(null);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus standar.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            value={filterTest}
            onChange={(event) => {
              setPage(1);
              setFilterTest(event.target.value);
            }}
            className={`${controlClass} sm:max-w-48`}
          >
            <option value="">Semua Jenis Tes</option>
            {tests.map((test) => (
              <option key={test.uidJenisTes} value={test.uidJenisTes}>
                {test.nama}
              </option>
            ))}
          </select>
          <select
            value={filterGender}
            onChange={(event) => {
              setPage(1);
              setFilterGender(event.target.value);
            }}
            className={`${controlClass} sm:max-w-40`}
          >
            <option value="">Semua</option>
            {GENDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          aria-label="Tambah Standar"
          className="flex items-center gap-2 self-start rounded bg-brand px-3 py-2.5 text-sm font-bold text-white hover:bg-brand-dark sm:px-4"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Standar</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted">
          <Loader2 className="w-5 h-5 animate-spin" />
          Memuat standar...
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-line bg-white px-6 py-12 text-center text-sm text-muted">
          Belum ada standar penilaian pada filter ini.
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-line bg-white md:block">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Tes</th>
                <th className="px-4 py-3">Jenis Kelamin</th>
                <th className="px-4 py-3">Usia</th>
                <th className="px-4 py-3">Versi</th>
                <th className="px-4 py-3">Berlaku</th>
                <th className="px-4 py-3">Tingkat</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.uidStandarTes}>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-ink">
                      {row.jenisTes?.nama || '-'}
                    </span>
                    {row.subTes && (
                      <span className="block text-xs text-muted">
                        {row.subTes.nama}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {row.jenisKelamin === 'L' ? 'Putra' : 'Putri'}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {row.usiaMin}-{row.usiaMax}
                  </td>
                  <td className="px-4 py-3 text-muted">{row.versi}</td>
                  <td className="px-4 py-3 text-muted">
                    {formatTanggal(row.berlakuMulai)}
                    {row.berlakuSampai
                      ? ` - ${formatTanggal(row.berlakuSampai)}`
                      : ' -'}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {(row.ambang || []).length} tingkat
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        row.aktif
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {row.aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        aria-label="Ubah standar"
                        className="rounded border border-line p-1.5 text-muted hover:bg-surface"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(row)}
                        aria-label="Hapus standar"
                        className="rounded border border-line p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 md:hidden">
          {rows.map((row) => (
            <div
              key={row.uidStandarTes}
              className="rounded-xl border border-line bg-white p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">
                    {row.jenisTes?.nama || '-'}
                  </p>
                  {row.subTes && (
                    <p className="text-xs text-muted">{row.subTes.nama}</p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                    row.aktif
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {row.aktif ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div>
                  <span className="block text-muted">Jenis Kelamin</span>
                  <span className="font-semibold text-ink">
                    {row.jenisKelamin === 'L' ? 'Putra' : 'Putri'}
                  </span>
                </div>
                <div>
                  <span className="block text-muted">Usia</span>
                  <span className="font-semibold text-ink">
                    {row.usiaMin}-{row.usiaMax}
                  </span>
                </div>
                <div>
                  <span className="block text-muted">Versi</span>
                  <span className="font-semibold text-ink">{row.versi}</span>
                </div>
                <div>
                  <span className="block text-muted">Tingkat</span>
                  <span className="font-semibold text-ink">
                    {(row.ambang || []).length} tingkat
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="block text-muted">Berlaku</span>
                  <span className="font-semibold text-ink">
                    {formatTanggal(row.berlakuMulai)}
                    {row.berlakuSampai
                      ? ` - ${formatTanggal(row.berlakuSampai)}`
                      : ' -'}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(row)}
                  aria-label="Ubah standar"
                  className="rounded border border-line p-1.5 text-muted hover:bg-surface"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(row)}
                  aria-label="Hapus standar"
                  className="rounded border border-line p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
        </>
      )}

      {!loading && meta.totalItems > PAGE_SIZE && (
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <Pagination
            currentPage={meta.page || page}
            totalPages={meta.totalPages || 1}
            totalItems={meta.totalItems}
            itemsPerPage={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="standar"
          />
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={saving ? () => {} : () => setFormOpen(false)}
        title={editing ? 'Ubah Standar Penilaian' : 'Tambah Standar Penilaian'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              disabled={saving}
              className="rounded border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              form="standard-form"
              disabled={saving}
              className="flex items-center gap-2 rounded bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan
            </button>
          </>
        }
      >
        <form id="standard-form" onSubmit={submit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Jenis Tes
              </label>
              <select
                value={form.uidJenisTes}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    uidJenisTes: event.target.value,
                    uidSubTes: '',
                  }))
                }
                className={controlClass}
              >
                <option value="">Pilih tes</option>
                {tests.map((test) => (
                  <option key={test.uidJenisTes} value={test.uidJenisTes}>
                    {test.nama}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Sub Tes (opsional)
              </label>
              <select
                value={form.uidSubTes}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    uidSubTes: event.target.value,
                  }))
                }
                className={controlClass}
                disabled={subTestOptions.length === 0}
              >
                <option value="">Berlaku untuk semua</option>
                {subTestOptions.map((subTest) => (
                  <option key={subTest.uidSubTes} value={subTest.uidSubTes}>
                    {subTest.nama}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Jenis Kelamin
              </label>
              <select
                value={form.jenisKelamin}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    jenisKelamin: event.target.value,
                  }))
                }
                className={controlClass}
              >
                {GENDER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-2 block text-sm font-semibold text-ink">
                  Usia Min
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.usiaMin}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      usiaMin: event.target.value,
                    }))
                  }
                  className={controlClass}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-ink">
                  Usia Max
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.usiaMax}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      usiaMax: event.target.value,
                    }))
                  }
                  className={controlClass}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Versi
              </label>
              <input
                type="text"
                value={form.versi}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, versi: event.target.value }))
                }
                className={controlClass}
              />
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={form.aktif}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      aktif: event.target.checked,
                    }))
                  }
                  className="accent-brand"
                />
                Standar aktif
              </label>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Berlaku Mulai
              </label>
              <input
                type="date"
                value={form.berlakuMulai}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    berlakuMulai: event.target.value,
                  }))
                }
                className={controlClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Berlaku Sampai
              </label>
              <input
                type="date"
                value={form.berlakuSampai}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    berlakuSampai: event.target.value,
                  }))
                }
                className={controlClass}
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">
                Tingkat Penilaian
              </span>
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    ambang: [...prev.ambang, emptyTier()],
                  }))
                }
                className="flex items-center gap-1 text-xs font-bold text-brand hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Tingkat
              </button>
            </div>

            <div className="space-y-2">
              {form.ambang.map((tier, index) => (
                <div
                  key={index}
                  className="grid grid-cols-2 gap-2 rounded-lg border border-line bg-surface p-3 sm:grid-cols-[1.4fr_0.9fr_1fr_0.9fr_auto]"
                >
                  <select
                    value={tier.kategori}
                    onChange={(event) =>
                      updateTier(index, { kategori: event.target.value })
                    }
                    className={controlClass}
                  >
                    {KATEGORI_ORDER.map((kategori) => (
                      <option key={kategori} value={kategori}>
                        {kategori}
                      </option>
                    ))}
                  </select>
                  <select
                    value={tier.operator}
                    onChange={(event) =>
                      updateTier(index, {
                        operator: event.target.value,
                        nilai:
                          event.target.value === 'ELSE' ? '' : tier.nilai,
                      })
                    }
                    className={controlClass}
                  >
                    {OPERATOR_OPTIONS.map((operator) => (
                      <option key={operator} value={operator}>
                        {operator}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="any"
                    disabled={tier.operator === 'ELSE'}
                    value={tier.nilai}
                    onChange={(event) =>
                      updateTier(index, { nilai: event.target.value })
                    }
                    placeholder="Nilai"
                    className={controlClass}
                  />
                  <input
                    type="number"
                    step="any"
                    value={tier.skor}
                    onChange={(event) =>
                      updateTier(index, { skor: event.target.value })
                    }
                    placeholder="Skor"
                    className={controlClass}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        ambang: prev.ambang.filter(
                          (_, tierIndex) => tierIndex !== index,
                        ),
                      }))
                    }
                    aria-label="Hapus tingkat"
                    className="col-span-2 justify-self-end rounded border border-line p-2 text-red-600 hover:bg-red-50 sm:col-span-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <p className="mt-2 text-xs text-muted">
              Urutkan dari kategori terbaik ke terburuk. Tingkat terakhir wajib
              memakai operator ELSE.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Catatan
            </label>
            <textarea
              rows={2}
              value={form.catatan}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, catatan: event.target.value }))
              }
              className={`${controlClass} h-auto py-2`}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus Standar"
        message={`Standar ${
          deleting?.jenisTes?.nama || ''
        } usia ${deleting?.usiaMin || ''}-${deleting?.usiaMax || ''} akan dihapus. Lanjutkan?`}
        loading={deleteLoading}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
