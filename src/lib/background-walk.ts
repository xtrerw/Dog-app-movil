import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

import {
  getNextRunPointState,
  toRoutePoint,
  type RoutePoint,
} from "@/src/lib/run-metrics";

export const BACKGROUND_WALK_TASK = "dogo-dogo-background-walk";

const WALK_STORAGE_KEY = "@dogo-dogo/current-walk";

export type StoredWalkSession = {
  dogId: string | null;
  startedAt: number;
  endedAt: number | null;
  routePoints: RoutePoint[];
  distanceKm: number;
  currentSpeedKmh: number;
  locationError: string;
  status: "running" | "finished";
  updatedAt: number;
};

type LocationTaskData = {
  locations?: Location.LocationObject[];
};

type PermissionResult = {
  granted: boolean;
  message?: string;
};

type BackgroundWalkPermissionMessages = {
  backgroundDenied: string;
  backgroundUnavailable: string;
  developmentBuildRequired: string;
  foregroundDenied: string;
};

type StartStoredWalkParams = {
  dogId: string | null;
  firstPoint: RoutePoint;
  locationError: string;
  startedAt: number;
};

const defaultBackgroundWalkPermissionMessages: BackgroundWalkPermissionMessages = {
  backgroundDenied:
    "Allow always-on location to continue the walk with the screen locked.",
  backgroundUnavailable: "This device does not support background location.",
  developmentBuildRequired:
    "Use a development build to record walks in the background.",
  foregroundDenied: "Location permission denied.",
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readNumber = (value: unknown, fallback = 0) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

const normalizeRoutePoint = (value: unknown): RoutePoint | null => {
  if (!isRecord(value)) {
    return null;
  }

  const latitude = readNumber(value.latitude, Number.NaN);
  const longitude = readNumber(value.longitude, Number.NaN);
  const timestamp = readNumber(value.timestamp, Number.NaN);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(timestamp)) {
    return null;
  }

  return {
    latitude,
    longitude,
    accuracy: readNumber(value.accuracy, 999),
    speedKmh: readNumber(value.speedKmh, 0),
    timestamp,
  };
};

const normalizeStoredWalkSession = (value: unknown): StoredWalkSession | null => {
  if (!isRecord(value)) {
    return null;
  }

  const startedAt = readNumber(value.startedAt, Number.NaN);

  if (!Number.isFinite(startedAt)) {
    return null;
  }

  const routePoints = Array.isArray(value.routePoints)
    ? value.routePoints.reduce<RoutePoint[]>((points, point) => {
        const nextPoint = normalizeRoutePoint(point);

        if (nextPoint) {
          points.push(nextPoint);
        }

        return points;
      }, [])
    : [];

  return {
    dogId: typeof value.dogId === "string" && value.dogId.trim() ? value.dogId : null,
    startedAt,
    endedAt: typeof value.endedAt === "number" && Number.isFinite(value.endedAt) ? value.endedAt : null,
    routePoints,
    distanceKm: readNumber(value.distanceKm, 0),
    currentSpeedKmh: readNumber(value.currentSpeedKmh, 0),
    locationError: typeof value.locationError === "string" ? value.locationError : "",
    status: value.status === "finished" ? "finished" : "running",
    updatedAt: readNumber(value.updatedAt, startedAt),
  };
};

export const readStoredWalkSession = async () => {
  const value = await AsyncStorage.getItem(WALK_STORAGE_KEY);

  if (!value) {
    return null;
  }

  try {
    return normalizeStoredWalkSession(JSON.parse(value));
  } catch {
    return null;
  }
};

export const writeStoredWalkSession = async (session: StoredWalkSession) => {
  await AsyncStorage.setItem(WALK_STORAGE_KEY, JSON.stringify(session));
};

export const clearStoredWalkSession = async () => {
  await AsyncStorage.removeItem(WALK_STORAGE_KEY);
};

