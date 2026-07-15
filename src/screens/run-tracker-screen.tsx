import {
  Camera,
  GeoJSONSource,
  Images,
  Layer,
  Map as MapLibreMap,
  type CameraRef,
  type ViewStateChangeEvent,
} from "@maplibre/maplibre-react-native";
import type { Feature, LineString, Point } from "geojson";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { MapPin } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ANIME_MAP_STYLE } from "@/src/lib/anime-map-style";
import {
  formatTime,
  getNextRunPointState,
  MAP_CENTER,
  type RoutePoint,
} from "@/src/lib/run-metrics";
import { fonts } from "@/src/theme/fonts";

type RunState = {
  routePoints: RoutePoint[];
  distanceKm: number;
  elapsedSeconds: number;
  currentSpeedKmh: number;
  locationError: string;
  startedAt: number | null;
  endedAt: number | null;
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

const createLineFeature = (
  coordinates: Coordinate[],
): Feature<LineString> => ({
  type: "Feature",
  properties: {},
  geometry: {
    type: "LineString",
    coordinates: coordinates.map(toLngLat),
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
const START_MARKER_IMAGE = require("../../assets/images/inicio.webp");
const DOG_MARKER_IMAGE = require("../../assets/images/dog-marker-badge.webp");
const FINISH_MARKER_IMAGE = require("../../assets/images/termina.webp");

export function RunTrackerScreen() {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraRef | null>(null);
  const visibleCameraRef = useRef<CameraState>(getCameraState(MAP_CENTER));
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(
    null,
  );
  const [isRunning, setIsRunning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [run, setRun] = useState(createRunState);

  const clearLocationWatch = useCallback(() => {
    locationSubscriptionRef.current?.remove();
    locationSubscriptionRef.current = null;
  }, []);

  useEffect(() => {
    return clearLocationWatch;
  }, [clearLocationWatch]);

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

  const startRun = async () => {
    setIsStarting(true);
    clearLocationWatch();

    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();

      if (!servicesEnabled) {
        setRun((previous) => ({
          ...previous,
          locationError: "Activa los servicios de ubicacion del telefono.",
        }));
        return;
      }

      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== Location.PermissionStatus.GRANTED) {
        setRun((previous) => ({
          ...previous,
          locationError: "Permiso de ubicacion denegado.",
        }));
        return;
      }

      const initialLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const firstPoint = toRoutePoint(initialLocation);
      const initialWarning =
        firstPoint.accuracy > 80
          ? `Precision baja (${Math.round(firstPoint.accuracy)} m).`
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
      triggerHaptic();
    } catch (error) {
      setRun((previous) => ({
        ...previous,
        locationError:
          error instanceof Error
            ? error.message
            : "No se ha podido leer la ubicacion.",
      }));
    } finally {
      setIsStarting(false);
    }
  };

  const finishRun = () => {
    clearLocationWatch();
    setRun((previous) => ({
      ...previous,
      endedAt: Date.now(),
    }));
    setIsRunning(false);
    triggerHaptic();
  };

  const resetRun = () => {
    clearLocationWatch();
    setIsRunning(false);
    setRun(createRunState());
  };

  const toggleRun = () => {
    if (isRunning) {
      finishRun();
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

  const routeLine = useMemo(
    () =>
      routeCoordinates.length > 1
        ? createLineFeature(routeCoordinates)
        : null,
    [routeCoordinates],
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
        tintColor="#ff4a18"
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

        {routeLine ? (
          <GeoJSONSource id="run-route-source" data={routeLine}>
            <Layer
              id="run-route-outline"
              type="line"
              layout={{
                "line-cap": "round",
                "line-join": "round",
              }}
              paint={{
                "line-color": "#171717",
                "line-width": 10,
              }}
            />
            <Layer
              id="run-route-line"
              type="line"
              layout={{
                "line-cap": "round",
                "line-join": "round",
              }}
              paint={{
                "line-color": "#ff4a18",
                "line-width": 6,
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

      {run.locationError ? (
        <View style={[styles.notice, { top: insets.top + 58 }]}>
          <Text style={styles.noticeText}>{run.locationError}</Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        style={[styles.gpsButton, { bottom: insets.bottom + 340 }]}
        onPress={centerMap}
      >
        <MapPin size={26} color="#171717" fill="#ff4a18" strokeWidth={3} />
      </Pressable>

      <View style={[styles.zoomControls, { bottom: insets.bottom + 220 }]}>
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
            disabled={isStarting}
            style={[
              styles.primaryButton,
              isRunning ? styles.primaryButtonActive : undefined,
              isStarting ? styles.buttonDisabled : undefined,
            ]}
            onPress={toggleRun}
          >
            {isStarting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.primaryButtonText}>
                {isRunning ? "Terminar paseo" : "Empezar paseo"}
              </Text>
            )}
          </Pressable>

          {hasRunData ? (
            <Pressable style={styles.resetButton} onPress={resetRun}>
              <Text style={styles.resetButtonText}>Reset</Text>
            </Pressable>
          ) : null}
        </View>

        <Text style={styles.attributionText}>{MAP_ATTRIBUTION}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f5f0e6",
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  statusBar: {
    position: "absolute",
    left: 16,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 14,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    boxShadow: "3px 3px 0 #171717",
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: "#a3a3a3",
  },
  liveDotActive: {
    backgroundColor: "#16a34a",
  },
  statusText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  notice: {
    position: "absolute",
    left: 16,
    right: 16,
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 12,
    backgroundColor: "#fff8f6",
    boxShadow: "3px 3px 0 #171717",
  },
  noticeText: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  gpsButton: {
    position: "absolute",
    right: 16,
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    boxShadow: "3px 3px 0 #171717",
  },
  zoomControls: {
    position: "absolute",
    right: 16,
    width: 48,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    boxShadow: "3px 3px 0 #171717",
  },
  zoomButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  zoomButtonText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 30,
    textAlign: "center",
  },
  zoomDivider: {
    height: 2,
    backgroundColor: "#171717",
  },
  bottomPanel: {
    position: "absolute",
    left: 14,
    right: 14,
    gap: 14,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 14,
    backgroundColor: "rgba(255, 248, 246, 0.96)",
    boxShadow: "0 7px 0 #2463ff",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  statBlock: {
    flex: 1,
    minHeight: 76,
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 8,
    backgroundColor: "#ffffff",
  },
  statLabel: {
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 10,
    textTransform: "uppercase",
  },
  statValue: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 25,
    lineHeight: 29,
    fontVariant: ["tabular-nums"],
  },
  statUnit: {
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  primaryButton: {
    flex: 1,
    minHeight: 60,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 14,
    backgroundColor: "#ff4a18",
    boxShadow: "0 6px 0 #171717",
  },
  primaryButtonActive: {
    backgroundColor: "#13512a",
  },
  primaryButtonText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 18,
    textAlign: "center",
  },
  resetButton: {
    width: 82,
    minHeight: 60,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#2463ff",
    boxShadow: "0 6px 0 #171717",
  },
  resetButtonText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  attributionText: {
    alignSelf: "flex-end",
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 9,
  },
});

