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
import type { Feature, Point } from "geojson";
import { MapPin, Plus, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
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
import { ANIME_MAP_STYLE } from "@/src/lib/anime-map-style";
import { api, API_BASE_URL } from "@/src/lib/api";
import {
  formatTime,
  getNextRunPointState,
  MAP_CENTER,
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

type Coordinate = Pick<RoutePoint, "latitude" | "longitude">;
type LngLat = [number, number];
type CameraState = {
  center: LngLat;
  zoom: number;
};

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
const MIN_MAP_ZOOM = 11;
const MAX_MAP_ZOOM = 19.5;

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

const createPointFeature = (point: Coordinate): Feature<Point> => ({
  type: "Feature",
  properties: {},
  geometry: {
    type: "Point",
    coordinates: toLngLat(point),
  },
});

const toRoutePoint = (position: Location.LocationObject): RoutePoint => {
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

const formatPace = (secondsPerKm: number) => {
  if (!Number.isFinite(secondsPerKm) || secondsPerKm <= 0) {
    return "--";
  }

  const roundedSeconds = Math.round(secondsPerKm);
  const minutes = Math.floor(roundedSeconds / 60);
  const seconds = roundedSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

const MAP_ATTRIBUTION =
  process.env.EXPO_PUBLIC_MAP_ATTRIBUTION?.trim() ||
  "OpenFreeMap / OpenStreetMap contributors";
const DEFAULT_DOG_IMAGE = require("@/assets/images/bg-home.webp");
const START_MARKER_IMAGE = require("@/assets/images/inicio.webp");
const DOG_MARKER_IMAGE = require("@/assets/images/dog-marker-badge.webp");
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

const normalizeWalkDog = (value: unknown, index: number): WalkDog | null => {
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
    name: readText(value.dogName) || readText(value.name) || "Perro",
    image: toImageSource(image),
  };
};

const normalizeWalkDogsResponse = (payload: unknown) =>
  readDogsArray(payload).reduce<WalkDog[]>((items, value, index) => {
    const dog = normalizeWalkDog(value, index);

    if (dog) {
      items.push(dog);
    }

    return items;
  }, []);

const buildWalkPayload = (run: RunState, endedAt: number) => {
  const startedAt = run.startedAt ?? endedAt;
  const durationSeconds = Math.max(
    run.elapsedSeconds,
    Math.round((endedAt - startedAt) / 1000),
  );
  const distanceMeters = Math.round(run.distanceKm * 1000);
  const durationHours = durationSeconds / 3600;
  const avgSpeed =
    durationHours > 0 ? Number((run.distanceKm / durationHours).toFixed(2)) : 0;

  return {
    startedAt: new Date(startedAt).toISOString(),
    endedAt: new Date(endedAt).toISOString(),
    durationSeconds,
    distanceMeters,
    avgSpeed,
    routePoints: run.routePoints.map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
      accuracyMeters: point.accuracy,
      speedKmh: point.speedKmh,
      timestamp: new Date(point.timestamp).toISOString(),
    })),
  };
};

