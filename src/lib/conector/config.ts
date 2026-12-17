// Datos públicos de la app de Meta. La clave secreta vive solo en la variable META_APP_SECRET del servidor.
export const APP_ID = "1352456573636647";
export const VERSION = "v27.0";
/** Configuraciones de «Inicio de sesión con Facebook para empresas». */
export const CONFIG_PAGINAS = process.env.META_CONFIG_PAGINAS || "1135866539260840";
export const CONFIG_WHATSAPP = process.env.META_CONFIG_WHATSAPP || "2074727963061569";

export const TIPOS: Record<string, { nombre: string; color: string }> = {
  facebook: { nombre: "Facebook", color: "#0b5fea" },
  instagram: { nombre: "Instagram", color: "#c2257a" },
  whatsapp: { nombre: "WhatsApp", color: "#12a150" },
};
