import { createContext, useContext, useEffect } from "react";
import { localizedPath, useLanguage, type Language } from "@/lib/i18n";

export const SITE_NAME = "Quality1st";
export const SITE_URL = "https://quality-1st.de";
export const SITE_SOCIAL_IMAGE = `${SITE_URL}/quality1st-social.jpg`;

const DEFAULT_TITLE = "IT-Dienstleistungen für Unternehmen | Quality1st";
const DEFAULT_DESCRIPTION =
  "IT-Dienstleister aus Deutschland für Unternehmen: Websites, Apps, Google-Sichtbarkeit und Social Media für Salons, Umzugsfirmen und lokale Betriebe.";
const DEFAULT_KEYWORDS = [
  "Quality1st",
  "IT-Dienstleistungen",
  "IT-Dienstleister für Unternehmen",
  "IT Dienstleistungen in der Nähe",
  "Website erstellen lassen",
  "Webdesign für Unternehmen",
  "SEO für lokale Unternehmen",
  "Google-Unternehmensprofil",
  "Social Media Marketing",
  "App Entwicklung",
];

const CONTACT_EMAIL = "info@quality-1st.de";
const CONTACT_PHONE = "+49 170 5975430";

type StructuredData = Record<string, unknown>;

export type SeoProps = {
  title?: string;
  description?: string;
  path?: string;
  keywords?: string[];
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  noindex?: boolean;
  structuredData?: StructuredData | StructuredData[];
  language?: Language;
};

export const SeoCollectorContext = createContext<((props: SeoProps) => void) | null>(null);

export const getSeoHead = (props: SeoProps = {}) => {
  const language = props.language ?? "de";
  const title = props.title ?? DEFAULT_TITLE;
  const description = props.description ?? DEFAULT_DESCRIPTION;
  const path = localizedPath(language, props.path ?? "/");
  const keywords = props.keywords ?? DEFAULT_KEYWORDS;
  const image = props.image ?? SITE_SOCIAL_IMAGE;
  const imageAlt = props.imageAlt ?? `${SITE_NAME} Vorschau`;
  const type = props.type ?? "website";
  const canonicalUrl = getCanonicalUrl(path);
  const imageUrl = image.startsWith("http") ? image : getAbsoluteAssetUrl(image);
  const robotsContent = props.noindex
    ? "noindex, nofollow"
    : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";
  const meta = (name: string, content: string, attribute = "name") => ({
    type: "meta",
    props: { [attribute]: name, content },
  });
  const elements: Array<{ type: string; props: Record<string, string> }> = [
    meta("description", description),
    meta("keywords", keywords.join(", ")),
    meta("author", SITE_NAME),
    meta("application-name", SITE_NAME),
    meta("robots", robotsContent),
    meta("og:title", title, "property"),
    meta("og:description", description, "property"),
    meta("og:type", type, "property"),
    meta("og:url", canonicalUrl, "property"),
    meta("og:site_name", SITE_NAME, "property"),
    meta("og:locale", language === "de" ? "de_DE" : language === "ar" ? "ar_AR" : "en_US", "property"),
    meta("og:image", imageUrl, "property"),
    meta("og:image:alt", imageAlt, "property"),
    meta("twitter:card", "summary_large_image"),
    meta("twitter:title", title),
    meta("twitter:description", description),
    meta("twitter:image", imageUrl),
    meta("twitter:image:alt", imageAlt),
    { type: "link", props: { rel: "canonical", href: canonicalUrl } },
    ...(["de", "en", "ar"] as const).map((alternateLanguage) => ({
      type: "link",
      props: {
        rel: "alternate",
        hreflang: alternateLanguage === "de" ? "de-DE" : alternateLanguage,
        href: getCanonicalUrl(localizedPath(alternateLanguage, props.path ?? "/")),
      },
    })),
    {
      type: "link",
      props: {
        rel: "alternate",
        hreflang: "x-default",
        href: getCanonicalUrl(localizedPath("en", props.path ?? "/")),
      },
    },
  ];
  const structuredData = props.structuredData
    ? Array.isArray(props.structuredData)
      ? props.structuredData
      : [props.structuredData]
    : [];

  for (const entry of structuredData) {
    elements.push({
      type: "script",
      props: {
        type: "application/ld+json",
        "data-managed-seo": "true",
        children: JSON.stringify(entry).replace(/</g, "\\u003c"),
      },
    });
  }

  return {
    lang: language === "de" ? "de-DE" : language,
    dir: language === "ar" ? "rtl" : "ltr",
    title,
    elements: new Set(elements),
  };
};

