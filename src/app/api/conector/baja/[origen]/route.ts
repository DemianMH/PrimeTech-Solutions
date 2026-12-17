import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { cx } from "@/lib/conector/base";
import { leerSolicitud } from "@/lib/conector/cifrado";
import { SITIO } from "@/lib/conector/sesion";
import { sendPush } from "@/lib/push";

export const dynamic = "force-dynamic";

/** Meta avisa aquí cuando alguien retira la app («retiro») o pide borrar sus datos («datos»). */
export async function POST(req: Request, { params }: { params: Promise<{ origen: string }> }) {
  const { origen } = await params;
  if (origen !== "retiro" && origen !== "datos") return NextResponse.json({ ok: false }, { status: 404 });
  const f = await req.formData().catch(() => null);
  const s = leerSolicitud(String(f?.get("signed_request") || ""), process.env.META_APP_SECRET || "");
  if (!s) return NextResponse.json({ ok: false }, { status: 403 });
  const codigo = randomBytes(8).toString("hex");
  try {
    await cx("baja", { p_codigo: codigo, p_usuario: s.user_id || null, p_origen: origen });
  } catch (e) {
    console.error("conector baja", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  await sendPush({
    title: origen === "datos" ? "Piden borrar sus datos de Meta" : "Un cliente retiró la app de Meta",
    message: `Folio ${codigo}. Atiéndelo en Conexiones.`,
    priority: 4,
    click: `${SITIO}/panel/conexiones`,
  });
  return NextResponse.json({ url: `${SITIO}/eliminacion-de-datos?codigo=${codigo}`, confirmation_code: codigo });
}
