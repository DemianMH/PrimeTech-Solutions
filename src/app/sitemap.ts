import type { MetadataRoute } from "next";
import { services, siteConfig } from "@/lib/site";
import { designProducts } from "@/lib/prime-design";
import { obra } from "@/lib/showcase";
import { diaDeHoy, equipos, revisado } from "@/lib/tienda";

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const rutas = [
    "",
    "/servicios",
    "/portafolio",
    "/prime-design",
    "/contacto",
    "/nosotros",
    "/prime-design/catalogo",
    "/prime-design/branding",
    "/prime-design/marketing",
    "/prime-design/portafolio",
    "/portafolio/juego",
    "/aviso-de-privacidad",
    "/privacidad",
    "/terminos",
    "/eliminacion-de-datos",
    ...services.map((s) => `/servicios/${s.slug}`),
    ...obra.map((p) => `/portafolio/${p.slug}`),
    ...designProducts.map((p) => `/prime-design/catalogo/${p.slug}`),
  ];
  return [
    ...rutas.map((r) => ({ url: `${siteConfig.domain}${r}` })),
    // La tienda sí cambia cada día; las fichas, solo cuando se vuelven a revisar.
    { url: `${siteConfig.domain}/tienda`, lastModified: new Date(diaDeHoy() * 86400000).toISOString().slice(0, 10) },
    ...equipos.map((e) => ({ url: `${siteConfig.domain}/tienda/${e.slug}`, lastModified: revisado.iso, images: [`${siteConfig.domain}/productos/${e.slug}.webp`] })),
  ];
}
