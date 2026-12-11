import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Archivo } from "next/font/google";
import "./base.css";
import "./sitio.css";
import { MetaPixel } from "@/components/site/MetaPixel";
import { SiteFooter, SiteHeader, WhatsAppFloat } from "@/components/site/SiteShell";
import { services, siteConfig } from "@/lib/site";

const letra = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--letra", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.domain),
  title: {
    default: "Páginas web en Guadalajara, chatbots con IA y automatización | PrimeTech",
    template: "%s | PrimeTech Solutions",
  },
  description: siteConfig.description,
  openGraph: {
    title: "PrimeTech Solutions",
    description: siteConfig.description,
    siteName: "PrimeTech Solutions",
    locale: "es_MX",
    type: "website",
    images: [{ url: "/marca/compartir.jpg", width: 1200, height: 630, alt: "PrimeTech Solutions: páginas web hechas pieza por pieza" }],
  },
  twitter: { card: "summary_large_image", images: ["/marca/compartir.jpg"] },
  manifest: "/site.webmanifest",
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = { themeColor: "#0b5fea" };

export default function RootLayout({ children }: { children: ReactNode }) {
  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${siteConfig.domain}/#negocio`,
    name: siteConfig.name,
    url: siteConfig.domain,
    email: siteConfig.email,
    telephone: `+${siteConfig.phone}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Guadalajara",
      addressRegion: "Jalisco",
      addressCountry: "MX",
    },
    areaServed: ["Guadalajara", "Zapopan", "Jalisco", "México"],
    description: siteConfig.description,
    logo: `${siteConfig.domain}/icon.svg`,
    image: `${siteConfig.domain}/marca/compartir.jpg`,
    sameAs: [siteConfig.youtube],
    makesOffer: services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.title, url: `${siteConfig.domain}/servicios/${s.slug}` } })),
  };
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.domain,
    publisher: { "@id": `${siteConfig.domain}/#negocio` },
    inLanguage: "es-MX",
  };

  return (
    <html lang="es-MX" data-scroll-behavior="smooth" className={letra.variable}>
      <body>
        <a href="#contenido" className="saltar">Ir al contenido</a>
        <MetaPixel />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <SiteHeader />
        <main id="contenido">{children}</main>
        <SiteFooter />
        <WhatsAppFloat />
      </body>
    </html>
  );
}
