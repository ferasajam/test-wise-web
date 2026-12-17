import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route, Navigate } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import { useLanguage } from "@/lib/i18n";

const Home = lazy(() => import("./pages/HomeEditorial"));
const About = lazy(() => import("./pages/AboutEditorial"));
const Services = lazy(() => import("./pages/ServicesEditorial"));
const ServiceDetail = lazy(() => import("./pages/ServiceDetail"));
const Projects = lazy(() => import("./pages/ProjectsEditorial"));
const Contact = lazy(() => import("./pages/ContactEditorial"));
const Legal = lazy(() => import("./pages/LegalRedesign"));
const NotFound = lazy(() => import("./pages/NotFoundRedesign"));

const queryClient = new QueryClient();

const App = () => {
  const { t } = useLanguage();

  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <ScrollToTop />
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">
          <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center" role="status"><span className="font-display text-sm font-semibold text-muted-foreground">{t("Quality1st lädt...")}</span></div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/services" element={<Services />} />
              <Route path="/services/testautomatisierung" element={<Navigate to="/services/software-testing" replace />} />
              <Route path="/services/quality-engineering" element={<Navigate to="/services/software-testing" replace />} />
              <Route path="/services/websites-webshops" element={<Navigate to="/services/website-erstellen-lassen" replace />} />
              <Route path="/services/mobile-app-entwicklung" element={<Navigate to="/services/app-entwicklung" replace />} />
              <Route path="/services/seo-google-sichtbarkeit" element={<Navigate to="/services/marketing-social-media" replace />} />
              <Route path="/services/social-media-online-marketing" element={<Navigate to="/services/marketing-social-media" replace />} />
              <Route path="/services/:slug" element={<ServiceDetail />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/insights/*" element={<Navigate to="/services" replace />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/impressum" element={<Legal />} />
              <Route path="/datenschutz" element={<Legal />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
