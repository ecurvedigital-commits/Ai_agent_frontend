import axios from "axios";

export const backendBaseUrl = "https://ai-agent-backend-wq3l.onrender.com";

const api = axios.create({
  baseURL: `${backendBaseUrl}/api`,
  timeout: 300000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message || error.message || "Network Error";
    console.error("API Error:", message);
    return Promise.reject(error);
  },
);

export default api;