const ensureMeta = (selector: string, attributes: Record<string, string>) => {
  let element = document.head.querySelector(selector) as HTMLMetaElement | null;

  if (!element) {
    element = document.createElement("meta");
    Object.entries(attributes).forEach(([key, value]) => element?.setAttribute(key, value));
    document.head.appendChild(element);
  }

  return element;
};

const ensureLink = (selector: string, attributes: Record<string, string>) => {
  let element = document.head.querySelector(selector) as HTMLLinkElement | null;

  if (!element) {
    element = document.createElement("link");
    Object.entries(attributes).forEach(([key, value]) => element?.setAttribute(key, value));
    document.head.appendChild(element);
  }

  return element;
};

export const getCanonicalUrl = (path = "/") => new URL(path, SITE_URL).toString();

export const getAbsoluteAssetUrl = (path = "/") => new URL(path, SITE_URL).toString();

export const getOrganizationStructuredData = (): StructuredData => ({
  "@context": "https://schema.org",
  "@type": ["Organization", "ProfessionalService"],
  name: SITE_NAME,
  url: SITE_URL,
  description:
    "Quality1st ist ein IT-Dienstleister aus Deutschland für Unternehmen und Selbstständige. Das Angebot umfasst Websites, Apps, lokale Google-Sichtbarkeit, SEO und Social Media.",
  email: CONTACT_EMAIL,
  telephone: CONTACT_PHONE,
  address: {
    "@type": "PostalAddress",
    streetAddress: "Corrensstr. 88",
    postalCode: "48149",
    addressLocality: "Münster",
    addressCountry: "DE",
  },
  areaServed: { "@type": "Country", name: "Deutschland" },
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    email: CONTACT_EMAIL,
    telephone: CONTACT_PHONE,
    availableLanguage: ["de", "en", "ar"],
  },
  sameAs: ["https://www.linkedin.com/company/quality1stde"],
  knowsAbout: [
    "Webdesign für Unternehmen",
    "IT-Dienstleistungen für Unternehmen",
    "IT-Dienstleister in Münster",
    "Websites und Webshops",
    "Mobile Apps",
    "Lokale Suchmaschinenoptimierung",
    "Google-Unternehmensprofile",
    "Social Media Marketing",
    "Online-Marketing",
    "Individuelle Softwareentwicklung",
    "Softwarequalität",
  ],
});

export const getWebsiteStructuredData = (): StructuredData => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  alternateName: "quality-1st.de",
  url: SITE_URL,
  inLanguage: "de-DE",
  publisher: {
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
  },
});

