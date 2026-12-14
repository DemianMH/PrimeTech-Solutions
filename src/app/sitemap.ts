import type { MetadataRoute } from "next";
import { services, siteConfig } from "@/lib/site";
import { designProducts } from "@/lib/prime-design";
import { obra } from "@/lib/showcase";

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
  return rutas.map((r) => ({ url: `${siteConfig.domain}${r}` }));
}
