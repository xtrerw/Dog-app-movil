import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

import { api, setApiAccessToken } from "@/src/lib/api";
import { authStorage } from "@/src/lib/auth-storage";

type User = {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
};

type AuthContextValue = {
  user: User | null;
  loadingUser: boolean;
  setUser: (user: User | null) => void;
  signIn: (data: {
    accessToken: string;
    refreshToken: string;
    user: User;
  }) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    const restoreUser = async () => {
      try {
        const accessToken = await authStorage.getTokens();

        if (!accessToken) {
          setUser(null);
          return;
        }

        setApiAccessToken(accessToken);

        const res = await api.get("/auth/check");
        setUser(res.data.data);
      } catch {
        await authStorage.clearTokens();
        setApiAccessToken(null);
        setUser(null);
      } finally {
        setLoadingUser(false);
      }
    };

    void restoreUser();
  }, []);

  const signIn: AuthContextValue["signIn"] = async ({
    accessToken,
    refreshToken,
    user,
  }) => {
    await authStorage.setTokens(accessToken,refreshToken);
    setApiAccessToken(accessToken);
    setUser(user);
  };

  const signOut = async () => {
    await authStorage.clearTokens();
    setApiAccessToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loadingUser, setUser, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return value;
}