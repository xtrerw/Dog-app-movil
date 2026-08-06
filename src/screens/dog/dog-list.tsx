import { Image } from "expo-image";
import { Link, useFocusEffect } from "expo-router";
import {
  Activity as ActivityIcon,
  ChevronRight,
  LogIn,
  Plus,
  Trash2,
} from "lucide-react-native";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { useAuth } from "@/src/context/auth-context";
import { useWalkSession } from "@/src/context/walk-session-context";
import { useI18n } from "@/src/i18n";
import { API_BASE_URL, api } from "@/src/lib/api";
import { fonts } from "@/src/theme/fonts";
import { kawaii } from "@/src/theme/kawaii";

const listRoutePath = "M2 16 C55 2 92 2 143 16 C195 30 231 30 283 16";
const listWavePath =
  "M0 76 L0 40 C43 54 82 52 117 31 C141 16 165 8 195 8 C225 8 249 16 273 31 C308 52 347 54 390 40 L390 76 Z";
const listWaveStrokePath =
  "M0 40 C43 54 82 52 117 31 C141 16 165 8 195 8 C225 8 249 16 273 31 C308 52 347 54 390 40";
const dogImage = require("@/assets/images/bg-home.webp");
const dogAuthImage = require("@/assets/images/dog-bg.webp");
const dogRegistroImage = require("@/assets/images/doglisticon.webp");
const deleteActionWidth = 50;
const deleteSwipeThreshold = 42;

type DogListItem = {
  id: string;
  name: string;
  breed: string;
  dogType: string;
  age: string;
  status: string;
  image: ImageSourcePropType;
  monthlyGoalPercent: number;
};
type TFunction = ReturnType<typeof useI18n>["t"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readText = (value: unknown) => {
  if (typeof value === "number") {
    return String(value);
  }

  return typeof value === "string" ? value.trim() : "";
};

const parseDateParts = (value: unknown) => {
  const text = readText(value);
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return null;
  }

  return { day, month, year };
};

const formatDateYmd = (value: unknown) => {
  const date = parseDateParts(value);

  if (!date) {
    return "";
  }

  const month = String(date.month).padStart(2, "0");
  const day = String(date.day).padStart(2, "0");

  return `${date.year}-${month}-${day}`;
};

const readDogsArray = (payload: unknown): unknown[] => {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (!isRecord(payload)) {
    return [];
  }

  if (Array.isArray(payload.data)) {
    return payload.data;
  }

  if (isRecord(payload.data)) {
    if (Array.isArray(payload.data.dogs)) {
      return payload.data.dogs;
    }

    if (Array.isArray(payload.data.items)) {
      return payload.data.items;
    }
  }

  if (Array.isArray(payload.dogs)) {
    return payload.dogs;
  }

  if (Array.isArray(payload.items)) {
    return payload.items;
  }

  return [];
};

