import {
  Camera,
  GeoJSONSource,
  Images,
  Layer,
  Map as MapLibreMap,
  type CameraRef,
  type ViewStateChangeEvent,
} from "@maplibre/maplibre-react-native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import * as Location from "expo-location";
import { router, useFocusEffect } from "expo-router";
import type { Feature, LineString, Point } from "geojson";
import { Info, MapPin, Plus, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/src/context/auth-context";
import { useWalkSession } from "@/src/context/walk-session-context";
import { useI18n } from "@/src/i18n";
import { ANIME_MAP_STYLE } from "@/src/lib/anime-map-style";
import { api, API_BASE_URL } from "@/src/lib/api";
import {
  appendLocationsToStoredWalk,
  clearStoredWalkSession,
  finishStoredWalkSession,
  hasStartedBackgroundWalkUpdates,
  readStoredWalkSession,
  requestBackgroundWalkPermissions,
  startBackgroundWalkUpdates,
  startStoredWalkSession,
  stopBackgroundWalkUpdates,
  type StoredWalkSession,
} from "@/src/lib/background-walk";
import {
  formatTime,
  getNextRunPointState,
  MAP_CENTER,
  MAP_WORLD_ZOOM,
  toRoutePoint,
  type RoutePoint,
} from "@/src/lib/run-metrics";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

type RunState = {
  routePoints: RoutePoint[];
  distanceKm: number;
  elapsedSeconds: number;
  currentSpeedKmh: number;
  locationError: string;
  startedAt: number | null;
  endedAt: number | null;
};

type WalkDog = {
  id: string;
  name: string;
  image: ImageSourcePropType;
};
type TFunction = ReturnType<typeof useI18n>["t"];

type Coordinate = Pick<RoutePoint, "latitude" | "longitude">;
type LngLat = [number, number];
type CameraState = {
  center: LngLat;
  zoom: number;
};
type PermissionSheetMode =
  | "foreground-start"
  | "foreground-center"
  | "foreground-settings"
  | "location-services"
  | "background"
  | null;
type PermissionConsentMode = "foreground-start" | "foreground-center";

const createRunState = (): RunState => ({
  routePoints: [],
  distanceKm: 0,
  elapsedSeconds: 0,
  currentSpeedKmh: 0,
  locationError: "",
  startedAt: null,
  endedAt: null,
});
const DEFAULT_MAP_ZOOM = 16;
const MIN_MAP_ZOOM = 1;
const MAX_MAP_ZOOM = 19.5;
const BOTTOM_PANEL_GAP = 16;
const MAP_CONTROLS_PANEL_CLEARANCE = 260;
const CENTER_BUTTON_CONTROLS_CLEARANCE = 120;

const toLngLat = (point: Coordinate): LngLat => [
  point.longitude,
  point.latitude,
];

const getCameraState = (
  point: Coordinate,
  zoom = DEFAULT_MAP_ZOOM,
): CameraState => ({
  center: toLngLat(point),
  zoom,
});

const clampMapZoom = (zoom: number) =>
  Math.min(MAX_MAP_ZOOM, Math.max(MIN_MAP_ZOOM, zoom));

const formatLocationError = (locationError: string, t: TFunction) => {
  const message = locationError.trim();
  const lowAccuracyMatch =
    message.match(/^Precisi(?:o|ó)n baja \((\d+) m\)\.$/) ??
    message.match(/^Low accuracy \((\d+) m\)\.$/) ??
    message.match(/^定位精度较低（(\d+) 米）。$/);

  if (lowAccuracyMatch) {
    return t("run.lowAccuracy", { meters: lowAccuracyMatch[1] });
  }

  if (
    [
      "Senal GPS inestable. Punto descartado.",
      "Señal GPS inestable. Punto descartado.",
      "Unstable GPS signal. Point discarded.",
      "GPS 信号不稳定，已忽略该定位点。",
    ].includes(message)
  ) {
    return t("run.unstableGps");
  }

  return locationError;
};

// Build a GeoJSON point for the live dog marker.
const createPointFeature = (point: Coordinate): Feature<Point> => ({
  type: "Feature",
  properties: {},
  geometry: {
    type: "Point",
    coordinates: toLngLat(point),
  },
});
// Build a GeoJSON LineString that MapLibre can render as the route.
const createRouteFeature = (points: Coordinate[]): Feature<LineString> => ({
  type: "Feature",
  properties: {},
  geometry: {
    type: "LineString",
    coordinates: points.map(toLngLat),
  },
});
const formatSpeedKmh = (speedKmh: number) => {
  if (!Number.isFinite(speedKmh) || speedKmh <= 0) {
    return "0.0";
  }

  return speedKmh.toFixed(1);
};

const MAP_ATTRIBUTION =
  process.env.EXPO_PUBLIC_MAP_ATTRIBUTION?.trim() ||
  "OpenFreeMap / OpenStreetMap contributors";
const DEFAULT_DOG_IMAGE = require("@/assets/images/bg-home.webp");
const START_MARKER_IMAGE = require("@/assets/images/inicio.webp");
const DOG_MARKER_IMAGE = require("@/assets/images/dog-marker.webp");
const FINISH_MARKER_IMAGE = require("@/assets/images/termina.webp");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readText = (value: unknown) => {
  if (typeof value === "number") {
    return String(value);
  }

  return typeof value === "string" ? value.trim() : "";
};

const readDogsArray = (payload: unknown): unknown[] => {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (!isRecord(payload)) {
    return [];
  }

  if (Array.isArray(payload.data)) {
    return payload.data;
  }

  if (isRecord(payload.data)) {
    if (Array.isArray(payload.data.dogs)) {
      return payload.data.dogs;
    }

    if (Array.isArray(payload.data.items)) {
      return payload.data.items;
    }
  }

  if (Array.isArray(payload.dogs)) {
    return payload.dogs;
  }

  if (Array.isArray(payload.items)) {
    return payload.items;
  }

  return [];
};

const toImageSource = (value: unknown): ImageSourcePropType => {
  if (isRecord(value) && typeof value.uri === "string") {
    return { uri: value.uri };
  }

  if (typeof value !== "string" || !value.trim()) {
    return DEFAULT_DOG_IMAGE;
  }

  const uri = value.trim();

  if (/^https?:\/\//.test(uri) || uri.startsWith("file:")) {
    return { uri };
  }

  const baseUrl = API_BASE_URL.replace(/\/$/, "");
  const imagePath = uri.replace(/^\//, "");

  return { uri: baseUrl ? `${baseUrl}/${imagePath}` : uri };
};

const normalizeWalkDog = (
  value: unknown,
  index: number,
  t: TFunction,
): WalkDog | null => {
  if (!isRecord(value)) {
    return null;
  }

  const id =
    readText(value.id) ||
    readText(value._id) ||
    readText(value.dogId) ||
    String(index);
  const image =
    value.avatarImageUrl ??
    value.avatarUrl ??
    value.avatar_url ??
    value.imageUrl ??
    value.image_url ??
    value.photoUrl ??
    value.photo_url ??
    value.avatarImage ??
    value.image;

  return {
    id,
    name: readText(value.dogName) || readText(value.name) || t("common.dog"),
    image: toImageSource(image),
  };
};

const normalizeWalkDogsResponse = (payload: unknown, t: TFunction) =>
  readDogsArray(payload).reduce<WalkDog[]>((items, value, index) => {
    const dog = normalizeWalkDog(value, index, t);

    if (dog) {
      items.push(dog);
    }

    return items;
  }, []);

const buildWalkPayload = (run: RunState, endedAt: number) => {
  const startedAt = run.startedAt ?? endedAt;
  const distanceMeters = Math.round(run.distanceKm * 1000);
  const trackLine = run.routePoints.map((point) => ({
    longitude: point.longitude,
    latitude: point.latitude,
  }));

  return {
    startedAt: new Date(startedAt).toISOString(),
    endedAt: new Date(endedAt).toISOString(),
    distanceMeters,
    trackLine,
  };
};

const createRunStateFromStoredWalk = (
  session: StoredWalkSession,
  now = Date.now(),
): RunState => {
  const endedAt = session.endedAt;
  const elapsedUntil = endedAt ?? now;

  return {
    routePoints: session.routePoints,
    distanceKm: session.distanceKm,
    elapsedSeconds: Math.max(
      0,
      Math.round((elapsedUntil - session.startedAt) / 1000),
    ),
    currentSpeedKmh: session.currentSpeedKmh,
    locationError: session.locationError,
    startedAt: session.startedAt,
    endedAt,
  };
};

export function RunTrackerScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { user, loadingUser } = useAuth();
  const { finishDogWalk, startDogWalk } = useWalkSession();
  const isLoggedIn = Boolean(user);
  const cameraRef = useRef<CameraRef | null>(null);
  // Foreground GPS subscription keeps the visible route current.
  const foregroundLocationSubscriptionRef =
    useRef<Location.LocationSubscription | null>(null);
  const permissionConsentResolverRef =
    useRef<((consented: boolean) => void) | null>(null);
  const visibleCameraRef = useRef<CameraState>(
    getCameraState(MAP_CENTER, MAP_WORLD_ZOOM),
  );
  const autoFollowCameraRef = useRef(true);
  const [isRunning, setIsRunning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isSavingWalk, setIsSavingWalk] = useState(false);
  const [isCenteringMap, setIsCenteringMap] = useState(false);
  const [run, setRun] = useState(createRunState);
  const [availableDogs, setAvailableDogs] = useState<WalkDog[]>([]);
  const [selectedDog, setSelectedDog] = useState<WalkDog | null>(null);
  const [activeWalkDogId, setActiveWalkDogId] = useState<string | null>(null);
  const [loadingDogs, setLoadingDogs] = useState(false);
  const [dogPickerVisible, setDogPickerVisible] = useState(false);
  const [guestPromptVisible, setGuestPromptVisible] = useState(false);
  const [permissionSheetMode, setPermissionSheetMode] =
    useState<PermissionSheetMode>(null);
  const [backgroundTrackingEnabled, setBackgroundTrackingEnabled] =
    useState(false);
  const [dogPickerError, setDogPickerError] = useState("");
  const bottomPanelOffset = insets.bottom + BOTTOM_PANEL_GAP;
  const mapControlsBottomOffset =
    bottomPanelOffset + MAP_CONTROLS_PANEL_CLEARANCE;
  const centerButtonBottomOffset =
    mapControlsBottomOffset + CENTER_BUTTON_CONTROLS_CLEARANCE;

  const startBackgroundWalkUpdatesIfAllowed = useCallback(async () => {
    // Only use background tracking when permission is already granted.
    const backgroundPermission = await Location.getBackgroundPermissionsAsync();

    if (!backgroundPermission.granted) {
      setBackgroundTrackingEnabled(false);
      return false;
    }

    try {
      await startBackgroundWalkUpdates(t("run.backgroundNotificationBody"));
      setBackgroundTrackingEnabled(true);
      return true;
    } catch {
      setBackgroundTrackingEnabled(false);
      return false;
    }
  }, [t]);

  const loadDogs = useCallback(async (signal?: AbortSignal) => {
    if (!isLoggedIn) {
      setAvailableDogs([]);
      setSelectedDog(null);
      setDogPickerError("");
      setLoadingDogs(false);
      return;
    }

    setLoadingDogs(true);
    setDogPickerError("");

    try {
      const res = await api.get("/dogs", { signal });

      if (signal?.aborted) {
        return;
      }

      const nextDogs = normalizeWalkDogsResponse(res.data, t);
      setAvailableDogs(nextDogs);
      setSelectedDog((currentDog) => {
        if (!currentDog) {
          return currentDog;
        }

        return nextDogs.find((dog) => dog.id === currentDog.id) ?? currentDog;
      });
    } catch {
      if (!signal?.aborted) {
        setAvailableDogs([]);
        setDogPickerError(t("run.dogLoadError"));
      }
    } finally {
      if (!signal?.aborted) {
        setLoadingDogs(false);
      }
    }
  }, [isLoggedIn, t]);

  const syncStoredWalk = useCallback(async () => {
    const storedSession = await readStoredWalkSession();

    if (!storedSession) {
      return;
    }

    const nextRun = createRunStateFromStoredWalk(storedSession);
    setRun(nextRun);
    setActiveWalkDogId(storedSession.dogId);

    if (storedSession.status !== "running") {
      setIsRunning(false);
      return;
    }

    const hasStarted = await hasStartedBackgroundWalkUpdates();
    setBackgroundTrackingEnabled(hasStarted);

    if (!hasStarted) {
      void startBackgroundWalkUpdatesIfAllowed();
    }

    setIsRunning(true);

    if (storedSession.dogId) {
      startDogWalk(storedSession.dogId);
    }
  }, [startBackgroundWalkUpdatesIfAllowed, startDogWalk]);

  useEffect(() => {
    void syncStoredWalk();
  }, [syncStoredWalk]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void syncStoredWalk();
      }
    });

    return () => subscription.remove();
  }, [syncStoredWalk]);

  useEffect(() => {
    if (!activeWalkDogId || selectedDog?.id === activeWalkDogId) {
      return;
    }

    const nextDog = availableDogs.find((dog) => dog.id === activeWalkDogId);

    if (nextDog) {
      setSelectedDog(nextDog);
    }
  }, [activeWalkDogId, availableDogs, selectedDog?.id]);
  useFocusEffect(
    useCallback(() => {
      if (loadingUser) {
        return undefined;
      }

      const controller = new AbortController();
      void loadDogs(controller.signal);

      return () => {
        controller.abort();
      };
    }, [loadDogs, loadingUser]),
  );

  useEffect(() => {
    if (!isRunning) return undefined;

    const timer = setInterval(() => {
      void syncStoredWalk();
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, syncStoredWalk]);

  const triggerHaptic = () => {
    if (Platform.OS === "ios") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const stopForegroundWalkUpdates = () => {
    // watchPositionAsync subscriptions must be removed manually.
    foregroundLocationSubscriptionRef.current?.remove();
    foregroundLocationSubscriptionRef.current = null;
  };

  const resolvePermissionConsent = (consented: boolean) => {
    const resolver = permissionConsentResolverRef.current;
    permissionConsentResolverRef.current = null;
    setPermissionSheetMode(null);

    if (resolver) {
      resolver(consented);
    }
  };

  const closePermissionSheet = () => {
    resolvePermissionConsent(false);
  };

  const requestLocationDisclosureConsent = (
    mode: PermissionConsentMode,
  ) => {
    permissionConsentResolverRef.current?.(false);

    return new Promise<boolean>((resolve) => {
      permissionConsentResolverRef.current = resolve;
      setPermissionSheetMode(mode);
    });
  };

  const openLocationSettings = () => {
    // If the system cannot show the prompt again, send the user to settings.
    setPermissionSheetMode(null);
    void Linking.openSettings().catch(() => {
      setRun((previous) => ({
        ...previous,
        locationError: t("run.openSettingsError"),
      }));
    });
  };

  const requestForegroundLocationPermission = async (
    deniedMessage: string,
    settingsMessage: string,
    disclosureMode: PermissionConsentMode,
    showSettingsSheet = true,
  ) => {
    const currentForeground = await Location.getForegroundPermissionsAsync();

    if (currentForeground.granted) {
      return true;
    }

    if (!currentForeground.canAskAgain) {
      setRun((previous) => ({
        ...previous,
        locationError: settingsMessage,
      }));

      if (showSettingsSheet) {
        setPermissionSheetMode("foreground-settings");
      }

      return false;
    }

    const consented = await requestLocationDisclosureConsent(disclosureMode);

    if (!consented) {
      setRun((previous) => ({
        ...previous,
        locationError: t("run.permissionConsentDeclined"),
      }));
      return false;
    }

    const foreground = await Location.requestForegroundPermissionsAsync();

    if (foreground.granted) {
      return true;
    }

    setRun((previous) => ({
      ...previous,
      locationError: foreground.canAskAgain
        ? deniedMessage
        : settingsMessage,
    }));

    if (!foreground.canAskAgain && showSettingsSheet) {
      setPermissionSheetMode("foreground-settings");
    }

    return false;
  };

  const requestForegroundWalkPermission = async () =>
    requestForegroundLocationPermission(
      t("run.permissionDenied"),
      t("run.permissionStartSettings"),
      "foreground-start",
    );

  const requestBackgroundWalkPermission = async () => {
    closePermissionSheet();

    const permission = await requestBackgroundWalkPermissions({
      backgroundDenied: t("run.backgroundPermissionMessage"),
      backgroundUnavailable: t("run.backgroundUnavailable"),
      developmentBuildRequired: t("run.backgroundDevBuild"),
      foregroundDenied: t("run.permissionDenied"),
    });

    if (!permission.granted) {
      setRun((previous) => ({
        ...previous,
        locationError:
          permission.message ??
          t("run.backgroundPermissionMessage"),
      }));
      return;
    }

    const started = await startBackgroundWalkUpdatesIfAllowed();

    if (!started) {
      setRun((previous) => ({
        ...previous,
        locationError: t("run.backgroundActivationError"),
      }));
    }
  };

  const closeDogSheet = () => {
    setDogPickerVisible(false);
    setGuestPromptVisible(false);
  };

  const openGuestPrompt = () => {
    setDogPickerVisible(false);
    setGuestPromptVisible(true);
  };

  const openDogPicker = () => {
    if (isRunning || isSavingWalk) {
      return;
    }

    if (!isLoggedIn) {
      openGuestPrompt();
      return;
    }

    setGuestPromptVisible(false);
    setDogPickerVisible(true);

    if (!loadingDogs && availableDogs.length === 0) {
      void loadDogs();
    }
  };

  const handleSelectDog = (dog: WalkDog) => {
    setSelectedDog(dog);
    closeDogSheet();
    setRun((previous) => ({
      ...previous,
      locationError: "",
    }));
  };

  const startRun = async () => {
    const dog = selectedDog;

    if (loadingUser) {
      return;
    }

    if (isLoggedIn && !dog) {
      setRun((previous) => ({
        ...previous,
        locationError: t("run.needDog"),
      }));
      openDogPicker();
      return;
    }

    setGuestPromptVisible(false);
    setIsStarting(true);

    try {
      stopForegroundWalkUpdates();
      await stopBackgroundWalkUpdates();
      await clearStoredWalkSession();

      const servicesEnabled = await Location.hasServicesEnabledAsync();

      if (!servicesEnabled) {
        setRun((previous) => ({
          ...previous,
          locationError: t("run.enableLocationServices"),
        }));
        return;
      }

      const hasForegroundPermission = await requestForegroundWalkPermission();

      if (!hasForegroundPermission) {
        return;
      }

      // On Android, ask the system to enable high-accuracy location.
      if (Platform.OS === "android") {
        await Location.enableNetworkProviderAsync().catch(() => undefined);
      }

      // Use high accuracy for the first point to avoid an offset route start.
      const initialLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation,
      });
      const firstPoint = toRoutePoint(initialLocation);
      const initialWarning =
        firstPoint.accuracy > 80
          ? t("run.lowAccuracy", { meters: Math.round(firstPoint.accuracy) })
          : "";
      const startedAt = Date.now();
      const dogId = dog?.id ?? null;
      const nextRun = {
        ...createRunState(),
        routePoints: [firstPoint],
        currentSpeedKmh: firstPoint.speedKmh,
        locationError: initialWarning,
        startedAt,
      };

      await startStoredWalkSession({
        dogId,
        firstPoint,
        locationError: initialWarning,
        startedAt,
      });

      autoFollowCameraRef.current = true;
      const firstCamera = getCameraState(firstPoint, DEFAULT_MAP_ZOOM);
      visibleCameraRef.current = firstCamera;
      cameraRef.current?.easeTo({
        ...firstCamera,
        duration: 500,
        easing: "ease",
      });
      // Auto-enable background tracking only if the user already granted it.
      void startBackgroundWalkUpdatesIfAllowed();

      setRun(nextRun);

      // Foreground updates keep the route and dog marker moving immediately.
      foregroundLocationSubscriptionRef.current =
        await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            distanceInterval: 1,
            timeInterval: 1000,
          },
          (location) => {
            const nextPoint = toRoutePoint(location);

            // Store foreground points in the same local session used for upload.
            void appendLocationsToStoredWalk([location])
              .then((session) => {
                if (!session || session.status !== "running") {
                  return;
                }

                setRun(createRunStateFromStoredWalk(session));
              })
              .catch(() => {
                // If storage briefly fails, still keep the live UI moving.
                setRun((previous) => {
                  const previousPoint =
                    previous.routePoints[previous.routePoints.length - 1];

                  const next = getNextRunPointState(
                    previousPoint,
                    nextPoint,
                    previous.distanceKm,
                  );

                  return {
                    ...previous,
                    routePoints: next.shouldAppend
                      ? [...previous.routePoints, nextPoint]
                      : previous.routePoints,
                    distanceKm: next.distanceKm,
                    currentSpeedKmh: next.speedKmh,
                    locationError: next.locationError,
                  };
                });
              });
          },
        );

      setActiveWalkDogId(dogId);
      setIsRunning(true);

      if (dogId) {
        startDogWalk(dogId);
      }

      triggerHaptic();
    } catch (error) {
      stopForegroundWalkUpdates();
      await stopBackgroundWalkUpdates();
      setBackgroundTrackingEnabled(false);
      await clearStoredWalkSession();
      setActiveWalkDogId(null);
      setIsRunning(false);
      setRun((previous) => ({
        ...previous,
        locationError:
          error instanceof Error
            ? error.message
            : t("run.locationReadError"),
      }));
    } finally {
      setIsStarting(false);
    }
  };

  const finishRun = async () => {
    if (isSavingWalk) {
      return;
    }

    const dogId = selectedDog?.id ?? activeWalkDogId;
    const endedAt = Date.now();
    const storedSession = await finishStoredWalkSession(endedAt);

    await stopBackgroundWalkUpdates();
    setBackgroundTrackingEnabled(false);
    stopForegroundWalkUpdates();

    const sourceRun = storedSession
      ? createRunStateFromStoredWalk(storedSession, endedAt)
      : run;
    const finishedRun = {
      ...sourceRun,
      endedAt,
    };

    setRun(finishedRun);
    setIsRunning(false);
    finishDogWalk(dogId ?? undefined);
    triggerHaptic();

    if (!isLoggedIn) {
      await clearStoredWalkSession();
      openGuestPrompt();
      return;
    }

    if (!dogId) {
      await clearStoredWalkSession();
      return;
    }

    setIsSavingWalk(true);

    try {
      await api.post(
        `/dogs/${encodeURIComponent(dogId)}/walks`,
        buildWalkPayload(finishedRun, endedAt),
      );
      setRun((previous) => ({
        ...previous,
        locationError: "",
      }));
    } catch {
      setRun((previous) => ({
        ...previous,
        locationError: t("run.saveWalkError"),
      }));
    } finally {
      setIsSavingWalk(false);
      await clearStoredWalkSession();
    }
  };

  const resetRun = async () => {
    if (isSavingWalk) {
      return;
    }

    await stopBackgroundWalkUpdates();
    setBackgroundTrackingEnabled(false);
    stopForegroundWalkUpdates();

    await clearStoredWalkSession();
    setIsRunning(false);
    finishDogWalk(activeWalkDogId ?? selectedDog?.id);
    setActiveWalkDogId(null);
    closeDogSheet();
    setRun(createRunState());
  };

  const toggleRun = () => {
    if (isRunning) {
      void finishRun();
      return;
    }

    void startRun();
  };

  const routeCoordinates = useMemo(
    () =>
      run.routePoints.map((point) => ({
        latitude: point.latitude,
        longitude: point.longitude,
      })),
    [run.routePoints],
  );
  // 鑷冲皯涓や釜鐐规墠鑳界敾鍑轰竴鏉＄嚎
  const routeLine = useMemo(
    () =>
      routeCoordinates.length > 1
        ? createRouteFeature(routeCoordinates)
        : null,
    [routeCoordinates],
  );
  const currentCoordinate =
    routeCoordinates[routeCoordinates.length - 1] ?? MAP_CENTER;
  const startPoint = routeCoordinates[0];
  const finishPoint = routeCoordinates[routeCoordinates.length - 1];
  const hasRunData =
    isRunning ||
    run.elapsedSeconds > 0 ||
    routeCoordinates.length > 0 ||
    run.distanceKm > 0;
  const averageSpeedLabel = formatSpeedKmh(
    run.elapsedSeconds > 0 ? run.distanceKm / (run.elapsedSeconds / 3600) : 0,
  );

  const startMarker = useMemo(
    () => (startPoint ? createPointFeature(startPoint) : null),
    [startPoint],
  );
  const finishMarker = useMemo(
    () =>
      !isRunning && routeCoordinates.length > 1 && finishPoint
        ? createPointFeature(finishPoint)
        : null,
    [finishPoint, isRunning, routeCoordinates.length],
  );
  const dogMarker = useMemo(
    () => (isRunning ? createPointFeature(currentCoordinate) : null),
    [currentCoordinate, isRunning],
  );

  const statusLabel = isRunning
    ? routeCoordinates.length > 0
      ? t("run.statusWalking")
      : t("run.statusGps")
    : isSavingWalk
      ? t("run.statusSaving")
    : run.elapsedSeconds > 0
      ? t("run.statusFinished")
      : t("run.statusReady");
  const locationErrorText = formatLocationError(run.locationError, t);

  const stats = [
    {
      label: t("run.time"),
      value: formatTime(run.elapsedSeconds),
      unit: "min",
    },
    {
      label: t("run.distance"),
      value: run.distanceKm.toFixed(2),
      unit: t("run.km"),
    },
    {
      label: t("run.speed"),
      value: averageSpeedLabel,
      unit: t("run.kmh"),
    },
  ];

  useEffect(() => {
    if (
      !isRunning ||
      !autoFollowCameraRef.current ||
      routeCoordinates.length === 0
    ) {
      return;
    }

    const nextCamera = getCameraState(
      currentCoordinate,
      visibleCameraRef.current.zoom,
    );
    visibleCameraRef.current = nextCamera;
    cameraRef.current?.easeTo({
      ...nextCamera,
      duration: 500,
      easing: "ease",
    });
  }, [currentCoordinate, isRunning, routeCoordinates.length]);

  const handleRegionIsChanging = useCallback(
    (event: NativeSyntheticEvent<ViewStateChangeEvent>) => {
      if (isRunning && event.nativeEvent.userInteraction) {
        autoFollowCameraRef.current = false;
      }
    },
    [isRunning],
  );

  const handleRegionDidChange = useCallback(
    (event: NativeSyntheticEvent<ViewStateChangeEvent>) => {
      visibleCameraRef.current = {
        center: event.nativeEvent.center,
        zoom: event.nativeEvent.zoom,
      };
    },
    [],
  );

  const centerMap = async () => {
    if (isCenteringMap) {
      return;
    }

    setIsCenteringMap(true);
    autoFollowCameraRef.current = true;

    try {
      const hasForegroundPermission = await requestForegroundLocationPermission(
        t("run.permissionDenied"),
        t("run.permissionCenterSettings"),
        "foreground-center",
        false,
      );

      if (!hasForegroundPermission) {
        return;
      }

      let servicesEnabled = await Location.hasServicesEnabledAsync();

      if (!servicesEnabled && Platform.OS === "android") {
        await Location.enableNetworkProviderAsync().catch(() => undefined);
        servicesEnabled = await Location.hasServicesEnabledAsync();
      }

      if (!servicesEnabled) {
        setRun((previous) => ({
          ...previous,
          locationError: t("run.enableLocationServices"),
        }));
        setPermissionSheetMode("location-services");
        return;
      }

      if (Platform.OS === "android") {
        await Location.enableNetworkProviderAsync().catch(() => undefined);
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation,
      });
      const point = toRoutePoint(location);
      const nextZoom = clampMapZoom(
        Math.max(visibleCameraRef.current.zoom, DEFAULT_MAP_ZOOM),
      );
      const nextCamera = getCameraState(point, nextZoom);

      visibleCameraRef.current = nextCamera;
      cameraRef.current?.easeTo({
        ...nextCamera,
        duration: 500,
        easing: "ease",
      });

      setRun((previous) => ({
        ...previous,
        locationError:
          point.accuracy > 80
            ? t("run.lowAccuracy", { meters: Math.round(point.accuracy) })
            : "",
      }));
    } catch (error) {
      setRun((previous) => ({
        ...previous,
        locationError:
          error instanceof Error
            ? error.message
            : t("run.locationReadError"),
      }));
    } finally {
      setIsCenteringMap(false);
    }
  };

  const goToAccount = () => {
    closeDogSheet();
    router.push("/account");
  };

  const goToDogRegister = () => {
    closeDogSheet();
    router.push("/dogs/register");
  };

  const zoomMap = (step: number) => {
    const nextZoom = clampMapZoom(visibleCameraRef.current.zoom + step);
    visibleCameraRef.current = {
      ...visibleCameraRef.current,
      zoom: nextZoom,
    };
    cameraRef.current?.zoomTo(nextZoom, { duration: 250, easing: "ease" });
  };

  const openLocationServicesSettings = async () => {
    closePermissionSheet();

    if (Platform.OS === "android") {
      try {
        await Location.enableNetworkProviderAsync();
        await centerMap();
        return;
      } catch {
        // Fall back to app settings if the Android location prompt is unavailable.
      }
    }

    openLocationSettings();
  };

  const permissionSheetTitle =
    permissionSheetMode === "background"
      ? t("run.permissionBackgroundTitle")
      : permissionSheetMode === "foreground-start"
        ? t("run.permissionForegroundWalkTitle")
        : permissionSheetMode === "foreground-center"
          ? t("run.permissionForegroundCenterTitle")
          : permissionSheetMode === "location-services"
            ? t("run.permissionGpsTitle")
            : t("run.permissionLocationTitle");
  const permissionSheetMessage =
    permissionSheetMode === "background"
      ? t("run.permissionBackgroundBody")
      : permissionSheetMode === "foreground-start"
        ? t("run.permissionForegroundWalkBody")
        : permissionSheetMode === "foreground-center"
          ? t("run.permissionForegroundCenterBody")
          : permissionSheetMode === "location-services"
            ? t("run.permissionGpsBody")
            : t("run.permissionLocationBody");
  const permissionPrimaryLabel =
    permissionSheetMode === "background" ||
    permissionSheetMode === "foreground-start" ||
    permissionSheetMode === "foreground-center"
      ? t("run.agreeContinue")
      : permissionSheetMode === "location-services"
        ? t("run.activateGps")
        : t("run.openSettings");
  const handlePermissionPrimaryPress = () => {
    if (
      permissionSheetMode === "foreground-start" ||
      permissionSheetMode === "foreground-center"
    ) {
      resolvePermissionConsent(true);
      return;
    }

    if (permissionSheetMode === "background") {
      void requestBackgroundWalkPermission();
      return;
    }

    if (permissionSheetMode === "location-services") {
      void openLocationServicesSettings();
      return;
    }

    openLocationSettings();
  };

  return (
    <View style={styles.screen}>
      <MapLibreMap
        style={styles.map}
        mapStyle={ANIME_MAP_STYLE}
        androidView="texture"
        attribution={false}
        compass={false}
        logo={false}
        scaleBar={false}
        tintColor={kawaii.primaryDark}
        onRegionIsChanging={handleRegionIsChanging}
        onRegionDidChange={handleRegionDidChange}
      >
        <Camera
          ref={cameraRef}
          initialViewState={getCameraState(MAP_CENTER, MAP_WORLD_ZOOM)}
          minZoom={MIN_MAP_ZOOM}
          maxZoom={MAX_MAP_ZOOM}
        />
        <Images
          images={{
            "start-marker": START_MARKER_IMAGE,
            "dog-marker": DOG_MARKER_IMAGE,
            "finish-marker": FINISH_MARKER_IMAGE,
          }}
        />
        {/* 瀹炴椂璺嚎 */}
        {routeLine ? (
          <GeoJSONSource id="walk-route-source" data={routeLine}>
            {/* Outer white line keeps the route readable on light map areas. */}
            <Layer
              id="walk-route-outline-layer"
              type="line"
              style={{
                lineColor: "#FFF8E7",
                lineWidth: 8,
                lineOpacity: 0.95,
                lineDasharray: [3.5, 1.8],
                lineCap: "round",
                lineJoin: "round",
              }}
            />

            {/* Inner yellow line: the actual walk route. */}
            <Layer
              id="walk-route-layer"
              type="line"
              style={{
                lineColor: "#F4B000",
                lineWidth: 5,
                lineOpacity: 0.95,
                lineDasharray: [3.5, 1.8],
                lineCap: "round",
                lineJoin: "round",
              }}
            />
          </GeoJSONSource>
        ) : null}

        {startMarker ? (
          <GeoJSONSource id="start-marker-source" data={startMarker}>
            <Layer
              id="start-marker-layer"
              type="symbol"
              layout={{
                "icon-image": "start-marker",
                "icon-size": 0.36,
                "icon-anchor": "center",
                "icon-allow-overlap": true,
                "icon-ignore-placement": true,
              }}
            />
          </GeoJSONSource>
        ) : null}

        {finishMarker ? (
          <GeoJSONSource id="finish-marker-source" data={finishMarker}>
            <Layer
              id="finish-marker-layer"
              type="symbol"
              layout={{
                "icon-image": "finish-marker",
                "icon-size": 0.36,
                "icon-anchor": "center",
                "icon-allow-overlap": true,
                "icon-ignore-placement": true,
              }}
            />
          </GeoJSONSource>
        ) : null}

        {dogMarker ? (
          <GeoJSONSource id="dog-marker-source" data={dogMarker}>
            <Layer
              id="dog-marker-layer"
              type="symbol"
              layout={{
                "icon-image": "dog-marker",
                "icon-size": 0.38,
                "icon-anchor": "center",
                "icon-allow-overlap": true,
                "icon-ignore-placement": true,
              }}
            />
          </GeoJSONSource>
        ) : null}
      </MapLibreMap>

      <View style={[styles.statusBar, { top: insets.top + 12 }]}>
        <View style={[styles.liveDot, isRunning ? styles.liveDotActive : undefined]} />
        <Text style={styles.statusText}>{statusLabel}</Text>
      </View>

      {locationErrorText ? (
        <View style={[styles.notice, { top: insets.top + 58 }]}>
          <Text style={styles.noticeText}>{locationErrorText}</Text>
        </View>
      ) : null}

      <View style={[styles.dogDock, { bottom: mapControlsBottomOffset }]}>
        {selectedDog ? (
          <Pressable
            accessibilityLabel={t("run.changeDog")}
            accessibilityRole="button"
            accessibilityState={{ disabled: isRunning || isSavingWalk }}
            disabled={isRunning || isSavingWalk}
            style={styles.selectedDogAvatarButton}
            onPress={openDogPicker}
          >
            <Image
              source={selectedDog.image}
              style={styles.selectedDogAvatarImage}
              contentFit="cover"
            />
          </Pressable>
        ) : null}

        <Pressable
          accessibilityLabel={t("run.addDog")}
          accessibilityRole="button"
          accessibilityState={{ disabled: isRunning || isSavingWalk }}
          disabled={isRunning || isSavingWalk}
          style={[
            styles.addDogButton,
            isRunning || isSavingWalk ? styles.addDogButtonDisabled : undefined,
          ]}
          onPress={openDogPicker}
        >
          <Plus size={26} color={kawaii.text} strokeWidth={2.8} />
        </Pressable>
      </View>

      <Pressable
        accessibilityLabel={t("run.centerMap")}
        accessibilityRole="button"
        accessibilityState={{ disabled: isCenteringMap }}
        disabled={isCenteringMap}
        style={[
          styles.gpsButton,
          isCenteringMap ? styles.buttonDisabled : undefined,
          { bottom: centerButtonBottomOffset },
        ]}
        onPress={() => void centerMap()}
      >
        {isCenteringMap ? (
          <ActivityIndicator color={kawaii.primaryDark} />
        ) : (
          <MapPin
            size={26}
            color={kawaii.text}
            fill={kawaii.cardAccent}
            strokeWidth={2.8}
          />
        )}
      </Pressable>

      <View style={[styles.zoomControls, { bottom: mapControlsBottomOffset }]}>
        <Pressable
          accessibilityLabel={t("run.zoomIn")}
          accessibilityRole="button"
          style={styles.zoomButton}
          onPress={() => zoomMap(1)}
        >
          <Text style={styles.zoomButtonText}>+</Text>
        </Pressable>
        <View style={styles.zoomDivider} />
        <Pressable
          accessibilityLabel={t("run.zoomOut")}
          accessibilityRole="button"
          style={styles.zoomButton}
          onPress={() => zoomMap(-1)}
        >
          <Text style={styles.zoomButtonText}>-</Text>
        </Pressable>
      </View>

      <View style={[styles.bottomPanel, { bottom: bottomPanelOffset }]}>
        <View style={styles.statsRow}>
          {stats.map((stat) => (
            <View style={styles.statBlock} key={stat.label}>
              <Text style={styles.statLabel}>{stat.label}</Text>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statUnit}>{stat.unit}</Text>
            </View>
          ))}
        </View>

        <View style={styles.actionRow}>
          <Pressable
            disabled={loadingUser || isStarting || isSavingWalk}
            style={[
              styles.primaryButton,
              isRunning ? styles.primaryButtonActive : undefined,
              loadingUser || isStarting || isSavingWalk ? styles.buttonDisabled : undefined,
            ]}
            onPress={toggleRun}
          >
            {loadingUser || isStarting || isSavingWalk ? (
              <ActivityIndicator color={kawaii.text} />
            ) : (
              <Text style={styles.primaryButtonText}>
                {isRunning ? t("run.finish") : t("run.start")}
              </Text>
            )}
          </Pressable>

          {hasRunData ? (
            <Pressable
              disabled={isSavingWalk}
              style={[
                styles.resetButton,
                isSavingWalk ? styles.buttonDisabled : undefined,
              ]}
              onPress={() => void resetRun()}
            >
              <Text style={styles.resetButtonText}>{t("run.reset")}</Text>
              
            </Pressable>
          ) : null}
        </View>

        {isRunning && !backgroundTrackingEnabled ? (
          <View style={styles.backgroundPermissionRow}>
            <View style={styles.backgroundPermissionIcon}>
              <Info size={20} color={kawaii.primaryDark} strokeWidth={2.8} />
            </View>
            <Text style={styles.backgroundPermissionText} numberOfLines={2}>
              {t("run.backgroundRow")}
            </Text>
            <Pressable
              accessibilityLabel={t("run.backgroundAction")}
              accessibilityRole="button"
              style={styles.backgroundPermissionButton}
              onPress={() => setPermissionSheetMode("background")}
            >
              <Text style={styles.backgroundPermissionButtonText}>{t("run.backgroundAction")}</Text>
            </Pressable>
          </View>
        ) : null}

        <Text style={styles.attributionText}>{MAP_ATTRIBUTION}</Text>
      </View>

      <Modal
        animationType="fade"
        transparent
        visible={dogPickerVisible || guestPromptVisible}
        onRequestClose={closeDogSheet}
      >
        <View style={styles.dogPickerRoot}>
          <Pressable
            accessibilityLabel={t("run.closeDogPicker")}
            style={styles.dogPickerBackdrop}
            onPress={closeDogSheet}
          />
          <View style={[styles.dogPickerPanel, { paddingBottom: insets.bottom + 18 }]}>
            <View style={styles.dogPickerHeader}>
              <Text style={styles.dogPickerTitle}>
                {guestPromptVisible ? t("run.guestTitle") : t("run.chooseDog")}
              </Text>
              <Pressable
                accessibilityLabel={t("run.closePicker")}
                accessibilityRole="button"
                hitSlop={8}
                style={styles.dogPickerCloseButton}
                onPress={closeDogSheet}
              >
                <X size={18} color={kawaii.text} strokeWidth={2.8} />
              </Pressable>
            </View>

            {guestPromptVisible ? (
              <View style={styles.dogPickerStatus}>
                <Text style={styles.dogPickerStatusText}>
                  {t("run.guestText")}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={styles.dogPickerRetryButton}
                  onPress={goToAccount}
                >
                  <Text style={styles.dogPickerRetryText}>{t("run.createAccount")}</Text>
                </Pressable>
              </View>
            ) : null}

            {!guestPromptVisible && loadingDogs ? (
              <View style={styles.dogPickerStatus}>
                <ActivityIndicator color={kawaii.primaryDark} />
                <Text style={styles.dogPickerStatusText}>{t("run.loadingDogs")}</Text>
              </View>
            ) : null}

            {!guestPromptVisible && !loadingDogs && dogPickerError ? (
              <View style={styles.dogPickerStatus}>
                <Text style={styles.dogPickerStatusText}>{dogPickerError}</Text>
                <Pressable
                  accessibilityRole="button"
                  style={styles.dogPickerRetryButton}
                  onPress={() => void loadDogs()}
                >
                  <Text style={styles.dogPickerRetryText}>{t("common.retry")}</Text>
                </Pressable>
              </View>
            ) : null}

            {!guestPromptVisible && !loadingDogs && !dogPickerError ? (
              availableDogs.length > 0 ? (
                <ScrollView
                  style={styles.dogPickerList}
                  contentContainerStyle={styles.dogPickerListContent}
                >
                  {availableDogs.map((dog) => {
                    const isSelected = selectedDog?.id === dog.id;

                    return (
                      <Pressable
                        accessibilityRole="button"
                        key={dog.id}
                        style={[
                          styles.dogPickerItem,
                          isSelected ? styles.dogPickerItemSelected : undefined,
                        ]}
                        onPress={() => handleSelectDog(dog)}
                      >
                        <View style={styles.dogPickerImageFrame}>
                          <Image
                            source={dog.image}
                            style={styles.dogPickerImage}
                            contentFit="cover"
                          />
                        </View>
                        <View style={styles.dogPickerItemInfo}>
                          <Text style={styles.dogPickerItemName} numberOfLines={1}>
                            {dog.name}
                          </Text>
                          <Text style={styles.dogPickerItemStatus} numberOfLines={1}>
                            {isSelected ? t("run.selected") : t("run.readyForWalk")}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : (
                <View style={styles.dogPickerStatus}>
                  <Text style={styles.dogPickerStatusText}>
                    {t("run.registerFirstDog")}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.dogPickerRetryButton}
                    onPress={goToDogRegister}
                  >
                    <Text style={styles.dogPickerRetryText}>{t("run.registerDog")}</Text>
                  </Pressable>
                </View>
              )
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent
        visible={permissionSheetMode !== null}
        onRequestClose={closePermissionSheet}
      >
        <View style={styles.dogPickerRoot}>
          <Pressable
            accessibilityLabel={t("run.closePermissionNotice")}
            style={styles.dogPickerBackdrop}
            onPress={closePermissionSheet}
          />
          <View style={[styles.dogPickerPanel, { paddingBottom: insets.bottom + 18 }]}>
            <View style={styles.dogPickerHeader}>
              <Text style={styles.dogPickerTitle}>{permissionSheetTitle}</Text>
              <Pressable
                accessibilityLabel={t("run.closeNotice")}
                accessibilityRole="button"
                hitSlop={8}
                style={styles.dogPickerCloseButton}
                onPress={closePermissionSheet}
              >
                <X size={18} color={kawaii.text} strokeWidth={2.8} />
              </Pressable>
            </View>

            <View style={styles.dogPickerStatus}>
              <Text style={styles.dogPickerStatusText}>
                {permissionSheetMessage}
              </Text>
              <View style={styles.permissionActionRow}>
                <Pressable
                  accessibilityRole="button"
                  style={styles.dogPickerRetryButton}
                  onPress={handlePermissionPrimaryPress}
                >
                  <Text style={styles.dogPickerRetryText}>{permissionPrimaryLabel}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  style={[
                    styles.dogPickerRetryButton,
                    styles.permissionSecondaryButton,
                  ]}
                  onPress={closePermissionSheet}
                >
                  <Text style={styles.dogPickerRetryText}>{t("common.nowNot")}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: kawaii.background,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  statusBar: {
    position: "absolute",
    left: 16,
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderColor: kawaii.primary,
    borderRadius: 999,
    paddingHorizontal: 13,
    backgroundColor: "rgba(255, 250, 240, 0.96)",
    boxShadow: kawaii.softShadow,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 999,
    backgroundColor: kawaii.borderStrong,
  },
  liveDotActive: {
    backgroundColor: kawaii.green,
  },
  statusText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  notice: {
    position: "absolute",
    left: 16,
    right: 16,
    borderWidth: 1,
    borderColor: kawaii.primary,
    borderRadius: 18,
    padding: 12,
    backgroundColor: "rgba(255, 250, 240, 0.97)",
    boxShadow: kawaii.softShadow,
  },
  noticeText: {
    color: kawaii.danger,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  dogDock: {
    position: "absolute",
    left: 16,
    gap: 8,
    alignItems: "flex-start",
  },
  selectedDogAvatarButton: {
    position: "relative",
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.primary,
    borderRadius: 20,
    padding: 4,
    backgroundColor: "rgba(255, 250, 240, 0.96)",
    boxShadow: kawaii.softShadow,
  },
  selectedDogAvatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
    backgroundColor: kawaii.surfaceWarm,
  },
  addDogButton: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.primary,
    borderRadius: 20,
    backgroundColor: "rgba(255, 250, 240, 0.96)",
    boxShadow: kawaii.softShadow,
  },
  addDogButtonDisabled: {
    opacity: 0.45,
  },
  gpsButton: {
    position: "absolute",
    right: 16,
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.primary,
    borderRadius: 20,
    backgroundColor: "rgba(255, 250, 240, 0.96)",
    boxShadow: kawaii.softShadow,
  },
  zoomControls: {
    position: "absolute",
    right: 16,
    width: 48,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: kawaii.primary,
    borderRadius: 20,
    backgroundColor: "rgba(255, 250, 240, 0.96)",
    boxShadow: kawaii.softShadow,
  },
  zoomButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  zoomButtonText: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 30,
    textAlign: "center",
  },
  zoomDivider: {
    height: 2,
    backgroundColor: kawaii.border,
  },
  bottomPanel: {
    position: "absolute",
    left: 14,
    right: 14,
    gap: 14,
    borderWidth: 1,
    borderColor: kawaii.primary,
    borderRadius: 28,
    padding: 12,
    backgroundColor: "rgba(255, 250, 240, 0.96)",
    boxShadow: kawaii.liftShadow,
  },
  statsRow: {
    flexDirection: "row",
    gap: 7,
  },
  statBlock: {
    flex: 1,
    minHeight: 70,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 16,
    paddingHorizontal: 8,
    backgroundColor: kawaii.surface,
  },
  statLabel: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 9,
    textTransform: "uppercase",
  },
  statValue: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 23,
    lineHeight: 27,
    fontVariant: ["tabular-nums"],
  },
  statUnit: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  actionRow: {
    flexDirection: "row",
    gap: 9,
  },
  primaryButton: {
    flex: 1,
    minHeight: 58,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 0,
    borderRadius: 999,
    paddingHorizontal: 14,
    backgroundColor: kawaii.primary,
    boxShadow: kawaii.softShadow,
  },
  primaryButtonActive: {
    backgroundColor: kawaii.green,
  },
  primaryButtonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 18,
    textAlign: "center",
  },
  resetButton: {
    width: 92,
    minHeight: 58,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 0,
    borderRadius: 999,
    backgroundColor: kawaii.surfaceWarm,
    boxShadow: kawaii.softShadow,
  },
  resetButtonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  backgroundPermissionRow: {
    minHeight: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 18,
    padding: 10,
    backgroundColor: "rgba(241, 238, 238, 0.94)",
  },
  backgroundPermissionIcon: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  backgroundPermissionText: {
    flex: 1,
    minWidth: 0,
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 14,
  },
  backgroundPermissionButton: {
    minHeight: 25,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    paddingHorizontal: 18,
    backgroundColor: kawaii.cardAccent,
  },
  backgroundPermissionButtonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  attributionText: {
    alignSelf: "flex-end",
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 9,
  },
  dogPickerRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  dogPickerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(61, 52, 41, 0.25)",
  },
  dogPickerPanel: {
    gap: 12,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 14,
    backgroundColor: kawaii.background,
    boxShadow: kawaii.liftShadow,
  },
  dogPickerHeader: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  dogPickerTitle: {
    flex: 1,
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 24,
  },
  dogPickerCloseButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    backgroundColor: kawaii.surface,
  },
  dogPickerStatus: {
    minHeight: 108,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 18,
    padding: 14,
    backgroundColor: kawaii.surface,
  },
  dogPickerStatusText: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 18,
    textAlign: "center",
  },
  dogPickerRetryButton: {
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    backgroundColor: kawaii.primary,
  },
  dogPickerRetryText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  permissionActionRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  permissionSecondaryButton: {
    backgroundColor: kawaii.surfaceWarm,
  },
  dogPickerList: {
    maxHeight: 318,
  },
  dogPickerListContent: {
    gap: 10,
    paddingBottom: 2,
  },
  dogPickerItem: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 18,
    padding: 9,
    backgroundColor: kawaii.surface,
  },
  dogPickerItemSelected: {
    backgroundColor: kawaii.mint,
  },
  dogPickerImageFrame: {
    width: 54,
    height: 54,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 16,
    backgroundColor: kawaii.surfaceWarm,
  },
  dogPickerImage: {
    width: "100%",
    height: "100%",
  },
  dogPickerItemInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  dogPickerItemName: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 21,
  },
  dogPickerItemStatus: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 15,
  },
});
