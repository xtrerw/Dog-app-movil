import { Image } from "expo-image";
import { Link } from "expo-router";
import {
  Activity,
  ChevronRight,
  LogIn,
  Plus,
} from "lucide-react-native";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { useAuth } from "@/src/context/auth-context";
import { useDogs } from "@/src/context/dog-context";
import { fonts } from "@/src/theme/fonts";

const addCompanionLabel = "A\u00f1adir nuevo compa\u00f1ero";
const checkingTitle = "Comprobando sesi\u00f3n";
const checkingText = "Espera un momento antes de gestionar tus compa\u00f1eros.";
const loginRequiredTitle = "Inicia sesi\u00f3n primero";
const loginRequiredText = "Necesitas iniciar sesi\u00f3n para ver y a\u00f1adir compa\u00f1eros.";
const loginButtonLabel = "Iniciar sesi\u00f3n";
const listSubtitle = "Tus compa\u00f1eros activos";
const listRoutePath = "M2 16 C55 2 92 2 143 16 C195 30 231 30 283 16";
const listWavePath =
  "M0 76 L0 40 C43 54 82 52 117 31 C141 16 165 8 195 8 C225 8 249 16 273 31 C308 52 347 54 390 40 L390 76 Z";
const listWaveStrokePath =
  "M0 40 C43 54 82 52 117 31 C141 16 165 8 195 8 C225 8 249 16 273 31 C308 52 347 54 390 40";

