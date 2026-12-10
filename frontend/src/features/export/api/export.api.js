import api from '../../../services/api';

// Endpoint export master data. Respons berupa blob .xlsx.
export const exportApi = {
  // type: 'atlet' | 'pelatih' | 'official'
  download: (type) =>
    api.get('/export', { params: { type }, responseType: 'blob' }),
};
