import { Link, router } from "expo-router";
import {
  ChevronRight,
  CircleHelp,
  FileText,
  LogOut,
  ShieldCheck,
} from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/src/context/auth-context";
import { fonts } from "@/src/theme/fonts";

const privacyTitle = "Pol\u00edtica de privacidad";
const privacyCopy = "Datos, ubicaci\u00f3n y control de permisos.";
const helpTitle = "Centro de ayuda";
const helpCopy = "Mapa, GPS y primeros pasos para correr.";
const signOutTitle = "Cerrar sesi\u00f3n";
const signOutCopy = "Salir de esta cuenta.";

export function AccountSettingsScreen() {
  const { user, signOut } = useAuth();
  const isLoggedIn = Boolean(user);

  const handleSignOut = async () => {
    await signOut();
    router.replace("/account");
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerBlock}>
        <Text style={styles.eyebrow}>Mi Cuenta</Text>
        <Text style={styles.title}>Ajustes</Text>
        <Text style={styles.description}>
          Ayuda, privacidad y acciones de la cuenta.
        </Text>
      </View>

      <View style={styles.settingsList}>
        <Link href="/help" asChild>
          <Pressable style={styles.settingItem}>
            <View style={[styles.settingIcon, styles.settingIconGreen]}>
              <CircleHelp size={22} color="#ffffff" strokeWidth={3} />
            </View>
            <View style={styles.settingTextBlock}>
              <Text style={styles.settingTitle}>{helpTitle}</Text>
              <Text style={styles.settingDescription}>{helpCopy}</Text>
            </View>
            <ChevronRight size={22} color="#171717" strokeWidth={3} />
          </Pressable>
        </Link>

        <Link href="/privacy" asChild>
          <Pressable style={styles.settingItem}>
            <View style={[styles.settingIcon, styles.settingIconBlue]}>
              <ShieldCheck size={22} color="#ffffff" strokeWidth={3} />
            </View>
            <View style={styles.settingTextBlock}>
              <Text style={styles.settingTitle}>{privacyTitle}</Text>
              <Text style={styles.settingDescription}>{privacyCopy}</Text>
            </View>
            <ChevronRight size={22} color="#171717" strokeWidth={3} />
          </Pressable>
        </Link>

        <Link href="/terms" asChild>
          <Pressable style={styles.settingItem}>
            <View style={[styles.settingIcon, styles.settingIconOrange]}>
              <FileText size={22} color="#ffffff" strokeWidth={3} />
            </View>
            <View style={styles.settingTextBlock}>
              <Text style={styles.settingTitle}>Condiciones de uso</Text>
              <Text style={styles.settingDescription}>
                Reglas de uso responsable de PePi Dogo.
              </Text>
            </View>
            <ChevronRight size={22} color="#171717" strokeWidth={3} />
          </Pressable>
        </Link>

        {isLoggedIn ? (
          <Pressable
            accessibilityRole="button"
            style={[styles.settingItem, styles.signOutItem]}
            onPress={handleSignOut}
          >
            <View style={[styles.settingIcon, styles.settingIconSignOut]}>
              <LogOut size={21} color="#ffffff" strokeWidth={3} />
            </View>
            <View style={styles.settingTextBlock}>
              <Text style={styles.settingTitle}>{signOutTitle}</Text>
              <Text style={styles.settingDescription}>{signOutCopy}</Text>
            </View>
            <ChevronRight size={22} color="#171717" strokeWidth={3} />
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    gap: 22,
    padding: 18,
    paddingBottom: 36,
    backgroundColor: "#ffffff",
  },
  headerBlock: {
    gap: 7,
    paddingTop: 8,
  },
  eyebrow: {
    color: "#2463ff",
    fontFamily: fonts.bold,
    fontSize: 13,
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  title: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 36,
    lineHeight: 39,
  },
  description: {
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 21,
  },
  settingsList: {
    gap: 12,
  },
  settingItem: {
    minHeight: 90,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 2,
    borderColor: "#ece6dd",
    borderRadius: 8,
    padding: 14,
    backgroundColor: "#fffdf9",
    boxShadow: "0 6px 14px rgba(23, 23, 23, 0.07)",
  },
  signOutItem: {
    backgroundColor: "#fffdf9",
  },
  settingIcon: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
  },
  settingIconGreen: {
    backgroundColor: "#13512a",
  },
  settingIconBlue: {
    backgroundColor: "#2463ff",
  },
  settingIconOrange: {
    backgroundColor: "#ff4a18",
  },
  settingIconSignOut: {
    backgroundColor: "#ad2c00",
  },
  settingTextBlock: {
    flex: 1,
    gap: 4,
  },
  settingTitle: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 20,
  },
  settingDescription: {
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 13,
    lineHeight: 18,
  },
});
