import { Link } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useI18n, type TranslationKey } from "@/src/i18n";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

type InfoPageKey = "privacy" | "terms" | "help";

const pages: Record<
  InfoPageKey,
  {
    eyebrow: string;
    title: string;
    intro: string;
    sections: { heading: string; text: string }[];
    faqSections?: { heading: string; text: string }[];
  }
> = {
  privacy: {
    eyebrow: "Privacidad",
    title: "Politica de privacidad",
    intro:
      "Ultima actualizacion: 23 de julio de 2026. TunkDog usa tus datos para gestionar tu cuenta, tus perros y los paseos que decides registrar.",
    sections: [
      {
        heading: "Datos que recogemos",
        text: "Podemos recoger tu correo electronico, identificador de usuario, nombre o datos de inicio de sesion, datos de tus perros como nombre, raza, tipo, fecha de nacimiento estimada, descripcion e imagen, y datos de paseo como distancia, duracion, velocidad media, fecha, rango y progreso mensual.",
      },
      {
        heading: "Ubicacion",
        text: "La ubicacion se solicita cuando inicias un paseo o carrera desde la app. Se usa para mostrar la ruta y calcular distancia, tiempo y velocidad. Si das permiso de ubicacion en segundo plano, TunkDog puede seguir registrando la ruta mientras el paseo esta activo. Si no das permiso, el seguimiento no empieza o puede detenerse al bloquear la app.",
      },
      {
        heading: "Fotos",
        text: "La app puede pedir acceso a tus fotos para que elijas una imagen de perfil de tu perro. No usamos tus fotos para publicidad ni accedemos a ellas fuera de esta accion iniciada por ti.",
      },
      {
        heading: "Inicio de sesion",
        text: "Puedes iniciar sesion con correo electronico o Google. En ese caso tratamos los datos necesarios para identificar tu cuenta, mantener la sesion y proteger el acceso. Los tokens se guardan de forma segura en el dispositivo cuando la plataforma lo permite.",
      },
      {
        heading: "Como usamos los datos",
        text: "Usamos los datos para crear y mostrar perfiles de perros, registrar paseos, calcular estadisticas, mostrar rangos mensuales, mantener tu cuenta, mejorar la estabilidad de la app y atender solicitudes de soporte.",
      },
      {
        heading: "Servicios de terceros",
        text: "La app puede usar servicios de terceros como Google Sign-In, servicios de mapas y herramientas de Expo o del sistema operativo. Estos servicios pueden tratar datos tecnicos o de uso necesarios para iniciar sesion, mostrar mapas o ejecutar la app.",
      },
      {
        heading: "Comparticion de datos",
        text: "No vendemos tus datos personales. Podemos compartir datos solo con proveedores que ayudan a prestar el servicio, cuando sea necesario para cumplir la ley o cuando tu lo solicites, por ejemplo al iniciar sesion con Google.",
      },
      {
        heading: "Seguridad",
        text: "Debes usar la app con una conexion segura. En produccion, las comunicaciones con el servidor deben hacerse mediante HTTPS para proteger los datos en transito.",
      },
      {
        heading: "Control y permisos",
        text: "Puedes retirar permisos de ubicacion o fotos desde los ajustes del dispositivo. Si retiras un permiso, algunas funciones relacionadas pueden dejar de funcionar.",
      },
      {
        heading: "Eliminacion de datos",
        text: "Puedes solicitar la eliminacion de tu cuenta y de los datos asociados, incluyendo perros, imagenes y registros de paseo, mediante el canal de soporte publicado en Google Play o desde las opciones de cuenta cuando esten disponibles.",
      },
      {
        heading: "Menores",
        text: "TunkDog no esta dirigida especificamente a ninos. Si crees que se han enviado datos de un menor sin autorizacion, solicita su eliminacion por el canal de soporte.",
      },
      {
        heading: "Cambios",
        text: "Podemos actualizar esta politica cuando cambien la app, los servicios usados o los requisitos legales. La version vigente se mostrara en esta pantalla.",
      },
    ],
  },
  terms: {
    eyebrow: "Condiciones",
    title: "Uso responsable de TunkDog",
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
    title: "Paseo en 3 pasos",
    intro:
      "Sigue estos pasos para registrar una ruta con tu perro y guardar el resumen al terminar.",
    sections: [
      {
        heading: "1. Elige tu perro",
        text: "Inicia sesión y entra en Mi Perro para registrar a tu compañero si aún no aparece. Después abre Paseo y toca el botón + para seleccionarlo antes de salir.",
      },
      {
        heading: "2. Activa el GPS",
        text: "Activa la ubicación del teléfono y acepta el permiso cuando la app lo pida. Si el mapa no se centra bien, pulsa GPS y espera unos segundos en exterior.",
      },
      {
        heading: "3. Empieza y guarda",
        text: "Pulsa Empezar paseo y deja la app abierta mientras caminas o corres. Al acabar, pulsa Terminar paseo y revisa tu conexión si aparece un aviso al guardar.",
      },
    ],
    faqSections: [
      {
        heading: "¿No aparece tu perro?",
        text: "Comprueba que has iniciado sesión y que ya registraste un perro en Mi Perro. Si acabas de añadirlo, vuelve a abrir Paseo.",
      },
      {
        heading: "¿El GPS se ve raro?",
        text: "Sal al exterior, espera unos segundos y pulsa GPS para centrar el mapa. La ruta puede variar si hay poca señal.",
      },
      {
        heading: "¿No se guarda el paseo?",
        text: "Revisa tu conexión. El paseo queda registrado cuando la app termina de guardarlo sin mostrar avisos.",
      },
    ],
  },
};

