import { renderToReadableStream } from "react-dom/server.browser";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";
import { getSeoHead, SeoCollectorContext, type SeoProps } from "./components/Seo";
import { getLanguageFromPath, localizedPath, LanguageProvider } from "./lib/i18n";

const renderRoute = (url: string, collectSeo: (props: SeoProps) => void) =>
  (async () => {
    const language = getLanguageFromPath(url) ?? "en";
    const localizedUrl = getLanguageFromPath(url) ? url : localizedPath(language, url);
    const stream = await renderToReadableStream(
      <SeoCollectorContext.Provider value={collectSeo}>
        <StaticRouter basename={`/${language}`} location={localizedUrl}>
          <LanguageProvider initialLanguage={language}>
            <App />
          </LanguageProvider>
        </StaticRouter>
      </SeoCollectorContext.Provider>,
    );
    await stream.allReady;
    return new Response(stream).text();
  })();

export async function prerender({ url }: { url: string }) {
  let pageSeo: SeoProps = {};
  const html = await renderRoute(url, (props) => {
    pageSeo = props;
  });
  const { parseLinks } = await import("vite-prerender-plugin/parse");

  return {
    html,
    links: new Set(parseLinks(html)),
    head: getSeoHead(pageSeo),
  };
}