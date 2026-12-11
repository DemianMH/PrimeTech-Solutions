import type { NombreForma } from "@/components/escena/formas";

/** Figura 3D y color de cada servicio. */
export const figuraServicio: Record<string, { forma: NombreForma; fondo: string; texto: string }> = {
  "sitios-web": { forma: "ventana", fondo: "#ffc928", texto: "#0a1330" },
  "chatbots-agentes-ia": { forma: "chat", fondo: "#0b5fea", texto: "#ffffff" },
  automatizaciones: { forma: "ciclo", fondo: "#dce8ff", texto: "#0a1330" },
  "venta-equipos": { forma: "laptop", fondo: "#dce8ff", texto: "#0a1330" },
  "reparacion-equipo": { forma: "llave", fondo: "#ffffff", texto: "#0a1330" },
  infraestructura: { forma: "red", fondo: "#0a3cb4", texto: "#ffffff" },
  nube: { forma: "nubecita", fondo: "#8cc4ff", texto: "#0a1330" },
  cctv: { forma: "camara", fondo: "#ffc928", texto: "#0a1330" },
};
/** Primero lo que más se vende. */
export const ordenServicios = ["sitios-web", "chatbots-agentes-ia", "automatizaciones", "venta-equipos", "reparacion-equipo", "infraestructura", "nube", "cctv"];
