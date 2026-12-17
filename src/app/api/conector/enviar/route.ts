import { NextResponse } from "next/server";
import { cx, type Canal } from "@/lib/conector/base";
import { hash } from "@/lib/conector/cifrado";
import { ErrorMeta, enviar, explicar, type Envio } from "@/lib/conector/meta";

export const dynamic = "force-dynamic";
const mal = (error: string, status = 400, extra = {}) => NextResponse.json({ ok: false, error, ...extra }, { status });

/** n8n contesta por aquí: POST con «Authorization: Bearer pt_…» y { canal_id, contacto, texto | archivo | plantilla }. */
export async function POST(req: Request) {
  const clave = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (!/^pt_[0-9a-f]{64}$/.test(clave)) return mal("Clave no válida", 401);
  const b = (await req.json().catch(() => ({}))) as Partial<Envio> & { canal_id?: string };
  if (!b.canal_id || !/^[0-9a-f-]{36}$/.test(b.canal_id)) return mal("Falta canal_id");
  if (!b.contacto) return mal("Falta contacto");
  if (!b.texto && !b.archivo && !b.plantilla) return mal("Falta texto, archivo o plantilla");
  if (b.archivo && (!/^https:\/\//.test(b.archivo.url || "") || !["image", "video", "audio", "document"].includes(b.archivo.tipo)))
    return mal("El archivo necesita tipo (image, video, audio o document) y una url con https");
  if (b.plantilla && (!b.plantilla.nombre || !b.plantilla.idioma)) return mal("La plantilla necesita nombre e idioma");
  try {
    const c = await cx<Canal | null>("canal", { p_canal: b.canal_id, p_api_hash: hash(clave) });
    if (!c) return mal("Esta clave no tiene ese canal", 403);
    if (b.plantilla && c.tipo !== "whatsapp") return mal("Las plantillas solo existen en WhatsApp");
    return NextResponse.json({ ok: true, mensaje_id: await enviar(c, { contacto: String(b.contacto), texto: b.texto, archivo: b.archivo, plantilla: b.plantilla }) });
  } catch (e) {
    console.error("conector enviar", e);
    return mal(explicar(e), 502, e instanceof ErrorMeta ? { codigo_meta: e.codigo } : {});
  }
}
