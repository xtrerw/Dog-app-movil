import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: "#ffc107" },
          headerTitleStyle: {
            color: "#171717",
            fontWeight: "900",
          },
          contentStyle: { backgroundColor: "#ffc107" },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="privacy" options={{ title: "Privacidad" }} />
        <Stack.Screen name="terms" options={{ title: "Condiciones" }} />
        <Stack.Screen name="help" options={{ title: "Ayuda" }} />
        <Stack.Screen name="+not-found" options={{ title: "No encontrada" }} />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}
