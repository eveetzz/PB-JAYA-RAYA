import api from '../../../services/api';

export const matchReportApi = {
  // params: { search, sektor, kelompokUsia, level, page, limit }
  fetchReports: (params = {}) => api.get('/match-report', { params }),

  fetchAthleteReports: (uidAtlet, params = {}) =>
    api.get(`/match-report/athlete/${uidAtlet}`, { params }),

  fetchReport: (uidHistori) => api.get(`/match-report/${uidHistori}`),

  fetchAthleteReport: (uidAtlet, uidHistori) =>
    api.get(`/match-report/athlete/${uidAtlet}/${uidHistori}`),

  createReport: (uidAtlet, payload) =>
    api.post(`/match-report/athlete/${uidAtlet}`, payload),

  addRound: (uidHistori, payload) =>
    api.post(`/match-report/${uidHistori}/round`, payload),

  updateRound: (uidHistori, uidBabak, payload) =>
    api.put(`/match-report/${uidHistori}/round/${uidBabak}`, payload),

  deleteRound: (uidHistori, uidBabak) =>
    api.delete(`/match-report/${uidHistori}/round/${uidBabak}`),

  // dryRun true = cek data saja, false = simpan
  importExcel: (formData) =>
    api.post('/match-report/import-excel', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  downloadImportTemplate: () =>
    api.get('/match-report/import-template', { responseType: 'blob' }),
};
