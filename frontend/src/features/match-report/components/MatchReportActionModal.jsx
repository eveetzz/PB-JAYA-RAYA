import { Eye, Plus } from 'lucide-react';
import Modal from '../../../components/common/Modal';
import {
  ROUND_LABEL,
  formatDateRange,
  getSectorMeta,
} from '../constants';

export default function MatchReportActionModal({
  open,
  report,
  canInput,
  onClose,
  onInput,
  onView,
}) {
  if (!report) return null;

  const sector = getSectorMeta(report.sektor);
  const hasAvailableRounds = (report.availableRounds || []).length > 0;
  const canAddRound = canInput && hasAvailableRounds;
  const nextRound = report.nextBabak;

  return (
   <Modal
  open={open}
  onClose={onClose}
  title="Laporan Pertandingan"
  footer={
    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 w-full">
      <button
        type="button"
        onClick={onClose}
        className="w-full sm:w-auto justify-center rounded border border-line px-5 py-2.5 text-sm font-bold text-ink hover:bg-surface"
      >
        Batal
      </button>
      <button
        type="button"
        onClick={() => onView(report)}
        className="w-full sm:w-auto flex items-center justify-center gap-2 rounded border border-brand px-5 py-2.5 text-sm font-bold text-brand hover:bg-red-50"
      >
        <Eye className="w-4 h-4 shrink-0" />
        <span>Lihat Laporan</span>
      </button>
      {canAddRound && (
        <button
          type="button"
          onClick={() => onInput(report)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 rounded bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Input {nextRound ? `Babak ${ROUND_LABEL[nextRound] || nextRound}` : 'Babak'}</span>
        </button>
      )}
    </div>
  }
>

      <div className="flex flex-col gap-4">
        <div>
          <p className="text-lg font-bold text-ink">
            {report.turnamen?.namaTurnamen || 'Pertandingan'}
          </p>
          <p className="text-sm text-muted">
            {formatDateRange(
              report.turnamen?.tanggalMulai,
              report.turnamen?.tanggalBerakhir,
            )}{' '}
            • {report.turnamen?.lokasiTurnamen || '-'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-line bg-surface p-4 text-sm">
          <Info label="Level" value={report.turnamen?.levelTurnamen || '-'} />
          <Info label="Sektor" value={`${report.sektor} - ${sector?.label || '-'}`} />
          <Info label="Kelompok Usia" value={report.kelompokUsia} />
          <Info
            label="Pasangan"
            value={report.pasangan?.namaLengkap || 'Tunggal'}
          />
          <Info
            label="Babak Terakhir"
            value={
              report.babakTerakhir
                ? ROUND_LABEL[report.babakTerakhir] || report.babakTerakhir
                : 'Belum ada'
            }
          />
          <Info label="Lawan Terakhir" value={report.lawanTerakhir || '-'} />
        </div>

        {!canInput && (
          <p className="rounded-lg border border-line bg-surface px-4 py-3 text-sm text-muted">
            Role Anda hanya dapat melihat laporan pertandingan.
          </p>
        )}

        {canInput && !hasAvailableRounds && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {report.babakTerakhir === 'FINAL'
              ? 'Babak final sudah tercatat. Tidak ada babak berikutnya.'
              : 'Tidak ada babak tersisa untuk diinput.'}
          </p>
        )}
      </div>
    </Modal>
  );
}

function Info({ label, value }) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
        {label}
      </span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}
