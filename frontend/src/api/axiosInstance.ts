import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

// Priority:
// 1. Runtime injected config (window.__APP_CONFIG__.VITE_API_URL) for Docker / Google Cloud Run
// 2. Vite build-time environment variable (import.meta.env.VITE_API_URL)
// 3. Fallback to relative "/api/v1" (routed via Nginx reverse proxy or Vite dev proxy)
const runtimeApiUrl =
  typeof window !== "undefined" && (window as any).__APP_CONFIG__?.VITE_API_URL;

const rawApiUrl = (
  runtimeApiUrl ||
  import.meta.env.VITE_API_URL ||
  "/api/v1"
)
  .trim()
  .replace(/\/+$/, "");

const BASE_URL = rawApiUrl;

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});


// Attach access token to authenticated requests (skip public auth routes)
axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const isPublicAuthRoute =
      config.url?.includes("/auth/login") ||
      config.url?.includes("/auth/register") ||
      config.url?.includes("/auth/refresh") ||
      config.url?.includes("/auth/password") ||
      config.url?.includes("/auth/email") ||
      config.url?.includes("/otp");

    const accessToken = localStorage.getItem("accessToken");

    if (accessToken && !isPublicAuthRoute) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });

  failedQueue = [];
};

axiosInstance.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
      const refreshToken = localStorage.getItem("refreshToken");

      if (!refreshToken) {
        clearTokensAndRedirect();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return axiosInstance(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshResponse = await axios.post(
          `${BASE_URL}/auth/refresh`,
          {
            refreshToken,
          }
        );

        const newAccessToken = refreshResponse.data.data.accessToken;
        const newRefreshToken = refreshResponse.data.data.refreshToken;

        localStorage.setItem("accessToken", newAccessToken);
        localStorage.setItem("refreshToken", newRefreshToken);

        axiosInstance.defaults.headers.common[
          "Authorization"
        ] = `Bearer ${newAccessToken}`;

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        processQueue(null, newAccessToken);

        return axiosInstance(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);

        clearTokensAndRedirect();

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

function clearTokensAndRedirect() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");

  window.location.href = "/login";
}

export function extractData<T>(response: { data: { data: T } }): T {
  return response.data.data;
}

export default axiosInstance;