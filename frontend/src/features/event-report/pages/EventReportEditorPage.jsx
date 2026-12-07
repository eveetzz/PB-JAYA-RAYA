import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Save,
  Trash2,
} from 'lucide-react';
import { controlClass, textareaClass } from '../../../components/common/formStyles';
import { useAuth } from '../../../context/AuthContext';
import { ROLES } from '../../../constants/role';
import { competitionApi } from '../../competition/api/competition.api';
import { eventReportApi } from '../api/event-report.api';

const EMPTY_FORM = { source: '', manualName: '', jabatan: '' };

const errorMessage = (err, fallback) =>
  err.response?.data?.message ||
  err.response?.data?.errors?.[0]?.message ||
  fallback;

const rowKey = (row) => row.uidPetugasLaporan || row.tempId;

const sourceValue = (row) => {
  if (row.uidPelatih) return `pelatih:${row.uidPelatih}`;
  if (row.uidOfficial) return `official:${row.uidOfficial}`;
  return 'manual';
};

export default function EventReportEditorPage() {
  const { uidPertandingan } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const restoredDraft = location.state?.draft || null;
  const { user } = useAuth();
  const canManage =
    user?.role === ROLES.ADMIN || user?.role === ROLES.MANAJEMEN;

  const [data, setData] = useState(null);
  const [rows, setRows] = useState([]);
  const [conclusion, setConclusion] = useState('');
  const [options, setOptions] = useState({
    pelatih: [],
    official: [],
    jabatan: [],
  });
  const [competitions, setCompetitions] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingKey, setEditingKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      setNotice('');
      setEditingKey(null);
      setForm(EMPTY_FORM);

      try {
        const [reportRes, competitionRes, optionsRes] = await Promise.all([
          eventReportApi.fetchReport(uidPertandingan),
          competitionApi.fetchCompetitions({ status: 'semua', limit: 100 }),
          canManage
            ? eventReportApi.fetchPetugasOptions(uidPertandingan)
            : Promise.resolve(null),
        ]);

        if (cancelled) return;

        const report = reportRes.data.data || null;
        const competitionList =
          competitionRes.data.data?.data || [];
        const petugasOptions = optionsRes?.data?.data || {
          pelatih: [],
          official: [],
          jabatan: [],
        };

        setData(report);
        const initialRows =
          restoredDraft && Array.isArray(restoredDraft.petugas)
            ? restoredDraft.petugas
            : report?.petugas || [];
        setRows(
          initialRows.map((item) => ({
            ...item,
            tempId: null,
          })),
        );
        setConclusion(
          restoredDraft?.kesimpulan !== undefined
            ? restoredDraft.kesimpulan
            : report?.kesimpulan || '',
        );
        setOptions({
          pelatih: petugasOptions.pelatih || [],
          official: petugasOptions.official || [],
          jabatan: petugasOptions.jabatan || [],
        });
        setCompetitions(competitionList);
        setForm((prev) => ({
          ...prev,
          jabatan: prev.jabatan || petugasOptions.jabatan?.[0] || '',
        }));
      } catch (err) {
        if (!cancelled) {
          setError(errorMessage(err, 'Gagal memuat laporan pertandingan.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [uidPertandingan, canManage, restoredDraft]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const editingRow = useMemo(
    () => rows.find((row) => rowKey(row) === editingKey) || null,
    [rows, editingKey],
  );

  const pelatihOptions = useMemo(() => {
    const list = [...options.pelatih];
    if (
      editingRow?.uidPelatih &&
      !list.some((item) => item.uidPelatih === editingRow.uidPelatih)
    ) {
      list.unshift({
        uidPelatih: editingRow.uidPelatih,
        namaLengkap: editingRow.nama,
      });
    }
    return list.sort((a, b) => a.namaLengkap.localeCompare(b.namaLengkap, 'id'));
  }, [options.pelatih, editingRow]);

  const officialOptions = useMemo(() => {
    const list = [...options.official];
    if (
      editingRow?.uidOfficial &&
      !list.some((item) => item.uidOfficial === editingRow.uidOfficial)
    ) {
      list.unshift({
        uidOfficial: editingRow.uidOfficial,
        namaLengkap: editingRow.nama,
      });
    }
    return list.sort((a, b) => a.namaLengkap.localeCompare(b.namaLengkap, 'id'));
  }, [options.official, editingRow]);

  const jabatanOptions = useMemo(() => {
    const list = [...options.jabatan];
    if (editingRow?.jabatan && !list.includes(editingRow.jabatan)) {
      list.unshift(editingRow.jabatan);
    }
    return list;
  }, [options.jabatan, editingRow]);

  const usedPelatih = useMemo(
    () =>
      new Set(
        rows
          .filter((row) => rowKey(row) !== editingKey)
          .map((row) => row.uidPelatih)
          .filter(Boolean),
      ),
    [rows, editingKey],
  );

  const usedOfficial = useMemo(
    () =>
      new Set(
        rows
          .filter((row) => rowKey(row) !== editingKey)
          .map((row) => row.uidOfficial)
          .filter(Boolean),
      ),
    [rows, editingKey],
  );

  const resetForm = () => {
    setForm({
      source: '',
      manualName: '',
      jabatan: options.jabatan[0] || '',
    });
    setEditingKey(null);
  };

  const handleSourceChange = (value) => {
    const defaultJabatan = value.startsWith('pelatih')
      ? 'Pelatih'
      : value.startsWith('official')
        ? 'Official'
        : options.jabatan[0] || '';

    setForm((prev) => ({
      ...prev,
      source: value,
      manualName: value === 'manual' ? prev.manualName : '',
      jabatan:
        value === 'manual' ? prev.jabatan || defaultJabatan : defaultJabatan,
    }));
  };

  const handleAddStaff = () => {
    setError('');

    if (!form.source) {
      setError('Pilih nama petugas terlebih dahulu.');
      return;
    }
    if (!form.jabatan) {
      setError('Jabatan petugas wajib dipilih.');
      return;
    }

    let payload;
    if (form.source === 'manual') {
      if (!form.manualName.trim()) {
        setError('Nama petugas manual wajib diisi.');
        return;
      }
      payload = {
        uidPelatih: null,
        uidOfficial: null,
        nama: form.manualName.trim(),
      };
    } else {
      const [type, uid] = form.source.split(':');
      if (type === 'pelatih') {
        const selected = pelatihOptions.find(
          (item) => item.uidPelatih === uid,
        );
        if (!selected) {
          setError('Pelatih tidak ditemukan.');
          return;
        }
        payload = {
          uidPelatih: uid,
          uidOfficial: null,
          nama: selected.namaLengkap,
        };
      } else {
        const selected = officialOptions.find(
          (item) => item.uidOfficial === uid,
        );
        if (!selected) {
          setError('Official tidak ditemukan.');
          return;
        }
        payload = {
          uidPelatih: null,
          uidOfficial: uid,
          nama: selected.namaLengkap,
        };
      }
    }

    if (editingKey) {
      setRows((prev) =>
        prev.map((row) =>
          rowKey(row) === editingKey
            ? { ...row, ...payload, jabatan: form.jabatan }
            : row,
        ),
      );
      setNotice('Perubahan petugas disimpan sementara. Tekan Simpan Laporan Kegiatan.');
    } else {
      setRows((prev) => [
        ...prev,
        {
          ...payload,
          jabatan: form.jabatan,
          urutan: prev.length,
          tempId: `local-${Date.now()}-${prev.length}`,
        },
      ]);
    }

    resetForm();
  };

  const handleEditStaff = (row) => {
    setEditingKey(rowKey(row));
    setForm({
      source: sourceValue(row),
      manualName:
        !row.uidPelatih && !row.uidOfficial ? row.nama : '',
      jabatan: row.jabatan,
    });
    setError('');
  };

  const handleDeleteStaff = (row) => {
    setRows((prev) => prev.filter((item) => rowKey(item) !== rowKey(row)));
    if (editingKey === rowKey(row)) resetForm();
  };

  const buildPetugasPayload = () =>
    rows.map((row) => {
      const item = { jabatan: row.jabatan };
      if (row.uidPelatih) item.uidPelatih = row.uidPelatih;
      else if (row.uidOfficial) item.uidOfficial = row.uidOfficial;
      else item.nama = row.nama.trim();
      return item;
    });

  const handleSave = async () => {
    if (!canManage) return;

    const invalid = rows.find(
      (row) => !row.nama?.trim() || !row.jabatan,
    );
    if (invalid) {
      setError('Semua petugas wajib memiliki nama dan jabatan.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const res = await eventReportApi.saveReport(uidPertandingan, {
        petugas: buildPetugasPayload(),
        kesimpulan: conclusion,
      });
      const result = res.data.data || {};
      const savedRows = (result.petugas || []).map((item) => ({
        ...item,
        tempId: null,
      }));

      setRows(savedRows);
      setConclusion(result.kesimpulan ?? conclusion);
      setData((prev) =>
        prev
          ? {
              ...prev,
              petugas: savedRows,
              kesimpulan: result.kesimpulan ?? conclusion,
            }
          : prev,
      );
      setEditingKey(null);
      setForm(EMPTY_FORM);
      setNotice('Laporan kegiatan berhasil disimpan.');
    } catch (err) {
      setError(errorMessage(err, err.message || 'Gagal menyimpan laporan.'));
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    const draftPetugas = rows.map((row, index) => ({
      uidPetugasLaporan: row.uidPetugasLaporan || `draft-${index + 1}`,
      uidPelatih: row.uidPelatih || null,
      uidOfficial: row.uidOfficial || null,
      nama: row.nama,
      jabatan: row.jabatan,
      no: index + 1,
    }));

    navigate(`/laporan-kegiatan/${uidPertandingan}/cetak`, {
      state: {
        petugas: draftPetugas,
        kesimpulan: conclusion,
      },
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-muted">
        <Loader2 className="h-5 w-5 animate-spin" />
        Memuat laporan...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex w-full flex-col gap-4 bg-surface px-4 py-6 md:px-6">
        <button
          type="button"
          onClick={() => navigate('/laporan-kegiatan')}
          className="flex items-center gap-1 self-start text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </button>
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      </div>
    );
  }

  const meta = data?.meta || {};
  const competitionExists = competitions.some(
    (item) => item.uidPertandingan === uidPertandingan,
  );

  return (
    <div className="w-full bg-surface">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-6 p-4 md:p-8">
        <button
          type="button"
          onClick={() => navigate('/laporan-kegiatan')}
          className="flex items-center gap-1 self-start text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke daftar
        </button>

        <div className="flex flex-col items-start justify-between gap-4 md:flex-row">
          <div>
            <h1 className="text-2xl font-bold leading-tight text-ink md:text-[32px]">
              Laporan Pertandingan
            </h1>
            <p className="text-sm text-muted">
              Lengkapi data laporan hasil kejuaraan secara menyeluruh.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="flex flex-shrink-0 items-center gap-2 rounded bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            <Printer className="h-4 w-4" />
            Print Laporan
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {notice}
          </div>
        )}
        {!canManage && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Anda dapat melihat dan mencetak laporan. Pengelolaan petugas dan
            kesimpulan hanya untuk Admin dan Manajemen.
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <FieldLabel required>Nama Pertandingan</FieldLabel>
            <select
              value={uidPertandingan}
              onChange={(event) =>
                navigate(`/laporan-kegiatan/${event.target.value}`)
              }
              className={controlClass}
            >
              {!competitionExists && (
                <option value={uidPertandingan}>
                  {meta.namaPertandingan}
                </option>
              )}
              {competitions.map((competition) => (
                <option
                  key={competition.uidPertandingan}
                  value={competition.uidPertandingan}
                >
                  {competition.namaPertandingan}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Lokasi Pertandingan</FieldLabel>
            <input
              type="text"
              value={meta.lokasiPertandingan || ''}
              disabled
              className={controlClass}
            />
          </div>
        </div>

        <div>
          <FieldLabel>Waktu Pelaksanaan</FieldLabel>
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <input
                type="text"
                value={meta.tanggalMulai || ''}
                disabled
                className={controlClass}
              />
            </div>
            <span className="text-sm font-semibold text-muted">-</span>
            <div className="flex-1">
              <input
                type="text"
                value={meta.tanggalBerakhir || ''}
                disabled
                className={controlClass}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 rounded-lg border border-line bg-white p-4 md:p-6">
          <h2 className="border-b border-line pb-3 text-lg font-bold text-ink">
            PELATIH / OFFICIAL YANG BERTUGAS
          </h2>

          {canManage && (
            <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
              <div>
                <FieldLabel required>Nama</FieldLabel>
                <select
                  value={form.source}
                  onChange={(event) => handleSourceChange(event.target.value)}
                  className={controlClass}
                >
                  <option value="" disabled>
                    Pilih nama...
                  </option>
                  <optgroup label="Pelatih">
                    {pelatihOptions.map((item) => (
                      <option
                        key={item.uidPelatih}
                        value={`pelatih:${item.uidPelatih}`}
                        disabled={usedPelatih.has(item.uidPelatih)}
                      >
                        {item.namaLengkap}
                        {usedPelatih.has(item.uidPelatih)
                          ? ' (sudah ditambahkan)'
                          : ''}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Official">
                    {officialOptions.map((item) => (
                      <option
                        key={item.uidOfficial}
                        value={`official:${item.uidOfficial}`}
                        disabled={usedOfficial.has(item.uidOfficial)}
                      >
                        {item.namaLengkap}
                        {usedOfficial.has(item.uidOfficial)
                          ? ' (sudah ditambahkan)'
                          : ''}
                      </option>
                    ))}
                  </optgroup>
                  <option value="manual">Input Manual</option>
                </select>

                {form.source === 'manual' && (
                  <input
                    type="text"
                    value={form.manualName}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        manualName: event.target.value,
                      }))
                    }
                    placeholder="Masukkan nama petugas..."
                    className={`${controlClass} mt-2`}
                  />
                )}
              </div>

              <div>
                <FieldLabel required>Peran / Jabatan</FieldLabel>
                <select
                  value={form.jabatan}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      jabatan: event.target.value,
                    }))
                  }
                  className={controlClass}
                >
                  <option value="" disabled>
                    Pilih peran...
                  </option>
                  {jabatanOptions.map((jabatan) => (
                    <option key={jabatan} value={jabatan}>
                      {jabatan}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleAddStaff}
                className="flex h-11 items-center justify-center gap-2 rounded bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-dark"
              >
                <Plus className="h-4 w-4" />
                {editingKey ? 'Simpan Perubahan' : 'Tambah Petugas'}
              </button>
            </div>
          )}

          {editingKey && canManage && (
            <button
              type="button"
              onClick={resetForm}
              className="self-start text-xs font-bold text-brand hover:underline"
            >
              Batal edit
            </button>
          )}

          <div className="overflow-x-auto rounded border border-line">
            <table className="w-full text-sm">
              <thead className="bg-brand-light">
                <tr>
                  <th className="w-16 px-4 py-3 text-left text-xs font-bold uppercase text-muted">
                    No
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase text-muted">
                    Nama Petugas
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase text-muted">
                    Jabatan
                  </th>
                  {canManage && (
                    <th className="w-24 px-4 py-3 text-right text-xs font-bold uppercase text-muted">
                      Aksi
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white">
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canManage ? 4 : 3}
                      className="px-4 py-6 text-center text-sm text-muted"
                    >
                      Belum ada petugas yang ditambahkan.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, index) => (
                    <tr
                      key={rowKey(row)}
                      className={`border-t border-line ${
                        editingKey === rowKey(row) ? 'bg-[#fff5f5]' : ''
                      }`}
                    >
                      <td className="px-4 py-3 font-medium text-ink">
                        {index + 1}.
                      </td>
                      <td className="px-4 py-3 text-ink">{row.nama}</td>
                      <td className="px-4 py-3 text-ink">{row.jabatan}</td>
                      {canManage && (
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleEditStaff(row)}
                              className="rounded p-1.5 hover:bg-surface"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4 text-muted" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStaff(row)}
                              className="rounded p-1.5 hover:bg-red-50"
                              title="Hapus"
                            >
                              <Trash2 className="h-4 w-4 text-muted" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <FieldLabel>Kesimpulan Hasil Kejuaraan</FieldLabel>
          <textarea
            value={conclusion}
            onChange={(event) => setConclusion(event.target.value)}
            placeholder="Tuliskan catatan..."
            rows={5}
            maxLength={20000}
            disabled={!canManage}
            className={`${textareaClass} resize-none`}
          />
        </div>

        <div className="flex flex-col items-center gap-4 border-t border-line pt-4 sm:flex-row">
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 rounded border border-line bg-brand-light px-6 py-3 text-sm font-semibold text-brand transition hover:bg-[#dce9ff]"
          >
            <FileText className="h-4 w-4" />
            Preview Laporan PDF
          </button>
          {canManage && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Simpan Laporan Kegiatan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function FieldLabel({ children, required = false }) {
  return (
    <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-ink">
      {children}
      {required && <span className="text-brand">*</span>}
    </label>
  );
}
