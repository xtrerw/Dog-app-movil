import { Link, Tabs } from "expo-router";
import { Cog, FlagTriangleRight, PawPrint, User } from "lucide-react-native";
import { Pressable, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useI18n } from "@/src/i18n";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

const TAB_BAR_HEIGHT = 72;
const TAB_BAR_PADDING_BOTTOM = 6;

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const tabBarPaddingBottom = Math.max(insets.bottom, TAB_BAR_PADDING_BOTTOM);
  const tabBarHeight =
    TAB_BAR_HEIGHT - TAB_BAR_PADDING_BOTTOM + tabBarPaddingBottom;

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
          height: tabBarHeight,
          paddingTop: 7,
          paddingBottom: tabBarPaddingBottom,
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
          title: t("tabs.walk"),
          tabBarLabel: t("tabs.walk"),
          tabBarIcon: ({ color, size }) => (
            <FlagTriangleRight size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tabs.myDog"),
          tabBarLabel: t("tabs.myDog"),
          tabBarIcon: ({ color, size }) => (
            <PawPrint size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t("tabs.account"),
          tabBarLabel: t("tabs.account"),
          headerRight: () => (
            <Link href="/account-settings" asChild>
              <Pressable
                accessibilityLabel={t("common.settings")}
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
          title: t("common.login"),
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
