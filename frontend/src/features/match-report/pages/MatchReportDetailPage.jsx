import { useEffect, useMemo, useState } from 'react';
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ROLES } from '../../../constants/role';
import { getLevelTheme } from '../../../constants/competition';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import { resolveFileUrl } from '../../athlete/constants';
import { matchReportApi } from '../api/match-report.api';
import {
  ROUND_LABEL,
  formatDate,
  formatDateRange,
  getLastRound,
  getSectorMeta,
  roundLabel,
} from '../constants';
import RoundSelector from '../components/RoundSelector';
import TechnicalEvaluationCard from '../components/TechnicalEvaluationCard';

const OUTCOME_BADGE = {
  Menang: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  Kalah: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  Walkover: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
};

export default function MatchReportDetailPage() {
  const { athleteId, uidHistori } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const role = user?.role;
  const canManage =
    role === ROLES.ADMIN ||
    role === ROLES.MANAJEMEN ||
    role === ROLES.PELATIH ||
    role === ROLES.OFFICIAL;

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(
    () => location.state?.notice || null,
  );
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fromTournament = location.state?.from === 'tournament';
  const tournamentUid = location.state?.uidPertandingan;
  const backPath = fromTournament
    ? tournamentUid
      ? `/pertandingan/${tournamentUid}`
      : '/pertandingan'
    : athleteId
      ? `/atlet/${athleteId}?tab=pertandingan`
      : '/laporan-pertandingan';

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
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = athleteId
          ? await matchReportApi.fetchAthleteReport(athleteId, uidHistori)
          : await matchReportApi.fetchReport(uidHistori);
        if (cancelled) return;
        setReport(res.data.data);
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.data?.message ||
            'Gagal memuat detail laporan pertandingan.',
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [athleteId, uidHistori]);

  const rounds = useMemo(() => report?.babakList || [], [report]);
  const requestedRound = searchParams.get('babak');
  const activeRound = useMemo(() => {
    if (!rounds.length) return null;
    return (
      rounds.find((round) => round.babak === requestedRound) ||
      getLastRound(rounds)
    );
  }, [rounds, requestedRound]);

  const sectorMeta = getSectorMeta(report?.sektor);
  const levelTheme = getLevelTheme(report?.pertandingan?.levelPertandingan);
  const canAddRound = canManage && (report?.availableRounds || []).length > 0;
  const lastRound = getLastRound(rounds);
  const canDeleteRound =
    canManage &&
    activeRound &&
    lastRound &&
    activeRound.uidBabak === lastRound.uidBabak;

  const selectRound = (babak) => {
    setSearchParams({ babak }, { replace: true });
  };

  const handleDeleteRound = async () => {
    if (!activeRound) return;

    setDeleting(true);
    setError('');
    try {
      const res = await matchReportApi.deleteRound(
        uidHistori,
        activeRound.uidBabak,
      );
      setReport(res.data.data);
      setSearchParams({}, { replace: true });
      setDeleteOpen(false);
      setNotice('Babak terakhir berhasil dihapus.');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Gagal menghapus babak pertandingan.',
      );
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted">
        <Loader2 className="w-5 h-5 animate-spin" />
        Memuat laporan pertandingan...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="bg-surface px-4 md:px-6 py-6">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error || 'Laporan pertandingan tidak ditemukan.'}
        </div>
        <button
          type="button"
          onClick={() => navigate(backPath)}
          className="mt-4 flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          {fromTournament ? 'Kembali ke Turnamen' : 'Kembali'}
        </button>
      </div>
    );
  }

  const atletFoto = resolveFileUrl(report.atletUtama?.foto);
  const totals = countSets(activeRound?.setList || []);
  const isWalkover = activeRound?.hasil === 'Walkover';
  const weWonMatch = activeRound?.hasil === 'Menang';
  const oppWonMatch = activeRound?.hasil === 'Kalah';

  return (
    <div className="w-full flex flex-col gap-5 bg-surface px-4 md:px-6 py-6">
      {/* 1. Top Navigation & Clear CTA Hierarchy */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(backPath)}
          className="flex items-center gap-1.5 self-start text-sm font-semibold text-ink transition hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" />
          {fromTournament ? 'Kembali ke Turnamen' : 'Kembali'}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {canDeleteRound && (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium text-rose-600 transition hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Babak
            </button>
          )}

          {canManage && activeRound && (
            <button
              type="button"
              onClick={() =>
                navigate(
                  athleteId
                    ? `/atlet/${athleteId}/laporan/${uidHistori}/babak/${activeRound.uidBabak}/edit`
                    : `/laporan-pertandingan/${uidHistori}/babak/${activeRound.uidBabak}/edit`,
                  {
                    state: fromTournament
                      ? {
                          from: 'tournament',
                          uidPertandingan: tournamentUid,
                        }
                      : undefined,
                  },
                )
              }
              className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-ink shadow-2xs transition hover:border-ink/30 hover:bg-surface/60"
            >
              <Pencil className="h-3.5 w-3.5 text-muted" />
              Edit Babak
            </button>
          )}

          {canAddRound && (
            <button
              type="button"
              onClick={() =>
                navigate(
                  athleteId
                    ? `/atlet/${athleteId}/laporan/${uidHistori}/babak/tambah`
                    : `/laporan-pertandingan/${uidHistori}/babak/tambah`,
                  {
                    state: fromTournament
                      ? {
                          from: 'tournament',
                          uidPertandingan: tournamentUid,
                        }
                      : undefined,
                  },
                )
              }
              className="flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-ink/90"
            >
              <Plus className="h-4 w-4" />
              Input Babak
            </button>
          )}
        </div>
      </div>

      {/* 2. Tournament Header Card (Red Base Gradient + High Contrast Text) */}
      <header
        className={`relative overflow-hidden rounded-2xl p-6 md:p-7 text-white shadow-sm ${levelTheme.heroGradient}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/4 h-44 w-72 rounded-full bg-black/25 blur-2xl"
        />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-12 w-12 sm:h-14 sm:w-14 flex-shrink-0 items-center justify-center rounded-xl border border-white/25 bg-black/15">
              <Trophy className="h-6 w-6 text-white" />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md bg-white px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase shadow-2xs ${levelTheme.heroBadgeText}`}
                >
                  {report.pertandingan?.levelPertandingan || 'Turnamen'}
                </span>
                {/* <span className="text-xs font-medium text-white/95">
                  Laporan Pertandingan
                </span> */}
              </div>

              <h1 className="text-xl sm:text-2xl md:text-[28px] font-bold tracking-tight leading-snug text-white drop-shadow-xs">
                {report.pertandingan?.namaPertandingan ||
                  'Laporan Pertandingan'}
              </h1>
            </div>
          </div>

          <div className="flex flex-col md:items-end gap-1.5 rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-xs backdrop-blur-xs">
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <CalendarDays className="h-3.5 w-3.5 text-white" />
              {formatDateRange(
                report.pertandingan?.tanggalMulai,
                report.pertandingan?.tanggalBerakhir,
              )}
            </span>
            <span className="flex items-center gap-1.5 font-medium text-white/95">
              <MapPin className="h-3.5 w-3.5 text-white/90" />
              {report.pertandingan?.lokasiPertandingan || '-'}
            </span>
          </div>
        </div>
      </header>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {error && report && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 3. Unified Athlete & Final Milestone Card */}
      <section className="rounded-2xl border border-line bg-white p-5 md:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-13 w-13 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-brand/20 bg-brand-light">
              {atletFoto ? (
                <img
                  src={atletFoto}
                  alt={report.atletUtama?.namaLengkap || 'Atlet'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-lg font-bold text-brand">
                  {report.atletUtama?.namaLengkap?.charAt(0) || 'A'}
                </span>
              )}
            </div>

            <div>
              <h2 className="text-lg font-bold tracking-tight text-ink">
                {report.atletUtama?.namaLengkap || '-'}
              </h2>
              <p className="text-xs text-muted">
                ID PBSI:{' '}
                <span className="font-medium text-ink">
                  {report.atletUtama?.idPbsi || '-'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:flex-col sm:items-end rounded-xl bg-surface/70 px-3.5 py-2 sm:bg-transparent sm:p-0">
            <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Pencapaian Akhir
            </span>
            <span className="text-sm sm:text-base font-bold text-brand">
              {report.babakTerakhir
                ? ROUND_LABEL[report.babakTerakhir] || report.babakTerakhir
                : 'Belum ada babak'}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Sektor
            </p>
            <p className="mt-0.5 text-sm font-semibold text-ink">
              {sectorMeta?.label || '-'} ({report.sektor})
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Kelompok Usia
            </p>
            <p className="mt-0.5 text-sm font-semibold text-ink">
              {report.kelompokUsia || '-'}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Pasangan
            </p>
            <p className="mt-0.5 text-sm font-semibold text-ink">
              {report.pasangan?.namaLengkap || '-'}
            </p>
          </div>
        </div>
      </section>

      {/* 4. Round Selector & Scoreboard */}
      {rounds.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-white py-16 text-center shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-light text-brand">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-semibold text-ink">
              Belum ada babak diinput
            </p>
            <p className="mt-0.5 text-sm text-muted">
              {canManage
                ? 'Mulai dari babak pertama yang dilalui atlet.'
                : 'Laporan babak akan muncul setelah diinput.'}
            </p>
          </div>
          {canAddRound && (
            <button
              type="button"
              onClick={() =>
                navigate(
                  athleteId
                    ? `/atlet/${athleteId}/laporan/${uidHistori}/babak/tambah`
                    : `/laporan-pertandingan/${uidHistori}/babak/tambah`,
                  {
                    state: fromTournament
                      ? {
                          from: 'tournament',
                          uidPertandingan: tournamentUid,
                        }
                      : undefined,
                  },
                )
              }
              className="mt-1 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-dark"
            >
              Input Babak
            </button>
          )}
        </div>
      ) : (
        <>
          <RoundSelector
            rounds={rounds}
            active={activeRound?.babak}
            onSelect={selectRound}
          />

          {activeRound && (
            <>
              {/* Scoreboard Card (Tanpa Foto) */}
              <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
                {/* Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tracking-wider text-ink uppercase">
                      {roundLabel(activeRound.babak)}
                    </span>
                    <span className="text-muted/40">•</span>
                    <span className="text-xs text-muted">
                      {activeRound.tanggalBabak
                        ? formatDate(activeRound.tanggalBabak)
                        : 'Tanggal belum diisi'}
                    </span>
                  </div>

                  <span
                    className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold tracking-wider uppercase ${
                      OUTCOME_BADGE[activeRound.hasil] ||
                      'bg-surface text-ink'
                    }`}
                  >
                    {activeRound.hasil}
                  </span>
                </div>

                {/* Head-to-Head Matchup */}
                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-5 px-5 py-7 md:px-8">
                  {/* Sisi Kiri: Tim Kita (Rata Kiri) */}
                  <div className="flex flex-col items-start text-left border-l-4 border-brand pl-3.5">
                    <span className="block text-[11px] font-semibold tracking-wider text-brand uppercase">
                      {report.atletUtama?.klubSaatIni || 'PB Jaya Raya'}
                    </span>
                    <p
                      className={`mt-0.5 text-base md:text-lg font-bold leading-snug ${
                        weWonMatch ? 'text-ink' : 'text-ink/85'
                      }`}
                    >
                      {report.atletUtama?.namaLengkap || '-'}
                    </p>
                    {report.pasangan && (
                      <p className="text-sm font-medium text-ink/80">
                        {report.pasangan.namaLengkap}
                      </p>
                    )}
                  </div>

                  {/* Skor Set di Tengah */}
                  <div className="flex items-center justify-center self-center rounded-2xl border border-line bg-surface/50 px-6 py-3.5">
                    {isWalkover ? (
                      <span className="text-2xl font-bold tracking-tight text-ink">
                        WO
                      </span>
                    ) : (
                      <div className="flex items-center gap-3.5 text-3xl md:text-4xl font-bold tracking-tight tabular-nums">
                        <span
                          className={
                            weWonMatch ? 'text-emerald-600' : 'text-ink/80'
                          }
                        >
                          {totals.kita}
                        </span>
                        <span className="text-sm font-semibold text-muted uppercase">
                          vs
                        </span>
                        <span
                          className={
                            oppWonMatch ? 'text-emerald-600' : 'text-ink/80'
                          }
                        >
                          {totals.lawan}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Sisi Kanan: Lawan (Selalu Rata Kanan di Mobile & Desktop) */}
                  <div className="flex flex-col items-end text-right border-r-4 border-line pr-3.5">
                    <span className="block text-[11px] font-semibold tracking-wider text-muted uppercase">
                      {activeRound.asalKlubLawan || 'Klub Lawan'}
                    </span>
                    <p
                      className={`mt-0.5 text-base md:text-lg font-bold leading-snug ${
                        oppWonMatch ? 'text-ink' : 'text-ink/85'
                      }`}
                    >
                      {activeRound.namaLawan || '-'}
                    </p>
                    {activeRound.namaPasanganLawan && (
                      <p className="text-sm font-medium text-ink/80">
                        {activeRound.namaPasanganLawan}
                      </p>
                    )}
                  </div>
                </div>

                {/* Symmetric 3-Column Set Breakdown */}
                {isWalkover ? (
                  <div className="border-t border-line bg-surface/40 px-5 py-4 text-center text-xs text-muted">
                    Pertandingan berakhir walkover. Skor set tidak dicatat.
                  </div>
                ) : (
                  <div className="border-t border-line px-5 py-5">
                    <div className="mx-auto max-w-2xl space-y-2">
                      {(activeRound.setList || []).map((set) => {
                        const kitaWinSet = set.skorKita > set.skorLawan;
                        const lawanWinSet = set.skorLawan > set.skorKita;

                        return (
                          <div
                            key={set.set}
                            className="grid grid-cols-[1fr_auto_1fr] items-center rounded-xl bg-surface/60 px-6 py-2.5"
                          >
                            <span
                              className={`text-center text-lg md:text-xl tabular-nums ${
                                kitaWinSet
                                  ? 'font-bold text-emerald-600'
                                  : 'font-medium text-muted'
                              }`}
                            >
                              {set.skorKita}
                            </span>

                            <span className="px-6 text-[11px] font-semibold tracking-widest text-muted uppercase">
                              Set {set.set}
                            </span>

                            <span
                              className={`text-center text-lg md:text-xl tabular-nums ${
                                lawanWinSet
                                  ? 'font-bold text-emerald-600'
                                  : 'font-medium text-muted'
                              }`}
                            >
                              {set.skorLawan}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              <TechnicalEvaluationCard
                evaluator={activeRound.evaluator}
                catatan={activeRound.catatan}
              />
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={deleteOpen}
        title="Hapus Babak"
        message={
          activeRound
            ? `Hapus babak ${roundLabel(activeRound.babak)}? Babak ini akan dihapus dan bisa diinput ulang.`
            : ''
        }
        confirmLabel="Hapus"
        loading={deleting}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteRound}
      />
    </div>
  );
}

function countSets(setList) {
  return setList.reduce(
    (acc, set) => {
      if (set.skorKita > set.skorLawan) acc.kita += 1;
      else if (set.skorLawan > set.skorKita) acc.lawan += 1;
      return acc;
    },
    { kita: 0, lawan: 0 },
  );
}