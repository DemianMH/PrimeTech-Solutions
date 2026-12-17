import { NextResponse } from "next/server";
import { cx, type Canal } from "@/lib/conector/base";
import { canjear, conectarWhatsapp, crearPlantilla, desconectar, enviar, explicar } from "@/lib/conector/meta";
import { esEnlace } from "@/lib/conector/sesion";

export const dynamic = "force-dynamic";
const mal = (msg: string, status = 400) => NextResponse.json({ ok: false, msg }, { status });
const uuid = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f-]{36}$/.test(s);
const meta = (s: unknown): s is string => typeof s === "string" && /^\d{5,25}$/.test(s);

/** Lo que hace el cliente desde su enlace: conectar WhatsApp, quitar un canal y usar la bandeja. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (!esEnlace(b.enlace)) return mal("Enlace no válido", 404);
  try {
    const p = await cx<{ bandeja: boolean } | null>("enlace", { p_enlace: b.enlace });
    if (!p) return mal("Enlace no válido", 404);

    if (b.accion === "whatsapp") {
      if (typeof b.codigo !== "string" || !meta(b.cuenta) || (b.numero && !meta(b.numero))) return mal("Faltan datos de WhatsApp");
      const hechas = await conectarWhatsapp(b.enlace, await canjear(b.codigo), { cuenta: b.cuenta, numero: b.numero || undefined, coexistencia: Boolean(b.coexistencia) });
      const falla = hechas.find((h) => !h.ok);
      return NextResponse.json({ ok: !falla, msg: falla?.motivo });
    }

    if (b.accion === "quitar") {
      if (!uuid(b.canal)) return mal("Falta el canal");
      const c = await cx<Parameters<typeof desconectar>[0] | null>("quitar_canal", { p_enlace: b.enlace, p_canal: b.canal });
      if (!c) return mal("Ese canal ya no está", 404);
      await desconectar(c);
      return NextResponse.json({ ok: true });
    }

    if (!p.bandeja) return mal("La bandeja no está activada", 403);
    if (b.accion === "leer") return NextResponse.json({ ok: true, mensajes: await cx("bandeja", { p_enlace: b.enlace }) });

    const c = uuid(b.canal) ? await cx<Canal | null>("canal", { p_canal: b.canal, p_enlace: b.enlace }) : null;
    if (!c) return mal("Canal no encontrado", 404);
    if (b.accion === "enviar") {
      const texto = String(b.texto || "").trim();
      if (!texto || typeof b.contacto !== "string" || !b.contacto) return mal("Escribe un mensaje");
      return NextResponse.json({ ok: true, id: await enviar(c, { contacto: b.contacto, texto: texto.slice(0, 2000) }) });
    }
    if (b.accion === "plantilla" && c.tipo === "whatsapp") {
      const nombre = String(b.nombre || "").trim();
      const texto = String(b.texto || "").trim();
      if (!/^[a-z0-9_]{1,512}$/.test(nombre)) return mal("El nombre solo lleva minúsculas, números y guion bajo");
      if (!texto || !/^[a-z]{2}(_[A-Z]{2})?$/.test(String(b.idioma)) || !["UTILITY", "MARKETING"].includes(b.categoria)) return mal("Completa la plantilla");
      const r = await crearPlantilla(c, { nombre, texto: texto.slice(0, 1024), idioma: b.idioma, categoria: b.categoria });
      return NextResponse.json({ ok: true, estado: r.status });
    }
    return mal("Acción no válida");
  } catch (e) {
    console.error("conector cliente", b.accion, e);
    return mal(explicar(e), 502);
  }
}
