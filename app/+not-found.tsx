import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function NotFoundRoute() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>Error 404</Text>
        <Text style={styles.title}>Pagina no encontrada</Text>
        <Text style={styles.copy}>
          La ruta que buscas se ha salido del recorrido. Vuelve al inicio para
          seguir registrando carreras.
        </Text>
        <Link href="/" asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>Volver al inicio</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#ffc107",
  },
  card: {
    gap: 14,
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 22,
    backgroundColor: "#ffffff",
    boxShadow: "7px 7px 0 #2463ff",
  },
  eyebrow: {
    color: "#ff4a18",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  title: {
    color: "#2463ff",
    fontSize: 28,
    fontWeight: "900",
  },
  copy: {
    color: "#4f4633",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 23,
  },
  button: {
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    paddingVertical: 14,
    backgroundColor: "#ff4a18",
    boxShadow: "4px 4px 0 #171717",
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
  },
});
