import { useState } from "react";
import { router } from "expo-router";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Bone, Mail, UserRound } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";

import { useAuth } from "@/src/context/auth-context";
import { requestGoogleAuthData } from "@/src/lib/google-auth";
import { fonts } from "@/src/theme/fonts";

const readyCopy = "\u00a1Listo para pasear!";
const signedOutCopy =
  "Inicia sesi\u00f3n para ver tu actividad y personalizar la experiencia con tu perro";
const signedInCopy = "Tu cuenta ya est\u00e1 lista para salir a correr.";
const emailLoginLabel = "Continuar con email";
const googleLoginLabel = "Continuar con Google";
const sheetWavePath =
  "M0 76 L0 40 C43 54 82 52 117 31 C141 16 165 8 195 8 C225 8 249 16 273 31 C308 52 347 54 390 40 L390 76 Z";
const sheetWaveStrokePath =
  "M0 40 C43 54 82 52 117 31 C141 16 165 8 195 8 C225 8 249 16 273 31 C308 52 347 54 390 40";
const ICON_GOOGLE = require("../../assets/images/icons-google.webp");

export function AccountScreen() {
  const { width } = useWindowDimensions();
  const { user, loadingUser, signIn } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState("");
  const isLoggedIn = Boolean(user);
  const waveWidth = Math.max(width + 18, 390);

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
      style={styles.screen}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.avatarSection}>
        <View style={styles.avatarShadow}>
          <View style={styles.avatar}>
            <UserRound size={44} color="#ffffff" strokeWidth={3} />
          </View>
        </View>
      </View>

      <View style={styles.sheet}>
        <Svg
          pointerEvents="none"
          width={waveWidth}
          height={76}
          viewBox="0 0 390 76"
          preserveAspectRatio="none"
          style={styles.waveSvg}
        >
          <Path d={sheetWavePath} fill="#ffffff" />
          <Path
            d={sheetWaveStrokePath}
            fill="none"
            stroke="#171717"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={4}
          />
        </Svg>

        <View style={styles.sheetContent}>
          <View style={styles.copyBlock}>
            <View style={styles.copyTopRow}>
              <Text style={styles.eyebrow}>Mi Cuenta</Text>
              <Pressable
                accessibilityLabel="Centro de ayuda"
                accessibilityRole="button"
                hitSlop={8}
                style={styles.helpButton}
                onPress={() => router.push("/help")}
              >
                <View style={styles.helpIconBadge}>
                  <Bone size={18} color="#171717" strokeWidth={3} />
                </View>
                <Text style={styles.helpButtonText}>Ayuda</Text>
              </Pressable>
            </View>
            <Text style={styles.title}>
              {isLoggedIn ? "Bienvenido" : "Accede a tu cuenta"}
            </Text>
            <Text style={styles.description}>
              {isLoggedIn ? user?.email ?? signedInCopy : signedOutCopy}
            </Text>
          </View>

          {!isLoggedIn ? (
            <View style={styles.authActions}>
              <Pressable
                disabled={loadingUser}
                style={[
                  styles.primaryButton,
                  loadingUser && styles.disabledButton,
                ]}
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
          ) : (
            <Text selectable style={styles.signedInHint}>
              {readyCopy}
            </Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#ffc107",
  },
  container: {
    flexGrow: 1,
    backgroundColor: "#ffc107",
  },
  avatarSection: {
    flexGrow: 1,
    minHeight: 292,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 64,
    backgroundColor: "#ffc107",
  },
  avatarShadow: {
    width: 88,
    height: 88,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "#171717",
    transform: [{ translateX: 4 }, { translateY: 5 }],
  },
  avatar: {
    width: 82,
    height: 82,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#ff4a18",
    transform: [{ translateX: -4 }, { translateY: -5 }],
  },
  sheet: {
    position: "relative",
    minHeight: 398,
    paddingHorizontal: 22,
    paddingTop: 42,
    paddingBottom: 46,
    backgroundColor: "#ffffff",
  },
  waveSvg: {
    position: "absolute",
    top: -66,
    left: -9,
  },

  sheetContent: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    gap: 24,
  },
  copyBlock: {
    gap: 9,
  },
  copyTopRow: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  helpButton: {
    minWidth: 98,
    height: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingLeft: 6,
    paddingRight: 13,
    backgroundColor: "#2463ff",
    boxShadow: "3px 3px 0 #ffd34f",
    transform: [{ rotate: "-4deg" }],
  },
  helpIconBadge: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#ffd34f",
  },
  helpButtonText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 16,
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
    fontSize: 35,
    letterSpacing: 0,
    lineHeight: 38,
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
  signedInHint: {
    color: "#13512a",
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 22,
  },
});
