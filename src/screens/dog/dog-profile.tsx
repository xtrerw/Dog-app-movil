import {
  Camera,
  GeoJSONSource,
  Layer,
  Map as MapLibreMap,
  type InitialViewState,
} from "@maplibre/maplibre-react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Link, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import type { Feature, FeatureCollection, LineString } from "geojson";
import { ArrowLeft, Check, CircleQuestionMark, Pencil, X } from "lucide-react-native";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
} from "react-native";

import { API_BASE_URL, api } from "@/src/lib/api";
import { ANIME_MAP_STYLE } from "@/src/lib/anime-map-style";
import { useI18n, type TranslationKey } from "@/src/i18n";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

const dogImage = require("@/assets/images/bg-home.webp");

type DogMetric = {
  label: string;
  value: string;
  unit: string;
  fillPercent: number;
  color: string;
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
  monthlyRank: string;
  monthlyRankImg: ImageSourcePropType | null;
  monthlyRankPercent: number;
  monthlyDistanceKm: string;
  monthName: string;
  activityCopy: string;
  favoriteRoute: string;
  metrics: DogMetric[];
  todayRouteMap: TodayRouteMap;
};

type LngLat = [number, number];

type TodayRouteMap = {
  bounds: [number, number, number, number] | null;
  featureCollection: FeatureCollection<LineString>;
  pointCount: number;
  walkCount: number;
};

type WalkTodayRouteDto = {
  startedAt: string;
  endedAt: string;
  coordinates: LngLat[];
};

type WalkResponseMonthDto = {
  month: string;
  monthName: string;
  percent: number;
  totalDistanceMeters: number;
  rank: string;
  rankImg: string;
};

type WalkResponseTodayDto = {
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  avgSpeed: number;
  walks: WalkTodayRouteDto[];
};

type TFunction = ReturnType<typeof useI18n>["t"];

const MAP_CENTER: LngLat = [0, 20];
const DEFAULT_MAP_ZOOM = 1.2;
const MIN_MAP_ZOOM = 1;
const MAX_MAP_ZOOM = 19.5;
const MAP_ATTRIBUTION =
  process.env.EXPO_PUBLIC_MAP_ATTRIBUTION?.trim() ||
  "OpenFreeMap / OpenStreetMap contributors";
const EMPTY_TODAY_ROUTE_MAP: TodayRouteMap = {
  bounds: null,
  featureCollection: {
    type: "FeatureCollection",
    features: [],
  },
  pointCount: 0,
  walkCount: 0,
};

const rankTranslationKeys: Record<string, TranslationKey> = {
  BRONCE: "dogProfile.rankBronze",
  BRONZE: "dogProfile.rankBronze",
  DIAMANTE: "dogProfile.rankDiamond",
  DIAMOND: "dogProfile.rankDiamond",
  GOLD: "dogProfile.rankGold",
  ORO: "dogProfile.rankGold",
  PLATA: "dogProfile.rankSilver",
  SILVER: "dogProfile.rankSilver",
};

const monthTranslationKeys: Record<string, TranslationKey> = {
  "01": "dogProfile.monthJanuary",
  "02": "dogProfile.monthFebruary",
  "03": "dogProfile.monthMarch",
  "04": "dogProfile.monthApril",
  "05": "dogProfile.monthMay",
  "06": "dogProfile.monthJune",
  "07": "dogProfile.monthJuly",
  "08": "dogProfile.monthAugust",
  "09": "dogProfile.monthSeptember",
  "1": "dogProfile.monthJanuary",
  "10": "dogProfile.monthOctober",
  "11": "dogProfile.monthNovember",
  "12": "dogProfile.monthDecember",
  ABRIL: "dogProfile.monthApril",
  AGOSTO: "dogProfile.monthAugust",
  APRIL: "dogProfile.monthApril",
  AUGUST: "dogProfile.monthAugust",
  DECEMBER: "dogProfile.monthDecember",
  DICIEMBRE: "dogProfile.monthDecember",
  ENERO: "dogProfile.monthJanuary",
  FEBRERO: "dogProfile.monthFebruary",
  FEBRUARY: "dogProfile.monthFebruary",
  JANUARY: "dogProfile.monthJanuary",
  JULIO: "dogProfile.monthJuly",
  JULY: "dogProfile.monthJuly",
  JUNIO: "dogProfile.monthJune",
  JUNE: "dogProfile.monthJune",
  MARCH: "dogProfile.monthMarch",
  MARZO: "dogProfile.monthMarch",
  MAY: "dogProfile.monthMay",
  MAYO: "dogProfile.monthMay",
  NOVEMBER: "dogProfile.monthNovember",
  NOVIEMBRE: "dogProfile.monthNovember",
  OCTOBER: "dogProfile.monthOctober",
  OCTUBRE: "dogProfile.monthOctober",
  SEPTEMBER: "dogProfile.monthSeptember",
  SEPTIEMBRE: "dogProfile.monthSeptember",
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readText = (value: unknown) => {
  if (typeof value === "number") {
    return String(value);
  }

  return typeof value === "string" ? value.trim() : "";
};

const toLookupToken = (value: unknown) =>
  readText(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();

const readNumber = (value: unknown) => {
  const number = Number(value ?? 0);

  return Number.isFinite(number) ? number : 0;
};

const readResultData = (payload: unknown) =>
  isRecord(payload) && "data" in payload ? payload.data : payload;

const readFiniteNumber = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const number = Number(value);

    return Number.isFinite(number) ? number : null;
  }

  return null;
};

