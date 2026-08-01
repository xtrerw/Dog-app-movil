import { Link, router } from "expo-router";
import {
  CircleHelp,
  FileText,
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
import { api } from "@/src/lib/api";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

const privacyTitle = "Pol\u00edtica de privacidad";
const privacyCopy = "Datos, ubicaci\u00f3n y control de permisos.";
const helpTitle = "Centro de ayuda";
const helpCopy = "Gu\u00eda en 3 pasos para registrar paseos.";
const signOutTitle = "Cerrar sesi\u00f3n";
const deleteAccountTitle = "Eliminar cuenta";

const settingsItems = [
  {
    href: "/help",
    title: helpTitle,
    description: helpCopy,
    Icon: CircleHelp,
    iconStyle: "settingIconGreen",
  },
  {
    href: "/privacy",
    title: privacyTitle,
    description: privacyCopy,
    Icon: ShieldCheck,
    iconStyle: "settingIconBlue",
  },
  {
    href: "/terms",
    title: "Condiciones de uso",
    description: "Reglas de uso responsable de TunkDog.",
    Icon: FileText,
    iconStyle: "settingIconOrange",
  },
] as const;

export function AccountSettingsScreen() {
  const { user, signOut } = useAuth();
  const [deletingAccount, setDeletingAccount] = useState(false);
  const isLoggedIn = Boolean(user);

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
        "No hemos podido eliminar la cuenta",
        "Intentalo de nuevo en unos minutos.",
      );
    }
  };

  const confirmDeleteAccount = () => {
    if (deletingAccount) {
      return;
    }

    Alert.alert(
      deleteAccountTitle,
      "Se eliminara tu cuenta, tus perros, imagenes, paseos y rutas GPS. Esta accion no se puede deshacer.",
      [
        { style: "cancel", text: "Cancelar" },
        {
          onPress: () => void handleDeleteAccount(),
          style: "destructive",
          text: "Eliminar",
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
        <Text style={styles.eyebrow}>Mi Cuenta</Text>
        <Text style={styles.title}>Ajustes</Text>
        <Text style={styles.description}>
          Ayuda, privacidad y acciones de la cuenta.
        </Text>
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
              <Text style={styles.signOutTitle}>{signOutTitle}</Text>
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
                {deletingAccount ? "Eliminando cuenta..." : deleteAccountTitle}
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
