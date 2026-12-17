import { siteConfig } from "@/lib/site";

export const GALLETA = "cx_estado";
/** Dirección pública del sitio. Tiene que ser idéntica a la registrada en Meta. */
export const SITIO = process.env.CONECTOR_SITIO || siteConfig.domain;
export const REGRESO = `${SITIO}/api/conector/regreso`;
export const esEnlace = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f]{64}$/.test(s);
