import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import { getLanguageFromPath, isLanguage, LANGUAGE_SOURCE_STORAGE_KEY, LANGUAGE_STORAGE_KEY, LEGACY_DETECTION_STORAGE_KEY, localizedPath, stripLanguagePrefix, LanguageProvider, type Language } from './lib/i18n'
import './index.css'

const root = document.getElementById("root");

if (!root) throw new Error("Missing app root");

let savedLanguage: Language | null = null;
try {
	const storedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
	savedLanguage = storedLanguage && isLanguage(storedLanguage) ? storedLanguage : null;
	if (storedLanguage && !savedLanguage) {
		window.localStorage.removeItem(LANGUAGE_STORAGE_KEY);
		window.localStorage.removeItem("quality1st-country-detection-attempted");
	}
} catch (error) {
	console.warn("Could not read the saved language preference.", error);
}

const pathLanguage = getLanguageFromPath(window.location.pathname);
let isLegacyEnglishFallback = false;
try {
	isLegacyEnglishFallback =
		savedLanguage === "en" &&
		window.localStorage.getItem(LEGACY_DETECTION_STORAGE_KEY) === "true" &&
		window.localStorage.getItem(LANGUAGE_SOURCE_STORAGE_KEY) !== "manual" &&
		(pathLanguage === "en" || pathLanguage === null);
} catch (error) {
	console.warn("Could not check the saved language detection state.", error);
}

if (isLegacyEnglishFallback) {
	try {
		window.localStorage.removeItem(LANGUAGE_STORAGE_KEY);
		window.localStorage.removeItem(LANGUAGE_SOURCE_STORAGE_KEY);
		window.localStorage.removeItem(LEGACY_DETECTION_STORAGE_KEY);
		savedLanguage = null;
		window.history.replaceState(
			null,
			"",
			stripLanguagePrefix(window.location.pathname) + window.location.search + window.location.hash,
		);
	} catch (error) {
		console.warn("Could not reset the previously saved English fallback.", error);
	}
}

const explicitLanguage = isLegacyEnglishFallback ? null : pathLanguage;
const initialLanguage = explicitLanguage ?? savedLanguage ?? "en";
const shouldDetectInitialLanguage = !explicitLanguage && !savedLanguage;
if (savedLanguage && !explicitLanguage) {
	const localizedUrl = localizedPath(initialLanguage, window.location.pathname) + window.location.search + window.location.hash;
	window.history.replaceState(null, "", localizedUrl);
}
if (explicitLanguage && !savedLanguage) {
	try {
		window.localStorage.setItem(LANGUAGE_STORAGE_KEY, explicitLanguage);
		window.localStorage.setItem(LANGUAGE_SOURCE_STORAGE_KEY, "manual");
		window.localStorage.removeItem(LEGACY_DETECTION_STORAGE_KEY);
	} catch (error) {
		console.warn("Could not save the language selected in the URL.", error);
	}
}
const requestedLanguageCode = initialLanguage === "de" ? "de-DE" : initialLanguage;
const prerenderedLanguageCode = document.documentElement.lang;
const prerenderedDirection = document.documentElement.dir;
document.documentElement.lang = requestedLanguageCode;
document.documentElement.dir = initialLanguage === "ar" ? "rtl" : "ltr";
const canHydrate =
	prerenderedLanguageCode === requestedLanguageCode &&
	prerenderedDirection === (initialLanguage === "ar" ? "rtl" : "ltr");

const app = (
	<BrowserRouter basename={explicitLanguage || savedLanguage ? `/${initialLanguage}` : undefined}>
		<LanguageProvider initialLanguage={initialLanguage} detectInitialLanguage={shouldDetectInitialLanguage}>
			<App />
		</LanguageProvider>
	</BrowserRouter>
);

if (root.hasChildNodes() && canHydrate) {
	hydrateRoot(root, app);
} else {
	createRoot(root).render(app);
}
