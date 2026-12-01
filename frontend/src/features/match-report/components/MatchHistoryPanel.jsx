import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CalendarDays, Loader2, MapPin, Plus, Trophy } from "lucide-react";
import SearchInput from "../../../components/common/SearchInput";
import { useAuth } from "../../../context/AuthContext";
import { ROLES } from "../../../constants/role";
import { getLevelTheme } from "../../../constants/competition";
import { matchReportApi } from "../api/match-report.api";
import { ROUND_LABEL, formatDateRange, getSectorMeta } from "../constants";
import MatchReportActionModal from "./MatchReportActionModal";

const PAGE_SIZE = 6;

export default function MatchHistoryPanel({ athleteId }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const role = user?.role;
  const canInput =
    role === ROLES.ADMIN ||
    role === ROLES.MANAJEMEN ||
    role === ROLES.PELATIH ||
    role === ROLES.OFFICIAL;

  const [reports, setReports] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(() => location.state?.notice || null);
  const [selected, setSelected] = useState(null);

  // Notice dikirim dari form tambah/babak lewat location.state.
  useEffect(() => {
    if (!location.state?.notice) return;
    window.history.replaceState({}, document.title);
  }, [location.state]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const isFirstPage = page === 1;
      if (isFirstPage) setLoading(true);
      else setLoadingMore(true);
      setError("");

      try {
        const params = { page, limit: PAGE_SIZE };
        if (search) params.search = search;

        const res = await matchReportApi.fetchAthleteReports(athleteId, params);
        if (cancelled) return;

        const payload = res.data.data || {};
        const rows = payload.data || [];
        setReports((prev) => (isFirstPage ? rows : [...prev, ...rows]));
        setMeta(
          payload.meta || {
            page: 1,
            totalPages: 1,
            totalItems: rows.length,
          },
        );
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message || "Gagal memuat riwayat pertandingan.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [athleteId, search, page]);

  const hasMore = meta.page < meta.totalPages;

  const helperText = useMemo(() => {
    if (canInput) {
      return "Catat sejauh mana atlet melaju. Babak berikutnya mengikuti babak terakhir.";
    }
    return "Riwayat pertandingan atlet yang tercatat.";
  }, [canInput]);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">Riwayat Pertandingan</h2>
          <p className="text-sm text-muted">{helperText}</p>
        </div>
        {canInput && (
          <button
            type="button"
            onClick={() => navigate(`/atlet/${athleteId}/laporan/tambah`)}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-brand text-white text-sm font-bold hover:bg-brand-dark"
          >
            <Plus className="w-4 h-4" />
            Tambah Pertandingan
          </button>
        )}
      </div>

      {notice && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="max-w-md">
        <SearchInput
          placeholder="Cari turnamen, lawan, atau lokasi..."
          value={searchInput}
          onChange={setSearchInput}
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted">
          <Loader2 className="w-5 h-5 animate-spin" />
          Memuat riwayat pertandingan...
        </div>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line bg-white py-16 text-center">
          <Trophy className="w-10 h-10 text-brand/40" />
          <div>
            <p className="font-semibold text-ink">
              Belum ada laporan pertandingan
            </p>
            <p className="text-sm text-muted">
              {canInput
                ? "Tambahkan laporan pertama untuk atlet ini."
                : "Laporan akan muncul setelah diinput oleh pelatih atau official."}
            </p>
          </div>
          {canInput && (
            <button
              type="button"
              onClick={() => navigate(`/atlet/${athleteId}/laporan/tambah`)}
              className="mt-1 rounded bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
            >
              Tambah Pertandingan
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {reports.map((report) => {
            const sector = getSectorMeta(report.sektor);
            const hasRound = Boolean(report.babakTerakhir);
            const levelTheme = getLevelTheme(
              report.pertandingan?.levelPertandingan,
            );

            return (
              <button
                key={report.uidHistori}
                type="button"
                onClick={() => setSelected(report)}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 ${levelTheme.hoverBorder} hover:shadow-md`}
              >
                {/* Aksen garis vertikal klub di sisi kiri */}
                <div
                  className={`absolute inset-y-0 left-0 w-1 transition-all duration-200 group-hover:w-1.5 ${levelTheme.accent}`}
                />

                <div>
                  {/* ZONA 1: Konteks Waktu, Tempat & Level Turnamen */}
                  <div className="flex items-start justify-between gap-2.5">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5 flex-shrink-0 text-muted/75" />
                        {formatDateRange(
                          report.pertandingan?.tanggalMulai,
                          report.pertandingan?.tanggalBerakhir,
                        )}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-muted/75" />
                        <span className="truncate">
                          {report.pertandingan?.lokasiPertandingan || "-"}
                        </span>
                      </span>
                    </p>

                    <span
                      className={`flex-shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${levelTheme.badge}`}
                    >
                      {report.pertandingan?.levelPertandingan || "-"}
                    </span>
                  </div>

                  {/* ZONA 2: Subjek Utama (Nama Turnamen & Kategori Partisipasi) */}
                  <div className="my-4">
                    <h3
                      className={`line-clamp-1 text-base md:text-lg font-bold tracking-tight text-ink transition-colors ${levelTheme.hoverText}`}
                    >
                      {report.pertandingan?.namaPertandingan || "Pertandingan"}
                    </h3>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      <span className="rounded-md bg-brand-light px-2 py-0.5 text-[11px] font-semibold text-brand">
                        {report.sektor}
                      </span>
                      <span className="font-medium text-ink/80">
                        {sector?.label || "-"}
                      </span>
                      <span className="text-muted/50">•</span>
                      <span className="font-medium text-ink/80">
                        {report.kelompokUsia}
                      </span>
                      {report.pasangan && (
                        <>
                          <span className="text-muted/50">•</span>
                          <span className="truncate text-muted">
                            Pasangan:{" "}
                            <strong className="font-semibold text-ink">
                              {report.pasangan.namaLengkap}
                            </strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* ZONA 3: Pencapaian Akhir (Footer Panel) */}
                <div className="flex items-center justify-between gap-3 rounded-xl bg-surface/70 px-3.5 py-2.5 text-xs">
                  <span className="min-w-0 truncate text-[11px] text-muted">
                    {report.lawanTerakhir ? (
                      <>
                        Lawan terakhir:{" "}
                        <strong className="font-semibold text-ink">
                          {report.lawanTerakhir}
                        </strong>
                      </>
                    ) : (
                      <span className="italic">Belum ada babak diinput</span>
                    )}
                  </span>

                  {hasRound && (
                    <span className="flex-shrink-0 font-bold text-brand">
                      {ROUND_LABEL[report.babakTerakhir] ||
                        report.babakTerakhir}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {!loading && hasMore && (
        <button
          type="button"
          onClick={() => setPage((current) => current + 1)}
          disabled={loadingMore}
          className="mx-auto flex items-center gap-2 rounded border border-brand px-6 py-2.5 text-sm font-bold text-brand hover:bg-red-50 disabled:opacity-60"
        >
          {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
          Tampilkan Lebih Banyak
        </button>
      )}

      <MatchReportActionModal
        open={Boolean(selected)}
        report={selected}
        canInput={canInput}
        onClose={() => setSelected(null)}
        onInput={(report) => {
          setSelected(null);
          navigate(
            `/atlet/${athleteId}/laporan/${report.uidHistori}/babak/tambah`,
          );
        }}
        onView={(report) => {
          setSelected(null);
          navigate(`/atlet/${athleteId}/laporan/${report.uidHistori}`);
        }}
      />
    </section>
  );
}
