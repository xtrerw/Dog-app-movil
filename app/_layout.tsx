import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";

//auth
import { AuthProvider } from "@/src/context/auth-context";
import { DogProvider } from "@/src/context/dog-context";
import { fonts } from "@/src/theme/fonts";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Cause_400Regular: require("../assets/fonts/Cause-Regular.ttf"),
    Cause_700Bold: require("../assets/fonts/Cause-Bold.ttf"),
  });

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <DogProvider>
        <>
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              headerStyle: { backgroundColor: "#ffc107" },
              headerTitleStyle: {
                color: "#171717",
                fontFamily: fonts.bold,
              },
              contentStyle: { backgroundColor: "#ffc107" },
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
                headerStyle: { backgroundColor: "#ffffff" },
                contentStyle: { backgroundColor: "#ffffff" },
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
        </>
      </DogProvider>
    </AuthProvider>
  );
}
