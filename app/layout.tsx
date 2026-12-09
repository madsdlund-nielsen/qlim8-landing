import type { Metadata } from "next";
import localFont from "next/font/local";
import "../src/index.css";
import { CookieConsent } from "@/components/CookieConsent";
import { DemoDialog } from "@/components/public/DemoDialog";
import { SlideIn } from "@/components/public/SlideIn";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { Toaster } from "@/components/ui/toaster";
import { SelfServeProvider } from "@/components/public/SelfServeContext";
import { fetchPublicPackages } from "@/lib/packages";
import { isSelfServe } from "@/lib/packageView";

// The design system's two typefaces, from design-system/fonts (the files in
// design-system/tokens.json: type.fonts). Source Sans 3 is the text face,
// Fraunces the display face for H1 to H3. Self-hosted by next/font, so no
// request goes to Google and the CSP needs nothing new.
const sourceSans = localFont({
  src: [{ path: "../design-system/fonts/SourceSans3-latin.woff2", weight: "400 600", style: "normal" }],
  display: "swap",
  variable: "--app-font-sans",
});

const fraunces = localFont({
  src: [{ path: "../design-system/fonts/Fraunces-latin.woff2", weight: "400 600", style: "normal" }],
  display: "swap",
  variable: "--app-font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://qlim8.com"),
  title: {
    default: "qlim8 - ESG er nemt",
    template: "%s | qlim8",
  },
  description:
    // No call to action: this is the fallback for every page without its own
    // description, and whether that is "Book en demo" or "Kom gratis i gang"
    // depends on the app's catalog (src/lib/packageView.ts: isSelfServe).
    "Dansk ESG-platform: automatisk scope 1-3, VS-rapport (tidl. VSME) på 10 minutter, hosting i EU. Spørg dine tal i Claude eller ChatGPT via vores MCP-server.",
  keywords: [
    "klimaregnskab",
    "ESG",
    "VS",
    "VS-rapport",
    "VSME",
    "VSME-rapport",
    "scope 3",
    "CSRD",
    "L193",
    "SMV",
    "bæredygtighed",
    "Danmark",
    "MCP",
    "MCP server",
    "Model Context Protocol",
    "AI-agent",
  ],
  authors: [{ name: "qlim8" }],
  creator: "qlim8",
  publisher: "qlim8",
  openGraph: {
    siteName: "qlim8",
    locale: "da_DK",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    creator: "@qlim8",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-light.png", media: "(prefers-color-scheme: light)" },
      { url: "/favicon-dark.png", media: "(prefers-color-scheme: dark)" },
    ],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // One boolean for the header: does the catalog sell anything by itself?
  // Cached and revalidated with the package page (tag "packages").
  const selfServe = isSelfServe(await fetchPublicPackages());
  return (
    <html lang="da" className={`${sourceSans.variable} ${fraunces.variable}`}>
      {/* No app-wide client provider beyond that boolean: the site is Danish-
          only and server-rendered. The I18nProvider that used to wrap this
          shipped a 300 KB, eight-language dictionary to every visitor and
          fetched CMS overrides from the browser on every page, and nothing
          consumed it. */}
      <body>
        <SelfServeProvider value={selfServe}>{children}</SelfServeProvider>
        <CookieConsent />
        <DemoDialog />
        <SlideIn />
        <SiteAnalytics />
        <Toaster />
      </body>
    </html>
  );
}
