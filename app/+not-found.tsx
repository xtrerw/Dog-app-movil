import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useI18n } from "@/src/i18n";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

export default function NotFoundRoute() {
  const { t } = useI18n();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>{t("notFound.eyebrow")}</Text>
        <Text style={styles.title}>{t("notFound.title")}</Text>
        <Text style={styles.copy}>{t("notFound.copy")}</Text>
        <Link href="/" asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>{t("common.backHome")}</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: kawaii.background,
  },
  card: {
    gap: 14,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 24,
    padding: 22,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  eyebrow: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  title: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 28,
  },
  copy: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 23,
  },
  button: {
    alignItems: "center",
    borderRadius: 18,
    paddingVertical: 14,
    backgroundColor: kawaii.primary,
    boxShadow: kawaii.softShadow,
  },
  buttonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
});
