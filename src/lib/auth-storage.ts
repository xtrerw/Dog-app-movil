import * as SecureStore from "expo-secure-store";

const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";

export const authStorage = {
  // Save both tokens after login. The access token is short-lived; the refresh token renews it.
  setTokens: async (accessToken: string, refreshToken?: string | null) => {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);

    if (refreshToken) {
      await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
    }
  },

  // Update only the access token after /auth/refresh succeeds.
  setAccessToken: (accessToken: string) =>
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),

  getAccessToken: () => SecureStore.getItemAsync(ACCESS_TOKEN_KEY),

  getRefreshToken: () => SecureStore.getItemAsync(REFRESH_TOKEN_KEY),

  // Backward-compatible alias used by the current auth restore flow.
  getTokens: () => SecureStore.getItemAsync(ACCESS_TOKEN_KEY),

  clearTokens: async () => {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  },
};
