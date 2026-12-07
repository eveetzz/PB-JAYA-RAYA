import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Printer } from 'lucide-react';
import { eventReportApi } from '../api/event-report.api';
import EventReportDocument from '../components/EventReportDocument';
import '../event-report-print.css';

const errorMessage = (err, fallback) =>
  err.response?.data?.message ||
  err.response?.data?.errors?.[0]?.message ||
  fallback;

export default function EventReportPrintPage() {
  const { uidPertandingan } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const draft = location.state || null;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await eventReportApi.fetchReport(uidPertandingan);
        if (cancelled) return;

        const report = res.data.data || null;
        if (report && draft) {
          setData({
            ...report,
            petugas: Array.isArray(draft.petugas)
              ? draft.petugas
              : report.petugas,
            kesimpulan:
              draft.kesimpulan !== undefined
                ? draft.kesimpulan
                : report.kesimpulan,
          });
        } else {
          setData(report);
        }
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
  }, [uidPertandingan, draft]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-muted">
        <Loader2 className="h-5 w-5 animate-spin" />
        Memuat laporan pertandingan...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="event-report-page">
        <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error || 'Laporan pertandingan tidak ditemukan.'}
        </div>
        <div className="mx-auto mt-4 max-w-3xl">
          <button
            type="button"
            onClick={() => navigate('/laporan-kegiatan')}
            className="flex items-center gap-1 text-sm font-bold text-brand hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke daftar laporan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="event-report-page">
      <div className="no-print sticky top-0 z-30 mx-auto mb-5 flex max-w-[210mm] flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 shadow-sm">
        <button
          type="button"
          onClick={() =>
            navigate(`/laporan-kegiatan/${uidPertandingan}`, {
              state: {
                draft: {
                  petugas: data.petugas,
                  kesimpulan: data.kesimpulan,
                },
              },
            })
          }
          className="flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm font-bold text-brand hover:bg-brand/5"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Editor
        </button>

        <div className="mr-auto min-w-0 px-2">
          <p className="truncate text-sm font-bold text-ink">
            {data.meta.namaPertandingan}
          </p>
          <p className="text-[11px] text-muted">
            Laporan Pertandingan
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark"
        >
          <Printer className="h-4 w-4" />
          Cetak
        </button>
      </div>

      <div className="overflow-x-auto">
        <EventReportDocument data={data} />
      </div>
    </div>
  );
}
