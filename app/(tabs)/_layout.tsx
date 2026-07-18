import { Link, Tabs } from "expo-router";
import { Cog, FlagTriangleRight, PawPrint, User } from "lucide-react-native";
import { Pressable, StyleSheet } from "react-native";

import { fonts } from "@/src/theme/fonts";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: "#ffc107",
        },
        headerTitleStyle: {
          color: "#171717",
          fontFamily: fonts.bold,
        },
        headerShadowVisible: false,
        tabBarActiveTintColor: "#ff4a18",
        tabBarInactiveTintColor: "#4f4633",
        tabBarStyle: {
          borderTopColor: "#171717",
          borderTopWidth: 4,
          height: 68,
          paddingTop: 6,
          backgroundColor: "#fff8f6",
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
                <Cog size={18} color="#171717" strokeWidth={3} />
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
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#ffffff",
    boxShadow: "2px 2px 0 #171717",
  },
});
