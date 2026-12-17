import { Children, cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { localizationMessages } from "@/lib/localizationMessages";

export type Language = "de" | "en" | "ar";

export const LANGUAGE_STORAGE_KEY = "quality1st-language";
const DETECTION_STORAGE_KEY = "quality1st-country-detection-attempted";
const ARABIC_COUNTRIES = new Set([
  "DZ", "BH", "KM", "DJ", "EG", "IQ", "JO", "KW", "LB", "LY", "MR",
  "MA", "OM", "PS", "QA", "SA", "SO", "SD", "SY", "TN", "AE", "YE",
]);

export const isLanguage = (value: string): value is Language =>
  value === "de" || value === "en" || value === "ar";

const translations: Record<Exclude<Language, "de">, Record<string, string>> = localizationMessages;

const languageCodes: Record<Language, string> = {
  de: "de-DE",
  en: "en",
  ar: "ar",
};

export const getLanguageFromPath = (path: string): Language | null => {
  const match = path.match(/^\/(de|en|ar)(?:\/|$)/);
  return match ? (match[1] as Language) : null;
};

export const stripLanguagePrefix = (path: string): string => {
  const stripped = path.replace(/^\/(de|en|ar)(?=\/|$)/, "");
  return stripped || "/";
};

export const localizedPath = (language: Language, path: string): string =>
  `/${language}${stripLanguagePrefix(path) === "/" ? "/" : stripLanguagePrefix(path)}`;

export const languageForCountry = (country: string): Language => {
  const code = country.toUpperCase();
  if (code === "DE" || code === "AT") return "de";
  if (ARABIC_COUNTRIES.has(code)) return "ar";
  return "en";
};

const translateText = (text: string, language: Language): string => {
  if (language === "de") return text;
  const catalog = translations[language];
  if (!Object.prototype.hasOwnProperty.call(catalog, text.trim())) {
    const seoSuffix = " | Quality1st";
    if (text.trim().endsWith(seoSuffix)) {
      const sourceTitle = text.trim().slice(0, -seoSuffix.length);
      if (Object.prototype.hasOwnProperty.call(catalog, sourceTitle)) {
        return `${catalog[sourceTitle]}${seoSuffix}`;
      }
    }
    return text;
  }
  const translated = catalog[text.trim()];
  const leading =
    /^[.,;:!?]+$/.test(translated) ? "" : text.match(/^\s*/)?.[0] ?? "";
  const trailing = text.match(/\s*$/)?.[0] ?? "";
  return `${leading}${translated}${trailing}`;
};

type LanguageContextValue = {
  language: Language;
  languageCode: string;
  direction: "ltr" | "rtl";
  selectLanguage: (language: Language) => void;
  t: (text: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

type LanguageProviderProps = {
  children: ReactNode;
  initialLanguage: Language;
  detectInitialLanguage?: boolean;
};

export const LanguageProvider = ({
  children,
  initialLanguage,
  detectInitialLanguage = false,
}: LanguageProviderProps) => {
  const location = useLocation();
  const [language, setLanguage] = useState(initialLanguage);
  const detectionAttempted = useRef(false);
  const manuallySelected = useRef(false);

  useEffect(() => {
    document.documentElement.lang = languageCodes[language];
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const selectLanguage = useCallback((nextLanguage: Language) => {
    manuallySelected.current = true;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    } catch (error) {
      console.warn("Could not save the selected language.", error);
    }

    setLanguage(nextLanguage);
    window.location.assign(localizedPath(nextLanguage, location.pathname) + location.search + location.hash);
  }, [location.hash, location.pathname, location.search]);

  useEffect(() => {
    if (!detectInitialLanguage || detectionAttempted.current) return;

    try {
      if (window.localStorage.getItem(LANGUAGE_STORAGE_KEY)) return;
      if (window.localStorage.getItem(DETECTION_STORAGE_KEY)) return;
      window.localStorage.setItem(DETECTION_STORAGE_KEY, "true");
    } catch (error) {
      console.warn("Could not access language preference storage; continuing with one-time country detection.", error);
    }

    detectionAttempted.current = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 2500);

    fetch("/cdn-cgi/trace", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Country lookup returned ${response.status}.`);
        const trace = await response.text();
        const country = trace.match(/(?:^|\n)loc=([A-Z]{2})(?:\n|$)/)?.[1];
        if (!country) throw new Error("The hosting provider did not return a country code.");
        return languageForCountry(country);
      })
      .then((detectedLanguage) => {
        if (manuallySelected.current) return;
        try {
          if (window.localStorage.getItem(LANGUAGE_STORAGE_KEY)) return;
          window.localStorage.setItem(LANGUAGE_STORAGE_KEY, detectedLanguage);
        } catch (error) {
          console.warn("Could not save the detected language preference.", error);
        }
        setLanguage(detectedLanguage);
        const target = localizedPath(detectedLanguage, location.pathname) + location.search + location.hash;
        if (detectedLanguage !== language) window.location.replace(target);
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.warn("Country-based language detection failed; using English.", error);
        }
        try {
          if (!window.localStorage.getItem(LANGUAGE_STORAGE_KEY)) {
            window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");
          }
        } catch (storageError) {
          console.warn("Could not save the English fallback language.", storageError);
        }
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [detectInitialLanguage, language, location.hash, location.pathname, location.search]);

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    languageCode: languageCodes[language],
    direction: language === "ar" ? "rtl" : "ltr",
    selectLanguage,
    t: (text) => translateText(text, language),
  }), [language, selectLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = (): LanguageContextValue => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider.");
  return context;
};

const translateNode = (node: ReactNode, language: Language): ReactNode => {
  if (typeof node === "string") return translateText(node, language);
  if (Array.isArray(node)) return Children.map(node, (child) => translateNode(child, language));
  if (!isValidElement(node)) return node;

  const element = node as ReactElement<{ children?: ReactNode; [key: string]: unknown }>;
  const translatedProps: Record<string, unknown> = {};
  for (const property of ["aria-label", "title", "placeholder", "alt", "aria-description"]) {
    const value = element.props[property];
    if (typeof value === "string") translatedProps[property] = translateText(value, language);
  }

  return cloneElement(element, {
    ...translatedProps,
    children: translateNode(element.props.children, language),
  });
};

export const Translate = ({ children }: { children: ReactNode }) => {
  const { language } = useLanguage();
  return <>{translateNode(children, language)}</>;
};