export const startStoredWalkSession = async ({
  dogId,
  firstPoint,
  locationError,
  startedAt,
}: StartStoredWalkParams) => {
  const session: StoredWalkSession = {
    dogId,
    startedAt,
    endedAt: null,
    routePoints: [firstPoint],
    distanceKm: 0,
    currentSpeedKmh: firstPoint.speedKmh,
    locationError,
    status: "running",
    updatedAt: startedAt,
  };

  await writeStoredWalkSession(session);

  return session;
};

export const appendLocationsToStoredWalk = async (
  locations: Location.LocationObject[],
) => {
  const session = await readStoredWalkSession();

  if (!session || session.status !== "running" || locations.length === 0) {
    return session;
  }

  let routePoints = session.routePoints;
  let distanceKm = session.distanceKm;
  let currentSpeedKmh = session.currentSpeedKmh;
  let locationError = session.locationError;

  for (const location of locations) {
    const nextPoint = toRoutePoint(location);
    const previousPoint = routePoints[routePoints.length - 1];
    const next = getNextRunPointState(previousPoint, nextPoint, distanceKm);

    routePoints = next.shouldAppend ? [...routePoints, nextPoint] : routePoints;
    distanceKm = next.distanceKm;
    currentSpeedKmh = next.speedKmh;
    locationError = next.locationError;
  }

  const nextSession: StoredWalkSession = {
    ...session,
    routePoints,
    distanceKm,
    currentSpeedKmh,
    locationError,
    updatedAt: Date.now(),
  };

  await writeStoredWalkSession(nextSession);

  return nextSession;
};

export const finishStoredWalkSession = async (endedAt: number) => {
  const session = await readStoredWalkSession();

  if (!session) {
    return null;
  }

  const finishedSession: StoredWalkSession = {
    ...session,
    endedAt,
    status: "finished",
    updatedAt: endedAt,
  };

  await writeStoredWalkSession(finishedSession);

  return finishedSession;
};

export const requestBackgroundWalkPermissions = async (
  messages = defaultBackgroundWalkPermissionMessages,
): Promise<PermissionResult> => {
  const taskManagerAvailable = await TaskManager.isAvailableAsync();

  if (!taskManagerAvailable) {
    return {
      granted: false,
      message: messages.developmentBuildRequired,
    };
  }

  const backgroundAvailable = await Location.isBackgroundLocationAvailableAsync();

  if (!backgroundAvailable) {
    return {
      granted: false,
      message: messages.backgroundUnavailable,
    };
  }

  const foreground = await Location.requestForegroundPermissionsAsync();

  if (!foreground.granted) {
    return {
      granted: false,
      message: messages.foregroundDenied,
    };
  }

  const background = await Location.requestBackgroundPermissionsAsync();

  if (!background.granted) {
    return {
      granted: false,
      message: messages.backgroundDenied,
    };
  }

  return { granted: true };
};

export const hasStartedBackgroundWalkUpdates = async () => {
  try {
    return await Location.hasStartedLocationUpdatesAsync(BACKGROUND_WALK_TASK);
  } catch {
    return false;
  }
};

export const startBackgroundWalkUpdates = async (
  notificationBody = "Recording your walk.",
) => {
  const hasStarted = await hasStartedBackgroundWalkUpdates();

  if (hasStarted) {
    return;
  }

  await Location.startLocationUpdatesAsync(BACKGROUND_WALK_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    activityType: Location.ActivityType.Fitness,
    distanceInterval: 2,
    timeInterval: 1000,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: "TunkDog",
      notificationBody,
      notificationColor: "#F6C64A",
      killServiceOnDestroy: false,
    },
  });
};

export const stopBackgroundWalkUpdates = async () => {
  const hasStarted = await hasStartedBackgroundWalkUpdates();

  if (hasStarted) {
    await Location.stopLocationUpdatesAsync(BACKGROUND_WALK_TASK);
  }
};

if (!TaskManager.isTaskDefined(BACKGROUND_WALK_TASK)) {
  TaskManager.defineTask(BACKGROUND_WALK_TASK, async ({ data, error }) => {
    if (error) {
      return;
    }

    const locations = (data as LocationTaskData | undefined)?.locations;

    if (!locations?.length) {
      return;
    }

    await appendLocationsToStoredWalk(locations);
  });
}
