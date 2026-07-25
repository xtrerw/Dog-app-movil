import "@/src/lib/background-walk";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";

//auth
import { AuthProvider } from "@/src/context/auth-context";
import { WalkSessionProvider } from "@/src/context/walk-session-context";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Cause_400Regular: require("../assets/fonts/Cause-Regular.ttf"),
    Cause_700Bold: require("../assets/fonts/Cause-Bold.ttf"),
  });

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <WalkSessionProvider>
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
          <Stack.Screen name="privacy" options={{ title: "Privacidad" }} />
          <Stack.Screen name="terms" options={{ title: "Condiciones" }} />
          <Stack.Screen name="help" options={{ title: "Ayuda" }} />
          <Stack.Screen
            name="account-settings"
            options={{
              title: "Ajustes",
              headerStyle: { backgroundColor: kawaii.background },
              contentStyle: { backgroundColor: kawaii.background },
            }}
          />
          <Stack.Screen
            name="dogs/register"
            options={{ title: "Registrar perro" }}
          />
          <Stack.Screen name="dogs/[id]" options={{ title: "Detalle" }} />
          <Stack.Screen name="+not-found" options={{ title: "No encontrada" }} />
        </Stack>
        <StatusBar style="auto" />
      </WalkSessionProvider>
    </AuthProvider>
  );
}
