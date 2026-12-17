import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";
import { cx } from "@/lib/conector/base";
import { claveWebhook, hayLlave } from "@/lib/conector/cifrado";
import { CONFIG_PAGINAS, CONFIG_WHATSAPP } from "@/lib/conector/config";
import { SITIO } from "@/lib/conector/sesion";

export const dynamic = "force-dynamic";

/** Para el panel: qué falta para que el conector funcione. No devuelve ninguna clave secreta de la app. */
export async function GET(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Sin sesión" }, { status: 401 });
  const { data: admin } = await supabaseServer(token).rpc("is_admin");
  if (!admin) return NextResponse.json({ error: "Sin permiso" }, { status: 403 });
  const llave = hayLlave();
  return NextResponse.json({
    secreto: Boolean(process.env.META_APP_SECRET),
    llave,
    base: llave && (await cx("enlace", { p_enlace: "" }).then(() => true, () => false)),
    paginas: Boolean(CONFIG_PAGINAS),
    whatsapp: Boolean(CONFIG_WHATSAPP),
    webhook: `${SITIO}/api/conector/webhook`,
    verificacion: llave ? claveWebhook() : null,
  });
}
