import { Link } from "expo-router";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Marker, Polyline, type Region } from "react-native-maps";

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

const getRegion = (point: { latitude: number; longitude: number }): Region => ({
  latitude: point.latitude,
  longitude: point.longitude,
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
});

export function RunTrackerScreen() {
  const mapRef = useRef<MapView | null>(null);
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(
    null,
  );
  const [isRunning, setIsRunning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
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
        setHasLocationPermission(false);
        setRun((previous) => ({
          ...previous,
          locationError: "Permiso de ubicacion denegado.",
        }));
        return;
      }

      setHasLocationPermission(true);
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
  const mapRegion = getRegion(currentCoordinate);
  const startPoint = routeCoordinates[0];
  const finishPoint = routeCoordinates[routeCoordinates.length - 1];
  const hasRunData =
    isRunning ||
    run.elapsedSeconds > 0 ||
    routeCoordinates.length > 0 ||
    run.distanceKm > 0;

  const statusLabel = isRunning
    ? routeCoordinates.length > 0
      ? "En curso"
      : "Buscando GPS"
    : run.elapsedSeconds > 0
      ? "Finalizada"
      : "Lista para empezar";

  const averageSpeed =
    run.elapsedSeconds > 0
      ? Number((run.distanceKm / (run.elapsedSeconds / 3600)).toFixed(1))
      : 0;

  const stats = [
    {
      label: "Distancia",
      value: run.distanceKm.toFixed(2),
      unit: "km",
      tone: "#2563eb",
    },
    {
      label: "Tiempo",
      value: formatTime(run.elapsedSeconds),
      unit: "min",
      tone: "#f97316",
    },
    {
      label: "Velocidad",
      value: run.currentSpeedKmh.toFixed(1),
      unit: "km/h",
      tone: "#16a34a",
    },
  ];

  const centerMap = () => {
    mapRef.current?.animateToRegion(mapRegion, 500);
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.appHeader}>
        <View style={styles.brand}>
          <Text style={styles.brandText}>PePi Dogo</Text>
        </View>
      </View>

      <View style={styles.trackerShell}>
        <View style={styles.statsGrid}>
          {stats.map((stat) => (
            <View style={styles.statCard} key={stat.label}>
              <View style={[styles.statGlyph, { backgroundColor: stat.tone }]}>
                <Text style={styles.statGlyphText}>
                  {stat.unit === "km/h" ? "VEL" : stat.unit.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.statLabel}>{stat.label}</Text>
              <Text style={[styles.statValue, { color: stat.tone }]}>
                {stat.value}
              </Text>
              <Text style={styles.statUnit}>{stat.unit}</Text>
            </View>
          ))}
        </View>

        <View style={styles.mapCard}>
          <View style={styles.mapHeading}>
            <View style={styles.mapTitleBlock}>
              <Text style={styles.eyebrow}>Seguimiento en tiempo real</Text>
              <Text style={styles.title}>Ruta de carrera de Coco</Text>
            </View>
            <View
              style={[
                styles.statusPill,
                isRunning ? styles.statusPillActive : undefined,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  isRunning ? styles.statusTextActive : undefined,
                ]}
              >
                {statusLabel}
              </Text>
            </View>
          </View>

          <View style={styles.mapFrame}>
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={getRegion(MAP_CENTER)}
              region={isRunning ? mapRegion : undefined}
              loadingEnabled
              showsCompass
              showsScale
              showsUserLocation={hasLocationPermission}
            >
              {routeCoordinates.length > 1 ? (
                <Polyline
                  coordinates={routeCoordinates}
                  strokeColor="#2463ff"
                  strokeWidth={7}
                  lineCap="round"
                  lineJoin="round"
                />
              ) : null}
              {startPoint ? (
                <Marker
                  coordinate={startPoint}
                  title="Inicio"
                  pinColor="#13512a"
                />
              ) : null}
              {!isRunning && routeCoordinates.length > 1 && finishPoint ? (
                <Marker
                  coordinate={finishPoint}
                  title="Fin"
                  pinColor="#ff4a18"
                />
              ) : null}
              {isRunning ? (
                <Marker
                  coordinate={currentCoordinate}
                  title="Estoy aqui"
                  pinColor="#2463ff"
                />
              ) : null}
            </MapView>

            <Pressable style={styles.mapButton} onPress={centerMap}>
              <Text style={styles.mapButtonText}>GPS</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {run.locationError ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>{run.locationError}</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          disabled={isStarting}
          style={[
            styles.primaryButton,
            isRunning ? styles.primaryButtonDanger : undefined,
            isStarting ? styles.buttonDisabled : undefined,
          ]}
          onPress={toggleRun}
        >
          {isStarting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.primaryButtonText}>
              {isRunning ? "Finalizar carrera" : "Iniciar carrera"}
            </Text>
          )}
        </Pressable>

        <Pressable
          disabled={!hasRunData}
          style={[styles.secondaryButton, !hasRunData ? styles.buttonDisabled : undefined]}
          onPress={resetRun}
        >
          <Text style={styles.secondaryButtonText}>Reiniciar</Text>
        </Pressable>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Resumen</Text>
        <Text style={styles.summaryLine}>
          Velocidad media: {averageSpeed.toFixed(1)} km/h
        </Text>
        <Text style={styles.summaryLine}>
          Puntos registrados: {routeCoordinates.length}
        </Text>
      </View>

      <View style={styles.footerLinks}>
        <Link href="/privacy" asChild>
          <Pressable style={styles.footerLink}>
            <Text style={styles.footerLinkText}>Privacidad</Text>
          </Pressable>
        </Link>
        <Link href="/terms" asChild>
          <Pressable style={styles.footerLink}>
            <Text style={styles.footerLinkText}>Condiciones</Text>
          </Pressable>
        </Link>
        <Link href="/help" asChild>
          <Pressable style={styles.footerLink}>
            <Text style={styles.footerLinkText}>Ayuda</Text>
          </Pressable>
        </Link>
      </View>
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
  appHeader: {
    borderBottomWidth: 4,
    borderBottomColor: "#171717",
    paddingBottom: 14,
    boxShadow: "0 6px 0 #2463ff",
  },
  brand: {
    alignSelf: "flex-start",
    minHeight: 54,
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 18,
    backgroundColor: "#ffffff",
    boxShadow: "4px 4px 0 #171717",
  },
  brandText: {
    color: "#2463ff",
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: 0,
    lineHeight: 32,
  },
  trackerShell: {
    gap: 18,
  },
  eyebrow: {
    color: "#ff4a18",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  title: {
    color: "#171717",
    fontSize: 27,
    fontWeight: "900",
    letterSpacing: 0,
    lineHeight: 29,
  },
  statusPill: {
    alignSelf: "flex-start",
    minHeight: 38,
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "#ffd34f",
    boxShadow: "3px 3px 0 #171717",
  },
  statusPillActive: {
    backgroundColor: "#13512a",
  },
  statusText: {
    color: "#171717",
    fontSize: 13,
    fontWeight: "900",
  },
  statusTextActive: {
    color: "#ffffff",
  },
  statsGrid: {
    flexDirection: "row",
    gap: 8,
  },
  statCard: {
    flex: 1,
    minHeight: 122,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 8,
    backgroundColor: "#ffffff",
    boxShadow: "4px 4px 0 #171717",
  },
  statGlyph: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
    marginBottom: 8,
  },
  statGlyphText: {
    color: "#171717",
    fontSize: 10,
    fontWeight: "900",
  },
  statLabel: {
    color: "#75694f",
    fontSize: 10,
    fontWeight: "900",
    textAlign: "center",
    textTransform: "uppercase",
  },
  statValue: {
    fontSize: 27,
    fontWeight: "900",
    lineHeight: 31,
    fontVariant: ["tabular-nums"],
  },
  statUnit: {
    color: "#75694f",
    fontSize: 10,
    fontWeight: "900",
  },
  mapCard: {
    overflow: "hidden",
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 8,
    backgroundColor: "#ffffff",
    boxShadow: "7px 7px 0 #2463ff",
  },
  mapHeading: {
    gap: 12,
    borderBottomWidth: 3,
    borderBottomColor: "#171717",
    padding: 16,
    backgroundColor: "#fff8f6",
  },
  mapTitleBlock: {
    gap: 6,
  },
  mapFrame: {
    height: 280,
    backgroundColor: "#e7f0df",
  },
  map: {
    flex: 1,
  },
  mapButton: {
    position: "absolute",
    right: 12,
    bottom: 12,
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 14,
    backgroundColor: "#ffffff",
    boxShadow: "3px 3px 0 #171717",
  },
  mapButtonText: {
    color: "#171717",
    fontSize: 13,
    fontWeight: "900",
  },
  notice: {
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 14,
    backgroundColor: "#fff8f6",
    boxShadow: "4px 4px 0 #171717",
  },
  noticeText: {
    color: "#ff4a18",
    fontSize: 14,
    fontWeight: "900",
    lineHeight: 20,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  primaryButton: {
    flex: 1,
    minHeight: 64,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 10,
    backgroundColor: "#ff4a18",
    boxShadow: "0 7px 0 #2463ff",
  },
  primaryButtonDanger: {
    backgroundColor: "#13512a",
    boxShadow: "0 7px 0 #171717",
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  secondaryButton: {
    flex: 1,
    minHeight: 64,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 10,
    backgroundColor: "#2463ff",
    boxShadow: "0 7px 0 #171717",
  },
  secondaryButtonText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  summaryCard: {
    gap: 8,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 16,
    backgroundColor: "#ffffff",
    boxShadow: "4px 4px 0 #171717",
  },
  summaryTitle: {
    color: "#171717",
    fontSize: 18,
    fontWeight: "900",
  },
  summaryLine: {
    color: "#4f4633",
    fontSize: 15,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  footerLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
  },
  footerLink: {
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#ffd34f",
    boxShadow: "2px 2px 0 #171717",
  },
  footerLinkText: {
    color: "#171717",
    fontSize: 13,
    fontWeight: "900",
  },
});
