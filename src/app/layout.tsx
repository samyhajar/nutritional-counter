import type { Metadata, Viewport } from "next";
import { Noto_Sans_Arabic, Urbanist } from "next/font/google";

import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { I18nProvider } from "@/lib/i18n/client";
import { localeDir } from "@/lib/i18n/locales";
import { getLocale } from "@/lib/i18n/server";

import "./globals.css";

// One family for display and text (dealt pairing "urbanist"): a single variable file carries 400 and 500.
const urbanist = Urbanist({ variable: "--font-urbanist", subsets: ["latin"], weight: "variable", display: "swap" });
// Not preloaded: it is only used when the UI is Arabic, and preloading pushed
// four font files into every page load for every language.
const notoArabic = Noto_Sans_Arabic({ variable: "--font-noto-arabic", subsets: ["arabic"], weight: ["400", "500"], preload: false });

export const metadata: Metadata = {
  title: { default: "Nutritional Counter", template: "%s · Nutritional Counter" },
  applicationName: "Nutritional Counter",
  description: "Private daily companion for nutrition, strength training and recovery.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Nutrition",
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#111111" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const dir = localeDir(locale);
  return (
    <html lang={locale} dir={dir} data-locale={locale} data-radius="round" data-buttons="solid" className={`${urbanist.variable} ${notoArabic.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale}>
          {children}
          <ServiceWorkerRegister />
        </I18nProvider>
      </body>
    </html>
  );
}
