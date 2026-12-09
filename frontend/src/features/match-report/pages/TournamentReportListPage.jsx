import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  FileSpreadsheet,
  Loader2,
  MapPin,
  Plus,
  Trophy,
} from "lucide-react";
import SearchInput from "../../../components/common/SearchInput";
import { controlClass } from "../../../components/common/formStyles";
import { useAuth } from "../../../context/AuthContext";
import { ROLES } from "../../../constants/role";
import { getLevelTheme } from "../../../constants/competition";
import { competitionApi } from "../../competition/api/competition.api";
import { matchReportApi } from "../api/match-report.api";
import MatchReportActionModal from "../components/MatchReportActionModal";
import MatchReportImportModal from "../components/MatchReportImportModal";
import {
  HASIL_STYLE,
  ROUND_LABEL,
  SECTOR_OPTIONS,
  formatDateRange,
  getSectorMeta,
} from "../constants";

const PAGE_SIZE = 9;

export default function TournamentReportListPage() {
  const { uidTurnamen } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const { user } = useAuth();
  const canInput =
    user?.role === ROLES.ADMIN ||
    user?.role === ROLES.MANAJEMEN ||
    user?.role === ROLES.PELATIH ||
    user?.role === ROLES.OFFICIAL;

  const [competition, setCompetition] = useState(
    () => location.state?.competition || null,
  );
  const [reports, setReports] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sektorFilter, setSektorFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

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
        const params = { uidTurnamen, page, limit: PAGE_SIZE };
        if (search) params.search = search;
        if (sektorFilter) params.sektor = sektorFilter;

        const res = await matchReportApi.fetchReports(params);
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
          err.response?.data?.message || "Gagal memuat laporan turnamen.",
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
  }, [uidTurnamen, page, search, sektorFilter, reloadToken]);

  useEffect(() => {
    if (competition) return undefined;
    let cancelled = false;

    (async () => {
      try {
        const res = await competitionApi.fetchCompetitions({
          status: "semua",
          limit: 100,
        });
        if (cancelled) return;
        const found = (res.data.data?.data || []).find(
          (item) => item.uidTurnamen === uidTurnamen,
        );
        setCompetition(found || null);
      } catch {
        // Header tetap menampilkan fallback bila master tidak termuat.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [uidTurnamen, competition]);

  const levelTheme = getLevelTheme(competition?.levelTurnamen);
  const hasMore = meta.page < meta.totalPages;
  const hasFilter = Boolean(search || sektorFilter);

  return (
    <div className="w-full flex flex-col gap-5 bg-surface px-4 md:px-6 py-6">
      <button
        type="button"
        onClick={() => navigate("/turnamen")}
        className="flex items-center gap-1.5 self-start text-sm font-semibold text-ink transition hover:text-brand"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Turnamen
      </button>

      <header
        className={`relative overflow-hidden rounded-2xl p-6 md:p-7 text-white shadow-sm ${levelTheme.heroGradient}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl"
        />
        <div className="relative flex flex-col gap-3">
          <span
            className={`self-start rounded-md bg-white px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase shadow-2xs ${levelTheme.heroBadgeText}`}
          >
            {competition?.levelTurnamen || "Turnamen"}
          </span>
          <h1 className="text-xl sm:text-2xl md:text-[28px] font-bold tracking-tight leading-snug text-white drop-shadow-xs">
            {competition?.namaTurnamen || "Detail Turnamen"}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/95">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CalendarDays className="h-3.5 w-3.5 text-white" />
              {formatDateRange(
                competition?.tanggalMulai,
                competition?.tanggalBerakhir,
              )}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <MapPin className="h-3.5 w-3.5 text-white/90" />
              {competition?.lokasiTurnamen || "-"}
            </span>
          </div>
        </div>
      </header>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="w-full sm:max-w-md">
          <SearchInput
            placeholder="Cari atlet atau lawan..."
            value={searchInput}
            onChange={setSearchInput}
          />
        </div>

        <div className="w-full sm:w-64">
          <select
            id="sektor-filter"
            value={sektorFilter}
            onChange={(event) => {
              setSektorFilter(event.target.value);
              setPage(1);
            }}
            className={controlClass}
          >
            <option value="">Semua sektor</option>
            {SECTOR_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex w-full flex-col gap-2 sm:ml-auto sm:w-auto sm:flex-row">
          {canInput && (
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-brand bg-white px-5 py-2.5 text-sm font-bold text-brand shadow-xs transition hover:bg-brand/5 sm:w-auto"
            >
              <FileSpreadsheet className="h-4 w-4" /> Import Excel
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              navigate(`/turnamen/${uidTurnamen}/laporan/tambah`)
            }
            className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-dark sm:w-auto"
          >
            <Plus className="h-4 w-4" /> Buat Laporan
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted">
          <Loader2 className="w-5 h-5 animate-spin" />
          Memuat laporan turnamen...
        </div>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line bg-white py-16 text-center">
          <Trophy className="h-10 w-10 text-brand/40" />
          <div>
            <p className="font-semibold text-ink">
              {hasFilter
                ? "Tidak ada laporan untuk filter ini"
                : "Belum ada atlet terdaftar"}
            </p>
            <p className="text-sm text-muted">
              {hasFilter
                ? "Ubah kata kunci atau sektor yang dipilih."
                : "Buat laporan pertandingan untuk mendaftarkan atlet pertama."}
            </p>
          </div>
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setSearch("");
                setSektorFilter("");
                setPage(1);
              }}
              className="rounded-lg border border-brand px-5 py-2 text-sm font-bold text-brand hover:bg-brand/5"
            >
              Reset filter
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {reports.map((report) => {
            const sector = getSectorMeta(report.sektor);

            return (
              <button
                key={report.uidHistori}
                type="button"
                onClick={() => setSelected(report)}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 ${levelTheme.hoverBorder} hover:shadow-md`}
              >
                <div
                  className={`absolute inset-y-0 left-0 w-1 transition-all duration-200 group-hover:w-1.5 ${levelTheme.accent}`}
                />

                <div>
                  <div className="flex items-start justify-between gap-2.5">
                    <p className="flex items-center gap-1 text-[11px] text-muted">
                      <CalendarDays className="h-3.5 w-3.5 flex-shrink-0 text-muted/75" />
                      {formatDateRange(
                        report.turnamen?.tanggalMulai,
                        report.turnamen?.tanggalBerakhir,
                      )}
                    </p>
                    <span
                      className={`flex-shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${levelTheme.badge}`}
                    >
                      {report.sektor}
                    </span>
                  </div>

                  <div className="my-4">
                    <h3
                      className={`line-clamp-1 text-base md:text-lg font-bold tracking-tight text-ink transition-colors ${levelTheme.hoverText}`}
                    >
                      {report.atletUtama?.namaLengkap || "-"}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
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
                  <span className="flex flex-shrink-0 items-center gap-2">
                    {report.hasilTerakhir && (
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          HASIL_STYLE[report.hasilTerakhir] ||
                          "bg-surface text-ink"
                        }`}
                      >
                        {report.hasilTerakhir}
                      </span>
                    )}
                    {report.babakTerakhir && (
                      <span className="font-bold text-brand">
                        {ROUND_LABEL[report.babakTerakhir] ||
                          report.babakTerakhir}
                      </span>
                    )}
                  </span>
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
          {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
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
          navigate(`/laporan-pertandingan/${report.uidHistori}/babak/tambah`, {
            state: { from: "tournament", uidTurnamen },
          });
        }}
        onView={(report) => {
          setSelected(null);
          navigate(`/laporan-pertandingan/${report.uidHistori}`, {
            state: { from: "tournament", uidTurnamen },
          });
        }}
      />

      <MatchReportImportModal
        open={importOpen}
        uidTurnamen={uidTurnamen}
        onClose={() => setImportOpen(false)}
        onImported={() => {
          setPage(1);
          setReloadToken((value) => value + 1);
        }}
      />
    </div>
  );
}
