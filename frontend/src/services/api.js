import axios from "axios";

// URL backend dari environment variable Vercel
// const API_URL = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: `/api`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Response interceptor: auto-redirect ke /login jika 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // 401 umumnya berarti sesi invalid, tapi /auth/change-password memakai
    // 401 untuk "Password lama salah". Itu bukan sesi expired, jadi jangan
    // redirect — form perlu menampilkan pesan error tersebut.
    const isWrongCurrentPassword =
      error.response?.status === 401 &&
      error.config?.url?.includes("/auth/change-password") &&
      error.response?.data?.message === "Password lama salah";

    if (error.response?.status === 401 && !isWrongCurrentPassword) {
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

export default api;
