import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";
import { actualizarYoutube } from "@/lib/youtube-vivo";

export const dynamic = "force-dynamic";

/** La usan el panel (con la sesión del administrador) y netlify/functions/marketing-youtube.mts cada 15 minutos. */
async function permitido(clave: string) {
  const secreto = process.env.DIGEST_SECRET;
  if (!secreto || !clave) return false;
  const buena = Buffer.from(createHmac("sha256", secreto).update("marketing").digest("hex"));
  const dada = Buffer.from(clave);
  if (dada.length === buena.length && timingSafeEqual(dada, buena)) return true;
  const { data } = await supabaseServer(clave).rpc("is_admin");
  return data === true;
}

export async function POST(req: Request) {
  if (!(await permitido(req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || ""))) return NextResponse.json({ ok: false }, { status: 403 });
  try {
    return NextResponse.json(await actualizarYoutube());
  } catch (e) {
    console.error("marketing youtube", e);
    return NextResponse.json({ ok: false, error: "YouTube no respondió. Se intenta de nuevo en unos minutos." }, { status: 502 });
  }
}