export function DogListScreen() {
  const { width } = useWindowDimensions();
  const { dogs } = useDogs();
  const { user, loadingUser } = useAuth();
  const isLoggedIn = Boolean(user);
  const waveWidth = Math.max(width + 18, 390);

  if (loadingUser || !isLoggedIn) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.authContainer}
      >
        <View style={styles.authCenter}>
          <View style={styles.authIconBox}>
            <LogIn size={34} color="#ff4a18" strokeWidth={3} />
          </View>
          <Text style={styles.authTitle}>
            {loadingUser ? checkingTitle : loginRequiredTitle}
          </Text>
          <Text style={styles.authText}>
            {loadingUser ? checkingText : loginRequiredText}
          </Text>
          {!loadingUser ? (
            <Link href="/login" asChild>
              <Pressable style={styles.authButton}>
                <LogIn size={18} color="#ffffff" strokeWidth={3} />
                <Text style={styles.authButtonText}>{loginButtonLabel}</Text>
              </Pressable>
            </Link>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.topArea}>
        <Link href="/dogs/register" asChild>
          <Pressable accessibilityRole="button" style={styles.addButton}>

            <View style={styles.addIcon}>
              <Plus size={28} color="#ffffff" strokeWidth={3} />
            </View>
            <Text style={styles.addButtonText}>{addCompanionLabel}</Text>
            <View style={styles.addArrow}>
              <ChevronRight size={22} color="#171717" strokeWidth={3} />
            </View>
          </Pressable>
        </Link>
      </View>

      <View style={styles.listSurface}>
        <Svg
          pointerEvents="none"
          width={waveWidth}
          height={76}
          viewBox="0 0 390 76"
          preserveAspectRatio="none"
          style={styles.waveSvg}
        >
          <Path d={listWavePath} fill="#ffffff" />
          <Path
            d={listWaveStrokePath}
            fill="none"
            stroke="#171717"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={4}
          />
        </Svg>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionCopy}>
            <View style={styles.titleRow}>
              <Text style={styles.sectionTitle}>Lista de perros</Text>
              <View style={styles.sectionCountPill}>
                <Text style={styles.sectionCount}>{dogs.length}</Text>
              </View>
            </View>
            <Text style={styles.sectionSubtitle}>{listSubtitle}</Text>
          </View>
        </View>

        <Svg
          pointerEvents="none"
          width="100%"
          height={28}
          viewBox="0 0 285 28"
          preserveAspectRatio="none"
          style={styles.listRouteSvg}
        >
          <Path
            d={listRoutePath}
            fill="none"
            stroke="#2463ff"
            strokeLinecap="round"
            strokeWidth={4}
          />
          <Circle cx={18} cy={13} fill="#ff4a18" r={5} />
          <Circle cx={267} cy={13} fill="#ffd34f" r={5} />
        </Svg>

        <View style={styles.dogList}>
          {dogs.map((dog) => (
            <Link
              asChild
              href={{ pathname: "/dogs/[id]", params: { id: dog.id } }}
              key={dog.id}
            >
              <Pressable style={styles.dogCard}>
                <View style={styles.imageFrame}>
                  <Image
                    source={dog.image}
                    style={styles.dogImage}
                    contentFit="cover"
                  />
                </View>

                <View style={styles.dogInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.dogName}>{dog.name}</Text>
                    <View style={styles.goalPill}>
                      <Activity size={13} color="#13512a" strokeWidth={3} />
                      <Text style={styles.goalPillText}>
                        {dog.monthlyGoalPercent}%
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.dogMeta}>
                    {dog.breed} - {dog.dogType} - {dog.age}
                  </Text>
                  <Text style={styles.dogStatus}>{dog.status}</Text>
                </View>

                <View style={styles.chevronBox}>
                  <ChevronRight size={22} color="#171717" strokeWidth={3} />
                </View>
              </Pressable>
            </Link>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  authContainer: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    padding: 24,
    paddingBottom: 34,
    backgroundColor: "#ffc107",
  },
  authCenter: {
    width: "100%",
    alignItems: "center",
    gap: 14,
  },
  authIconBox: {
    width: 92,
    height: 92,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 18,
    backgroundColor: "#ffffff",
    boxShadow: "6px 6px 0 #2463ff",
  },
  authTitle: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 26,
    textAlign: "center",
  },
  authText: {
    maxWidth: 280,
    color: "#4f4633",
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  authButton: {
    minHeight: 48,
    minWidth: 158,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 18,
    backgroundColor: "#ff4a18",
    boxShadow: "0 6px 0 #2463ff",
  },
  authButtonText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  container: {
    flexGrow: 1,
    backgroundColor: "#ffffff",
  },
  topArea: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 70,
    backgroundColor: "#ffc107",
  },
  addButton: {
    position: "relative",
    minHeight: 112,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 24,
    padding: 16,
    paddingRight: 12,
    backgroundColor: "#fffdf8",
    boxShadow: "7px 7px 0 #2463ff",
  },

  addIcon: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#2463ff",
    boxShadow: "4px 4px 0 #171717",
  },
  addButtonText: {
    flex: 1,
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 28,
  },
  addArrow: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#ffd34f",
  },
  listSurface: {
    position: "relative",
    flexGrow: 1,
    gap: 14,
    paddingHorizontal: 18,
    paddingTop: 42,
    paddingBottom: 38,
    backgroundColor: "#ffffff",
  },
  waveSvg: {
    position: "absolute",
    top: -66,
    left: -9,
  },
  sectionHeader: {
    minHeight: 56,
    justifyContent: "center",
  },
  sectionCopy: {
    gap: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    flex: 1,
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 31,
  },
  sectionSubtitle: {
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 18,
  },
  sectionCountPill: {
    minWidth: 48,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 13,
    backgroundColor: "#fff3bf",
  },
  sectionCount: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 18,
    fontVariant: ["tabular-nums"],
  },
  listRouteSvg: {
    marginBottom: 2,
  },
  dogList: {
    gap: 14,
  },
  dogCard: {
    minHeight: 106,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 16,
    padding: 11,
    backgroundColor: "#fffaf4",
    boxShadow: "4px 5px 0 rgba(23, 23, 23, 0.14)",
  },
  imageFrame: {
    width: 72,
    height: 72,
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 16,
    padding: 3,
    backgroundColor: "#ffffff",
  },
  dogImage: {
    width: "100%",
    height: "100%",
    borderRadius: 11,
    backgroundColor: "#fff8f6",
  },
  dogInfo: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  dogName: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 25,
  },
  goalPill: {
    minHeight: 27,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: "#b6dec9",
    borderRadius: 999,
    paddingHorizontal: 9,
    backgroundColor: "#dcf4e7",
  },
  goalPillText: {
    color: "#13512a",
    fontFamily: fonts.bold,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  dogMeta: {
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  dogStatus: {
    color: "#2463ff",
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  chevronBox: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#ffd34f",
  },
});
