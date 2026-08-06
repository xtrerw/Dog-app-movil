import { Link, router } from "expo-router";
import {
  CircleHelp,
  FileText,
  Languages,
  LogOut,
  ShieldCheck,
  Trash2,
} from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAuth } from "@/src/context/auth-context";
import { useI18n, type LanguagePreference } from "@/src/i18n";
import { languageOptions } from "@/src/i18n/translations";
import { api } from "@/src/lib/api";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

export function AccountSettingsScreen() {
  const { user, signOut } = useAuth();
  const {
    getLanguageName,
    getPreferenceName,
    preference,
    setLanguagePreference,
    systemLanguage,
    t,
  } = useI18n();
  const [deletingAccount, setDeletingAccount] = useState(false);
  const isLoggedIn = Boolean(user);
  const languageOptionLabels: Record<LanguagePreference, string> = {
    en: "EN",
    es: "ES",
    system: t("settings.languageAutoShort"),
    zh: "中",
  };
  const languageValue =
    preference === "system"
      ? t("settings.languageAutoValue", {
          language: getLanguageName(systemLanguage),
        })
      : getPreferenceName(preference);
  const settingsItems = [
    {
      href: "/help",
      title: t("settings.helpTitle"),
      description: t("settings.helpCopy"),
      Icon: CircleHelp,
      iconStyle: "settingIconGreen",
    },
    {
      href: "/privacy",
      title: t("settings.privacyTitle"),
      description: t("settings.privacyCopy"),
      Icon: ShieldCheck,
      iconStyle: "settingIconBlue",
    },
    {
      href: "/terms",
      title: t("settings.termsTitle"),
      description: t("settings.termsCopy"),
      Icon: FileText,
      iconStyle: "settingIconOrange",
    },
  ] as const;

  const handleSignOut = async () => {
    await signOut();
    router.replace("/account");
  };

  const handleDeleteAccount = async () => {
    if (deletingAccount) {
      return;
    }

    setDeletingAccount(true);

    try {
      await api.delete("/users/me");
      await signOut();
      router.replace("/account");
    } catch {
      setDeletingAccount(false);
      Alert.alert(
        t("settings.deleteErrorTitle"),
        t("settings.deleteErrorBody"),
      );
    }
  };

  const confirmDeleteAccount = () => {
    if (deletingAccount) {
      return;
    }

    Alert.alert(
      t("settings.deleteAccount"),
      t("settings.deleteConfirmBody"),
      [
        { style: "cancel", text: t("common.cancel") },
        {
          onPress: () => void handleDeleteAccount(),
          style: "destructive",
          text: t("common.delete"),
        },
      ],
    );
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerBlock}>
        <Text style={styles.eyebrow}>{t("settings.eyebrow")}</Text>
        <Text style={styles.title}>{t("settings.title")}</Text>
        <Text style={styles.description}>
          {t("settings.description")}
        </Text>
      </View>

      <View style={styles.languageCard}>
        <View style={styles.languageHeader}>
          <View style={styles.languageTitleRow}>
            <View style={styles.languageIcon}>
              <Languages size={20} color={kawaii.text} strokeWidth={2.6} />
            </View>
            <Text style={styles.settingTitle}>
              {t("settings.languageTitle")}
            </Text>
          </View>
          <View style={styles.languageValueBadge}>
            <Text
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              numberOfLines={1}
              style={styles.languageValueText}
            >
              {languageValue}
            </Text>
          </View>
        </View>

        <View style={styles.languageOptions}>
          {languageOptions.map((option) => {
            const selected = preference === option.value;

            return (
              <Pressable
                accessibilityLabel={getPreferenceName(option.value)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={option.value}
                style={[
                  styles.languageOption,
                  selected ? styles.languageOptionSelected : undefined,
                ]}
                onPress={() => void setLanguagePreference(option.value)}
              >
                <Text
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  numberOfLines={1}
                  style={[
                    styles.languageOptionText,
                    selected ? styles.languageOptionTextSelected : undefined,
                  ]}
                >
                  {languageOptionLabels[option.value]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.settingsList}>
        {settingsItems.map(({ href, title, description, Icon, iconStyle }) => (
          <Link href={href} asChild key={title}>
            <Pressable style={styles.settingItem}>
              <View style={[styles.settingIcon, styles[iconStyle]]}>
                <Icon size={23} color={kawaii.text} strokeWidth={2.6} />
              </View>
              <View style={styles.settingTextBlock}>
                <Text style={styles.settingTitle}>{title}</Text>
                <Text style={styles.settingDescription}>{description}</Text>
              </View>
            </Pressable>
          </Link>
        ))}

        {isLoggedIn ? (
          <>
            <Pressable
              accessibilityRole="button"
              style={[styles.settingItem, styles.signOutItem]}
              onPress={handleSignOut}
            >
              <LogOut size={20} color={kawaii.text} strokeWidth={2.8} />
              <Text style={styles.signOutTitle}>{t("settings.signOut")}</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              disabled={deletingAccount}
              style={[
                styles.settingItem,
                styles.signOutItem,
                styles.deleteAccountItem,
                deletingAccount ? styles.accountActionDisabled : undefined,
              ]}
              onPress={confirmDeleteAccount}
            >
              {deletingAccount ? (
                <ActivityIndicator color={kawaii.white} />
              ) : (
                <Trash2 size={20} color={kawaii.white} strokeWidth={2.8} />
              )}
              <Text style={styles.deleteAccountTitle}>
                {deletingAccount
                  ? t("settings.deletingAccount")
                  : t("settings.deleteAccount")}
              </Text>
            </Pressable>
          </>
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
    backgroundColor: kawaii.background,
  },
  headerBlock: {
    gap: 7,
    paddingTop: 8,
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
    fontSize: 36,
    lineHeight: 39,
  },
  description: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 21,
  },
  settingsList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  languageCard: {
    gap: 11,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 20,
    padding: 12,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  languageHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  languageTitleRow: {
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  languageIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 14,
    backgroundColor: kawaii.pink,
  },
  languageValueBadge: {
    maxWidth: "48%",
    minHeight: 30,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    backgroundColor: kawaii.backgroundWarm,
  },
  languageValueText: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 14,
  },
  languageOptions: {
    flexDirection: "row",
    gap: 7,
  },
  languageOption: {
    minHeight: 36,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    paddingHorizontal: 7,
    backgroundColor: kawaii.backgroundWarm,
  },
  languageOptionSelected: {
    borderColor: kawaii.primaryDark,
    backgroundColor: kawaii.primary,
  },
  languageOptionText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  languageOptionTextSelected: {
    color: kawaii.text,
  },
  settingItem: {
    width: "47%",
    minHeight: 134,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 22,
    padding: 14,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  signOutItem: {
    width: "100%",
    minHeight: 62,
    flexDirection: "row",
    borderRadius: 18,
    backgroundColor: kawaii.primary,
  },
  deleteAccountItem: {
    borderColor: "#b95243",
    backgroundColor: kawaii.danger,
  },
  accountActionDisabled: {
    opacity: 0.68,
  },
  settingIcon: {
    width: 58,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 18,
  },
  settingIconGreen: {
    backgroundColor: kawaii.mint,
  },
  settingIconBlue: {
    backgroundColor: kawaii.blue,
  },
  settingIconOrange: {
    backgroundColor: kawaii.cardAccent,
  },
  settingTextBlock: {
    alignItems: "center",
    gap: 4,
  },
  settingTitle: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 20,
    textAlign: "center",
  },
  settingDescription: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
    textAlign: "center",
  },
  signOutTitle: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  deleteAccountTitle: {
    color: kawaii.white,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
});