const isValidLngLat = ([longitude, latitude]: LngLat) =>
  longitude >= -180 &&
  longitude <= 180 &&
  latitude >= -90 &&
  latitude <= 90;

const toLngLatCoordinate = (value: unknown): LngLat | null => {
  if (Array.isArray(value)) {
    const longitude = readFiniteNumber(value[0]);
    const latitude = readFiniteNumber(value[1]);

    if (longitude === null || latitude === null) {
      return null;
    }

    const coordinate: LngLat = [longitude, latitude];

    return isValidLngLat(coordinate) ? coordinate : null;
  }

  if (isRecord(value)) {
    const longitude = readFiniteNumber(value.longitude ?? value.lng);
    const latitude = readFiniteNumber(value.latitude ?? value.lat);

    if (longitude === null || latitude === null) {
      return null;
    }

    const coordinate: LngLat = [longitude, latitude];

    return isValidLngLat(coordinate) ? coordinate : null;
  }

  return null;
};

const normalizeTrackCoordinates = (value: unknown) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.reduce<LngLat[]>((coordinates, point) => {
    const coordinate = toLngLatCoordinate(point);

    if (coordinate) {
      coordinates.push(coordinate);
    }

    return coordinates;
  }, []);
};

const parseTrackLinePayload = (value: unknown) => {
  if (typeof value !== "string") {
    return value;
  }

  const text = value.trim();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const readTrackLineCoordinates = (trackLine: unknown): LngLat[] => {
  const parsed = parseTrackLinePayload(trackLine);

  if (isRecord(parsed)) {
    const geoJsonType = readText(parsed.type).toLowerCase();

    if (geoJsonType === "feature") {
      return readTrackLineCoordinates(parsed.geometry);
    }

    if (geoJsonType === "linestring") {
      return normalizeTrackCoordinates(parsed.coordinates);
    }
  }

  return normalizeTrackCoordinates(parsed);
};

const normalizeTodayWalks = (value: unknown) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.reduce<WalkTodayRouteDto[]>((walks, item) => {
    if (!isRecord(item)) {
      return walks;
    }

    const coordinates = readTrackLineCoordinates(
      item.trackLine ?? item.track_line ?? item.routePoints ?? item.coordinates,
    );

    if (coordinates.length > 1) {
      walks.push({
        startedAt: readText(item.startedAt ?? item.started_at),
        endedAt: readText(item.endedAt ?? item.ended_at),
        coordinates,
      });
    }

    return walks;
  }, []);
};

const expandRouteBounds = (
  bounds: [number, number, number, number],
): [number, number, number, number] => {
  const [west, south, east, north] = bounds;
  const longitudePadding =
    west === east ? 0.002 : Math.max((east - west) * 0.12, 0.001);
  const latitudePadding =
    south === north ? 0.002 : Math.max((north - south) * 0.12, 0.001);

  return [
    Math.max(-180, west - longitudePadding),
    Math.max(-90, south - latitudePadding),
    Math.min(180, east + longitudePadding),
    Math.min(90, north + latitudePadding),
  ];
};

const buildTodayRouteMap = (walks: WalkTodayRouteDto[]): TodayRouteMap => {
  const features = walks.map<Feature<LineString>>((walk, index) => ({
    type: "Feature",
    properties: {
      endedAt: walk.endedAt,
      startedAt: walk.startedAt,
      walkIndex: index,
    },
    geometry: {
      type: "LineString",
      coordinates: walk.coordinates,
    },
  }));
  const coordinates = features.reduce<LngLat[]>(
    (points, feature) => points.concat(feature.geometry.coordinates as LngLat[]),
    [],
  );

  if (features.length === 0 || coordinates.length === 0) {
    return EMPTY_TODAY_ROUTE_MAP;
  }

  const [firstLongitude, firstLatitude] = coordinates[0];
  const bounds = coordinates.reduce<[number, number, number, number]>(
    ([west, south, east, north], [longitude, latitude]) => [
      Math.min(west, longitude),
      Math.min(south, latitude),
      Math.max(east, longitude),
      Math.max(north, latitude),
    ],
    [firstLongitude, firstLatitude, firstLongitude, firstLatitude],
  );

  return {
    bounds: expandRouteBounds(bounds),
    featureCollection: {
      type: "FeatureCollection",
      features,
    },
    pointCount: coordinates.length,
    walkCount: features.length,
  };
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
  const percent = readNumber(value);

  return Number.isFinite(percent)
    ? Math.max(0, Math.min(100, Math.round(percent)))
    : 0;
};

