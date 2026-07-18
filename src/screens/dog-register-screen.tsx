import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Link, router } from "expo-router";
import {
  Camera,
  CheckCircle2,
  LogIn,
  Mars,
  Pencil,
  Venus,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
} from "react-native";

import { useAuth } from "@/src/context/auth-context";
import { useDogs } from "@/src/context/dog-context";
import { api } from "@/src/lib/api";
import { fonts } from "@/src/theme/fonts";

const avatarImage = require("@/assets/images/bg-home.webp");
const dogTypes = ["Peque\u00f1o", "Mediano", "Grande"];
type AgeUnit = "MONTHS" | "YEARS";
const ageUnitOptions: { label: string; value: AgeUnit }[] = [
  { label: "Meses", value: "MONTHS" },
  { label: "A\u00f1os", value: "YEARS" },
];
const loginRequiredTitle = "Inicia sesi\u00f3n primero";
const loginRequiredText = "Necesitas iniciar sesi\u00f3n para a\u00f1adir un compa\u00f1ero.";
const loginButtonLabel = "Iniciar sesi\u00f3n";
const genderOptions = [
  { label: "Macho", value: "Macho", Icon: Mars },
  { label: "Hembra", value: "Hembra", Icon: Venus },
];

export function DogRegisterScreen() {
  const { addDog } = useDogs();
  const { user, loadingUser } = useAuth();
  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");
  const [ageValue, setAgeValue] = useState("");
  const [ageUnit, setAgeUnit] = useState<AgeUnit>("YEARS");
  const [gender, setGender] = useState("");
  const [dogType, setDogType] = useState("");
  const [avatarSource, setAvatarSource] =
    useState<ImageSourcePropType>(avatarImage);
  const [avatarUri, setAvatarUri] = useState("");
  const [avatarReady, setAvatarReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const ageMonths = useMemo(() => {
    const numericAge = Number(ageValue);

    if (!Number.isFinite(numericAge) || numericAge <= 0) {
      return 0;
    }

    return ageUnit === "YEARS"
      ? Math.round(numericAge * 12)
      : Math.round(numericAge);
  }, [ageUnit, ageValue]);

  const ageLabel = useMemo(() => {
    const numericAge = Number(ageValue);

    if (!Number.isFinite(numericAge) || numericAge <= 0) {
      return "";
    }

    const roundedAge = Math.round(numericAge);

    if (ageUnit === "YEARS") {
      return `${roundedAge} ${roundedAge === 1 ? "ano" : "anos"}`;
    }

    return `${roundedAge} ${roundedAge === 1 ? "mes" : "meses"}`;
  }, [ageUnit, ageValue]);

  const progress = useMemo(() => {
    const fields = [
      avatarReady,
      name.trim(),
      breed.trim(),
      gender,
      dogType,
      ageMonths > 0,
    ];
    const completed = fields.filter(Boolean).length;

    return Math.round((completed / fields.length) * 100);
  }, [ageMonths, avatarReady, breed, dogType, gender, name]);

  const progressWidth = `${progress}%` as `${number}%`;
  const canSubmit = progress === 100;

  const handleAvatarPress = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permiso necesario",
        "Necesitamos acceso a tus fotos para elegir la foto de tu perro.",
      );
      setMessage("No se pudo abrir la galeria sin permiso.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.82,
    });

    const selectedUri = result.assets?.[0]?.uri;

    if (result.canceled || !selectedUri) {
      return;
    }

    setAvatarSource({ uri: selectedUri });
    setAvatarUri(selectedUri);
    setAvatarReady(true);
    setMessage("Foto de perfil seleccionada.");
  };

  const handleAgeChange = (value: string) => {
    setAgeValue(value.replace(/\D/g, "").slice(0, 3));
  };

  const handleSave = async () => {
    if (saving) {
      return;
    }

    const dogName = name.trim();
    const cleanBreed = breed.trim();

    if (!canSubmit) {
      setMessage(
        ageMonths <= 0
          ? "Introduce una edad valida."
          : "Completa la foto, nombre, sexo, raza, tipo y edad.",
      );
      return;
    }

    const payload = new FormData();
    payload.append("dogName", dogName);
    payload.append("breed", cleanBreed);
    payload.append("gender", gender);
    payload.append("dogType", dogType);
    payload.append("ageMonths", String(ageMonths));

    if (avatarUri) {
      const fileName = avatarUri.split("/").pop() ?? `dog-avatar-${Date.now()}.jpg`;
      const extension = fileName.split(".").pop()?.toLowerCase();
      const mimeType =
        extension === "png"
          ? "image/png"
          : extension === "webp"
            ? "image/webp"
            : "image/jpeg";

      payload.append("avatarImage", {
        uri: avatarUri,
        name: fileName,
        type: mimeType,
      } as unknown as Blob);
    }

    setSaving(true);
    setMessage("");

    try {
      await api.post("/dogs/register", payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      addDog({
        name: dogName,
        breed: cleanBreed,
        gender,
        dogType,
        ageMonths,
        ageLabel,
        image: avatarSource,
      });
      router.replace("/profile");
    } catch {
      setMessage("No hemos podido agregar tu nuevo compa\u00f1ero.");
    } finally {
      setSaving(false);
    }
  };

  if (loadingUser || !user) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.container}
      >
        <View style={styles.authCard}>
          <Text style={styles.authTitle}>
            {loadingUser ? "Comprobando sesi\u00f3n" : loginRequiredTitle}
          </Text>
          <Text style={styles.authText}>
            {loadingUser ? "Espera un momento antes de registrar un compa\u00f1ero." : loginRequiredText}
          </Text>
          {!loadingUser ? (
            <Link href="/login" asChild>
              <Pressable style={styles.primaryButton}>
                <LogIn size={20} color="#ffffff" strokeWidth={3} />
                <Text style={styles.primaryButtonText}>{loginButtonLabel}</Text>
              </Pressable>
            </Link>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.card}>
        <View style={styles.avatarSection}>
          <Text style={styles.avatarLabel}>Foto del perro</Text>
          <Pressable
            accessibilityRole="button"
            style={[styles.avatarButton, avatarReady && styles.avatarButtonReady]}
            onPress={handleAvatarPress}
          >
            <Image source={avatarSource} style={styles.avatarImage} contentFit="cover" />
            <View style={styles.cameraBadge}>
              <Camera size={24} color="#ffffff" strokeWidth={3} />
            </View>
            <View style={styles.editBadge}>
              <Pencil size={18} color="#ffffff" strokeWidth={3} />
            </View>
          </Pressable>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nombre del perro</Text>
            <TextInput
              autoCapitalize="words"
              placeholder="Introduce su nombre..."
              placeholderTextColor="rgba(117, 105, 79, 0.7)"
              style={styles.input}
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Raza</Text>
            <TextInput
              autoCapitalize="words"
              placeholder="Labrador, mestizo..."
              placeholderTextColor="rgba(117, 105, 79, 0.7)"
              style={styles.input}
              value={breed}
              onChangeText={setBreed}
            />
          </View>

          <View style={styles.rowFields}>
            <View style={styles.fieldColumn}>
              <Text style={styles.label}>Sexo</Text>
              <View style={styles.segmentRow}>
                {genderOptions.map(({ label, value, Icon }) => {
                  const selected = gender === value;

                  return (
                    <Pressable
                      accessibilityRole="button"
                      key={value}
                      style={[styles.segmentButton, selected && styles.selectedSegment]}
                      onPress={() => setGender(value)}
                    >
                      <Icon
                        size={16}
                        color={selected ? "#ffffff" : "#171717"}
                        strokeWidth={3}
                      />
                      <Text
                        style={[
                          styles.segmentText,
                          selected && styles.selectedSegmentText,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldColumn}>
              <Text style={styles.label}>Tipo</Text>
              <View style={styles.typeRow}>
                {dogTypes.map((type) => {
                  const selected = dogType === type;

                  return (
                    <Pressable
                      accessibilityRole="button"
                      key={type}
                      style={[styles.typeButton, selected && styles.selectedType]}
                      onPress={() => setDogType(type)}
                    >
                      <Text
                        style={[styles.typeText, selected && styles.selectedTypeText]}
                      >
                        {type}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Edad</Text>
            <View style={styles.ageRow}>
              <TextInput
                keyboardType="number-pad"
                placeholder="2"
                placeholderTextColor="rgba(117, 105, 79, 0.7)"
                style={[styles.input, styles.ageInput]}
                value={ageValue}
                onChangeText={handleAgeChange}
              />
              <View style={styles.ageUnitRow}>
                {ageUnitOptions.map((option) => {
                  const selected = ageUnit === option.value;

                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      key={option.value}
                      style={[
                        styles.ageUnitButton,
                        selected && styles.selectedAgeUnit,
                      ]}
                      onPress={() => setAgeUnit(option.value)}
                    >
                      <Text
                        style={[
                          styles.ageUnitText,
                          selected && styles.selectedAgeUnitText,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        <View style={styles.progressBlock}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Progreso del registro</Text>
            <Text style={styles.progressPercent}>{progress}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
        </View>

        {message ? <Text selectable style={styles.message}>{message}</Text> : null}

        <Pressable
          disabled={!canSubmit || saving}
          style={[
            styles.primaryButton,
            (!canSubmit || saving) && styles.disabledButton,
          ]}
          onPress={handleSave}
        >
          <Text style={styles.primaryButtonText}>
            {saving ? "Guardando..." : "Completar registro"}
          </Text>
          <CheckCircle2 size={22} color="#ffffff" strokeWidth={3} />
        </Pressable>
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
  card: {
    gap: 20,
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 18,
    backgroundColor: "#ffffff",
    boxShadow: "7px 7px 0 #2463ff",
  },
  authCard: {
    gap: 14,
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 8,
    padding: 18,
    backgroundColor: "#ffffff",
    boxShadow: "7px 7px 0 #2463ff",
  },
  authTitle: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 33,
  },
  authText: {
    color: "#4f4633",
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 21,
  },
  avatarSection: {
    alignItems: "center",
    gap: 10,
  },
  avatarLabel: {
    color: "#4f4633",
    fontFamily: fonts.bold,
    fontSize: 13,
    textTransform: "uppercase",
  },
  avatarButton: {
    width: 128,
    height: 128,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#fff8f6",
  },
  avatarButtonReady: {
    borderColor: "#ff4a18",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
  },
  cameraBadge: {
    position: "absolute",
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#ffffff",
    borderRadius: 999,
    backgroundColor: "rgba(23, 23, 23, 0.72)",
  },
  editBadge: {
    position: "absolute",
    right: -8,
    bottom: 2,
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#ff4a18",
    boxShadow: "3px 3px 0 #2463ff",
  },
  form: {
    gap: 14,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    color: "#75694f",
    fontFamily: fonts.bold,
    fontSize: 12,
    textTransform: "uppercase",
  },
  input: {
    minHeight: 56,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 16,
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 16,
    backgroundColor: "#fff8f6",
    boxShadow: "4px 4px 0 #171717",
  },
  ageRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
  },
  ageInput: {
    flex: 0.78,
    minWidth: 86,
    textAlign: "center",
  },
  ageUnitRow: {
    flex: 1.22,
    flexDirection: "row",
    gap: 8,
  },
  ageUnitButton: {
    minHeight: 56,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 8,
    backgroundColor: "#ffffff",
    boxShadow: "4px 4px 0 #2463ff",
  },
  selectedAgeUnit: {
    backgroundColor: "#2463ff",
  },
  ageUnitText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 13,
    textAlign: "center",
  },
  selectedAgeUnitText: {
    color: "#ffffff",
  },
  rowFields: {
    gap: 14,
  },
  fieldColumn: {
    gap: 8,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 10,
  },
  segmentButton: {
    minHeight: 48,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 10,
    backgroundColor: "#ffffff",
    boxShadow: "4px 4px 0 #2463ff",
  },
  selectedSegment: {
    backgroundColor: "#2463ff",
  },
  segmentText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  selectedSegmentText: {
    color: "#ffffff",
  },
  typeRow: {
    flexDirection: "row",
    gap: 8,
  },
  typeButton: {
    minHeight: 48,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 8,
    backgroundColor: "#ffffff",
    boxShadow: "4px 4px 0 #2463ff",
  },
  selectedType: {
    backgroundColor: "#ff4a18",
  },
  typeText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 13,
    textAlign: "center",
  },
  selectedTypeText: {
    color: "#ffffff",
  },
  progressBlock: {
    gap: 8,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  progressTitle: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 14,
    textTransform: "uppercase",
  },
  progressPercent: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 17,
    fontVariant: ["tabular-nums"],
  },
  progressTrack: {
    height: 16,
    overflow: "hidden",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#fff8f6",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#ff4a18",
  },
  message: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 18,
    backgroundColor: "#ff4a18",
    boxShadow: "0 7px 0 #2463ff",
  },
  disabledButton: {
    opacity: 0.72,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontFamily: fonts.bold,
    fontSize: 21,
  },
});