export function RunTrackerScreen() {
  const insets = useSafeAreaInsets();
  const { user, loadingUser } = useAuth();
  const { finishDogWalk, startDogWalk } = useWalkSession();
  const isLoggedIn = Boolean(user);
  const cameraRef = useRef<CameraRef | null>(null);
  const visibleCameraRef = useRef<CameraState>(getCameraState(MAP_CENTER));
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(
    null,
  );
  const [isRunning, setIsRunning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isSavingWalk, setIsSavingWalk] = useState(false);
  const [run, setRun] = useState(createRunState);
  const [availableDogs, setAvailableDogs] = useState<WalkDog[]>([]);
  const [selectedDog, setSelectedDog] = useState<WalkDog | null>(null);
  const [loadingDogs, setLoadingDogs] = useState(false);
  const [dogPickerVisible, setDogPickerVisible] = useState(false);
  const [guestPromptVisible, setGuestPromptVisible] = useState(false);
  const [dogPickerError, setDogPickerError] = useState("");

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

      const nextDogs = normalizeWalkDogsResponse(res.data);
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
        setDogPickerError("No hemos podido cargar tus perros.");
      }
    } finally {
      if (!signal?.aborted) {
        setLoadingDogs(false);
      }
    }
  }, [isLoggedIn]);

  const clearLocationWatch = useCallback(() => {
    locationSubscriptionRef.current?.remove();
    locationSubscriptionRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      clearLocationWatch();
      finishDogWalk();
    };
  }, [clearLocationWatch, finishDogWalk]);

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
      setRun((previous) => ({
        ...previous,
        elapsedSeconds: previous.elapsedSeconds + 1,
      }));
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning]);

  const appendPosition = useCallback((position: Location.LocationObject) => {
    const nextPoint = toRoutePoint(position);

    setRun((previous) => {
      const previousPoint = previous.routePoints[previous.routePoints.length - 1];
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
  }, []);

  const triggerHaptic = () => {
    if (Platform.OS === "ios") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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
        locationError: "Anade un perro antes de empezar el paseo.",
      }));
      openDogPicker();
      return;
    }

    setGuestPromptVisible(false);
    setIsStarting(true);
    clearLocationWatch();

    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();

      if (!servicesEnabled) {
        setRun((previous) => ({
          ...previous,
          locationError: "Activa los servicios de ubicación del teléfono.",
        }));
        return;
      }

      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== Location.PermissionStatus.GRANTED) {
        setRun((previous) => ({
          ...previous,
          locationError: "Permiso de ubicación denegado.",
        }));
        return;
      }

      const initialLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const firstPoint = toRoutePoint(initialLocation);
      const initialWarning =
        firstPoint.accuracy > 80
          ? `Precisión baja (${Math.round(firstPoint.accuracy)} m).`
          : "";

      setRun({
        ...createRunState(),
        routePoints: [firstPoint],
        currentSpeedKmh: firstPoint.speedKmh,
        locationError: initialWarning,
        startedAt: Date.now(),
      });

      locationSubscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 2,
          timeInterval: 1000,
        },
        appendPosition,
      );

      setIsRunning(true);
      if (dog) {
        startDogWalk(dog.id);
      }
      triggerHaptic();
    } catch (error) {
      setRun((previous) => ({
        ...previous,
        locationError:
          error instanceof Error
            ? error.message
            : "No se ha podido leer la ubicación.",
      }));
    } finally {
      setIsStarting(false);
    }
  };

  const finishRun = async () => {
    if (isSavingWalk) {
      return;
    }

    const dog = selectedDog;
    const endedAt = Date.now();
    const finishedRun = {
      ...run,
      endedAt,
    };

    clearLocationWatch();
    setRun(finishedRun);
    setIsRunning(false);
    finishDogWalk(dog?.id);
    triggerHaptic();

    if (!isLoggedIn) {
      openGuestPrompt();
      return;
    }

    if (!dog) {
      return;
    }

    setIsSavingWalk(true);

    try {
      await api.post(
        `/dogs/${encodeURIComponent(dog.id)}/walks`,
        buildWalkPayload(finishedRun, endedAt),
      );
      setRun((previous) => ({
        ...previous,
        locationError: "",
      }));
    } catch {
      setRun((previous) => ({
        ...previous,
        locationError: "No hemos podido guardar el paseo de este perro.",
      }));
    } finally {
      setIsSavingWalk(false);
    }
  };

  const resetRun = () => {
    if (isSavingWalk) {
      return;
    }

    clearLocationWatch();
    setIsRunning(false);
    finishDogWalk(selectedDog?.id);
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

  const currentCoordinate =
    routeCoordinates[routeCoordinates.length - 1] ?? MAP_CENTER;
  const startPoint = routeCoordinates[0];
  const finishPoint = routeCoordinates[routeCoordinates.length - 1];
  const hasRunData =
    isRunning ||
    run.elapsedSeconds > 0 ||
    routeCoordinates.length > 0 ||
    run.distanceKm > 0;
  const paceLabel = formatPace(
    run.distanceKm > 0 ? run.elapsedSeconds / run.distanceKm : 0,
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
      ? "En paseo"
      : "Buscando GPS"
    : isSavingWalk
      ? "Guardando paseo"
    : run.elapsedSeconds > 0
      ? "Paseo terminado"
      : "Listo para pasear";

  const stats = [
    {
      label: "Tiempo",
      value: formatTime(run.elapsedSeconds),
      unit: "min",
    },
    {
      label: "Distancia",
      value: run.distanceKm.toFixed(2),
      unit: "km",
    },
    {
      label: "Ritmo",
      value: paceLabel,
      unit: "/km",
    },
  ];

  useEffect(() => {
    if (!isRunning || routeCoordinates.length === 0) return;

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

  const handleRegionDidChange = useCallback(
    (event: NativeSyntheticEvent<ViewStateChangeEvent>) => {
      visibleCameraRef.current = {
        center: event.nativeEvent.center,
        zoom: event.nativeEvent.zoom,
      };
    },
    [],
  );

  const centerMap = () => {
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
        onRegionDidChange={handleRegionDidChange}
      >
        <Camera
          ref={cameraRef}
          initialViewState={getCameraState(MAP_CENTER)}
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

      {run.locationError ? (
        <View style={[styles.notice, { top: insets.top + 58 }]}>
          <Text style={styles.noticeText}>{run.locationError}</Text>
        </View>
      ) : null}

      <View style={[styles.dogDock, { bottom: insets.bottom + 276 }]}>
        {selectedDog ? (
          <Pressable
            accessibilityLabel="Cambiar perro del paseo"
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
          accessibilityLabel="Añadir perro al paseo"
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
        accessibilityRole="button"
        style={[styles.gpsButton, { bottom: insets.bottom + 396 }]}
        onPress={centerMap}
      >
        <MapPin
          size={26}
          color={kawaii.text}
          fill={kawaii.cardAccent}
          strokeWidth={2.8}
        />
      </Pressable>

      <View style={[styles.zoomControls, { bottom: insets.bottom + 276 }]}>
        <Pressable
          accessibilityLabel="Acercar mapa"
          accessibilityRole="button"
          style={styles.zoomButton}
          onPress={() => zoomMap(1)}
        >
          <Text style={styles.zoomButtonText}>+</Text>
        </Pressable>
        <View style={styles.zoomDivider} />
        <Pressable
          accessibilityLabel="Alejar mapa"
          accessibilityRole="button"
          style={styles.zoomButton}
          onPress={() => zoomMap(-1)}
        >
          <Text style={styles.zoomButtonText}>-</Text>
        </Pressable>
      </View>

      <View style={[styles.bottomPanel, { bottom: insets.bottom + 16 }]}>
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
                {isRunning ? "Terminar paseo" : "Empezar paseo"}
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
              onPress={resetRun}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </Pressable>
          ) : null}
        </View>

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
            accessibilityLabel="Cerrar selector de perros"
            style={styles.dogPickerBackdrop}
            onPress={closeDogSheet}
          />
          <View style={[styles.dogPickerPanel, { paddingBottom: insets.bottom + 18 }]}>
            <View style={styles.dogPickerHeader}>
              <Text style={styles.dogPickerTitle}>{guestPromptVisible ? "Disfruta cada paseo con tu perro" : "Elegir perro"}</Text>
              <Pressable
                accessibilityLabel="Cerrar selector"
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
                  Registra los paseos y atesora cada instante.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={styles.dogPickerRetryButton}
                  onPress={goToAccount}
                >
                  <Text style={styles.dogPickerRetryText}>Crear cuenta</Text>
                </Pressable>
              </View>
            ) : null}

            {!guestPromptVisible && loadingDogs ? (
              <View style={styles.dogPickerStatus}>
                <ActivityIndicator color={kawaii.primaryDark} />
                <Text style={styles.dogPickerStatusText}>Cargando perros</Text>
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
                  <Text style={styles.dogPickerRetryText}>Reintentar</Text>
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
                            {isSelected ? "Seleccionado" : "Listo para paseo"}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : (
                <View style={styles.dogPickerStatus}>
                  <Text style={styles.dogPickerStatusText}>
                    Primero registra un perro para empezar un paseo.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.dogPickerRetryButton}
                    onPress={goToDogRegister}
                  >
                    <Text style={styles.dogPickerRetryText}>Registrar perro</Text>
                  </Pressable>
                </View>
              )
            ) : null}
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
    width: 72,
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