const formatDecimal = (value: number, digits = 1) =>
  Math.max(0, value).toFixed(digits);

const formatDistanceKm = (meters: unknown) =>
  formatDecimal(readNumber(meters) / 1000);

const formatDurationHours = (seconds: unknown) =>
  formatDecimal(readNumber(seconds) / 3600);

const formatRank = (value: unknown, t: TFunction) => {
  const rank = readText(value);
  const translationKey = rankTranslationKeys[toLookupToken(rank)];

  return translationKey ? t(translationKey) : rank;
};

const formatMonthName = (
  monthName: unknown,
  monthValue: unknown,
  t: TFunction,
) => {
  const monthText = readText(monthName);
  const monthMatch = readText(monthValue).match(/^\d{4}-(\d{1,2})/);
  const monthNumber = monthMatch?.[1]?.padStart(2, "0");
  const translationKey =
    (monthNumber ? monthTranslationKeys[monthNumber] : undefined) ??
    monthTranslationKeys[toLookupToken(monthText)];

  return translationKey ? t(translationKey) : monthText;
};

const getMetricFillPercent = (value: number, maxValue: number) => {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }

  return Math.max(8, Math.min(100, Math.round((value / maxValue) * 100)));
};

const normalizeWalkMonth = (
  payload: unknown,
  t: TFunction,
): WalkResponseMonthDto => {
  const value = readResultData(payload);

  if (!isRecord(value)) {
    return {
      month: "",
      monthName: "",
      percent: 0,
      totalDistanceMeters: 0,
      rank: t("dogProfile.rankBronze"),
      rankImg: "",
    };
  }

  const month = readText(value.month);

  return {
    month,
    monthName: formatMonthName(value.monthName ?? value.month_name, month, t),
    percent: clampPercent(value.percent),
    totalDistanceMeters: Math.max(
      0,
      readNumber(value.totalDistanceMeters ?? value.total_distance_meters),
    ),
    rank:
      formatRank(
        value.rank ??
          value.rankName ??
          value.rank_name ??
          value.rankCode ??
          value.rank_code,
        t,
      ) || t("dogProfile.rankBronze"),
    rankImg: readText(
      value.rankImg ?? value.rank_img ?? value.rankImage ?? value.rank_image,
    ),
  };
};

const normalizeWalkToday = (payload: unknown): WalkResponseTodayDto => {
  const value = readResultData(payload);

  if (!isRecord(value)) {
    return {
      totalDistanceMeters: 0,
      totalDurationSeconds: 0,
      avgSpeed: 0,
      walks: [],
    };
  }

  return {
    totalDistanceMeters: Math.max(
      0,
      readNumber(value.totalDistanceMeters ?? value.total_distance_meters),
    ),
    totalDurationSeconds: Math.max(
      0,
      readNumber(value.totalDurationSeconds ?? value.total_duration_seconds),
    ),
    avgSpeed: Math.max(0, readNumber(value.avgSpeed ?? value.avg_speed)),
    walks: normalizeTodayWalks(value.walks ?? value.items),
  };
};

const buildTodayMetrics = (
  today: WalkResponseTodayDto,
  t: TFunction,
): DogMetric[] => {
  const distanceKm = today.totalDistanceMeters / 1000;
  const durationHours = today.totalDurationSeconds / 3600;
  const speedKmh =
    today.avgSpeed > 0
      ? today.avgSpeed
      : durationHours > 0
        ? distanceKm / durationHours
        : 0;

  return [
    {
      label: t("dogProfile.distanceToday"),
      value: formatDecimal(distanceKm),
      unit: t("run.km"),
      fillPercent: getMetricFillPercent(distanceKm, 10),
      color: kawaii.orange,
    },
    {
      label: t("dogProfile.timeToday"),
      value: formatDurationHours(today.totalDurationSeconds),
      unit: t("dogProfile.hoursUnit"),
      fillPercent: getMetricFillPercent(durationHours, 2),
      color: kawaii.primaryDark,
    },
    {
      label: t("dogProfile.averageSpeed"),
      value: formatDecimal(speedKmh),
      unit: t("run.kmh"),
      fillPercent: getMetricFillPercent(speedKmh, 12),
      color: kawaii.primary,
    },
  ];
};

