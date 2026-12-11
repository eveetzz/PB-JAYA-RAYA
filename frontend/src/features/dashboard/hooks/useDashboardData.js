import { useEffect, useState } from 'react';
import { ROLES } from '../../../constants/role';
import { athleteApi } from '../../athlete/api/athlete.api';
import { coachOfficialApi } from '../../coach-official/api/coach-official.api';
import { competitionApi } from '../../competition/api/competition.api';
import { rankingApi } from '../../ranking/api/ranking.api';
import {
  labelKategori,
  labelSektor,
  labelUsia,
} from '../../ranking/constants';

const INITIAL_STATE = {
  loading: true,
  error: '',
  totalAtlet: null,
  atletAktif: null,
  totalPelatih: null,
  currentRank: null,
  coaches: [],
  officials: [],
  ranking: [],
  agenda: [],
};

// Ambil hasil Promise.allSettled tanpa melempar error ke pemanggil.
const settledValue = (results, index) => {
  const result = results[index];
  return result?.status === 'fulfilled' ? result.value : null;
};

const parseAthleteSummary = (response) => {
  const summary = response?.data?.data?.summary;
  return summary || null;
};

const parseStaffList = (response) => {
  const payload = response?.data?.data || {};
  const rows = Array.isArray(payload.data) ? payload.data : [];

  return {
    totalPelatih: payload.summary?.totalPelatih ?? null,
    coaches: rows.filter((row) => row.tipe === 'Pelatih').slice(0, 3),
    officials: rows.filter((row) => row.tipe === 'Official').slice(0, 3),
  };
};

const parseRanking = (response) => {
  const rows = response?.data?.data?.data;
  return Array.isArray(rows) ? rows.slice(0, 3) : [];
};

const parseAgenda = (response) => {
  const rows = response?.data?.data?.data;
  if (!Array.isArray(rows)) return [];
  return rows.filter((row) => row.status === 'Akan Datang').slice(0, 2);
};

// Rank terkecil = posisi terbaik. availableGroups sudah dikelompokkan per
// kategori, sektor, dan usia, tetapi belum diurutkan berdasarkan rank.
const parseCurrentRank = (response) => {
  const groups = response?.data?.data?.availableGroups;
  if (!Array.isArray(groups) || groups.length === 0) return null;

  const valid = groups.filter(
    (group) =>
      group.currentRank !== null &&
      group.currentRank !== undefined &&
      Number.isFinite(Number(group.currentRank)),
  );
  if (valid.length === 0) return null;

  const best = valid.reduce((acc, group) =>
    Number(group.currentRank) < Number(acc.currentRank) ? group : acc,
  );

  return {
    rank: Number(best.currentRank),
    label: [
      labelKategori(best.kategori),
      labelSektor(best.sektor),
      labelUsia(best.kelompokUsia),
    ]
      .filter(Boolean)
      .join(' • '),
  };
};

// Data dashboard per role. Hanya memanggil endpoint yang dibutuhkan role,
// sehingga role Atlet dan staf masing-masing satu request.
export default function useDashboardData(user) {
  const role = user?.role;
  const uidAtlet = user?.uidAtlet;

  const [state, setState] = useState(INITIAL_STATE);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!role) {
        if (!cancelled) setState({ ...INITIAL_STATE, loading: false });
        return;
      }

      try {
        if (role === ROLES.ATLET) {
          if (!uidAtlet) {
            if (!cancelled) setState({ ...INITIAL_STATE, loading: false });
            return;
          }

          const response = await rankingApi.fetchAthleteRanking(uidAtlet, {
            limit: 1,
          });
          if (cancelled) return;

          setState({
            ...INITIAL_STATE,
            loading: false,
            currentRank: parseCurrentRank(response),
          });
          return;
        }

        if (role === ROLES.PELATIH || role === ROLES.OFFICIAL) {
          const response = await athleteApi.fetchAthletes({ limit: 1 });
          if (cancelled) return;

          const summary = parseAthleteSummary(response);
          setState({
            ...INITIAL_STATE,
            loading: false,
            totalAtlet: summary?.total ?? null,
            atletAktif: summary?.aktif ?? null,
          });
          return;
        }

        const results = await Promise.allSettled([
          athleteApi.fetchAthletes({ limit: 1 }),
          coachOfficialApi.fetchList({ limit: 100 }),
          rankingApi.fetchRankings({ limit: 3 }),
          competitionApi.fetchCompetitions({ status: 'aktif', limit: 5 }),
        ]);
        if (cancelled) return;

        const athleteSummary = parseAthleteSummary(settledValue(results, 0));
        const staff = parseStaffList(settledValue(results, 1));
        const hasError = results.some((item) => item.status === 'rejected');

        setState({
          ...INITIAL_STATE,
          loading: false,
          totalAtlet: athleteSummary?.total ?? null,
          atletAktif: athleteSummary?.aktif ?? null,
          totalPelatih: staff.totalPelatih,
          coaches: staff.coaches,
          officials: staff.officials,
          ranking: parseRanking(settledValue(results, 2)),
          agenda: parseAgenda(settledValue(results, 3)),
          error: hasError ? 'Sebagian data dashboard gagal dimuat.' : '',
        });
      } catch {
        if (!cancelled) {
          setState({
            ...INITIAL_STATE,
            loading: false,
            error: 'Gagal memuat data dashboard.',
          });
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [role, uidAtlet]);

  return state;
}