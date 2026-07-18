import { useState } from "react";
import { router } from "expo-router";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Mail, UserRound } from "lucide-react-native";

import { useAuth } from "@/src/context/auth-context";
import { requestGoogleAuthData } from "@/src/lib/google-auth";
import { fonts } from "@/src/theme/fonts";

const readyCopy = "\u00a1Listo para pasear!";
const signedOutCopy =
  "Inicia sesi\u00f3n para ver tu actividad y personalizar la experiencia con tu perro";
const emailLoginLabel = "Continuar con email";
const googleLoginLabel = "Continuar con Google";
const ICON_GOOGLE = require("../../assets/images/icons-google.webp");

export function AccountScreen() {
  const { user, loadingUser, signIn } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState("");
  const isLoggedIn = Boolean(user);

  const handleEmailPress = () => {
    router.push("/login");
  };

  const handleGooglePress = async () => {
    setGoogleLoading(true);
    setMessage("");

    try {
      const authData = await requestGoogleAuthData();

      if (!authData) {
        return;
      }

      await signIn(authData);
    } catch {
      setMessage("No hemos podido entrar con Google.");
    } finally {
      setGoogleLoading(false);
    }
  };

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
            {isLoggedIn ? user?.email ?? readyCopy : signedOutCopy}
          </Text>
        </View>

        {!isLoggedIn ? (
          <View style={styles.authActions}>
            <Pressable
              disabled={loadingUser}
              style={[styles.primaryButton, loadingUser && styles.disabledButton]}
              onPress={handleEmailPress}
            >
              <Mail size={21} color="#ffffff" strokeWidth={3} />
              <Text style={styles.primaryButtonText}>
                {loadingUser ? "Comprobando..." : emailLoginLabel}
              </Text>
            </Pressable>

            <Pressable
              disabled={loadingUser || googleLoading}
              style={[
                styles.googleButton,
                (loadingUser || googleLoading) && styles.disabledButton,
              ]}
              onPress={handleGooglePress}
            >
              <Image source={ICON_GOOGLE} style={styles.googleIcon} />
              <Text style={styles.googleButtonText}>
                {googleLoading ? "Conectando..." : googleLoginLabel}
              </Text>
            </Pressable>

            {message ? (
              <Text selectable style={styles.message}>
                {message}
              </Text>
            ) : null}
          </View>
        ) : null}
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
  authActions: {
    gap: 14,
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
  googleButton: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 18,
    backgroundColor: "#ffffff",
    boxShadow: "4px 4px 0 #171717",
  },
  googleIcon: {
    width: 22,
    height: 22,
  },
  googleButtonText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  disabledButton: {
    opacity: 0.72,
  },
  message: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 18,
  },
});
