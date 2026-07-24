import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

type WalkSessionContextValue = {
  activeDogId: string | null;
  startDogWalk: (dogId: string) => void;
  finishDogWalk: (dogId?: string) => void;
  clearWalkSession: () => void;
};

const WalkSessionContext = createContext<WalkSessionContextValue | null>(null);

export function WalkSessionProvider({ children }: { children: ReactNode }) {
  const [activeDogId, setActiveDogId] = useState<string | null>(null);
  const startDogWalk = useCallback((dogId: string) => {
    setActiveDogId(dogId);
  }, []);
  const finishDogWalk = useCallback((dogId?: string) => {
    setActiveDogId((currentDogId) =>
      !dogId || currentDogId === dogId ? null : currentDogId,
    );
  }, []);
  const clearWalkSession = useCallback(() => {
    setActiveDogId(null);
  }, []);

  const value = useMemo<WalkSessionContextValue>(
    () => ({
      activeDogId,
      startDogWalk,
      finishDogWalk,
      clearWalkSession,
    }),
    [activeDogId, clearWalkSession, finishDogWalk, startDogWalk],
  );

  return (
    <WalkSessionContext.Provider value={value}>
      {children}
    </WalkSessionContext.Provider>
  );
}

export function useWalkSession() {
  const value = useContext(WalkSessionContext);

  if (!value) {
    throw new Error("useWalkSession must be used inside WalkSessionProvider");
  }

  return value;
}
