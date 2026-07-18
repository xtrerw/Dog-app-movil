import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import {
  createDogProfile,
  dogProfiles,
  type DogProfile,
  type NewDogProfileInput,
} from "@/src/data/dogs";

type DogContextValue = {
  dogs: DogProfile[];
  addDog: (input: NewDogProfileInput) => DogProfile;
  getDogById: (id: string | string[] | undefined) => DogProfile;
};

const DogContext = createContext<DogContextValue | null>(null);

export function DogProvider({ children }: { children: ReactNode }) {
  const [dogs, setDogs] = useState<DogProfile[]>(dogProfiles);

  const value = useMemo<DogContextValue>(
    () => ({
      dogs,
      addDog: (input) => {
        const dog = createDogProfile(input);
        setDogs((currentDogs) => [dog, ...currentDogs]);
        return dog;
      },
      getDogById: (id) => {
        const dogId = Array.isArray(id) ? id[0] : id;
        return dogs.find((dog) => dog.id === dogId) ?? dogs[0];
      },
    }),
    [dogs],
  );

  return <DogContext.Provider value={value}>{children}</DogContext.Provider>;
}

export function useDogs() {
  const value = useContext(DogContext);

  if (!value) {
    throw new Error("useDogs must be used inside DogProvider");
  }

  return value;
}
