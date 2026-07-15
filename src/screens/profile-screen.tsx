import { Image } from "expo-image";
import { Link } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { fonts } from "@/src/theme/fonts";

const dogImage = require("@/assets/images/bg-home.webp");

const metrics = [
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
];

export function ProfileScreen() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.identityCard}>
        <View style={styles.imageFrame}>
          <Image source={dogImage} style={styles.image} contentFit="contain" />
          <View style={styles.imageLabel}>
            <Text style={styles.imageLabelText}>COCO</Text>
          </View>
          <View style={styles.runBadge}>
            <Text style={styles.runBadgeText}>RUN</Text>
          </View>
        </View>

        <View style={styles.profileText}>
          <Text style={styles.eyebrow}>Perfil destacado</Text>
          <Text style={styles.name}>Coco</Text>
          <Text style={styles.description}>Aventurera activa - 3 anos</Text>
        </View>
      </View>

      <View style={styles.goalCard}>
        <View style={styles.goalHeader}>
          <Text style={styles.goalTitle}>Objetivo mensual</Text>
          <Text style={styles.goalPercent}>85%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={styles.progressFill} />
        </View>
        <Text style={styles.goalCopy}>
          Coco ya tiene casi completo el objetivo de actividad.
        </Text>
      </View>

      <View style={styles.metricGrid}>
        {metrics.map((metric) => (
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
        <Text style={styles.routeTitle}>Parque del Oeste</Text>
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
    width: "85%",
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
