import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, Loader2 } from "lucide-react";
import { exportApi } from "../api/export.api";

const TYPE_LABEL = {
  atlet: "Export Atlet",
  pelatih: "Export Pelatih",
  official: "Export Official",
};

const DEFAULT_FILE = {
  atlet: "data-atlet.xlsx",
  pelatih: "data-pelatih.xlsx",
  official: "data-official.xlsx",
};

// Ambil nama file dari header Content-Disposition, fallback ke nama bawaan.
const parseFileName = (disposition, type) => {
  if (disposition) {
    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
    if (match?.[1]) return decodeURIComponent(match[1].trim());
  }
  return DEFAULT_FILE[type] || `data-${type}.xlsx`;
};

const triggerDownload = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

// Tombol export master data ke spreadsheet.
// types berisi satu tipe -> tombol langsung. Lebih dari satu -> dropdown.
export default function ExportButton({ types = [], onError, className = "" }) {
  const [loadingType, setLoadingType] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  if (!types.length) return null;

  const handleExport = async (type) => {
    setMenuOpen(false);
    setLoadingType(type);
    try {
      const response = await exportApi.download(type);
      const fileName = parseFileName(
        response.headers?.["content-disposition"],
        type,
      );
      triggerDownload(response.data, fileName);
    } catch (error) {
      onError?.(
        error?.response?.data?.message ||
          "Gagal mengunduh data. Silakan coba lagi.",
      );
    } finally {
      setLoadingType(null);
    }
  };

  const isLoading = loadingType !== null;

  // Satu tipe: tombol langsung.
  if (types.length === 1) {
    const [onlyType] = types;
    return (
      <button
        type="button"
        onClick={() => handleExport(onlyType)}
        disabled={isLoading}
        className={`flex h-12 min-w-0 items-center justify-center gap-1.5 rounded border border-brand bg-white px-3 font-semibold text-sm text-brand transition-colors hover:bg-brand/5 disabled:opacity-60 sm:gap-2 sm:px-6 ${className}`}
      >
        {loadingType === onlyType ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
        ) : (
          <Download className="h-4 w-4 shrink-0" />
        )}
        <span className="sm:hidden">Export</span>
        <span className="hidden sm:inline">Export Excel</span>
      </button>
    );
  }

  // Lebih dari satu tipe: dropdown pilih master.
  return (
    <div
      className={`relative min-w-0 w-full sm:w-auto ${className}`}
      ref={containerRef}
    >
      <button
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        disabled={isLoading}
        aria-label="Export data ke Excel"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        className="flex h-12 w-full items-center justify-center gap-1.5 rounded border border-brand bg-white px-3 font-semibold text-sm text-brand transition-colors hover:bg-brand/5 disabled:opacity-60 sm:gap-2 sm:px-6"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
        ) : (
          <Download className="h-4 w-4 shrink-0" />
        )}
        <span className="sm:hidden">Export</span>
        <span className="hidden sm:inline">Export Excel</span>
        <ChevronDown className="h-4 w-4 shrink-0" />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-full min-w-[180px] overflow-hidden rounded-lg border border-line bg-white shadow-lg sm:w-56"
        >
          {types.map((type) => (
            <button
              key={type}
              type="button"
              role="menuitem"
              onClick={() => handleExport(type)}
              className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium text-ink hover:bg-surface"
            >
              {loadingType === type ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4 text-brand" />
              )}
              {TYPE_LABEL[type] || `Export ${type}`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
