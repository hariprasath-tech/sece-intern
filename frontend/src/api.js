import axios from "axios";
import { apiBaseUrl } from "./config";
import { clearSession, getToken } from "./auth";

const api = axios.create({ baseURL: apiBaseUrl, timeout: 15000 });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Expired / invalid token -> clear session and send the user to login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && getToken() && !error.config.url.includes("/auth/")) {
      clearSession();
      window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (error, fallback = "Something went wrong.") =>
  error.response?.data?.errors?.[0]?.message ?? error.response?.data?.message ?? fallback;

export default api;
