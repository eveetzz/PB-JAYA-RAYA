import api from '../../../services/api';

export const physicalTestApi = {
  // Jenis tes
  fetchTests: (params = {}) => api.get('/physical-test/tests', { params }),
  createTest: (payload) => api.post('/physical-test/tests', payload),
  updateTest: (uidJenisTes, payload) =>
    api.patch(`/physical-test/tests/${uidJenisTes}`, payload),
  deleteTest: (uidJenisTes) =>
    api.delete(`/physical-test/tests/${uidJenisTes}`),

  // Sub tes
  createSubTest: (payload) => api.post('/physical-test/tests/sub-tests', payload),
  updateSubTest: (uidSubTes, payload) =>
    api.patch(`/physical-test/sub-tests/${uidSubTes}`, payload),
  deleteSubTest: (uidSubTes) =>
    api.delete(`/physical-test/sub-tests/${uidSubTes}`),

  // Standar
  fetchStandards: (params = {}) =>
    api.get('/physical-test/standards', { params }),
  createStandard: (payload) => api.post('/physical-test/standards', payload),
  updateStandard: (uidStandarTes, payload) =>
    api.patch(`/physical-test/standards/${uidStandarTes}`, payload),
  deleteStandard: (uidStandarTes) =>
    api.delete(`/physical-test/standards/${uidStandarTes}`),
  validateStandard: (payload) =>
    api.post('/physical-test/standards/validate', payload),

  // Periode
  fetchPeriods: (params = {}) => api.get('/physical-test/periods', { params }),
  fetchPeriod: (uidPeriodeTes) =>
    api.get(`/physical-test/periods/${uidPeriodeTes}`),
  createPeriod: (payload) => api.post('/physical-test/periods', payload),
  updatePeriod: (uidPeriodeTes, payload) =>
    api.patch(`/physical-test/periods/${uidPeriodeTes}`, payload),
  deletePeriod: (uidPeriodeTes) =>
    api.delete(`/physical-test/periods/${uidPeriodeTes}`),

  // Peserta & hasil
  fetchPeriodAthletes: (uidPeriodeTes, params = {}) =>
    api.get(`/physical-test/periods/${uidPeriodeTes}/athletes`, { params }),
  fetchPeriodResults: (uidPeriodeTes, params = {}) =>
    api.get(`/physical-test/periods/${uidPeriodeTes}/results`, { params }),
  fetchPeriodAnthropometry: (uidPeriodeTes) =>
    api.get(`/physical-test/periods/${uidPeriodeTes}/anthropometry`),
  saveAnthropometry: (uidPeriodeTes, payload) =>
    api.post(`/physical-test/periods/${uidPeriodeTes}/anthropometry`, payload),
  previewResult: (uidPeriodeTes, payload) =>
    api.post(`/physical-test/periods/${uidPeriodeTes}/results/preview`, payload),
  saveResult: (uidPeriodeTes, payload) =>
    api.post(`/physical-test/periods/${uidPeriodeTes}/results`, payload),
  deleteResult: (uidHasilTes) =>
    api.delete(`/physical-test/results/${uidHasilTes}`),

  // Riwayat atlet
  fetchAthleteResults: (uidAtlet, params = {}) =>
    api.get(`/physical-test/athletes/${uidAtlet}/results`, { params }),
  fetchAthleteAnthropometry: (uidAtlet, params = {}) =>
    api.get(`/physical-test/athletes/${uidAtlet}/anthropometry`, { params }),
};
