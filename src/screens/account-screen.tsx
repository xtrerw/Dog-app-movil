import { Link } from "expo-router";
import {
  ChevronRight,
  CircleHelp,
  FileText,
  KeyRound,
  LogOut,
  ShieldCheck,
  UserRound,
} from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/src/context/auth-context";
import { fonts } from "@/src/theme/fonts";

export function AccountScreen() {
  const { user, loadingUser, signOut } = useAuth();
  const isLoggedIn = Boolean(user);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerCard}>
        <View style={styles.avatar}>
          <UserRound size={34} color="#ffffff" strokeWidth={3} />
        </View>

        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>Mi Cuenta</Text>
          <Text style={styles.title}>
            {isLoggedIn ? "Bienvenido" : "Accede a tu cuenta"}
          </Text>
          <Text style={styles.description}>
            {isLoggedIn
              ? user?.email ?? "¡Listo para pasear!"
              : "Inicia sesión para ver tu actividad y personalizar la experiencia con tu perro"}
          </Text>
        </View>

        {!isLoggedIn ? (
          <Link href="/login" asChild>
            <Pressable style={styles.primaryButton}>
              <KeyRound size={20} color="#ffffff" strokeWidth={3} />
              <Text style={styles.primaryButtonText}>
                {loadingUser ? "Comprobando..." : "Iniciar Sesión"}
              </Text>
            </Pressable>
          </Link>
        ) : (
          <Pressable style={styles.signOutButton} onPress={signOut}>
            <LogOut size={20} color="#171717" strokeWidth={3} />
            <Text style={styles.signOutButtonText}>Cerrar sesion</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Informacion y soporte</Text>
      </View>

      <View style={styles.linkList}>
        <Link href="/privacy" asChild>
          <Pressable style={styles.linkItem}>
            <View style={[styles.linkIcon, styles.linkIconBlue]}>
              <ShieldCheck size={22} color="#ffffff" strokeWidth={3} />
            </View>
            <View style={styles.linkTextBlock}>
              <Text style={styles.linkTitle}>Politica de privacidad</Text>
              <Text style={styles.linkDescription}>
                Datos, ubicacion y control de permisos.
              </Text>
            </View>
            <ChevronRight size={22} color="#171717" strokeWidth={3} />
          </Pressable>
        </Link>

        <Link href="/terms" asChild>
          <Pressable style={styles.linkItem}>
            <View style={[styles.linkIcon, styles.linkIconOrange]}>
              <FileText size={22} color="#ffffff" strokeWidth={3} />
            </View>
            <View style={styles.linkTextBlock}>
              <Text style={styles.linkTitle}>Condiciones de uso</Text>
              <Text style={styles.linkDescription}>
                Reglas de uso responsable de PePi Dogo.
              </Text>
            </View>
            <ChevronRight size={22} color="#171717" strokeWidth={3} />
          </Pressable>
        </Link>

        <Link href="/help" asChild>
          <Pressable style={styles.linkItem}>
            <View style={[styles.linkIcon, styles.linkIconGreen]}>
              <CircleHelp size={22} color="#ffffff" strokeWidth={3} />
            </View>
            <View style={styles.linkTextBlock}>
              <Text style={styles.linkTitle}>Centro de ayuda</Text>
              <Text style={styles.linkDescription}>
                Mapa, GPS y primeros pasos para correr.
              </Text>
            </View>
            <ChevronRight size={22} color="#171717" strokeWidth={3} />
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
    paddingBottom: 34,
    backgroundColor: "#ffc107",
  },
  headerCard: {
    gap: 18,
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 18,
    backgroundColor: "#ffffff",
    boxShadow: "7px 7px 0 #2463ff",
  },
  avatar: {
    width: 70,
    height: 70,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#ff4a18",
    boxShadow: "4px 4px 0 #171717",
  },
  headerCopy: {
    gap: 8,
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
    fontSize: 34,
    letterSpacing: 0,
    lineHeight: 36,
  },
  description: {
    color: "#4f4633",
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 21,
  },
  primaryButton: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 18,
    backgroundColor: "#ff4a18",
    boxShadow: "0 7px 0 #2463ff",
  },
  primaryButtonText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  signOutButton: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 18,
    backgroundColor: "#ffd34f",
    boxShadow: "0 7px 0 #171717",
  },
  signOutButtonText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  sectionHeader: {
    borderBottomWidth: 4,
    borderBottomColor: "#171717",
    paddingBottom: 10,
    boxShadow: "0 5px 0 #2463ff",
  },
  sectionTitle: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 22,
  },
  linkList: {
    gap: 12,
  },
  linkItem: {
    minHeight: 92,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 14,
    backgroundColor: "#fff8f6",
    boxShadow: "5px 5px 0 #171717",
  },
  linkIcon: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
  },
  linkIconBlue: {
    backgroundColor: "#2463ff",
  },
  linkIconOrange: {
    backgroundColor: "#ff4a18",
  },
  linkIconGreen: {
    backgroundColor: "#13512a",
  },
  linkTextBlock: {
    flex: 1,
    gap: 4,
  },
  linkTitle: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 20,
  },
  linkDescription: {
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 13,
    lineHeight: 18,
  },
});
