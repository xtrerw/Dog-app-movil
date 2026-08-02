import type { LocationObject } from "expo-location";

export type RoutePoint = {
  latitude: number;
  longitude: number;
  accuracy: number;
  speedKmh: number;
  timestamp: number;
};

export const toRoutePoint = (position: LocationObject): RoutePoint => {
  const { coords, timestamp } = position;
  const speedKmh =
    typeof coords.speed === "number" && coords.speed > 0
      ? Number((coords.speed * 3.6).toFixed(1))
      : 0;

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy ?? 999,
    speedKmh,
    timestamp,
  };
};

export const MAP_CENTER = {
  latitude: 20,
  longitude: 0,
};

export const MAP_WORLD_ZOOM = 1.2;

const EARTH_RADIUS_KM = 6371;
const MIN_DISTANCE_KM = 0.003;
const MAX_SPEED_KMH = 35;
const MAX_ACCURACY_METERS = 80;

const toRad = (value: number) => (value * Math.PI) / 180;

export const formatTime = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

export const getDistanceKm = (from: RoutePoint, to: RoutePoint) => {
  const dLat = toRad(to.latitude - from.latitude);
  const dLng = toRad(to.longitude - from.longitude);
  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const getNextRunPointState = (
  previousPoint: RoutePoint | undefined,
  nextPoint: RoutePoint,
  previousDistanceKm: number,
) => {
  const hasLowAccuracy = nextPoint.accuracy > MAX_ACCURACY_METERS;
  const accuracyWarning = hasLowAccuracy
    ? `Precision baja (${Math.round(nextPoint.accuracy)} m).`
    : "";

  if (!previousPoint) {
    return {
      shouldAppend: true,
      distanceKm: previousDistanceKm,
      speedKmh: nextPoint.speedKmh,
      locationError: accuracyWarning,
    };
  }

  if (hasLowAccuracy) {
    return {
      shouldAppend: false,
      distanceKm: previousDistanceKm,
      speedKmh: nextPoint.speedKmh,
      locationError: accuracyWarning,
    };
  }

  const addedDistanceKm = getDistanceKm(previousPoint, nextPoint);
  const secondsBetweenPoints = Math.max(
    (nextPoint.timestamp - previousPoint.timestamp) / 1000,
    1,
  );
  const calculatedSpeedKmh = addedDistanceKm / (secondsBetweenPoints / 3600);

  if (addedDistanceKm < MIN_DISTANCE_KM) {
    return {
      shouldAppend: false,
      distanceKm: previousDistanceKm,
      speedKmh: nextPoint.speedKmh,
      locationError: "",
    };
  }

  if (calculatedSpeedKmh > MAX_SPEED_KMH) {
    return {
      shouldAppend: false,
      distanceKm: previousDistanceKm,
      speedKmh: nextPoint.speedKmh,
      locationError: "Senal GPS inestable. Punto descartado.",
    };
  }

  return {
    shouldAppend: true,
    distanceKm: Number((previousDistanceKm + addedDistanceKm).toFixed(4)),
    speedKmh: Number((nextPoint.speedKmh || calculatedSpeedKmh).toFixed(1)),
    locationError: "",
  };
};
