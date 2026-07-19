import { Image } from "expo-image";
import { Link, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from "react-native";

import { API_BASE_URL, api } from "@/src/lib/api";
import { fonts } from "@/src/theme/fonts";

const dogImage = require("@/assets/images/bg-home.webp");

type DogMetric = {
  label: string;
  value: string;
  unit: string;
  detail: string;
  color: string;
  badge: string;
};

type DogProfile = {
  name: string;
  breed: string;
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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readText = (value: unknown) => {
  if (typeof value === "number") {
    return String(value);
  }

  return typeof value === "string" ? value.trim() : "";
};

const parseDateParts = (value: unknown) => {
  const text = readText(value);
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return null;
  }

  return { day, month, year };
};

const formatDateYmd = (value: unknown) => {
  const date = parseDateParts(value);

  if (!date) {
    return "";
  }

  const month = String(date.month).padStart(2, "0");
  const day = String(date.day).padStart(2, "0");

  return `${date.year}-${month}-${day}`;
};

const clampPercent = (value: unknown) => {
  const percent = Number(value ?? 0);

  return Number.isFinite(percent)
    ? Math.max(0, Math.min(100, Math.round(percent)))
    : 0;
};

const formatAge = (
  age: unknown,
  ageMonths: unknown,
  estimatedBirthDate: unknown,
) => {
  const ageText = readText(age);

  if (ageText) {
    return ageText;
  }

  const birthDate = parseDateParts(estimatedBirthDate);

  if (birthDate) {
    const today = new Date();
    let months =
      (today.getFullYear() - birthDate.year) * 12 +
      (today.getMonth() + 1 - birthDate.month);

    if (today.getDate() < birthDate.day) {
      months -= 1;
    }

    if (months >= 0 && months < 12) {
      return `${months} ${months === 1 ? "mes" : "meses"}`;
    }

    if (months >= 12) {
      const years = Math.floor(months / 12);
      return `${years} ${years === 1 ? "a\u00f1o" : "a\u00f1os"}`;
    }
  }

  const months = Number(ageMonths);

  if (!Number.isFinite(months) || months <= 0) {
    return "Edad pendiente";
  }

  if (months < 12) {
    return `${months} ${months === 1 ? "mes" : "meses"}`;
  }

  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? "a\u00f1o" : "a\u00f1os"}`;
};

const toImageSource = (value: unknown): ImageSourcePropType => {
  if (isRecord(value) && typeof value.uri === "string") {
    return { uri: value.uri };
  }

  if (typeof value !== "string" || !value.trim()) {
    return dogImage;
  }

  const uri = value.trim();

  if (/^https?:\/\//.test(uri) || uri.startsWith("file:")) {
    return { uri };
  }

  const baseUrl = API_BASE_URL.replace(/\/$/, "");
  const imagePath = uri.replace(/^\//, "");

  return { uri: baseUrl ? `${baseUrl}/${imagePath}` : uri };
};

const readDogPayload = (payload: unknown) => {
  if (!isRecord(payload)) {
    return null;
  }

  if (isRecord(payload.data)) {
    if (isRecord(payload.data.dog)) {
      return payload.data.dog;
    }

    return payload.data;
  }

  if (isRecord(payload.dog)) {
    return payload.dog;
  }

  return payload;
};

const defaultMetrics = (monthlyGoalPercent: number): DogMetric[] => [
  {
    label: "Distancia mensual",
    value: "0.0",
    unit: "km",
    detail: `${monthlyGoalPercent}% del objetivo mensual`,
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
];

const normalizeMetrics = (
  value: unknown,
  monthlyGoalPercent: number,
): DogMetric[] => {
  if (!Array.isArray(value)) {
    return defaultMetrics(monthlyGoalPercent);
  }

  const metrics = value.reduce<DogMetric[]>((items, item) => {
    if (!isRecord(item)) {
      return items;
    }

    items.push({
      label: readText(item.label) || "Metrica",
      value: readText(item.value) || "0.0",
      unit: readText(item.unit),
      detail: readText(item.detail),
      color: readText(item.color) || "#ff4a18",
      badge: readText(item.badge) || "INFO",
    });

    return items;
  }, []);

  return metrics.length > 0 ? metrics : defaultMetrics(monthlyGoalPercent);
};

const normalizeDogProfile = (payload: unknown): DogProfile | null => {
  const value = readDogPayload(payload);

  if (!isRecord(value)) {
    return null;
  }

  const image =
    value.avatarImageUrl ??
    value.avatarUrl ??
    value.imageUrl ??
    value.photoUrl ??
    value.avatarImage ??
    value.image;
  const name = readText(value.dogName) || readText(value.name) || "Perro";
  const breed = readText(value.breed) || "Sin raza";
  const dogType = readText(value.dogType) || "Tipo pendiente";
  const estimatedBirthDate =
    value.estimatedBirthDate ?? value.estimated_birth_date;
  const age = formatAge(
    value.age,
    value.ageMonths ?? value.age_months,
    estimatedBirthDate,
  );
  const createdAt = value.createdAt ?? value.created_at;
  const monthlyGoalPercent = clampPercent(
    value.monthlyGoalPercent ?? value.goalPercent ?? value.activityPercent,
  );

  return {
    name,
    breed,
    dogType,
    age,
    description: readText(value.description) || `${breed} - ${dogType} - ${age}`,
    status: formatDateYmd(createdAt) || "Fecha pendiente",
    tag: readText(value.tag) || "NEW",
    image: toImageSource(image),
    monthlyGoalPercent,
    goalCopy:
      readText(value.goalCopy) || `${name} aun no tiene actividad registrada.`,
    favoriteRoute: readText(value.favoriteRoute) || "Sin ruta favorita",
    metrics: normalizeMetrics(value.metrics, monthlyGoalPercent),
  };
};

export function ProfileScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const dogId = Array.isArray(id) ? id[0] : id;
  const [dog, setDog] = useState<DogProfile | null>(null);
  const [loadingDog, setLoadingDog] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadDog = useCallback(
    async (signal?: AbortSignal) => {
      if (!dogId) {
        setDog(null);
        setLoadError("No encontramos este perro.");
        setLoadingDog(false);
        return;
      }

      setLoadingDog(true);
      setLoadError("");

      try {
        const res = await api.get(`/dogs/${encodeURIComponent(dogId)}`, {
          signal,
        });

        if (signal?.aborted) {
          return;
        }

        const nextDog = normalizeDogProfile(res.data);

        if (!nextDog) {
          setDog(null);
          setLoadError("No encontramos este perro.");
          return;
        }

        setDog(nextDog);
      } catch {
        if (!signal?.aborted) {
          setDog(null);
          setLoadError("No hemos podido cargar este perro.");
        }
      } finally {
        if (!signal?.aborted) {
          setLoadingDog(false);
        }
      }
    },
    [dogId],
  );

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      void loadDog(controller.signal);

      return () => {
        controller.abort();
      };
    }, [loadDog]),
  );

  if (loadingDog || loadError || !dog) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.container}
      >
        <Stack.Screen options={{ title: "Detalle" }} />
        <View style={styles.statusCard}>
          {loadingDog ? <ActivityIndicator color="#ff4a18" /> : null}
          <Text style={styles.statusTitle}>
            {loadingDog ? "Cargando perro" : loadError || "No encontramos este perro."}
          </Text>
          {!loadingDog ? (
            <Link href="/profile" asChild>
              <Pressable accessibilityRole="button" style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Volver a Mi Perro</Text>
              </Pressable>
            </Link>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  const goalPercent = `${dog.monthlyGoalPercent}%`;
  const progressWidth = `${dog.monthlyGoalPercent}%` as `${number}%`;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <Stack.Screen options={{ title: dog.name }} />

      <View style={styles.identityCard}>
        <View style={styles.imageFrame}>
          <Image source={dog.image} style={styles.image} contentFit="contain" />
          <View style={styles.imageLabel}>
            <Text style={styles.imageLabelText}>{dog.name.toUpperCase()}</Text>
          </View>
          <View style={styles.runBadge}>
            <Text style={styles.runBadgeText}>{dog.tag}</Text>
          </View>
        </View>

        <View style={styles.profileText}>
          <Text style={styles.eyebrow}>Creado : {dog.status}</Text>
          <Text style={styles.name}>{dog.name}</Text>
          <Text style={styles.description}>{dog.description}</Text>
        </View>
      </View>

      <View style={styles.goalCard}>
        <View style={styles.goalHeader}>
          <Text style={styles.goalTitle}>Objetivo mensual</Text>
          <Text style={styles.goalPercent}>{goalPercent}</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: progressWidth }]} />
        </View>
        <Text style={styles.goalCopy}>{dog.goalCopy}</Text>
      </View>

      <View style={styles.metricGrid}>
        {dog.metrics.map((metric) => (
          <View style={styles.metricCard} key={metric.label}>
            <View style={[styles.metricIcon, { backgroundColor: metric.color }]}>
              <Text style={styles.metricIconText}>{metric.badge}</Text>
            </View>
            <Text style={styles.metricLabel}>{metric.label}</Text>
            <View style={styles.metricValueRow}>
              <Text style={[styles.metricValue, { color: metric.color }]}>
                {metric.value}
              </Text>
              <Text style={styles.metricUnit}>{metric.unit}</Text>
            </View>
            <Text style={styles.metricDetail}>{metric.detail}</Text>
          </View>
        ))}
      </View>

      <View style={styles.routePreview}>
        <Text style={styles.routeEyebrow}>Ruta favorita</Text>
        <Text style={styles.routeTitle}>{dog.favoriteRoute}</Text>
        <View style={styles.favoriteRoutePreview}>
          <View style={styles.routeGlow} />
          <View style={styles.routeStroke} />
        </View>
      </View>

      <Link href="/help" asChild>
        <Pressable style={styles.helpButton}>
          <Text style={styles.helpButtonText}>Ver ayuda</Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
    padding: 16,
    paddingBottom: 32,
    backgroundColor: "#ffc107",
  },
  identityCard: {
    gap: 18,
    alignItems: "center",
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 16,
    backgroundColor: "#ffffff",
    boxShadow: "7px 7px 0 #2463ff",
  },
  imageFrame: {
    width: "100%",
    height: 270,
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 32,
    padding: 12,
    backgroundColor: "#fff8f6",
    boxShadow: "6px 6px 0 #ffd34f",
  },
  image: {
    width: "100%",
    height: "100%",
    borderWidth: 3,
    borderColor: "#ffd34f",
    borderRadius: 18,
    backgroundColor: "#ffffff",
  },
  imageLabel: {
    position: "absolute",
    left: 28,
    bottom: 18,
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#ffffff",
    boxShadow: "2px 2px 0 #171717",
  },
  imageLabelText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  runBadge: {
    position: "absolute",
    right: -8,
    bottom: -10,
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 5,
    borderColor: "#ffffff",
    borderRadius: 999,
    backgroundColor: "#ff4a18",
    boxShadow: "4px 4px 0 #2463ff",
  },
  runBadgeText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  profileText: {
    alignItems: "center",
    gap: 8,
  },
  eyebrow: {
    color: "#2463ff",
    fontFamily: fonts.bold,
    fontSize: 12,
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  name: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 56,
    lineHeight: 58,
  },
  description: {
    color: "#2463ff",
    fontFamily: fonts.bold,
    fontSize: 16,
    textAlign: "center",
    textTransform: "uppercase",
  },
  goalCard: {
    gap: 12,
    borderWidth: 4,
    borderColor: "#ff4a18",
    borderRadius: 28,
    padding: 18,
    backgroundColor: "#ffffff",
    boxShadow: "7px 7px 0 #ff4a18",
  },
  goalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  goalTitle: {
    flex: 1,
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 15,
    textTransform: "uppercase",
  },
  goalPercent: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 34,
    fontVariant: ["tabular-nums"],
  },
  progressTrack: {
    height: 18,
    overflow: "hidden",
    borderWidth: 3,
    borderColor: "#ff4a18",
    borderRadius: 999,
    backgroundColor: "#fff8f6",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#ff4a18",
  },
  goalCopy: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 20,
  },
  metricGrid: {
    gap: 14,
  },
  metricCard: {
    gap: 10,
    minHeight: 170,
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 28,
    padding: 18,
    backgroundColor: "#ffffff",
    boxShadow: "7px 7px 0 #2463ff",
  },
  metricIcon: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
  },
  metricIconText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  metricLabel: {
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 13,
    textTransform: "uppercase",
  },
  metricValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  metricValue: {
    fontFamily: fonts.bold,
    fontSize: 46,
    lineHeight: 48,
    fontVariant: ["tabular-nums"],
  },
  metricUnit: {
    color: "#2463ff",
    fontFamily: fonts.bold,
    fontSize: 19,
  },
  metricDetail: {
    color: "#4f4633",
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  routePreview: {
    gap: 10,
    borderWidth: 4,
    borderColor: "#7b6400",
    borderRadius: 28,
    padding: 18,
    backgroundColor: "#fff8f6",
    boxShadow: "7px 7px 0 #2463ff",
  },
  routeEyebrow: {
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 13,
    textTransform: "uppercase",
  },
  routeTitle: {
    color: "#7b6400",
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 29,
  },
  favoriteRoutePreview: {
    height: 94,
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 3,
    borderColor: "#7b6400",
    borderRadius: 28,
    backgroundColor: "#ffffff",
  },
  routeGlow: {
    position: "absolute",
    left: 20,
    bottom: -6,
    width: 140,
    height: 44,
    borderRadius: 999,
    backgroundColor: "rgba(173, 44, 0, 0.28)",
  },
  routeStroke: {
    alignSelf: "center",
    width: "72%",
    height: 12,
    borderRadius: 999,
    backgroundColor: "#ff4a18",
    boxShadow: "0 0 0 4px rgba(255, 255, 255, 0.65)",
    transform: [{ rotate: "-5deg" }],
  },
  statusCard: {
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 18,
    backgroundColor: "#ffffff",
    boxShadow: "7px 7px 0 #2463ff",
  },
  statusTitle: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 26,
    textAlign: "center",
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 18,
    backgroundColor: "#ff4a18",
    boxShadow: "0 6px 0 #2463ff",
  },
  secondaryButtonText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  helpButton: {
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingVertical: 16,
    backgroundColor: "#ff4a18",
    boxShadow: "0 7px 0 #2463ff",
  },
  helpButtonText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 18,
  },
});
