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
import { useI18n } from "@/src/i18n";
import { api } from "@/src/lib/api";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

const avatarImage = require("@/assets/images/bg-home.webp");
type AgeUnit = "MONTHS" | "YEARS";

export function DogRegisterScreen() {
  const { user, loadingUser } = useAuth();
  const { t } = useI18n();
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
  const localizedDogTypes = [
    { label: t("dogRegister.dogSmall"), value: "Pequeño" },
    { label: t("dogRegister.dogMedium"), value: "Mediano" },
    { label: t("dogRegister.dogLarge"), value: "Grande" },
  ];
  const localizedAgeUnitOptions: { label: string; value: AgeUnit }[] = [
    { label: t("dogRegister.months"), value: "MONTHS" },
    { label: t("dogRegister.years"), value: "YEARS" },
  ];
  const localizedGenderOptions = [
    { label: t("dogRegister.male"), value: "Macho", Icon: Mars },
    { label: t("dogRegister.female"), value: "Hembra", Icon: Venus },
  ];

  const ageMonths = useMemo(() => {
    const numericAge = Number(ageValue);

    if (!Number.isFinite(numericAge) || numericAge <= 0) {
      return 0;
    }

    return ageUnit === "YEARS"
      ? Math.round(numericAge * 12)
      : Math.round(numericAge);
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
        t("dogRegister.permissionTitle"),
        t("dogRegister.permissionBody"),
      );
      setMessage(t("dogRegister.galleryPermissionError"));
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
          ? t("dogRegister.validAge")
          : t("dogRegister.completeFields"),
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
      router.replace("/profile");
    } catch {
      setMessage(t("dogRegister.saveError"));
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
            {loadingUser ? t("dogRegister.checkingSession") : t("dogRegister.loginRequiredTitle")}
          </Text>
          <Text style={styles.authText}>
            {loadingUser ? t("dogRegister.waitBeforeRegister") : t("dogRegister.loginRequiredText")}
          </Text>
          {!loadingUser ? (
            <Link href="/login" asChild>
              <Pressable style={styles.primaryButton}>
                <LogIn size={20} color={kawaii.text} strokeWidth={2.8} />
                <Text style={styles.primaryButtonText}>{t("dogRegister.loginButton")}</Text>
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
          <Text style={styles.avatarLabel}>{t("dogRegister.photo")}</Text>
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
            <Text style={styles.label}>{t("dogRegister.name")}</Text>
            <TextInput
              autoCapitalize="words"
              placeholder={t("dogRegister.namePlaceholder")}
              placeholderTextColor="rgba(117, 105, 79, 0.7)"
              style={styles.input}
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t("dogRegister.breed")}</Text>
            <TextInput
              autoCapitalize="words"
              placeholder={t("dogRegister.breedPlaceholder")}
              placeholderTextColor="rgba(117, 105, 79, 0.7)"
              style={styles.input}
              value={breed}
              onChangeText={setBreed}
            />
          </View>

          <View style={styles.rowFields}>
            <View style={styles.fieldColumn}>
              <Text style={styles.label}>{t("dogRegister.gender")}</Text>
              <View style={styles.segmentRow}>
                {localizedGenderOptions.map(({ label, value, Icon }) => {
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
                        color={kawaii.text}
                        strokeWidth={2.8}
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
              <Text style={styles.label}>{t("dogRegister.type")}</Text>
              <View style={styles.typeRow}>
                {localizedDogTypes.map(({ label, value }) => {
                  const selected = dogType === value;

                  return (
                    <Pressable
                      accessibilityRole="button"
                      key={value}
                      style={[styles.typeButton, selected && styles.selectedType]}
                      onPress={() => setDogType(value)}
                    >
                      <Text
                        style={[styles.typeText, selected && styles.selectedTypeText]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t("dogRegister.age")}</Text>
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
                {localizedAgeUnitOptions.map((option) => {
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
            <Text style={styles.progressTitle}>{t("dogRegister.progress")}</Text>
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
            {saving ? t("common.saving") : t("dogRegister.submit")}
          </Text>
          <CheckCircle2 size={22} color={kawaii.text} strokeWidth={2.8} />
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
    backgroundColor: kawaii.background,
  },
  card: {
    gap: 20,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 26,
    padding: 18,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.liftShadow,
  },
  authCard: {
    gap: 14,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 24,
    padding: 18,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  authTitle: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 33,
  },
  authText: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 21,
  },
  avatarSection: {
    alignItems: "center",
    gap: 10,
  },
  avatarLabel: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 13,
    textTransform: "uppercase",
  },
  avatarButton: {
    width: 128,
    height: 128,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: kawaii.border,
    borderRadius: 999,
    backgroundColor: kawaii.surfaceWarm,
  },
  avatarButtonReady: {
    borderColor: kawaii.primaryDark,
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
    borderWidth: 2,
    borderColor: kawaii.surface,
    borderRadius: 999,
    backgroundColor: kawaii.primaryDark,
    boxShadow: kawaii.softShadow,
  },
  form: {
    gap: 14,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 12,
    textTransform: "uppercase",
  },
  input: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 18,
    paddingHorizontal: 16,
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 16,
    backgroundColor: kawaii.backgroundWarm,
    boxShadow: kawaii.softShadow,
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
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 18,
    paddingHorizontal: 8,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  selectedAgeUnit: {
    backgroundColor: kawaii.primary,
  },
  ageUnitText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 13,
    textAlign: "center",
  },
  selectedAgeUnitText: {
    color: kawaii.text,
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
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 18,
    paddingHorizontal: 10,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  selectedSegment: {
    backgroundColor: kawaii.primary,
  },
  segmentText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  selectedSegmentText: {
    color: kawaii.text,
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
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 18,
    paddingHorizontal: 8,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  selectedType: {
    backgroundColor: kawaii.cardAccent,
  },
  typeText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 13,
    textAlign: "center",
  },
  selectedTypeText: {
    color: kawaii.text,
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
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 14,
    textTransform: "uppercase",
  },
  progressPercent: {
    color: kawaii.primaryDark,
    fontFamily: fonts.bold,
    fontSize: 17,
    fontVariant: ["tabular-nums"],
  },
  progressTrack: {
    height: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    backgroundColor: kawaii.backgroundWarm,
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: kawaii.primary,
  },
  message: {
    color: kawaii.danger,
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
    borderRadius: 18,
    paddingHorizontal: 18,
    backgroundColor: kawaii.primary,
    boxShadow: kawaii.softShadow,
  },
  disabledButton: {
    opacity: 0.72,
  },
  primaryButtonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 21,
  },
});