const translatedPageKeys: Partial<Record<
  InfoPageKey,
  {
    eyebrow: TranslationKey;
    title: TranslationKey;
    intro: TranslationKey;
    sections: { heading: TranslationKey; text: TranslationKey }[];
    faqSections?: { heading: TranslationKey; text: TranslationKey }[];
  }
>> = {
  privacy: {
    eyebrow: "info.privacy.eyebrow",
    title: "info.privacy.title",
    intro: "info.privacy.intro",
    sections: [
      { heading: "info.privacy.data.heading", text: "info.privacy.data.text" },
      { heading: "info.privacy.location.heading", text: "info.privacy.location.text" },
      { heading: "info.privacy.photos.heading", text: "info.privacy.photos.text" },
      { heading: "info.privacy.signin.heading", text: "info.privacy.signin.text" },
      { heading: "info.privacy.usage.heading", text: "info.privacy.usage.text" },
      { heading: "info.privacy.third.heading", text: "info.privacy.third.text" },
      { heading: "info.privacy.share.heading", text: "info.privacy.share.text" },
      { heading: "info.privacy.security.heading", text: "info.privacy.security.text" },
      { heading: "info.privacy.control.heading", text: "info.privacy.control.text" },
      { heading: "info.privacy.delete.heading", text: "info.privacy.delete.text" },
      { heading: "info.privacy.minors.heading", text: "info.privacy.minors.text" },
      { heading: "info.privacy.changes.heading", text: "info.privacy.changes.text" },
    ],
  },
  terms: {
    eyebrow: "info.terms.eyebrow",
    title: "info.terms.title",
    intro: "info.terms.intro",
    sections: [
      { heading: "info.terms.activity.heading", text: "info.terms.activity.text" },
      { heading: "info.terms.gps.heading", text: "info.terms.gps.text" },
      { heading: "info.terms.available.heading", text: "info.terms.available.text" },
    ],
  },
  help: {
    eyebrow: "info.help.eyebrow",
    title: "info.help.title",
    intro: "info.help.intro",
    sections: [
      { heading: "info.help.choose.heading", text: "info.help.choose.text" },
      { heading: "info.help.gps.heading", text: "info.help.gps.text" },
      { heading: "info.help.save.heading", text: "info.help.save.text" },
    ],
    faqSections: [
      { heading: "info.help.noDog.heading", text: "info.help.noDog.text" },
      { heading: "info.help.gpsWeird.heading", text: "info.help.gpsWeird.text" },
      { heading: "info.help.notSaved.heading", text: "info.help.notSaved.text" },
    ],
  },
};

export function InfoPageScreen({ pageKey }: { pageKey: InfoPageKey }) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const bottomPadding = Math.max(72, insets.bottom + 52);
  const translatedPage = translatedPageKeys[pageKey];
  const page = translatedPage
    ? {
        eyebrow: t(translatedPage.eyebrow),
        title: t(translatedPage.title),
        intro: t(translatedPage.intro),
        sections: translatedPage.sections.map((section) => ({
          heading: t(section.heading),
          text: t(section.text),
        })),
        faqSections: translatedPage.faqSections?.map((section) => ({
          heading: t(section.heading),
          text: t(section.text),
        })),
      }
    : pages[pageKey];

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[
        styles.container,
        { paddingBottom: bottomPadding },
      ]}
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

        {page.faqSections ? (
          <>
            <Text style={styles.faqTitle}>{t("info.help.faq")}</Text>
            <View style={styles.sections}>
              {page.faqSections.map((section) => (
                <View
                  style={[styles.section, styles.faqSection]}
                  key={section.heading}
                >
                  <Text style={styles.sectionTitle}>{section.heading}</Text>
                  <Text style={styles.sectionText}>{section.text}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <Link href="/" asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>{t("common.backHome")}</Text>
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
    backgroundColor: kawaii.background,
  },
  pageCard: {
    gap: 18,
  },
  eyebrow: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: kawaii.borderStrong,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    color: kawaii.text,
    backgroundColor: kawaii.primary,
    boxShadow: kawaii.softShadow,
    fontFamily: fonts.bold,
    fontSize: 13,
    textTransform: "uppercase",
  },
  title: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 42,
    lineHeight: 41,
  },
  intro: {
    color: kawaii.muted,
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
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 22,
    padding: 18,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  sectionTitle: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 21,
    lineHeight: 23,
  },
  sectionText: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 22,
  },
  faqTitle: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 28,
  },
  faqSection: {
    minHeight: 118,
    backgroundColor: kawaii.surfaceWarm,
  },
  button: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: kawaii.primary,
    boxShadow: kawaii.softShadow,
  },
  buttonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
});
