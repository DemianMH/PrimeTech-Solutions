import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";
import { cx } from "@/lib/conector/base";
import { claveWebhook, hayLlave } from "@/lib/conector/cifrado";
import { CONFIG_PAGINAS, CONFIG_WHATSAPP } from "@/lib/conector/config";
import { explicar, registrarAvisos, verAvisos, type Aviso } from "@/lib/conector/meta";
import { SITIO } from "@/lib/conector/sesion";

export const dynamic = "force-dynamic";
const WEBHOOK = `${SITIO}/api/conector/webhook`;

async function rechazo(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Sin sesión" }, { status: 401 });
  const { data: admin } = await supabaseServer(token).rpc("is_admin");
  return admin ? null : NextResponse.json({ error: "Sin permiso" }, { status: 403 });
}

/** Para el panel: qué falta para que el conector funcione. No devuelve ninguna clave. */
async function estado(leer: () => Promise<Aviso[]>) {
  const secreto = Boolean(process.env.META_APP_SECRET);
  const base = hayLlave() && (await cx("enlace", { p_enlace: "" }).then(() => true, () => false));
  let avisos: Aviso[] | null = null;
  let error: string | null = null;
  if (secreto && base)
    try {
      avisos = await leer();
    } catch (e) {
      console.error("conector avisos", e);
      error = explicar(e);
    }
  return NextResponse.json({ secreto, base, paginas: Boolean(CONFIG_PAGINAS), whatsapp: Boolean(CONFIG_WHATSAPP), avisos, error });
}

export async function GET(req: Request) {
  return (await rechazo(req)) ?? estado(() => verAvisos(WEBHOOK));
}

/** Registra en Meta la dirección donde llegan los mensajes. */
export async function POST(req: Request) {
  return (await rechazo(req)) ?? estado(() => registrarAvisos(WEBHOOK, claveWebhook()));
}
