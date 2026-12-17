import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import { getLanguageFromPath, isLanguage, LANGUAGE_STORAGE_KEY, localizedPath, LanguageProvider, type Language } from './lib/i18n'
import './index.css'

const root = document.getElementById("root");

if (!root) throw new Error("Missing app root");

const explicitLanguage = getLanguageFromPath(window.location.pathname);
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

const initialLanguage = explicitLanguage ?? savedLanguage ?? "en";
const shouldDetectInitialLanguage = !explicitLanguage && !savedLanguage;
if (!explicitLanguage) {
	const localizedUrl = localizedPath(initialLanguage, window.location.pathname) + window.location.search + window.location.hash;
	window.history.replaceState(null, "", localizedUrl);
}
if (explicitLanguage && !savedLanguage) {
	try {
		window.localStorage.setItem(LANGUAGE_STORAGE_KEY, explicitLanguage);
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
	<BrowserRouter basename={`/${initialLanguage}`}>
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
