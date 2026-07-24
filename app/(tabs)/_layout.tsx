import { Link, Tabs } from "expo-router";
import { Cog, FlagTriangleRight, PawPrint, User } from "lucide-react-native";
import { Pressable, StyleSheet } from "react-native";

import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: kawaii.header,
        },
        headerTitleStyle: {
          color: kawaii.text,
          fontFamily: fonts.bold,
        },
        headerShadowVisible: false,
        tabBarActiveTintColor: kawaii.primaryDark,
        tabBarInactiveTintColor: kawaii.muted,
        tabBarStyle: {
          borderTopColor: kawaii.border,
          borderTopWidth: 1,
          height: 72,
          paddingTop: 7,
          paddingBottom: 6,
          backgroundColor: kawaii.surface,
          boxShadow: "0 -8px 24px rgba(139, 104, 38, 0.12)",
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bold,
          fontSize: 12,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          headerShown: false,
          title: "Paseo",
          tabBarLabel: "Paseo",
          tabBarIcon: ({ color, size }) => (
            <FlagTriangleRight size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Mi Perro",
          tabBarLabel: "Mi Perro",
          tabBarIcon: ({ color, size }) => (
            <PawPrint size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Mi Cuenta",
          tabBarLabel: "Mi Cuenta",
          headerRight: () => (
            <Link href="/account-settings" asChild>
              <Pressable
                accessibilityLabel="Ajustes"
                accessibilityRole="button"
                hitSlop={8}
                style={styles.headerSettingsButton}
              >
                <Cog size={18} color={kawaii.primaryDark} strokeWidth={2.8} />
              </Pressable>
            </Link>
          ),
          tabBarIcon: ({ color, size }) => (
            <User size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="login"
        options={{
          title: "Login",
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerSettingsButton: {
    width: 34,
    height: 34,
    marginRight: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: kawaii.primary,
    borderRadius: 999,
    backgroundColor: kawaii.cardAccent,
    boxShadow: kawaii.softShadow,
  },
});
