import {
  create,
  isAxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import { authStorage } from "@/src/lib/auth-storage";

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "";
export const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? "";

const AUTH_REFRESH_ENDPOINT = "/auth/refresh";
const AUTH_REFRESH_SKIP_ENDPOINTS = [
  AUTH_REFRESH_ENDPOINT,
  "/auth/email-code/request",
  "/auth/email-code/verify",
  "/auth/google/verify",
];

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

type TokenResponse = {
  TB_ACCESS?: string;
  TB_REFRESH?: string;
  data?: {
    TB_ACCESS?: string;
    TB_REFRESH?: string;
  };
};

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const api = create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Dedicated client for refreshing tokens. It never carries a stale Authorization header.
const refreshApi = create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const setApiAccessToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    return;
  }

  delete api.defaults.headers.common.Authorization;
};

const shouldSkipRefresh = (url?: string) =>
  !url || AUTH_REFRESH_SKIP_ENDPOINTS.some((endpoint) => url.includes(endpoint));

const readTokensFromResponse = (data: TokenResponse) => ({
  accessToken: data.data?.TB_ACCESS ?? data.TB_ACCESS ?? null,
  refreshToken: data.data?.TB_REFRESH ?? data.TB_REFRESH ?? null,
});

const setRequestAccessToken = (
  request: RetriableRequestConfig,
  accessToken: string,
) => {
  request.headers.Authorization = `Bearer ${accessToken}`;
};

let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = async () => {
  const refreshToken = await authStorage.getRefreshToken();

  if (!refreshToken) {
    return null;
  }

  const res = await refreshApi.post<TokenResponse>(AUTH_REFRESH_ENDPOINT, {
    refreshToken,
  });
  const { accessToken, refreshToken: nextRefreshToken } = readTokensFromResponse(
    res.data,
  );

  if (!accessToken) {
    return null;
  }

  // If the backend rotates refresh tokens, keep the new one. Otherwise preserve the current one.
  await authStorage.setTokens(accessToken, nextRefreshToken ?? refreshToken);
  setApiAccessToken(accessToken);

  return accessToken;
};

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!isAxiosError(error) || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as RetriableRequestConfig | undefined;

    if (
      !originalRequest ||
      originalRequest._retry ||
      shouldSkipRefresh(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      // Share one refresh request across all concurrent 401 responses.
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });

      const accessToken = await refreshPromise;

      if (!accessToken) {
        await authStorage.clearTokens();
        setApiAccessToken(null);
        return Promise.reject(error);
      }

      setRequestAccessToken(originalRequest, accessToken);
      return api(originalRequest);
    } catch (refreshError) {
      await authStorage.clearTokens();
      setApiAccessToken(null);
      return Promise.reject(refreshError);
    }
  },
);
