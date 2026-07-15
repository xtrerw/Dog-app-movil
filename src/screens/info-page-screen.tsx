import { Link } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { fonts } from "@/src/theme/fonts";

type InfoPageKey = "privacy" | "terms" | "help";

const pages: Record<
  InfoPageKey,
  {
    eyebrow: string;
    title: string;
    intro: string;
    sections: { heading: string; text: string }[];
  }
> = {
  privacy: {
    eyebrow: "Privacidad",
    title: "Tus datos, bajo control",
    intro:
      "PePi Dogo usa la ubicacion solo para registrar la carrera en curso y calcular distancia, tiempo y velocidad.",
    sections: [
      {
        heading: "Ubicacion",
        text: "La ubicacion se solicita cuando pulsas Iniciar carrera. Si no das permiso, el seguimiento no empieza.",
      },
      {
        heading: "Datos de carrera",
        text: "El resumen de la carrera se calcula en el dispositivo mientras usas la app.",
      },
      {
        heading: "Control del usuario",
        text: "Puedes bloquear el permiso de ubicacion desde los ajustes del dispositivo.",
      },
    ],
  },
  terms: {
    eyebrow: "Condiciones",
    title: "Uso responsable de PePi Dogo",
    intro:
      "La app esta pensada para acompanar carreras y paseos, pero las decisiones de seguridad siguen siendo tuyas.",
    sections: [
      {
        heading: "Actividad fisica",
        text: "Adapta el ritmo, la distancia y las pausas a tu estado fisico y al de tu perro.",
      },
      {
        heading: "Precision del GPS",
        text: "La distancia y la velocidad dependen de la senal GPS y pueden variar en interiores o zonas con poca cobertura.",
      },
      {
        heading: "Disponibilidad",
        text: "Podemos ajustar funciones, diseno o contenido para mejorar el servicio.",
      },
    ],
  },
  help: {
    eyebrow: "Ayuda",
    title: "Como empezar una carrera",
    intro:
      "Abre la pestana Carrera, permite la ubicacion y pulsa Iniciar carrera. Cuando termines, pulsa Finalizar carrera.",
    sections: [
      {
        heading: "No aparece mi ubicacion",
        text: "Comprueba que el telefono tiene activados los servicios de localizacion.",
      },
      {
        heading: "La ruta parece imprecisa",
        text: "Prueba en exterior y espera unos segundos antes de empezar.",
      },
      {
        heading: "Mapa y controles",
        text: "Usa GPS para recentrar el mapa sobre tu posicion actual.",
      },
    ],
  },
};

export function InfoPageScreen({ pageKey }: { pageKey: InfoPageKey }) {
  const page = pages[pageKey];

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.pageCard}>
        <Text style={styles.eyebrow}>{page.eyebrow}</Text>
        <Text style={styles.title}>{page.title}</Text>
        <Text style={styles.intro}>{page.intro}</Text>

        <View style={styles.sections}>
          {page.sections.map((section) => (
            <View style={styles.section} key={section.heading}>
              <Text style={styles.sectionTitle}>{section.heading}</Text>
              <Text style={styles.sectionText}>{section.text}</Text>
            </View>
          ))}
        </View>

        <Link href="/" asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>Volver al inicio</Text>
          </Pressable>
        </Link>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 36,
    backgroundColor: "#ffc107",
  },
  pageCard: {
    gap: 18,
  },
  eyebrow: {
    alignSelf: "flex-start",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    color: "#ffffff",
    backgroundColor: "#ff4a18",
    boxShadow: "4px 4px 0 #171717",
    fontFamily: fonts.bold,
    fontSize: 13,
    textTransform: "uppercase",
  },
  title: {
    color: "#2463ff",
    fontFamily: fonts.bold,
    fontSize: 42,
    lineHeight: 41,
  },
  intro: {
    color: "#4f4633",
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 23,
  },
  sections: {
    gap: 14,
  },
  section: {
    minHeight: 150,
    gap: 10,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 18,
    backgroundColor: "#ffffff",
    boxShadow: "5px 5px 0 #171717",
  },
  sectionTitle: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 21,
    lineHeight: 23,
  },
  sectionText: {
    color: "#4f4633",
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 22,
  },
  button: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: "#ff4a18",
    boxShadow: "4px 4px 0 #171717",
  },
  buttonText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 16,
  },
});
