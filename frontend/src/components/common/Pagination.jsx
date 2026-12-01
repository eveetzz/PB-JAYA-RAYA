import { ChevronLeft, ChevronRight } from 'lucide-react';

// Bangun daftar nomor halaman yang ditampilkan.
// Maksimal 5 nomor + elipsis ('...') di sisi yang terpotong.
const buildPageList = (currentPage, totalPages) => {
  const MAX_VISIBLE = 5;
  if (totalPages <= MAX_VISIBLE) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = new Set([1, totalPages, currentPage]);
  pages.add(currentPage - 1);
  pages.add(currentPage + 1);

  const sorted = [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);

  const result = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) {
      result.push('...');
    }
    result.push(page);
  });

  return result;
};

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  itemLabel = "Item",
}) {
  const start = (currentPage - 1) * itemsPerPage + 1;
  const end = Math.min(currentPage * itemsPerPage, totalItems);

  const pages = buildPageList(currentPage, totalPages);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface p-4 border-t border-line rounded-b-lg">
      <span className="text-sm text-muted text-center sm:text-left">
        Menampilkan {start}-{end} dari {totalItems} {itemLabel}
      </span>

      <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Halaman sebelumnya"
          className="w-8 h-8 flex items-center justify-center rounded-sm border border-line text-muted disabled:opacity-50"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {pages.map((page, index) =>
          page === '...' ? (
            <span
              key={`ellipsis-${index}`}
              className="w-8 h-8 flex items-center justify-center text-xs text-muted"
            >
              …
            </span>
          ) : (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              aria-current={page === currentPage ? 'page' : undefined}
              className={`w-8 h-8 flex items-center justify-center rounded-sm text-xs font-medium ${
                page === currentPage
                  ? 'bg-brand text-white'
                  : 'border border-line text-ink hover:bg-gray-50'
              }`}
            >
              {page}
            </button>
          ),
        )}

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Halaman berikutnya"
          className="w-8 h-8 flex items-center justify-center rounded-sm border border-line text-muted disabled:opacity-50"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}