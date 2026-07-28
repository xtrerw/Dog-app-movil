import {
  GoogleSignin,
  isSuccessResponse,
} from "@react-native-google-signin/google-signin";

import { GOOGLE_CLIENT_ID, api } from "@/src/lib/api";

type GoogleAuthData = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name?: string;
  };
};

GoogleSignin.configure({
  webClientId: GOOGLE_CLIENT_ID,
});

export async function requestGoogleAuthData(): Promise<GoogleAuthData | null> {
  const googleResponse = await GoogleSignin.signIn();

  if (!isSuccessResponse(googleResponse)) {
    return null;
  }

  const idToken = googleResponse.data.idToken;

  if (!idToken) {
    throw new Error("Missing Google id token");
  }

  const res = await api.post("/auth/google/verify", { idToken });

  return {
    accessToken: res.data.data.accessToken,
    refreshToken: res.data.data.refreshToken,
    user: res.data.data.user,
  };
}