const buildActivityCopy = (
  dogName: string,
  rank: string,
  monthName: string,
  monthlyDistanceKm: string,
  t: TFunction,
) => {
  if (monthName) {
    return t("dogProfile.activityWithMonth", {
      distance: monthlyDistanceKm,
      month: monthName,
      name: dogName,
      rank,
    });
  }

  return t("dogProfile.activityThisMonth", {
    distance: monthlyDistanceKm,
    name: dogName,
    rank,
  });
};

const formatAge = (
  age: unknown,
  ageMonths: unknown,
  estimatedBirthDate: unknown,
  t: TFunction,
) => {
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
      return `${months} ${t(months === 1 ? "common.month" : "common.months")}`;
    }

    if (months >= 12) {
      const years = Math.floor(months / 12);
      return `${years} ${t(years === 1 ? "common.year" : "common.years")}`;
    }
  }

  const months = Number(ageMonths);

  if (!Number.isFinite(months) || months <= 0) {
    const ageText = readText(age);

    if (ageText) {
      return ageText;
    }

    return t("common.pendingAge");
  }

  if (months < 12) {
    return `${months} ${t(months === 1 ? "common.month" : "common.months")}`;
  }

  const years = Math.floor(months / 12);
  return `${years} ${t(years === 1 ? "common.year" : "common.years")}`;
};