const toImageSource = (value: unknown): ImageSourcePropType => {
  if (isRecord(value) && typeof value.uri === "string") {
    return { uri: value.uri };
  }

  if (typeof value !== "string" || !value.trim()) {
    return dogImage;
  }

  const uri = value.trim();

  if (/^https?:\/\//.test(uri) || uri.startsWith("file:")) {
    return { uri };
  }

  const baseUrl = API_BASE_URL.replace(/\/$/, "");
  const imagePath = uri.replace(/^\//, "");

  return { uri: baseUrl ? `${baseUrl}/${imagePath}` : uri };
};

const formatAge = (
  age: unknown,
  ageMonths: unknown,
  estimatedBirthDate: unknown,
  t: TFunction,
) => {
  const ageText = readText(age);

  if (ageText) {
    return ageText;
  }

  const birthDate = parseDateParts(estimatedBirthDate);

  if (birthDate) {
    const today = new Date();
    let months =
      (today.getFullYear() - birthDate.year) * 12 +
      (today.getMonth() + 1 - birthDate.month);

    if (today.getDate() < birthDate.day) {
      months -= 1;
    }

    if (months >= 0 && months < 12) {
      return `${months} ${months === 1 ? t("common.month") : t("common.months")}`;
    }

    if (months >= 12) {
      const years = Math.floor(months / 12);
      return `${years} ${years === 1 ? t("common.year") : t("common.years")}`;
    }
  }

  const months = Number(ageMonths);

  if (!Number.isFinite(months) || months <= 0) {
    return t("common.pendingAge");
  }

  if (months < 12) {
    return `${months} ${months === 1 ? t("common.month") : t("common.months")}`;
  }

  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? t("common.year") : t("common.years")}`;
};

const normalizeDog = (
  value: unknown,
  index: number,
  t: TFunction,
): DogListItem | null => {
  if (!isRecord(value)) {
    return null;
  }

  const id =
    readText(value.id) || readText(value._id) || readText(value.dogId) || String(index);
  const image =
    value.avatarImageUrl ??
    value.avatarUrl ??
    value.avatar_url ??
    value.imageUrl ??
    value.image_url ??
    value.photoUrl ??
    value.photo_url ??
    value.avatarImage ??
    value.image;
  const monthlyGoalPercent = Number(
    value.monthlyGoalPercent ??
      value.monthly_goal_percent ??
      value.goalPercent ??
      value.goal_percent ??
      value.activityPercent ??
      value.activity_percent ??
      0,
  );
  const createdAt = value.createdAt ?? value.created_at;
  const estimatedBirthDate =
    value.estimatedBirthDate ?? value.estimated_birth_date;

  return {
    id,
    name: readText(value.dogName) || readText(value.name) || t("common.dog"),
    breed: readText(value.breed) || t("common.noBreed"),
    dogType: readText(value.dogType) || readText(value.dog_type) || t("common.pendingType"),
    age: formatAge(
      value.age,
      value.ageMonths ?? value.age_months,
      estimatedBirthDate,
      t,
    ),
    status: formatDateYmd(createdAt) || t("common.pendingDate"),
    image: toImageSource(image),
    monthlyGoalPercent: Number.isFinite(monthlyGoalPercent)
      ? Math.max(0, Math.min(100, Math.round(monthlyGoalPercent)))
      : 0,
  };
};

const normalizeDogsResponse = (payload: unknown, t: TFunction) =>
  readDogsArray(payload).reduce<DogListItem[]>((items, value, index) => {
    const dog = normalizeDog(value, index, t);

    if (dog) {
      items.push(dog);
    }

    return items;
  }, []);

type SwipeDeleteRowProps = {
  children: ReactNode;
  deleteAccessibilityLabel: string;
  dog: DogListItem;
  isDeleting: boolean;
  onDelete: (dog: DogListItem) => void;
};

function SwipeDeleteRow({
  children,
  deleteAccessibilityLabel,
  dog,
  isDeleting,
  onDelete,
}: SwipeDeleteRowProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const offsetRef = useRef(0);
  const wasDeletingRef = useRef(false);

  const close = useCallback(() => {
    offsetRef.current = 0;
    Animated.spring(translateX, {
      bounciness: 0,
      toValue: 0,
      useNativeDriver: false,
    }).start();
  }, [translateX]);

  const open = useCallback(() => {
    offsetRef.current = -deleteActionWidth;
    Animated.spring(translateX, {
      bounciness: 0,
      toValue: -deleteActionWidth,
      useNativeDriver: false,
    }).start();
  }, [translateX]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dx) > 8 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.35,
        onPanResponderGrant: () => {
          translateX.stopAnimation((value) => {
            offsetRef.current = value;
          });
        },
        onPanResponderMove: (_event, gesture) => {
          const nextValue = Math.max(
            -deleteActionWidth,
            Math.min(0, offsetRef.current + gesture.dx),
          );
          translateX.setValue(nextValue);
        },
        onPanResponderRelease: (_event, gesture) => {
          const nextValue = offsetRef.current + gesture.dx;

          if (nextValue < -deleteSwipeThreshold || gesture.vx < -0.35) {
            open();
            return;
          }

          close();
        },
        onPanResponderTerminate: close,
      }),
    [close, open, translateX],
  );

  useEffect(() => {
    if (isDeleting) {
      wasDeletingRef.current = true;
      open();
      return;
    }

    if (wasDeletingRef.current) {
      wasDeletingRef.current = false;
      close();
    }
  }, [close, isDeleting, open]);

  const cardMarginRight = translateX.interpolate({
    extrapolate: "clamp",
    inputRange: [-deleteActionWidth, 0],
    outputRange: [deleteActionWidth + 8, 0],
  });

  return (
    <View style={styles.swipeRow}>
      <Pressable
        accessibilityLabel={deleteAccessibilityLabel}
        accessibilityRole="button"
        disabled={isDeleting}
        onPress={() => {
          close();
          onDelete(dog);
        }}
        style={[
          styles.deleteAction,
          isDeleting ? styles.deleteActionDisabled : undefined,
        ]}
      >
        {isDeleting ? (
          <ActivityIndicator color={kawaii.white} size="small" />
        ) : (
          <>
            <Trash2 color={kawaii.white} size={22} strokeWidth={2.8} />
            {/* <Text style={styles.deleteActionText}>Eliminar</Text> */}
          </>
        )}
      </Pressable>
      <Animated.View
        {...panResponder.panHandlers}
        style={[styles.swipeCardSlot, { marginRight: cardMarginRight }]}
      >
        {children}
      </Animated.View>
    </View>
  );
}
export function DogListScreen() {
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const { user, loadingUser } = useAuth();
  const { activeDogId } = useWalkSession();
  const [dogs, setDogs] = useState<DogListItem[]>([]);
  const [loadingDogs, setLoadingDogs] = useState(true);
  const [listError, setListError] = useState("");
  const [deletingDogId, setDeletingDogId] = useState<string | null>(null);
  const isLoggedIn = Boolean(user);
  const waveWidth = Math.max(width + 18, 390);

  const loadDogs = useCallback(
    async (signal?: AbortSignal) => {
      if (!user) {
        setDogs([]);
        setListError("");
        setLoadingDogs(false);
        return;
      }

      setLoadingDogs(true);
      setListError("");

      try {
        const res = await api.get("/dogs", { signal });

        if (signal?.aborted) {
          return;
        }

        setDogs(normalizeDogsResponse(res.data, t));
      } catch {
        if (!signal?.aborted) {
          setDogs([]);
          setListError(t("dogList.loadError"));
        }
      } finally {
        if (!signal?.aborted) {
          setLoadingDogs(false);
        }
      }
    },
    [t, user],
  );

  const handleDeleteDog = useCallback(
    async (dog: DogListItem) => {
      if (deletingDogId) {
        return;
      }

      setDeletingDogId(dog.id);
      setListError("");

      try {
        await api.delete(`/dogs/${encodeURIComponent(dog.id)}`);
        setDogs((currentDogs) =>
          currentDogs.filter((currentDog) => currentDog.id !== dog.id),
        );
      } catch {
        setListError(t("dogList.deleteError"));
      } finally {
        setDeletingDogId(null);
      }
    },
    [deletingDogId, t],
  );

  const confirmDeleteDog = useCallback(
    (dog: DogListItem) => {
      if (activeDogId === dog.id) {
        setListError(t("dogList.deleteWhileWalking"));
        return;
      }

      Alert.alert(t("dogList.deleteTitle"), t("dogList.deletePrompt", { name: dog.name }), [
        { style: "cancel", text: t("common.cancel") },
        {
          onPress: () => void handleDeleteDog(dog),
          style: "destructive",
          text: t("common.delete"),
        },
      ]);
    },
    [activeDogId, handleDeleteDog, t],
  );
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      void loadDogs(controller.signal);

      return () => {
        controller.abort();
      };
    }, [loadDogs]),
  );

  if (loadingUser || !isLoggedIn) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.authContainer}
      >
        <View style={styles.authCenter}>
          <View style={styles.authHeroCard}>
            <Image
              source={dogAuthImage}
              style={styles.authHeroImage}
              contentFit="cover"
            />
            <View style={styles.authBadge}>
              <Text style={styles.authBadgeText}>{t("dogList.authBadge")}</Text>
            </View>
          </View>
          <Text style={styles.authTitle}>
            {loadingUser ? t("dogList.checkingTitle") : t("dogList.authTitle")}
          </Text>
          <Text style={styles.authText}>
            {loadingUser ? t("dogList.checkingText") : t("dogList.authText")}
          </Text>
          {!loadingUser ? (
            <View style={styles.authActions}>
              <Link href="/account" asChild>
                <Pressable accessibilityRole="button" style={styles.authButton}>
                  <LogIn size={18} color={kawaii.text} strokeWidth={2.8} />
                  <Text style={styles.authButtonText}>{t("dogList.login")}</Text>
                </Pressable>
              </Link>
              <Link href="/" asChild>
                <Pressable accessibilityRole="button" style={styles.authPreviewButton}>
                  <Text style={styles.authPreviewText}>{t("dogList.preview")}</Text>
                </Pressable>
              </Link>
            </View>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.topArea}>
        <Link href="/dogs/register" asChild>
          <Pressable accessibilityRole="button" style={styles.addButton}>
            <View style={styles.addIcon}>
              <Plus size={28} color={kawaii.text} strokeWidth={2.8} />
            </View>
            <Text style={styles.addButtonText}>{t("dogList.addCompanion")}</Text>
            <View style={styles.addArrow}>
              <ChevronRight size={22} color={kawaii.text} strokeWidth={2.8} />
            </View>
          </Pressable>
        </Link>
      </View>

      <View style={styles.listSurface}>
        <Svg
          pointerEvents="none"
          width={waveWidth}
          height={76}
          viewBox="0 0 390 76"
          preserveAspectRatio="none"
          style={styles.waveSvg}
        >
          <Path d={listWavePath} fill={kawaii.background} />
          <Path
            d={listWaveStrokePath}
            fill="none"
            stroke={kawaii.borderStrong}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={4}
          />
        </Svg>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionCopy}>
            <View style={styles.titleRow}>
              <Text style={styles.sectionTitle}>{t("dogList.title")}</Text>
              <View style={styles.sectionCountPill}>
                <Text style={styles.sectionCount}>{dogs.length}</Text>
              </View>
            </View>
            <Text style={styles.sectionSubtitle}>{t("dogList.subtitle")}</Text>
          </View>
        </View>

        <Svg
          pointerEvents="none"
          width="100%"
          height={28}
          viewBox="0 0 285 28"
          preserveAspectRatio="none"
          style={styles.listRouteSvg}
        >
          <Path
            d={listRoutePath}
            fill="none"
            stroke={kawaii.primaryDark}
            strokeLinecap="round"
            strokeWidth={4}
          />
          <Circle cx={18} cy={13} fill={kawaii.orange} r={5} />
          <Circle cx={267} cy={13} fill={kawaii.primary} r={5} />
        </Svg>

        <View style={styles.dogList}>
          {loadingDogs ? (
            <View style={styles.statusCard}>
              <ActivityIndicator color={kawaii.primaryDark} />
              <Text style={styles.statusTitle}>{t("dogList.loadingDogs")}</Text>
            </View>
          ) : null}

          {!loadingDogs && listError ? (
            <View style={styles.statusCard}>
              <Text style={styles.statusTitle}>{listError}</Text>
              <Pressable
                accessibilityRole="button"
                style={styles.statusActionButton}
                onPress={() => void loadDogs()}
              >
                <Text style={styles.statusActionText}>{t("common.retry")}</Text>
              </Pressable>
            </View>
          ) : null}

          {!loadingDogs && !listError && dogs.length === 0 ? (
            <View style={styles.statusCard}>
              <View style={styles.statusIcon}>
                <Image
                  source={dogRegistroImage}
                  style={styles.statusIconImage}
                  contentFit="contain"
                />
              </View>
              <Text style={styles.statusTitle}>{t("dogList.emptyTitle")}</Text>
              <Text style={styles.statusText}>
                {t("dogList.emptyText")}
              </Text>
              <Link href="/dogs/register" asChild>
                <Pressable accessibilityRole="button" style={styles.statusActionButton}>
                  <Text style={styles.statusActionText}>{t("dogList.registerDog")}</Text>
                </Pressable>
              </Link>
            </View>
          ) : null}

          {!loadingDogs && !listError
            ? dogs.map((dog) => {
                const isDogWalking = activeDogId === dog.id;

                return (
                  <SwipeDeleteRow
                    deleteAccessibilityLabel={t("dogList.deleteAccessibility", {
                      name: dog.name,
                    })}
                    dog={dog}
                    isDeleting={deletingDogId === dog.id}
                    key={dog.id}
                    onDelete={confirmDeleteDog}
                  >
                    <Link
                      asChild
                      href={{ pathname: "/dogs/[id]", params: { id: dog.id } }}
                    >
                      <Pressable
                        disabled={deletingDogId === dog.id}
                        style={styles.dogCard}
                      >
                        <View style={styles.imageFrame}>
                          <Image
                            source={dog.image}
                            style={styles.dogImage}
                            contentFit="cover"
                          />
                        </View>

                        <View style={styles.dogInfo}>
                          <View style={styles.nameRow}>
                            <Text style={styles.dogName} numberOfLines={1}>
                              {dog.name}
                            </Text>
                            <View style={styles.dogBadgeRow}>
                              <View style={styles.goalPill}>
                                <ActivityIcon
                                  size={13}
                                  color={kawaii.green}
                                  strokeWidth={2.8}
                                />
                                <Text style={styles.goalPillText}>
                                  {dog.monthlyGoalPercent}%
                                </Text>
                              </View>
                            </View>
                          </View>

                          <Text style={styles.dogMeta}>
                            {dog.breed} - {dog.dogType} - {dog.age}
                          </Text>
                          <View style={styles.walkStateRow}>
                            <View
                              style={[
                                styles.walkStateDot,
                                isDogWalking
                                  ? styles.walkStateDotActive
                                  : undefined,
                              ]}
                            />
                            <Text
                              style={[
                                styles.walkStateText,
                                isDogWalking
                                  ? styles.walkStateTextActive
                                  : undefined,
                              ]}
                              numberOfLines={1}
                            >
                              {isDogWalking ? t("dogList.walking") : t("dogList.resting")}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.chevronBox}>
                          <ChevronRight
                            size={22}
                            color={kawaii.text}
                            strokeWidth={2.8}
                          />
                        </View>
                      </Pressable>
                    </Link>
                  </SwipeDeleteRow>
                );
              })
            : null}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  authContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 34,
    backgroundColor: kawaii.background,
  },
  authCenter: {
    width: "100%",
    alignItems: "center",
    gap: 20,
  },
  authHeroCard: {
    position: "relative",
    width: "100%",
    maxWidth: 336,
    aspectRatio: 0.9,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 30,
    backgroundColor: kawaii.cardAccent,
    boxShadow: kawaii.liftShadow,
  },
  authHeroImage: {
    width: "100%",
    height: "100%",
  },
  authBadge: {
    position: "absolute",
    top: 16,
    left: 16,
    minHeight: 34,
    justifyContent: "center",
    borderRadius: 999,
    paddingHorizontal: 16,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  authBadgeText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  authTitle: {
    maxWidth: 330,
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 34,
    textAlign: "center",
  },
  authText: {
    maxWidth: 310,
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  authActions: {
    width: "100%",
    maxWidth: 310,
    alignItems: "center",
    gap: 16,
    paddingTop: 12,
  },
  authButton: {
    width: "100%",
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingHorizontal: 18,
    backgroundColor: kawaii.primary,
    boxShadow: kawaii.softShadow,
  },
  authButtonText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  authPreviewButton: {
    minHeight: 34,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  authPreviewText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  container: {
    flexGrow: 1,
    backgroundColor: kawaii.background,
  },
  topArea: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 70,
    backgroundColor: kawaii.header,
  },
  addButton: {
    position: "relative",
    minHeight: 112,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 26,
    padding: 16,
    paddingRight: 12,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.liftShadow,
  },

  addIcon: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.borderStrong,
    borderRadius: 999,
    backgroundColor: kawaii.primary,
    boxShadow: kawaii.softShadow,
  },
  addButtonText: {
    flex: 1,
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 28,
  },
  addArrow: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    backgroundColor: kawaii.cardAccent,
  },
  listSurface: {
    position: "relative",
    flexGrow: 1,
    gap: 14,
    paddingHorizontal: 18,
    paddingTop: 42,
    paddingBottom: 38,
    backgroundColor: kawaii.background,
  },
  waveSvg: {
    position: "absolute",
    top: -66,
    left: -9,
  },
  sectionHeader: {
    minHeight: 56,
    justifyContent: "center",
  },
  sectionCopy: {
    gap: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    flex: 1,
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 31,
  },
  sectionSubtitle: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 18,
  },
  sectionCountPill: {
    minWidth: 48,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    paddingHorizontal: 13,
    backgroundColor: kawaii.cardAccent,
  },
  sectionCount: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 18,
    fontVariant: ["tabular-nums"],
  },
  listRouteSvg: {
    marginBottom: 2,
  },
  dogList: {
    gap: 14,
  },
  swipeRow: {
    position: "relative",
    borderRadius: 22,
  },
  swipeCardSlot: {
    position: "relative",
    zIndex: 1,
  },
  dogCard: {
    minHeight: 106,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 22,
    padding: 11,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },

  deleteAction: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: deleteActionWidth,
    minHeight: 106,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 22,
    backgroundColor: kawaii.danger,
  },
  deleteActionDisabled: {
    opacity: 0.62,
  },
  deleteActionText: {
    color: kawaii.white,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  imageFrame: {
    width: 72,
    height: 72,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 18,
    padding: 3,
    backgroundColor: kawaii.cardAccent,
  },
  dogImage: {
    width: "100%",
    height: "100%",
    borderRadius: 11,
    backgroundColor: kawaii.surfaceWarm,
  },
  dogInfo: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dogName: {
    flexShrink: 1,
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 25,
  },
  dogBadgeRow: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  goalPill: {
    minHeight: 27,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: "#cde9bf",
    borderRadius: 999,
    paddingHorizontal: 9,
    backgroundColor: kawaii.mint,
  },
  goalPillText: {
    color: kawaii.green,
    fontFamily: fonts.bold,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  walkStateRow: {
    minHeight: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  walkStateDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: "#a3a3a3",
  },
  walkStateDotActive: {
    backgroundColor: "#16a34a",
  },
  walkStateText: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
  },
  walkStateTextActive: {
    color: kawaii.green,
  },
  dogMeta: {
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  statusCard: {
    minHeight: 190,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 22,
    padding: 18,
    backgroundColor: kawaii.surface,
    boxShadow: kawaii.softShadow,
  },
  statusIcon: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    backgroundColor: kawaii.surface,
  },
  statusIconImage: {
    width: 36,
    height: 36,
  },
  statusTitle: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 21,
    lineHeight: 25,
    textAlign: "center",
  },
  statusText: {
    maxWidth: 250,
    color: kawaii.muted,
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  statusActionButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    paddingHorizontal: 16,
    backgroundColor: kawaii.primary,
  },
  statusActionText: {
    color: kawaii.text,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  chevronBox: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: kawaii.border,
    borderRadius: 999,
    backgroundColor: kawaii.cardAccent,
  },
});
