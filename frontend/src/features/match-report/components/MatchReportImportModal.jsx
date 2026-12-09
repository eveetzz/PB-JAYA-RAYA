import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import Modal from "../../../components/common/Modal";
import { matchReportApi } from "../api/match-report.api";

const IDLE = "idle";
const CHECKED = "checked";
const IMPORTED = "imported";

export default function MatchReportImportModal({
  open,
  uidTurnamen,
  onClose,
  onImported,
}) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [phase, setPhase] = useState(IDLE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const reset = () => {
    setFile(null);
    setResult(null);
    setPhase(IDLE);
    setError("");
    setLoading(false);
    setDragging(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const pickFile = (selected) => {
    if (!selected) return;
    setError("");
    setResult(null);
    setPhase(IDLE);
    setFile(selected);
  };

  const handleInputChange = (event) => {
    pickFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    pickFile(event.dataTransfer.files?.[0]);
  };

  const buildFormData = (dryRun) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("uidTurnamen", uidTurnamen);
    formData.append("dryRun", dryRun ? "true" : "false");
    return formData;
  };

  const handleDryRun = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const res = await matchReportApi.importExcel(buildFormData(true));
      setResult(res.data.data);
      setPhase(CHECKED);
    } catch (err) {
      setError(
        err.response?.data?.message || "Gagal memeriksa file. Coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const res = await matchReportApi.importExcel(buildFormData(false));
      setResult(res.data.data);
      setPhase(IMPORTED);
      onImported?.();
    } catch (err) {
      setError(
        err.response?.data?.message || "Gagal menyimpan laporan pertandingan.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const res = await matchReportApi.downloadImportTemplate();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = "template-import-laporan-pertandingan.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError("Gagal mengunduh template.");
    }
  };

  const canImport =
    phase === CHECKED && result?.validRows > 0 && result?.invalidRows === 0;

  const footer = (
    <>
      <button
        type="button"
        onClick={handleClose}
        className="rounded-full border-2 border-muted px-6 py-2.5 text-sm font-semibold text-muted hover:bg-gray-50"
      >
        {phase === IMPORTED ? "Tutup" : "Batal"}
      </button>

      {phase !== IMPORTED && (
        <button
          type="button"
          onClick={phase === CHECKED ? handleImport : handleDryRun}
          disabled={!file || loading || (phase === CHECKED && !canImport)}
          className="flex items-center gap-2 rounded-full bg-brand px-8 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {phase === CHECKED ? "Import Sekarang" : "Cek Data"}
        </button>
      )}
    </>
  );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import Laporan Pertandingan"
      footer={footer}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-muted">
            Unggah file Excel sesuai template. Data akan dicek terlebih dahulu
            sebelum disimpan ke turnamen ini.
          </p>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
          >
            <Download className="h-4 w-4" />
            Template
          </button>
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragging
              ? "border-brand bg-brand-light"
              : "border-gray-300 bg-surface hover:border-brand/60"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleInputChange}
            className="hidden"
          />
          {file ? (
            <>
              <FileSpreadsheet className="h-8 w-8 text-brand" />
              <span className="break-all font-semibold text-ink">
                {file.name}
              </span>
              <span className="text-xs text-muted">
                Klik atau seret file lain untuk mengganti
              </span>
            </>
          ) : (
            <>
              <UploadCloud className="h-8 w-8 text-muted" />
              <span className="font-semibold text-ink">
                Seret & lepas file Excel di sini
              </span>
              <span className="text-xs text-muted">
                atau klik untuk memilih file (.xlsx / .xls, maks 5MB)
              </span>
            </>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && phase !== IDLE && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-lg border border-line bg-surface p-3 text-center">
                <div className="text-xs text-muted">Total Baris</div>
                <div className="text-lg font-bold text-ink">
                  {result.totalRows}
                </div>
              </div>
              <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-center">
                <div className="text-xs text-green-700">Valid</div>
                <div className="text-lg font-bold text-green-700">
                  {result.validRows}
                </div>
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-center">
                <div className="text-xs text-red-700">Error</div>
                <div className="text-lg font-bold text-red-700">
                  {result.invalidRows}
                </div>
              </div>
              <div className="rounded-lg border border-brand/20 bg-brand-light p-3 text-center">
                <div className="text-xs text-brand">Babak</div>
                <div className="text-lg font-bold text-brand">
                  {result.roundsToAdd}
                </div>
              </div>
            </div>

            {phase === CHECKED && (
              <p className="text-xs text-muted">
                Akan dibuat {result.reportsToCreate} laporan baru dan
                menambahkan {result.roundsToAdd} babak.
              </p>
            )}

            {phase === IMPORTED && (
              <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                <CheckCircle2 className="h-4 w-4" />
                Berhasil mengimport {result.reportsCreated ?? 0} laporan dan{" "}
                {result.roundsCreated ?? 0} babak.
              </div>
            )}

            {result.errors?.length > 0 && (
              <div className="max-h-56 overflow-auto rounded-lg border border-red-200">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-red-50 text-red-800">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Baris</th>
                      <th className="px-3 py-2 text-left font-semibold">Kolom</th>
                      <th className="px-3 py-2 text-left font-semibold">
                        Masalah
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.errors.map((item, index) => (
                      <tr
                        key={`${item.row}-${item.field}-${index}`}
                        className="border-t border-red-100"
                      >
                        <td className="px-3 py-2 text-ink">{item.row}</td>
                        <td className="px-3 py-2 text-ink">
                          {item.field || "-"}
                        </td>
                        <td className="px-3 py-2 text-red-700">
                          {item.message}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {result.errors?.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-muted">
                <X className="h-3.5 w-3.5" />
                Perbaiki file lalu cek ulang. Import hanya bisa dilakukan bila
                tidak ada error.
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
