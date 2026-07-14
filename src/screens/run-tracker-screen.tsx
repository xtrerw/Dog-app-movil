import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react-native";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Marker, Polyline, UrlTile, type Region } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  formatTime,
  getNextRunPointState,
  MAP_CENTER,
  type RoutePoint,
} from "@/src/lib/run-metrics";

type RunState = {
  routePoints: RoutePoint[];
  distanceKm: number;
  elapsedSeconds: number;
  currentSpeedKmh: number;
  locationError: string;
  startedAt: number | null;
  endedAt: number | null;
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

const DEFAULT_MAP_DELTA = 0.01;
const MIN_MAP_DELTA = 0.002;
const MAX_MAP_DELTA = 0.08;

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

const getRegion = (
  point: { latitude: number; longitude: number },
  deltas?: Pick<Region, "latitudeDelta" | "longitudeDelta">,
): Region => ({
  latitude: point.latitude,
  longitude: point.longitude,
  latitudeDelta: deltas?.latitudeDelta ?? DEFAULT_MAP_DELTA,
  longitudeDelta: deltas?.longitudeDelta ?? DEFAULT_MAP_DELTA,
});

const clampMapDelta = (delta: number) =>
  Math.min(MAX_MAP_DELTA, Math.max(MIN_MAP_DELTA, delta));

const formatPace = (secondsPerKm: number) => {
  if (!Number.isFinite(secondsPerKm) || secondsPerKm <= 0) {
    return "--";
  }

  const roundedSeconds = Math.round(secondsPerKm);
  const minutes = Math.floor(roundedSeconds / 60);
  const seconds = roundedSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

const MAP_TILE_URL = process.env.EXPO_PUBLIC_MAP_TILE_URL?.trim();
const MAP_ATTRIBUTION = process.env.EXPO_PUBLIC_MAP_ATTRIBUTION?.trim();
const START_MARKER_IMAGE = require("../../assets/images/inicio.webp");
const DOG_MARKER_IMAGE = require("../../assets/images/dog-marker-badge.webp");
const FINISH_MARKER_IMAGE = require("../../assets/images/termina.webp");

export function RunTrackerScreen() {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const visibleRegionRef = useRef<Region>(getRegion(MAP_CENTER));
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

    const nextRegion = getRegion(currentCoordinate, visibleRegionRef.current);
    visibleRegionRef.current = nextRegion;
    mapRef.current?.animateToRegion(nextRegion, 500);
  }, [currentCoordinate, isRunning, routeCoordinates.length]);

  const animateMap = (region: Region, duration = 300) => {
    visibleRegionRef.current = region;
    mapRef.current?.animateToRegion(region, duration);
  };

  const centerMap = () => {
    animateMap(getRegion(currentCoordinate, visibleRegionRef.current), 500);
  };

  const zoomMap = (scale: number) => {
    const region = visibleRegionRef.current;

    animateMap(
      {
        ...region,
        latitudeDelta: clampMapDelta(region.latitudeDelta * scale),
        longitudeDelta: clampMapDelta(region.longitudeDelta * scale),
      },
      250,
    );
  };

  return (
    <View style={styles.screen}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={getRegion(MAP_CENTER)}
        onRegionChangeComplete={(region) => {
          visibleRegionRef.current = region;
        }}
        mapType={MAP_TILE_URL && Platform.OS === "android" ? "none" : "standard"}
        loadingEnabled
        loadingBackgroundColor="#f5f0e6"
        loadingIndicatorColor="#171717"
        showsCompass={false}
        showsScale={false}
        showsUserLocation={false}
      >
        {MAP_TILE_URL ? (
          <UrlTile
            urlTemplate={MAP_TILE_URL}
            maximumZ={19}
            tileSize={256}
            shouldReplaceMapContent
          />
        ) : null}

        {routeCoordinates.length > 1 ? (
          <>
            <Polyline
              coordinates={routeCoordinates}
              strokeColor="#171717"
              strokeWidth={10}
              lineCap="round"
              lineJoin="round"
            />
            <Polyline
              coordinates={routeCoordinates}
              strokeColor="#ff4a18"
              strokeWidth={6}
              lineCap="round"
              lineJoin="round"
            />
          </>
        ) : null}


        {startPoint ? (
          <Marker
            coordinate={startPoint}
            title="Inicio"
            anchor={{ x: 0.5, y: 0.5 }}
            image={START_MARKER_IMAGE}
            zIndex={1}
          />
        ) : null}

        {!isRunning && routeCoordinates.length > 1 && finishPoint ? (
          <Marker
            coordinate={finishPoint}
            title="Fin"
            anchor={{ x: 0.5, y: 0.5 }}
            image={FINISH_MARKER_IMAGE}
            zIndex={2}
          />
        ) : null}

        {isRunning ? (
          <Marker
            coordinate={currentCoordinate}
            title="Estoy aqui"
            anchor={{ x: 0.5, y: 0.5 }}
            image={DOG_MARKER_IMAGE}
            zIndex={3}
          />
        ) : null}
      </MapView>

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
          onPress={() => zoomMap(0.55)}
        >
          <Text style={styles.zoomButtonText}>+</Text>
        </Pressable>
        <View style={styles.zoomDivider} />
        <Pressable
          accessibilityLabel="Alejar mapa"
          accessibilityRole="button"
          style={styles.zoomButton}
          onPress={() => zoomMap(1.8)}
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

        {MAP_ATTRIBUTION ? (
          <Text style={styles.attributionText}>{MAP_ATTRIBUTION}</Text>
        ) : null}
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
    fontSize: 13,
    fontWeight: "900",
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
    fontSize: 13,
    fontWeight: "900",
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
  gpsButtonText: {
    color: "#171717",
    fontSize: 13,
    fontWeight: "900",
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
    fontSize: 28,
    fontWeight: "900",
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
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  statValue: {
    color: "#171717",
    fontSize: 25,
    fontWeight: "900",
    lineHeight: 29,
    fontVariant: ["tabular-nums"],
  },
  statUnit: {
    color: "#75694f",
    fontSize: 11,
    fontWeight: "900",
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
    fontSize: 18,
    fontWeight: "900",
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
    fontSize: 14,
    fontWeight: "900",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  marker: {
    minWidth: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 7,
    backgroundColor: "#ffffff",
    boxShadow: "3px 3px 0 #171717",
  },
  markerText: {
    color: "#171717",
    fontSize: 11,
    fontWeight: "900",
  },

  finishMarker: {
    backgroundColor: "#ffb703",
  },


  attributionText: {
    alignSelf: "flex-end",
    color: "#75694f",
    fontSize: 9,
    fontWeight: "800",
  },
});
