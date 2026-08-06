import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Localization from "expo-localization";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";

import {
  translations,
  type AppLanguage,
  type LanguagePreference,
  type TranslationKey,
} from "@/src/i18n/translations";

const LANGUAGE_STORAGE_KEY = "tunkdog.languagePreference";

type TranslateParams = Record<string, string | number>;

type I18nContextValue = {
  language: AppLanguage;
  preference: LanguagePreference;
  systemLanguage: AppLanguage;
  setLanguagePreference: (preference: LanguagePreference) => Promise<void>;
  t: (key: TranslationKey, params?: TranslateParams) => string;
  getLanguageName: (language: AppLanguage) => string;
  getPreferenceName: (preference: LanguagePreference) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

const isLanguagePreference = (value: unknown): value is LanguagePreference =>
  value === "system" || value === "en" || value === "zh" || value === "es";

const resolveSystemLanguage = (): AppLanguage => {
  const locale = Localization.getLocales()[0];
  const languageCode = locale?.languageCode?.toLowerCase();
  const languageTag = locale?.languageTag?.toLowerCase() ?? "";
  const language = languageCode || languageTag.split("-")[0];

  if (language === "en" || language === "zh" || language === "es") {
    return language;
  }

  return "es";
};

const interpolate = (text: string, params?: TranslateParams) => {
  if (!params) {
    return text;
  }

  return text.replace(/\{(\w+)\}/g, (match, key) =>
    params[key] === undefined ? match : String(params[key]),
  );
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<LanguagePreference>("system");
  const [systemLanguage, setSystemLanguage] =
    useState<AppLanguage>(resolveSystemLanguage);

  useEffect(() => {
    let mounted = true;

    void AsyncStorage.getItem(LANGUAGE_STORAGE_KEY).then((storedPreference) => {
      if (mounted && isLanguagePreference(storedPreference)) {
        setPreference(storedPreference);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setSystemLanguage(resolveSystemLanguage());
      }
    });

    return () => subscription.remove();
  }, []);

  const language = preference === "system" ? systemLanguage : preference;

  const setLanguagePreference = useCallback(
    async (nextPreference: LanguagePreference) => {
      setPreference(nextPreference);
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, nextPreference);
    },
    [],
  );

  const t = useCallback(
    (key: TranslationKey, params?: TranslateParams) => {
      const message = translations[language][key] ?? translations.es[key] ?? key;
      return interpolate(message, params);
    },
    [language],
  );

  const getLanguageName = useCallback(
    (nextLanguage: AppLanguage) => {
      if (nextLanguage === "en") {
        return t("common.english");
      }

      if (nextLanguage === "zh") {
        return t("common.chinese");
      }

      return t("common.spanish");
    },
    [t],
  );

  const getPreferenceName = useCallback(
    (nextPreference: LanguagePreference) =>
      nextPreference === "system"
        ? t("common.system")
        : getLanguageName(nextPreference),
    [getLanguageName, t],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      preference,
      systemLanguage,
      setLanguagePreference,
      t,
      getLanguageName,
      getPreferenceName,
    }),
    [
      getLanguageName,
      getPreferenceName,
      language,
      preference,
      setLanguagePreference,
      systemLanguage,
      t,
    ],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => {
  const value = useContext(I18nContext);

  if (!value) {
    throw new Error("useI18n must be used inside I18nProvider");
  }

  return value;
};

export type { AppLanguage, LanguagePreference, TranslationKey };