const Seo = ({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  path = "/",
  keywords = DEFAULT_KEYWORDS,
  image = SITE_SOCIAL_IMAGE,
  imageAlt = `${SITE_NAME} Vorschau`,
  type = "website",
  noindex = false,
  structuredData,
}: SeoProps) => {
  const { language, t } = useLanguage();
  const collector = useContext(SeoCollectorContext);
  const localizedStructuredData = structuredData
    ? (Array.isArray(structuredData) ? structuredData : [structuredData]).map((entry) => {
        const localize = (value: unknown): unknown => {
          if (typeof value === "string") {
            if (value.startsWith(SITE_URL)) {
              const url = new URL(value);
              url.pathname = localizedPath(language, url.pathname);
              return url.toString();
            }
            if (value === "de-DE") return language === "de" ? "de-DE" : language;
            return t(value);
          }
          if (Array.isArray(value)) return value.map(localize);
          if (value && typeof value === "object") {
            return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, localize(child)]));
          }
          return value;
        };
        return localize(entry) as StructuredData;
      })
    : undefined;
  const localizedSeoProps = {
    title: t(title),
    description: t(description),
    path: localizedPath(language, path),
    keywords: keywords.map(t),
    image,
    imageAlt: t(imageAlt),
    type,
    noindex,
    structuredData: localizedStructuredData,
    language,
  };
  collector?.(localizedSeoProps);

  useEffect(() => {
    const localizedSeoPath = localizedPath(language, path);
    const canonicalUrl = getCanonicalUrl(localizedSeoPath);
    const imageUrl = image.startsWith("http") ? image : getAbsoluteAssetUrl(image);
    const robotsContent = noindex
      ? "noindex, nofollow"
      : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";

    document.documentElement.lang = language === "de" ? "de-DE" : language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.title = t(title);

    ensureMeta('meta[name="description"]', { name: "description" }).content = t(description);
    ensureMeta('meta[name="keywords"]', { name: "keywords" }).content = keywords.map(t).join(", ");
    ensureMeta('meta[name="author"]', { name: "author" }).content = SITE_NAME;
    ensureMeta('meta[name="application-name"]', { name: "application-name" }).content = SITE_NAME;
    ensureMeta('meta[name="robots"]', { name: "robots" }).content = robotsContent;
    ensureMeta('meta[property="og:title"]', { property: "og:title" }).content = t(title);
    ensureMeta('meta[property="og:description"]', { property: "og:description" }).content = t(description);
    ensureMeta('meta[property="og:type"]', { property: "og:type" }).content = type;
    ensureMeta('meta[property="og:url"]', { property: "og:url" }).content = canonicalUrl;
    ensureMeta('meta[property="og:site_name"]', { property: "og:site_name" }).content = SITE_NAME;
    ensureMeta('meta[property="og:locale"]', { property: "og:locale" }).content = language === "de" ? "de_DE" : language === "ar" ? "ar_AR" : "en_US";
    ensureMeta('meta[property="og:image"]', { property: "og:image" }).content = imageUrl;
    ensureMeta('meta[property="og:image:alt"]', { property: "og:image:alt" }).content = t(imageAlt);
    ensureMeta('meta[name="twitter:card"]', { name: "twitter:card" }).content = "summary_large_image";
    ensureMeta('meta[name="twitter:title"]', { name: "twitter:title" }).content = t(title);
    ensureMeta('meta[name="twitter:description"]', { name: "twitter:description" }).content = t(description);
    ensureMeta('meta[name="twitter:image"]', { name: "twitter:image" }).content = imageUrl;
    ensureMeta('meta[name="twitter:image:alt"]', { name: "twitter:image:alt" }).content = t(imageAlt);

    ensureLink('link[rel="canonical"]', { rel: "canonical" }).href = canonicalUrl;
    const languageAlternates = [
      { hreflang: "de-DE", language: "de" as const },
      { hreflang: "en", language: "en" as const },
      { hreflang: "ar", language: "ar" as const },
      { hreflang: "x-default", language: "en" as const },
    ];
    languageAlternates.forEach(({ hreflang, language: alternateLanguage }) => {
      ensureLink(`link[rel="alternate"][hreflang="${hreflang}"]`, {
        rel: "alternate",
        hreflang,
      }).href = getCanonicalUrl(localizedPath(alternateLanguage, path));
    });

    document.head
      .querySelectorAll('script[data-managed-seo="true"]')
      .forEach((element) => element.remove());

    if (localizedStructuredData) {
      localizedStructuredData.forEach((entry) => {
        const script = document.createElement("script");
        script.type = "application/ld+json";
        script.dataset.managedSeo = "true";
        script.textContent = JSON.stringify(entry);
        document.head.appendChild(script);
      });
    }
  }, [description, image, imageAlt, keywords, language, localizedStructuredData, noindex, path, t, title, type]);

  return null;
};

export default Seo;