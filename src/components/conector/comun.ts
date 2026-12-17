import { FaFacebook, FaInstagram, FaWhatsapp } from "react-icons/fa";
import type { Textos } from "@/lib/conector/textos";

export type CanalVista = { id: string; tipo: "facebook" | "instagram" | "whatsapp"; nombre: string; estado: string; detalle: string | null; coexistencia: boolean };
export type Datos = { id: string; nombre: string; bandeja: boolean; canales: CanalVista[] };
type Resp = { ok: boolean; msg?: string } & Record<string, unknown>;

export const ICONOS = { facebook: FaFacebook, instagram: FaInstagram, whatsapp: FaWhatsapp };

export async function pedir(enlace: string, t: Textos, datos: Record<string, unknown>): Promise<Resp> {
  try {
    const r = await fetch("/api/conector/cliente", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enlace, ...datos }) });
    return await r.json();
  } catch {
    return { ok: false, msg: t.falla };
  }
}
