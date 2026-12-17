import { after, NextResponse } from "next/server";
import { cx } from "@/lib/conector/base";
import { claveWebhook, firma, hayLlave, iguales } from "@/lib/conector/cifrado";
import { entregarTodos, leerAviso, type Pendiente } from "@/lib/conector/eventos";

export const dynamic = "force-dynamic";

/** Meta comprueba la dirección una vez, al registrarla. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (q.get("hub.mode") !== "subscribe" || !hayLlave() || !iguales(q.get("hub.verify_token") || "", claveWebhook())) return new Response("No", { status: 403 });
  return new Response(q.get("hub.challenge") || "", { headers: { "Content-Type": "text/plain" } });
}

/** Todos los mensajes de todos los clientes llegan aquí. Se guardan, se contesta a Meta y después se entregan. */
export async function POST(req: Request) {
  const cuerpo = Buffer.from(await req.arrayBuffer());
  const secreto = process.env.META_APP_SECRET;
  if (!secreto || !iguales(req.headers.get("x-hub-signature-256") || "", `sha256=${firma(secreto, cuerpo)}`)) return new Response("Firma no válida", { status: 403 });
  let aviso;
  try {
    aviso = leerAviso(JSON.parse(cuerpo.toString("utf8")));
  } catch {
    return new Response("Formato no válido", { status: 400 });
  }
  try {
    const lista: Pendiente[] = [];
    for (const r of aviso.recibidos) {
      const p = await cx<Pendiente | null>("recibir", { p_tipo: r.datos.canal, p_externo: r.externo, p_clave: r.clave, p_datos: r.datos });
      if (p) lista.push(p);
    }
    for (const cuenta of aviso.retiradas) await cx("marcar_cuenta", { p_cuenta: cuenta, p_detalle: "El cliente quitó la conexión desde WhatsApp o Meta." });
    if (lista.length) after(() => entregarTodos(lista));
  } catch (e) {
    // Sin 200, Meta lo vuelve a mandar: lo ya guardado no se repite.
    console.error("conector webhook", e);
    return new Response("Intenta de nuevo", { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
