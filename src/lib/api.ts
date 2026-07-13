export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "";
export const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? "";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const apiRequest = async <T>(
  path: string,
  options: RequestInit = {},
): Promise<T> => {
  if (!API_BASE_URL) {
    throw new ApiError("EXPO_PUBLIC_API_URL is not configured.", 0);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(body?.message ?? `HTTP ${response.status}`, response.status);
  }

  return response.json() as Promise<T>;
};
