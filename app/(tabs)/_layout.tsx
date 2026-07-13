import { Tabs } from "expo-router";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: "#ffc107",
        },
        headerTitleStyle: {
          color: "#171717",
          fontWeight: "900",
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
          fontSize: 12,
          fontWeight: "900",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Carrera",
          tabBarLabel: "Carrera",
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Coco",
          tabBarLabel: "Coco",
        }}
      />
      <Tabs.Screen
        name="login"
        options={{
          title: "Cuenta",
          tabBarLabel: "Cuenta",
        }}
      />
    </Tabs>
  );
}
