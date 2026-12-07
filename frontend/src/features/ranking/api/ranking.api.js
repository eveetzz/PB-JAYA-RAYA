import api from '../../../services/api';

export const rankingApi = {
  fetchRankings: (params = {}) => api.get('/ranking', { params }),
  fetchRanking: (uidRanking) => api.get(`/ranking/${uidRanking}`),
  fetchAthleteRanking: (uidAtlet, params = {}) =>
    api.get(`/ranking/atlet/${uidAtlet}`, { params }),
  fetchAthleteOptions: (params = {}) =>
    api.get('/ranking/atlet-options', { params }),
  createRanking: (payload) => api.post('/ranking', payload),
  updateRanking: (uidRanking, payload) =>
    api.patch(`/ranking/${uidRanking}`, payload),
  deleteRanking: (uidRanking) => api.delete(`/ranking/${uidRanking}`),
};
