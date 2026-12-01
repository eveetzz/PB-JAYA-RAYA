import api from '../../../services/api';

export const authApi = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }),

  me: () =>
    api.get('/auth/me'),

  logout: () =>
    api.post('/auth/logout'),

  // Ganti password milik sendiri. Backend mengambil uidUser dari sesi.
  changePassword: (payload) =>
    api.post('/auth/change-password', payload),
};
