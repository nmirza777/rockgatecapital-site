import { Newsreader, Archivo } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LeadAssistant from "@/components/LeadAssistant";
import CookieConsent from "@/components/CookieConsent";
import BookingConversion from "@/components/BookingConversion";
import { basePath } from "@/lib/basePath";
import { siteConfig } from "@/lib/siteConfig";
import { consentDefaultScript, gtmHeadScript } from "@/lib/tracking";

// Tag Manager loads only in the live build, so local development does not
// send visits to the container.
const loadGtm = Boolean(siteConfig.gtmId) && process.env.NODE_ENV === "production";

const newsreader = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-serif",
  display: "swap",
});

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://rockgatecapital.co.uk"),
  title: `${siteConfig.companyName} | Specialist Property Finance`,
  description:
    "Mortgage advice and specialist property finance across residential mortgages, buy-to-let, bridging and commercial finance.",
  openGraph: {
    title: `${siteConfig.companyName} | Specialist Property Finance`,
    description: "Specialist property finance, arranged properly.",
    type: "website",
    url: "https://rockgatecapital.co.uk/",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: `${siteConfig.companyName} — Specialist property finance, arranged properly.`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.companyName} | Specialist Property Finance`,
    description: "Specialist property finance, arranged properly.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: `${basePath}/favicon.svg`,
  },
};

export const viewport = {
  themeColor: "#0F241F",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${newsreader.variable} ${archivo.variable}`}>
      {/* Plain inline scripts, written straight into the static HTML head so they
          run before anything else. (next/script's beforeInteractive defers them
          until Next's own runtime has loaded, which is too late for Tag Manager.)
          Order matters: consent defaults first, then Tag Manager. */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: consentDefaultScript() }} />
        {loadGtm && <script dangerouslySetInnerHTML={{ __html: gtmHeadScript(siteConfig.gtmId) }} />}
      </head>
      <body>
        {loadGtm && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${siteConfig.gtmId}`}
              title="Google Tag Manager"
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        )}
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Header />
        {children}
        <Footer />
        <CookieConsent />
        <BookingConversion />
        <LeadAssistant />
        <Script src="https://assets.calendly.com/assets/external/widget.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}
