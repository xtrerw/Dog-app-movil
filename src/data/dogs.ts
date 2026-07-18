import type { ImageSourcePropType } from "react-native";

export type DogMetric = {
  label: string;
  value: string;
  unit: string;
  detail: string;
  color: string;
  badge: string;
};

export type DogProfile = {
  id: string;
  name: string;
  breed: string;
  gender: string;
  dogType: string;
  age: string;
  description: string;
  status: string;
  tag: string;
  image: ImageSourcePropType;
  monthlyGoalPercent: number;
  goalCopy: string;
  favoriteRoute: string;
  metrics: DogMetric[];
};

export type NewDogProfileInput = {
  name: string;
  breed: string;
  gender: string;
  dogType: string;
  ageMonths: number;
  ageLabel?: string;
  image?: ImageSourcePropType;
};

const dogImage = require("@/assets/images/bg-home.webp");

export const dogProfiles: DogProfile[] = [
  {
    id: "coco",
    name: "Coco",
    breed: "Mestiza",
    gender: "Hembra",
    dogType: "Mediana",
    age: "3 anos",
    description: "Aventurera activa - 3 anos",
    status: "Lista para correr",
    tag: "RUN",
    image: dogImage,
    monthlyGoalPercent: 85,
    goalCopy: "Coco ya tiene casi completo el objetivo de actividad.",
    favoriteRoute: "Parque del Oeste",
    metrics: [
      {
        label: "Distancia mensual",
        value: "124.5",
        unit: "km",
        detail: "85% del objetivo mensual",
        color: "#ff4a18",
        badge: "KM",
      },
      {
        label: "Velocidad media",
        value: "5.2",
        unit: "km/h",
        detail: "Ritmo tranquilo",
        color: "#2463ff",
        badge: "VEL",
      },
    ],
  },
  {
    id: "nala",
    name: "Nala",
    breed: "Podenco",
    gender: "Hembra",
    dogType: "Peque\u00f1o",
    age: "5 anos",
    description: "Paseos suaves - 5 anos",
    status: "Paseo tranquilo",
    tag: "WALK",
    image: dogImage,
    monthlyGoalPercent: 62,
    goalCopy: "Nala mantiene una rutina constante de paseos suaves.",
    favoriteRoute: "Rio Manzanares",
    metrics: [
      {
        label: "Distancia mensual",
        value: "76.0",
        unit: "km",
        detail: "62% del objetivo mensual",
        color: "#ff4a18",
        badge: "KM",
      },
      {
        label: "Velocidad media",
        value: "4.1",
        unit: "km/h",
        detail: "Ritmo de paseo",
        color: "#2463ff",
        badge: "VEL",
      },
    ],
  },
];

function formatAgeFromMonths(ageMonths: number) {
  const months = Math.max(0, Math.round(ageMonths));

  if (months <= 0) {
    return "Edad pendiente";
  }

  if (months < 12) {
    return `${months} ${months === 1 ? "mes" : "meses"}`;
  }

  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? "ano" : "anos"}`;
}
export function createDogProfile(input: NewDogProfileInput): DogProfile {
  const name = input.name.trim();
  const breed = input.breed.trim() || "Sin raza";
  const gender = input.gender.trim() || "Sin sexo";
  const dogType = input.dogType.trim() || "Tipo pendiente";
  const age = input.ageLabel?.trim() || formatAgeFromMonths(input.ageMonths);
  const idBase = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const id = `${idBase || "perro"}-${Date.now()}`;

  return {
    id,
    name,
    breed,
    gender,
    dogType,
    age,
    description: `${breed} - ${dogType} - ${age}`,
    status: "Nuevo perfil",
    tag: "NEW",
    image: input.image ?? dogImage,
    monthlyGoalPercent: 0,
    goalCopy: `${name} aun no tiene actividad registrada.`,
    favoriteRoute: "Sin ruta favorita",
    metrics: [
      {
        label: "Distancia mensual",
        value: "0.0",
        unit: "km",
        detail: "0% del objetivo mensual",
        color: "#ff4a18",
        badge: "KM",
      },
      {
        label: "Velocidad media",
        value: "0.0",
        unit: "km/h",
        detail: "Sin carreras todavia",
        color: "#2463ff",
        badge: "VEL",
      },
    ],
  };
}
