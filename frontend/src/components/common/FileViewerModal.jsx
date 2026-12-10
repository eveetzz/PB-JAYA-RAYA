import { useEffect, useState } from "react";
import { Download, Eye } from "lucide-react";
import Modal from "./Modal";

const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg"];

// Ekstensi diambil hanya dari segmen terakhir path. Titik pada domain
// (res.cloudinary.com) tidak boleh ikut terhitung sebagai ekstensi.
const getExtension = (value) => {
  if (!value) return "";
  const clean = String(value).split(/[?#]/)[0];
  const lastSegment = clean.split("/").pop() || "";
  const parts = lastSegment.split(".");
  if (parts.length < 2) return "";
  const extension = parts.pop().toLowerCase();
  return /^[a-z0-9]{1,5}$/.test(extension) ? extension : "";
};

// Cloudinary meletakkan resource type di path URL. Deteksi dari path lebih
// bisa dipercaya daripada ekstensi, karena public_id hasil upload tanpa
// ekstensi (misalnya f_auto,q_auto/v123/folder/foto-123-456).
const getResourceType = (url) => {
  if (!url) return null;
  const match = /\/(image|raw|video)\/upload\//.exec(url);
  return match ? match[1] : null;
};

// URL pratinjau halaman pertama PDF yang tersimpan sebagai image asset.
// Transformasi lama (f_auto,q_auto) dibuang, lalu diganti pg_1,f_jpg sebelum
// segmen versi v<timestamp>. Contoh:
// .../image/upload/f_auto,q_auto/v123/folder/id
//   -> .../image/upload/pg_1,w_1200,f_jpg/v123/folder/id.jpg
const buildPdfPreviewUrl = (url) => {
  if (!url) return null;
  const [base, query] = String(url).split("?");
  const marker = "/image/upload/";
  const index = base.indexOf(marker);
  if (index === -1) return null;

  const tail = base.slice(index + marker.length);
  const versionMatch = /(?:^|\/)v\d+\//.exec(tail);
  const rest = versionMatch
    ? tail.slice(versionMatch.index).replace(/^\//, "")
    : tail;
  const next = `${base.slice(0, index + marker.length)}pg_1,w_1200,f_jpg/${rest}`;
  return `${next.replace(/\.pdf$/i, "")}.jpg${query ? `?${query}` : ""}`;
};

function renderFallback(name, message) {
  return (
    <div className="flex flex-col items-center gap-2 rounded border border-line bg-surface px-4 py-10 text-center">
      <p className="text-sm font-medium text-ink">{message}</p>
      {name && <p className="text-xs text-muted break-all">{name}</p>}
      <p className="text-xs text-muted">Gunakan tombol Unduh.</p>
    </div>
  );
}

// FileViewerModal: pratinjau satu berkas Cloudinary di dalam modal.
// PDF tampil sebagai gambar halaman 1, dengan tombol untuk mengganti isi
// modal ke iframe PDF penuh. Tidak membuka tab baru.
function FileViewerModalContent({ open, file, onClose }) {
  const [mode, setMode] = useState("preview");
  const [usePdfPreview, setUsePdfPreview] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  const url = file?.url || null;
  const name = file?.name || "";
  const label = file?.label || "";
  const extension = getExtension(name || url);
  const resourceType = getResourceType(url);

  const isImageAsset = resourceType === "image";
  const isPdf =
    resourceType === "raw"
      ? extension === "pdf"
      : isImageAsset && extension === "pdf";
  const isImage =
    isImageAsset && !isPdf && (IMAGE_EXTENSIONS.includes(extension) || !extension);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const showPdfButton = (isPdf || usePdfPreview) && !previewFailed;

  const footer = url ? (
    <>
      {showPdfButton && mode === "preview" && (
        <button
          type="button"
          onClick={() => setMode("full")}
          className="flex items-center gap-2 rounded border border-brand px-4 py-2 text-sm font-semibold text-brand hover:bg-brand/5"
        >
          <Eye className="h-4 w-4" />
          Lihat PDF Penuh
        </button>
      )}
      {showPdfButton && mode === "full" && (
        <button
          type="button"
          onClick={() => setMode("preview")}
          className="flex items-center gap-2 rounded border border-brand px-4 py-2 text-sm font-semibold text-brand hover:bg-brand/5"
        >
          <Eye className="h-4 w-4" />
          Kembali ke Pratinjau
        </button>
      )}
      <a
        href={url}
        download={name || undefined}
        className="flex items-center gap-2 rounded bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
      >
        <Download className="h-4 w-4" />
        Unduh
      </a>
    </>
  ) : null;

  let body;

  if (!url) {
    body = <p className="text-sm text-muted">Berkas tidak tersedia.</p>;
  } else if ((isPdf || usePdfPreview) && mode === "full") {
    body = (
      <iframe
        src={url}
        title={label || name || "PDF"}
        className="h-[70dvh] w-full rounded border border-line"
      />
    );
  } else if (isPdf) {
    const previewUrl = buildPdfPreviewUrl(url) || url;
    body = previewFailed ? (
      renderFallback(name, "Pratinjau PDF gagal dimuat.")
    ) : (
      <div className="flex flex-col items-center gap-3">
        <img
          src={previewUrl}
          alt={label || name || "Pratinjau PDF"}
          className="max-h-[70dvh] w-auto rounded object-contain"
          onError={() => setPreviewFailed(true)}
        />
      </div>
    );
  } else if (isImage) {
    if (previewFailed) {
      body = renderFallback(name, "Pratinjau gambar gagal dimuat.");
    } else {
      const pdfPreviewUrl = buildPdfPreviewUrl(url);
      body = (
        <div className="flex justify-center">
          <img
            src={usePdfPreview && pdfPreviewUrl ? pdfPreviewUrl : url}
            alt={label || name || "Pratinjau berkas"}
            className="max-h-[70dvh] w-auto rounded object-contain"
            onError={() => {
              if (!usePdfPreview && pdfPreviewUrl) setUsePdfPreview(true);
              else setPreviewFailed(true);
            }}
          />
        </div>
      );
    }
  } else {
    body = renderFallback(name, "Pratinjau tidak tersedia untuk jenis berkas ini.");
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={label || "Pratinjau Berkas"}
      footer={footer}
    >
      {body}
    </Modal>
  );
}

// Key dipakai supaya state pratinjau selalu segar saat membuka berkas lain,
// atau saat modal dibuka kembali setelah ditutup.
export default function FileViewerModal({ open, file, onClose }) {
  return (
    <FileViewerModalContent
      key={`${file?.url || "empty"}-${open}`}
      open={open}
      file={file}
      onClose={onClose}
    />
  );
}