const toAvatarUpload = (uri: string) => {
  const fileName = uri.split("/").pop() ?? `dog-avatar-${Date.now()}.jpg`;
  const extension = fileName.split(".").pop()?.toLowerCase();
  const mimeType =
    extension === "png"
      ? "image/png"
      : extension === "webp"
        ? "image/webp"
        : "image/jpeg";

  return {
    name: fileName,
    type: mimeType,
    uri,
  } as unknown as Blob;
};
const toOptionalImageSource = (value: unknown): ImageSourcePropType | null => {
  if (isRecord(value) && typeof value.uri === "string" && value.uri.trim()) {
    return { uri: value.uri.trim() };
  }

  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const uri = value.trim();

  if (/^https?:\/\//.test(uri) || uri.startsWith("file:")) {
    return { uri };
  }

  const baseUrl = API_BASE_URL.replace(/\/$/, "");
  const imagePath = uri.replace(/^\//, "");

  return { uri: baseUrl ? `${baseUrl}/${imagePath}` : uri };
};

const toImageSource = (value: unknown): ImageSourcePropType =>
  toOptionalImageSource(value) ?? dogImage;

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

const normalizeDogProfile = (
  payload: unknown,
  todayPayload: unknown,
  monthPayload: unknown,
  t: TFunction,
): DogProfile | null => {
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
  const name = readText(value.dogName) || readText(value.name) || t("common.dog");
  const breed = readText(value.breed) || t("common.noBreed");
  const dogType = readText(value.dogType) || t("common.pendingType");
  const estimatedBirthDate =
    value.estimatedBirthDate ?? value.estimated_birth_date;
  const age = formatAge(
    value.age,
    value.ageMonths ?? value.age_months,
    estimatedBirthDate,
    t,
  );
  const createdAt = value.createdAt ?? value.created_at;
  const walkToday = normalizeWalkToday(todayPayload);
  const walkMonth = normalizeWalkMonth(monthPayload, t);
  const monthlyDistanceKm = formatDistanceKm(walkMonth.totalDistanceMeters);

  return {
    name,
    breed,
    dogType,
    age,
    description: readText(value.description) || `${breed} - ${dogType} - ${age}`,
    status: formatDateYmd(createdAt) || t("common.pendingDate"),
    tag: readText(value.tag) || "NEW",
    image: toImageSource(image),
    monthlyRank: walkMonth.rank,
    monthlyRankImg: toOptionalImageSource(walkMonth.rankImg),
    monthlyRankPercent: walkMonth.percent,
    monthlyDistanceKm,
    monthName: walkMonth.monthName,
    activityCopy: buildActivityCopy(
      name,
      walkMonth.rank,
      walkMonth.monthName,
      monthlyDistanceKm,
      t,
    ),
    favoriteRoute: readText(value.favoriteRoute) || t("dogProfile.noFavoriteRoute"),
    metrics: buildTodayMetrics(walkToday, t),
    todayRouteMap: buildTodayRouteMap(walkToday.walks),
  };
};

export function ProfileScreen() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const dogId = Array.isArray(id) ? id[0] : id;
  const [dog, setDog] = useState<DogProfile | null>(null);
  const [loadingDog, setLoadingDog] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [editMessage, setEditMessage] = useState("");

  const loadDog = useCallback(
    async (signal?: AbortSignal) => {
      if (!dogId) {
        setDog(null);
        setLoadError(t("dogProfile.notFound"));
        setLoadingDog(false);
        return;
      }

      setLoadingDog(true);
      setLoadError("");

      try {
        const encodedDogId = encodeURIComponent(dogId);
        const [dogRes, todayRes, monthRes] = await Promise.all([
          api.get(`/dogs/${encodedDogId}`, { signal }),
          api
            .get(`/dogs/${encodedDogId}/walks/today`, { signal })
            .catch(() => null),
          api
            .get(`/dogs/${encodedDogId}/walks/month`, { signal })
            .catch(() => null),
        ]);

        if (signal?.aborted) {
          return;
        }

        const nextDog = normalizeDogProfile(
          dogRes.data,
          todayRes?.data,
          monthRes?.data,
          t,
        );

        if (!nextDog) {
          setDog(null);
          setLoadError(t("dogProfile.notFound"));
          return;
        }

        setDog(nextDog);
      } catch {
        if (!signal?.aborted) {
          setDog(null);
          setLoadError(t("dogProfile.loadError"));
        }
      } finally {
        if (!signal?.aborted) {
          setLoadingDog(false);
        }
      }
    },
    [dogId, t],
  );

  const handleStartNameEdit = () => {
    if (!dog) {
      return;
    }

    setNameDraft(dog.name);
    setEditMessage("");
    setEditingName(true);
  };

  const handleCancelNameEdit = () => {
    setNameDraft("");
    setEditMessage("");
    setEditingName(false);
  };

  const handleSaveName = async () => {
    const nextName = nameDraft.trim();

    if (!dogId || !dog || savingName) {
      return;
    }

    if (!nextName) {
      setEditMessage(t("dogProfile.nameRequired"));
      return;
    }

    setSavingName(true);
    setEditMessage("");

    try {
      await api.patch(`/dogs/${encodeURIComponent(dogId)}`, {
        dogName: nextName,
      });

      setDog((currentDog) =>
        currentDog
          ? {
              ...currentDog,
              activityCopy: buildActivityCopy(
                nextName,
                currentDog.monthlyRank,
                currentDog.monthName,
                currentDog.monthlyDistanceKm,
                t,
              ),
              name: nextName,
            }
          : currentDog,
      );
      setEditingName(false);
      setNameDraft("");
    } catch {
      setEditMessage(t("dogProfile.nameUpdateError"));
    } finally {
      setSavingName(false);
    }
  };

  const handleAvatarEdit = async () => {
    if (!dogId || savingAvatar) {
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        t("dogRegister.permissionTitle"),
        t("dogProfile.photoPermissionBody"),
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.82,
    });

    const selectedUri = result.assets?.[0]?.uri;

    if (result.canceled || !selectedUri) {
      return;
    }

    const payload = new FormData();
    payload.append("avatarImage", toAvatarUpload(selectedUri));

    setSavingAvatar(true);
    setEditMessage("");

    try {
      await api.patch(`/dogs/${encodeURIComponent(dogId)}`, payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setDog((currentDog) =>
        currentDog
          ? {
              ...currentDog,
              image: { uri: selectedUri },
            }
          : currentDog,
      );
    } catch {
      setEditMessage(t("dogProfile.photoUpdateError"));
    } finally {
      setSavingAvatar(false);
    }
  };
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
        <Stack.Screen options={{ title: t("common.detail") }} />
        <View style={styles.statusCard}>
          {loadingDog ? <ActivityIndicator color={kawaii.primaryDark} /> : null}
          <Text style={styles.statusTitle}>
            {loadingDog ? t("dogProfile.loadingDog") : loadError || t("dogProfile.notFound")}
          </Text>
          {!loadingDog ? (
            <Link href="/profile" asChild>
              <Pressable accessibilityRole="button" style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>
                  {t("dogProfile.backToMyDog")}
                </Text>
              </Pressable>
            </Link>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  const rankPercent = `${dog.monthlyRankPercent}%`;
  const progressWidth = `${dog.monthlyRankPercent}%` as `${number}%`;
  const todayRouteMap = dog.todayRouteMap;
  const hasTodayRoutes = todayRouteMap.walkCount > 0;
  const todayRouteCamera: InitialViewState = todayRouteMap.bounds
    ? {
        bounds: todayRouteMap.bounds,
        padding: { top: 36, right: 28, bottom: 36, left: 28 },
      }
    : { center: MAP_CENTER, zoom: DEFAULT_MAP_ZOOM };
  const todayRouteSummary = hasTodayRoutes
    ? t(
        todayRouteMap.walkCount === 1
          ? "dogProfile.routeSummaryOne"
          : "dogProfile.routeSummaryMany",
        { count: todayRouteMap.walkCount },
      )
    : t("dogProfile.noRouteRegisteredToday");

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <Stack.Screen
        options={{
          title: dog.name,
          headerRight: () => (
            <Link href="/help" asChild>
              <Pressable
                accessibilityLabel={t("dogProfile.helpAccessibility")}
                accessibilityRole="button"
                hitSlop={10}
                style={styles.headerHelpButton}
              >
                <CircleQuestionMark color={kawaii.text} size={29} strokeWidth={2.7} />
              </Pressable>
            </Link>
          ),
        }}
      />

      <View style={styles.heroCard}>

        <View style={styles.heroHeader}>
          <View style={styles.heroCopy}>
            <Text selectable style={styles.heroKicker}>
              {t("dogProfile.created", { date: dog.status })}
            </Text>
            <View style={styles.heroNameRow}>
              {editingName ? (
                <>
                  <TextInput
                    autoCapitalize="words"
                    autoFocus
                    editable={!savingName}
                    onChangeText={setNameDraft}
                    onSubmitEditing={handleSaveName}
                    returnKeyType="done"
                    selectTextOnFocus
                    style={styles.nameInput}
                    value={nameDraft}
                  />
                  <Pressable
                    accessibilityLabel={t("dogProfile.saveNameAccessibility")}
                    accessibilityRole="button"
                    disabled={savingName}
                    hitSlop={4}
                    onPress={handleSaveName}
                    style={styles.nameSaveButton}
                  >
                    {savingName ? (
                      <ActivityIndicator color={kawaii.text} size="small" />
                    ) : (
                      <Check color={kawaii.text} size={15} strokeWidth={3} />
                    )}
                  </Pressable>
                  <Pressable
                    accessibilityLabel={t("dogProfile.cancelEditAccessibility")}
                    accessibilityRole="button"
                    disabled={savingName}
                    hitSlop={4}
                    onPress={handleCancelNameEdit}
                    style={styles.nameCancelButton}
                  >
                    <X color="#ffffff" size={15} strokeWidth={3} />
                  </Pressable>
                </>
              ) : (
                <>
                  <Text selectable style={styles.heroTitle} numberOfLines={2}>
                    {dog.name}
                  </Text>
                  <Pressable
                    accessibilityLabel={t("dogProfile.editNameAccessibility")}
                    accessibilityRole="button"
                    hitSlop={4}
                    onPress={handleStartNameEdit}
                    style={styles.nameEditButton}
                  >
                    <Pencil color={kawaii.text} size={12} strokeWidth={3} />
                  </Pressable>
                </>
              )}
            </View>
            <Text selectable style={styles.heroDescription} numberOfLines={3}>
              {dog.description}
            </Text>
          </View>

          <View style={styles.heroImageShell}>
            <View style={styles.heroImageClip}>
              <Image source={dog.image} style={styles.heroImage} contentFit="cover" />
            </View>
            <Pressable
              accessibilityLabel={t("dogProfile.editPhotoAccessibility")}
              accessibilityRole="button"
              disabled={savingAvatar}
              hitSlop={3}
              onPress={handleAvatarEdit}
              style={styles.avatarEditButton}
            >
              {savingAvatar ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Pencil color="#ffffff" size={14} strokeWidth={3} />
              )}
            </Pressable>
          </View>
        </View>

        <View style={styles.heroFooter}>
          <Link href="/profile" asChild>
            <Pressable accessibilityRole="button" style={styles.heroAction}>
              <ArrowLeft color={kawaii.text} size={21} strokeWidth={3} />
            </Pressable>
          </Link>
          <View style={styles.heroBreedPill}>
            <Text selectable style={styles.heroBreedLabel}>
              {t("dogProfile.breed")}
            </Text>
            <Text selectable style={styles.heroBreedValue} numberOfLines={1}>
              {dog.breed}
            </Text>
          </View>
        </View>

        {editMessage ? (
          <Text selectable style={styles.editMessage}>
            {editMessage}
          </Text>
        ) : null}
      </View>

      <View style={styles.statRow}>
        <View style={[styles.statCard, styles.statCardWarm]}>
          <Text style={styles.statLabel}>{t("dogProfile.age")}</Text>
          <Text
            selectable
            adjustsFontSizeToFit
            minimumFontScale={0.72}
            numberOfLines={2}
            style={styles.statValue}
          >
            {dog.age}
          </Text>
        </View>

        <View style={[styles.statCard, styles.statCardCool]}>
          <Text style={styles.statLabel}>{t("dogProfile.type")}</Text>
          <Text
            selectable
            adjustsFontSizeToFit
            minimumFontScale={0.72}
            numberOfLines={2}
            style={styles.statValue}
          >
            {dog.dogType}
          </Text>
        </View>
      </View>

      <View style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <View style={styles.progressRankTitle}>
            {dog.monthlyRankImg ? (
              <Image
                accessibilityLabel={t("dogProfile.rankAccessibility", {
                  rank: dog.monthlyRank,
                })}
                source={dog.monthlyRankImg}
                style={styles.progressRankImage}
                contentFit="contain"
              />
            ) : null}
            <Text selectable style={styles.progressRankTitleText} numberOfLines={1}>
              {dog.monthlyRank}
            </Text>
          </View>
          <View style={styles.rankProgressSummary}>
            <Text selectable style={styles.progressPercent}>{rankPercent}</Text>
          </View>
        </View>

        <View style={styles.goalTrack}>
          <View style={[styles.goalFill, { width: progressWidth }]} />
        </View>

        <View style={styles.performancePanel}>
          <View style={styles.performanceBars}>
            {dog.metrics.map((metric) => (
              <View style={styles.performanceColumn} key={metric.label}>
                <View style={styles.barWell}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        backgroundColor: metric.color,
                        height: `${metric.fillPercent}%` as `${number}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.barLabel} numberOfLines={1}>
                  {metric.label}
                </Text>
                <Text selectable style={styles.barValue} numberOfLines={1}>
                  {metric.value} {metric.unit}
                </Text>
              </View>
            ))}
          </View>

          <Text selectable style={styles.goalCopy}>{dog.activityCopy}</Text>
        </View>
      </View>

      <View style={styles.todayRouteCard}>
        <View style={styles.todayRouteHeader}>
          <View style={styles.todayRouteHeaderText}>
            <Text style={styles.routeEyebrow}>
              {t("dogProfile.todayRoute")}
            </Text>
            <Text selectable style={styles.routeTitle} numberOfLines={2}>
              {todayRouteSummary}
            </Text>
          </View>

          {hasTodayRoutes ? (
            <View style={styles.todayRouteBadge}>
              <Text style={styles.todayRouteBadgeText}>
                {t("dogProfile.pointsShort", {
                  count: todayRouteMap.pointCount,
                })}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.todayMapFrame}>
          <MapLibreMap
            style={styles.todayMap}
            mapStyle={ANIME_MAP_STYLE}
            androidView="texture"
            attribution={false}
            compass={false}
            logo={false}
            scaleBar={false}
            tintColor={kawaii.primaryDark}
            dragPan={hasTodayRoutes}
            touchZoom={hasTodayRoutes}
            doubleTapZoom={hasTodayRoutes}
            doubleTapHoldZoom={hasTodayRoutes}
            touchRotate={false}
            touchPitch={false}
          >
            <Camera
              key={todayRouteMap.bounds?.join(":") ?? "empty-today-route"}
              initialViewState={todayRouteCamera}
              minZoom={MIN_MAP_ZOOM}
              maxZoom={MAX_MAP_ZOOM}
            />

            {hasTodayRoutes ? (
              <GeoJSONSource
                id="today-route-source"
                data={todayRouteMap.featureCollection}
              >
                <Layer
                  id="today-route-shadow"
                  type="line"
                  layout={{
                    "line-cap": "round",
                    "line-join": "round",
                  }}
                  paint={{
                    "line-color": "#FFF8E7",
                    "line-opacity": 0.95,
                    "line-width": 9,
                    "line-dasharray": [3.5, 1.8],
                  }}
                />
                <Layer
                  id="today-route-line"
                  type="line"
                  layout={{
                    "line-cap": "round",
                    "line-join": "round",
                  }}
                  paint={{
                    "line-color": "#F4B000",
                    "line-opacity": 0.96,
                    "line-width": 5,
                    "line-dasharray": [3.5, 1.8],
                  }}
                />
              </GeoJSONSource>
            ) : null}
          </MapLibreMap>

          {!hasTodayRoutes ? (
            <View style={styles.todayRouteEmpty}>
              <Text style={styles.todayRouteEmptyText}>
                {t("dogProfile.noWalkRouteToday")}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.todayRouteAttribution}>{MAP_ATTRIBUTION}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    padding: 16,
    paddingBottom: 34,
    backgroundColor: kawaii.background,
  },
  headerHelpButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    gap: 18,
    minHeight: 268,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 28,
    padding: 18,
    backgroundColor: kawaii.header,
    boxShadow: kawaii.liftShadow,
  },

  heroHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 16,
  },
  heroCopy: {
    flex: 1,
    gap: 8,
    paddingRight: 2,
  },
  heroKicker: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 12,
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  heroNameRow: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  heroTitle: {
    maxWidth: "82%",
    flexShrink: 1,
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 34,
    lineHeight: 37,
  },
  nameEditButton: {
    width: 25,
    height: 25,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: kawaii.borderStrong,
    borderRadius: 999,
    backgroundColor: kawaii.primary,
  },
  nameInput: {
    flex: 1,
    minHeight: 40,
    borderWidth: 3,
    borderColor: kawaii.borderStrong,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: kawaii.surface,
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 22,
  },
  nameSaveButton: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: kawaii.borderStrong,
    borderRadius: 999,
    backgroundColor: kawaii.primary,
  },
  nameCancelButton: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: kawaii.surface,
    borderRadius: 999,
    backgroundColor: kawaii.text,
  },
  heroDescription: {
    color: kawaii.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  heroImageShell: {
    width: 126,
    height: 126,
    overflow: "visible",
    borderRadius: 32,
    boxShadow: kawaii.softShadow,
  },
  heroImageClip: {
    width: "100%",
    height: "100%",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: kawaii.surface,
    borderRadius: 32,
    backgroundColor: kawaii.surfaceWarm,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  avatarEditButton: {
    position: "absolute",
    right: -7,
    bottom: -7,
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.borderStrong,
    borderRadius: 999,
    backgroundColor: kawaii.primaryDark,
    boxShadow: kawaii.softShadow,
  },
  heroFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  editMessage: {
    color: kawaii.danger,
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
  },
  heroAction: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: kawaii.primary,
  },
  heroBreedPill: {
    flex: 1,
    gap: 2,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: kawaii.surface,
  },
  heroBreedLabel: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 11,
    textTransform: "uppercase",
  },
  heroBreedValue: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  statRow: {
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
    flex: 1,
    minHeight: 108,
    gap: 8,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 22,
    padding: 15,
    boxShadow: kawaii.softShadow,
  },
  statCardWarm: {
    backgroundColor: kawaii.surfaceWarm,
  },
  statCardCool: {
    backgroundColor: kawaii.surface,
  },
  statLabel: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 12,
    textTransform: "uppercase",
  },
  statValue: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 25,
    lineHeight: 29,
  },
  progressCard: {
    gap: 13,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 26,
    padding: 16,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  progressRankTitle: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  progressRankImage: {
    width: 50,
    height: 50,
    flexShrink: 0,
  },
  progressRankTitleText: {
    flexShrink: 1,
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  rankProgressSummary: {
    maxWidth: "34%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  progressPercent: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 26,
    fontVariant: ["tabular-nums"],
  },
  goalTrack: {
    height: 12,
    overflow: "hidden",
    borderRadius: 999,
    backgroundColor: kawaii.surfaceWarm,
  },
  goalFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: kawaii.primary,
  },
  performancePanel: {
    gap: 14,
    borderRadius: 20,
    padding: 12,
    backgroundColor: kawaii.backgroundWarm,
  },
  performanceBars: {
    minHeight: 120,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
  },
  performanceColumn: {
    flex: 1,
    alignItems: "center",
    gap: 7,
  },
  barWell: {
    width: "100%",
    height: 68,
    justifyContent: "flex-end",
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: "#e6e6e6",
  },
  barFill: {
    width: "100%",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  barLabel: {
    maxWidth: "100%",
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 10,
    textAlign: "center",
  },
  barValue: {
    maxWidth: "100%",
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 11,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  goalCopy: {
    color: kawaii.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  todayRouteCard: {
    gap: 12,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 26,
    padding: 16,
    backgroundColor: kawaii.surfaceWarm,
    boxShadow: kawaii.softShadow,
  },
  todayRouteHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  todayRouteHeaderText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  routeEyebrow: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 12,
    textTransform: "uppercase",
  },
  routeTitle: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 28,
  },
  todayRouteBadge: {
    minHeight: 34,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    backgroundColor: kawaii.surface,
  },
  todayRouteBadgeText: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  todayMapFrame: {
    height: 214,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 22,
    backgroundColor: kawaii.surface,
  },
  todayMap: {
    ...StyleSheet.absoluteFillObject,
  },
  todayRouteEmpty: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    backgroundColor: "rgba(255, 254, 248, 0.78)",
  },
  todayRouteEmptyText: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 13,
    textAlign: "center",
  },
  todayRouteAttribution: {
    color: kawaii.muted,
    fontFamily: fonts.regular,
    fontSize: 10,
    textAlign: "right",
  },
  statusCard: {
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 26,
    padding: 18,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  statusTitle: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 26,
    textAlign: "center",
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    paddingHorizontal: 18,
    backgroundColor: kawaii.primary,
  },
  secondaryButtonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
});
