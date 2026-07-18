import { Image } from "expo-image";
import { Link } from "expo-router";
import { Activity, ChevronRight, LogIn, Plus } from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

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

export function DogListScreen() {
  const { dogs } = useDogs();
  const { user, loadingUser } = useAuth();
  const isLoggedIn = Boolean(user);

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
              <Plus size={26} color="#ffffff" strokeWidth={3} />
            </View>
            <Text style={styles.addButtonText}>{addCompanionLabel}</Text>
          </Pressable>
        </Link>
      </View>

      <View style={styles.listSurface}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionCopy}>
            <Text style={styles.sectionTitle}>Lista de perros</Text>
            <Text style={styles.sectionSubtitle}>{listSubtitle}</Text>
          </View>
          <View style={styles.sectionCountPill}>
            <Text style={styles.sectionCount}>{dogs.length}</Text>
          </View>
        </View>

        <View style={styles.dogList}>
          {dogs.map((dog) => (
            <Link
              asChild
              href={{ pathname: "/dogs/[id]", params: { id: dog.id } }}
              key={dog.id}
            >
              <Pressable style={styles.dogCard}>
                <Image source={dog.image} style={styles.dogImage} contentFit="cover" />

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
    backgroundColor: "#f4f4f2",
  },
  topArea: {
    gap: 18,
    padding: 16,
    paddingBottom: 22,
    backgroundColor: "#ffc107",
  },
  addButton: {
    minHeight: 146,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 28,
    padding: 18,
    backgroundColor: "#ffffff",
    boxShadow: "7px 7px 0 #2463ff",
  },
  addIcon: {
    width: 76,
    height: 76,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#2463ff",
    boxShadow: "4px 4px 0 #171717",
  },
  addButtonText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 25,
    lineHeight: 29,
    textAlign: "center",
  },
  listSurface: {
    flexGrow: 1,
    gap: 18,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 36,
    backgroundColor: "#ffffff",
  },
  sectionHeader: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  sectionTitle: {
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
    minWidth: 50,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    paddingHorizontal: 14,
    backgroundColor: "#fff3bf",
  },
  sectionCount: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 18,
    fontVariant: ["tabular-nums"],
  },
  dogList: {
    gap: 14,
  },
  dogCard: {
    minHeight: 118,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#ece6dd",
    borderRadius: 18,
    padding: 12,
    backgroundColor: "#ffffff",
    boxShadow: "0 8px 18px rgba(23, 23, 23, 0.08)",
  },
  dogImage: {
    width: 76,
    height: 76,
    borderWidth: 1,
    borderColor: "#ece6dd",
    borderRadius: 16,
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
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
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
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "#f7f4ef",
  },
});
