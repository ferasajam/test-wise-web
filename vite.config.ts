import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import { vitePrerenderPlugin } from "vite-prerender-plugin";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { services } from "./src/lib/serviceCatalog";

const pageRoutes = [
  "/",
  "/about",
  "/services",
  ...services.map((service) => `/services/${service.slug}`),
  "/projects",
  "/contact",
  "/impressum",
  "/datenschutz",
];
const localizedPrerenderRoutes = [
  "/",
  ...["de", "en", "ar"].flatMap((language) =>
    pageRoutes.map((route) => `/${language}${route === "/" ? "" : route}`),
  ),
];
const localizedDocumentDirectionPlugin: Plugin = {
  name: "localized-document-direction",
  enforce: "post",
  generateBundle(_options, bundle) {
    for (const [fileName, output] of Object.entries(bundle)) {
      if (output.type !== "asset" || !fileName.endsWith(".html")) continue;
      const language = fileName.split(/[\\/]/)[0];
      const direction = language === "ar" ? "rtl" : "ltr";
      const html = typeof output.source === "string"
        ? output.source
        : new TextDecoder().decode(output.source);
      output.source = html.replace(/<html\b([^>]*)>/i, (_match, attributes: string) => {
        const withoutDirection = attributes.replace(/\sdir=(["']).*?\1/i, "");
        return `<html${withoutDirection} dir="${direction}">`;
      });
    }
  },
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: "/",
  server: {
    host: "::",
    port: 8080,
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        notFound: path.resolve(__dirname, "404.html"),
      },
    },
  },
  plugins: [
    react(),
    vitePrerenderPlugin({
      renderTarget: "#root",
      prerenderScript: path.resolve(__dirname, "src/prerender.tsx"),
      additionalPrerenderRoutes: localizedPrerenderRoutes,
    }),
    localizedDocumentDirectionPlugin,
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
