import { useEffect, useRef, useState } from "react";
import { router } from "expo-router";
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  Bone,
  CircleCheckBig,
  CircleHelp,
  FileText,
  FlagTriangleRight,
  Mail,
  PawPrint,
  ShieldCheck,
  UserRound,
} from "lucide-react-native";

import { useAuth } from "@/src/context/auth-context";
import { useI18n } from "@/src/i18n";
import { requestGoogleAuthData } from "@/src/lib/google-auth";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

const ICON_GOOGLE = require("@/assets/images/icons-google.webp");

export function AccountKawaiiScreen() {
  const { user, loadingUser, signIn } = useAuth();
  const { t } = useI18n();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [showReadyHint, setShowReadyHint] = useState(false);
  const previousLoggedInRef = useRef(false);
  const readyHintOpacity = useRef(new Animated.Value(0)).current;
  const readyHintScale = useRef(new Animated.Value(0.92)).current;
  const isLoggedIn = Boolean(user);
  const quickActions = [
    {
      label: t("common.help"),
      route: "/help",
      Icon: CircleHelp,
      backgroundColor: kawaii.cardAccent,
    },
    {
      label: t("tabs.myDog"),
      route: "/profile",
      Icon: PawPrint,
      backgroundColor: kawaii.mint,
    },
    {
      label: t("common.privacy"),
      route: "/privacy",
      Icon: ShieldCheck,
      backgroundColor: kawaii.blue,
    },
    {
      label: t("common.terms"),
      route: "/terms",
      Icon: FileText,
      backgroundColor: kawaii.pink,
    },
  ] as const;

  useEffect(() => {
    if (loadingUser) {
      return undefined;
    }

    const didJustLogIn = isLoggedIn && !previousLoggedInRef.current;
    previousLoggedInRef.current = isLoggedIn;

    if (!didJustLogIn) {
      if (!isLoggedIn) {
        setShowReadyHint(false);
      }
      return undefined;
    }

    setShowReadyHint(true);
    readyHintOpacity.setValue(0);
    readyHintScale.setValue(0.92);

    const animation = Animated.sequence([
      Animated.parallel([
        Animated.timing(readyHintOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(readyHintScale, {
          toValue: 1,
          damping: 12,
          stiffness: 180,
          mass: 0.7,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(2400),
      Animated.timing(readyHintOpacity, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }),
    ]);

    animation.start(({ finished }) => {
      if (finished) {
        setShowReadyHint(false);
      }
    });

    return () => animation.stop();
  }, [isLoggedIn, loadingUser, readyHintOpacity, readyHintScale]);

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
    } catch (error) {
       alert("ERROR: " + error);
       console.log("ERROR de Google Auth: " + error);
      setMessage(t("account.googleError"));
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

      <View style={styles.hero}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
              {isLoggedIn && user?.avatar? (
                <Image
                  source={{ uri: user.avatar }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <UserRound size={34} color={kawaii.primaryDark} strokeWidth={2.8} />
              )}
          </View>

          <View style={styles.profileCopy}>
            <Text style={styles.eyebrow}>{t("account.eyebrow")}</Text>
            <Text style={styles.title}>
              {isLoggedIn
                ? t("account.welcome", { name: user?.name ?? "" })
                : t("account.access")}
            </Text>
            <Text style={styles.description} numberOfLines={2}>
              {isLoggedIn
                ? user?.email ?? t("account.signedInCopy")
                : t("account.signedOutCopy")}
            </Text>
          </View>
        </View>

        <View style={styles.doodleScene}>
          <View style={[styles.doodleBubble, styles.doodleBubbleLeft]}>
            <PawPrint size={34} color={kawaii.primaryDark} strokeWidth={2.5} />
          </View>
          <View style={styles.sceneBadge}>
            <FlagTriangleRight
              size={34}
              color={kawaii.primaryDark}
              strokeWidth={2.5}
            />
          </View>
          <View style={[styles.doodleBubble, styles.doodleBubbleRight]}>
            <Bone size={34} color={kawaii.orange} strokeWidth={2.5} />
          </View>
        </View>
      </View>

      <View style={styles.clubCard}>
        <View style={styles.clubCopy}>
          <Text style={styles.clubTitle}>{t("account.clubTitle")}</Text>
          <Text style={styles.clubText}>
            {t("account.clubText")}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          style={styles.clubButton}
          onPress={() => router.push("/help")}
        >
          <Text style={styles.clubButtonText}>{t("account.viewGuide")}</Text>
        </Pressable>
      </View>

      <View style={styles.quickGrid}>
        {quickActions.map(({ label, route, Icon, backgroundColor }) => (
          <Pressable
            accessibilityRole="button"
            key={label}
            style={styles.quickItem}
            onPress={() => router.push(route)}
          >
            <View style={[styles.quickIcon, { backgroundColor }]}>
              <Icon size={23} color={kawaii.text} strokeWidth={2.6} />
            </View>
            <Text style={styles.quickLabel}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {!isLoggedIn ? (
        <View style={styles.authActions}>
          <Pressable
            disabled={loadingUser}
            style={[styles.primaryButton, loadingUser && styles.disabledButton]}
            onPress={handleEmailPress}
          >
            <Mail size={20} color={kawaii.text} strokeWidth={2.8} />
            <Text style={styles.primaryButtonText}>
              {loadingUser ? t("common.checking") : t("account.emailLogin")}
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
              {googleLoading ? t("account.connecting") : t("account.googleLogin")}
            </Text>
          </Pressable>

          {message ? (
            <Text selectable style={styles.message}>
              {message}
            </Text>
          ) : null}
        </View>
      ) : showReadyHint ? (
        <Animated.View
          style={[
            styles.signedInHint,
            {
              opacity: readyHintOpacity,
              transform: [{ scale: readyHintScale }],
            },
          ]}
        >
          <CircleCheckBig size={18} color={kawaii.green} strokeWidth={2.8} />
          <Text selectable style={styles.signedInHintText}>
            {t("account.readyCopy")}
          </Text>
        </Animated.View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: kawaii.background,
  },
  container: {
    flexGrow: 1,
    gap: 16,
    padding: 16,
    paddingBottom: 34,
    backgroundColor: kawaii.background,
  },
  hero: {
    overflow: "hidden",
    gap: 18,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 26,
    padding: 16,
    backgroundColor: kawaii.header,
    boxShadow: kawaii.liftShadow,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: kawaii.borderStrong,
    borderRadius: 999,
    backgroundColor: kawaii.surface,
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  profileCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  eyebrow: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 13,
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  title: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 31,
  },
  description: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 13,
    lineHeight: 18,
  },
  doodleScene: {
    width: "100%",
    height: 154,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderRadius: 22,
    paddingHorizontal: 18,
    backgroundColor: kawaii.cardAccent,
  },
  doodleBubble: {
    width: 70,
    height: 70,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: kawaii.surface,
  },
  doodleBubbleLeft: {
    transform: [{ rotate: "-8deg" }],
  },
  doodleBubbleRight: {
    transform: [{ rotate: "8deg" }],
  },
  sceneBadge: {
    width: 70,
    height: 70,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  clubCard: {
    minHeight: 112,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 22,
    padding: 14,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  clubCopy: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  clubTitle: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 21,
    lineHeight: 24,
  },
  clubText: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 13,
    lineHeight: 18,
  },
  clubButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    paddingHorizontal: 13,
    backgroundColor: kawaii.primary,
  },
  clubButtonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 18,
    paddingVertical: 6,
  },
  quickItem: {
    width: "25%",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 4,
  },
  quickIcon: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 18,
    boxShadow: "0 5px 12px rgba(139, 104, 38, 0.12)",
  },
  quickLabel: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 15,
    textAlign: "center",
  },
  authActions: {
    gap: 12,
  },
  primaryButton: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    borderRadius: 17,
    paddingHorizontal: 18,
    backgroundColor: kawaii.primary,
    boxShadow: kawaii.softShadow,
  },
  primaryButtonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  googleButton: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 17,
    paddingHorizontal: 18,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  googleIcon: {
    width: 22,
    height: 22,
  },
  googleButtonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  disabledButton: {
    opacity: 0.68,
  },
  message: {
    color: kawaii.danger,
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 18,
  },
  signedInHint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  signedInHintText: {
    color: kawaii.green,
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
  },
});
