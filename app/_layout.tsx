import "@/src/lib/background-walk";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";

//auth
import { AuthProvider } from "@/src/context/auth-context";
import { WalkSessionProvider } from "@/src/context/walk-session-context";
import { I18nProvider, useI18n } from "@/src/i18n";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

function RootStack() {
  const { t } = useI18n();

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: kawaii.header },
        headerTitleStyle: {
          color: kawaii.text,
          fontFamily: fonts.bold,
        },
        contentStyle: { backgroundColor: kawaii.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="privacy" options={{ title: t("common.privacy") }} />
      <Stack.Screen name="terms" options={{ title: t("common.terms") }} />
      <Stack.Screen name="help" options={{ title: t("common.help") }} />
      <Stack.Screen
        name="account-settings"
        options={{
          title: t("common.settings"),
          headerStyle: { backgroundColor: kawaii.background },
          contentStyle: { backgroundColor: kawaii.background },
        }}
      />
      <Stack.Screen
        name="dogs/register"
        options={{ title: t("dogList.registerDog") }}
      />
      <Stack.Screen name="dogs/[id]" options={{ title: t("common.detail") }} />
      <Stack.Screen
        name="+not-found"
        options={{ title: t("common.notFound") }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Cause_400Regular: require("../assets/fonts/Cause-Regular.ttf"),
    Cause_700Bold: require("../assets/fonts/Cause-Bold.ttf"),
  });

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <I18nProvider>
        <WalkSessionProvider>
          <RootStack />
          <StatusBar style="auto" />
        </WalkSessionProvider>
      </I18nProvider>
    </AuthProvider>
  );
}
