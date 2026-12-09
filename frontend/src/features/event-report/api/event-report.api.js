import api from '../../../services/api';

export const eventReportApi = {
  fetchReports: (params = {}) => api.get('/event-report', { params }),

  fetchReport: (uidTurnamen) =>
    api.get(`/event-report/${uidTurnamen}`),

  fetchPetugasOptions: (uidTurnamen) =>
    api.get(`/event-report/${uidTurnamen}/petugas-options`),

  saveReport: (uidTurnamen, payload) =>
    api.put(`/event-report/${uidTurnamen}`, payload),
};
