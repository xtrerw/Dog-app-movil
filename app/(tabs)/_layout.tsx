import { Tabs } from "expo-router";
import {FlagTriangleRight,PawPrint,DogIcon} from "lucide-react-native";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: "#ffc107",
        },
        headerTitleStyle: {
          color: "#171717",
          fontFamily:  "Cause",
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
          tabBarIcon: ({ color, size }) => (
            <FlagTriangleRight size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Perfil",
          tabBarLabel: "Perfil",
           tabBarIcon: ({ color, size }) => (
            <DogIcon size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="login"
        options={{
          title: "Login",
          tabBarLabel: "Login",
          tabBarIcon: ({ color, size }) => (
            <PawPrint size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
