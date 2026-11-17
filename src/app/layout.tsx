import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Arabic } from "next/font/google";

import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { I18nProvider } from "@/lib/i18n/client";
import { localeDir } from "@/lib/i18n/locales";
import { getLocale } from "@/lib/i18n/server";

import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Not preloaded: it is only used when the UI is Arabic, and preloading pushed
// four font files into every page load for every language.
const notoArabic = Noto_Sans_Arabic({ variable: "--font-noto-arabic", subsets: ["arabic"], weight: ["400", "500", "600", "700"], preload: false });

export const metadata: Metadata = {
  title: { default: "Nutritional Counter", template: "%s · Nutritional Counter" },
  applicationName: "Nutritional Counter",
  description: "Private daily companion for nutrition, strength training and recovery.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Nutrition",
    statusBarStyle: "black-translucent",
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
    { media: "(prefers-color-scheme: dark)", color: "#171a24" },
    { media: "(prefers-color-scheme: light)", color: "#faf9f6" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const dir = localeDir(locale);
  return (
    <html lang={locale} dir={dir} data-locale={locale} className={`${geistSans.variable} ${geistMono.variable} ${notoArabic.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale}>
          {children}
          <ServiceWorkerRegister />
        </I18nProvider>
      </body>
    </html>
  );
}
