import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Montserrat, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./v7.css";
import "./v8.css";
import "./v9.css";
import "./prime-design.css";
import "./hero.css";
import "./arcade.css";
import "./mobile.css";
import "./navidad.css";
import "./portfolio2.css";
import "./marca.css";
import { MetaPixel } from "@/components/site/MetaPixel";
import { SiteFooter, SiteHeader, WhatsAppFloat } from "@/components/site/SiteShell";
import { siteConfig } from "@/lib/site";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });
const marca = Montserrat({ subsets: ["latin"], variable: "--font-marca", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.domain),
  title: {
    default: "Diseño web, chatbots IA y automatización en Guadalajara | PrimeTech Solutions",
    template: "%s | PrimeTech Solutions",
  },
  description: siteConfig.description,
  keywords: [
    "PrimeTech Solutions",
    "automatización de procesos",
    "sitios web Guadalajara",
    "chatbots IA México",
    "infraestructura de redes",
    "soporte técnico para empresas",
    "servicios tecnológicos Jalisco",
    "impresiones Guadalajara",
    "diseño gráfico para negocios",
    "marketing digital para redes",
  ],
  openGraph: {
    title: "PrimeTech Solutions",
    description: siteConfig.description,
    siteName: "PrimeTech Solutions",
    locale: "es_MX",
    type: "website",
    images: [{ url: "/marca/compartir.jpg", width: 1200, height: 630, alt: "PrimeTech Solutions: tu negocio en internet, bien hecho" }],
  },
  twitter: { card: "summary_large_image", images: ["/marca/compartir.jpg"] },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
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
    logo: `${siteConfig.domain}/logo-color.png`,
    image: `${siteConfig.domain}/marca/compartir.jpg`,
    sameAs: [siteConfig.youtube],
  };
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.domain,
    inLanguage: "es-MX",
  };

  return (
    <html lang="es-MX" data-scroll-behavior="smooth" className={`${inter.variable} ${grotesk.variable} ${marca.variable}`}>
      <body>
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
        <main>{children}</main>
        <SiteFooter />
        <WhatsAppFloat />
      </body>
    </html>
  );
}
