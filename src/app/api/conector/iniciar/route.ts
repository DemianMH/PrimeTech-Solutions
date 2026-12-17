import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { cx } from "@/lib/conector/base";
import { cifrar } from "@/lib/conector/cifrado";
import { APP_ID, CONFIG_PAGINAS, VERSION } from "@/lib/conector/config";
import { GALLETA, REGRESO, SITIO, esEnlace } from "@/lib/conector/sesion";

export const dynamic = "force-dynamic";

/** Manda al cliente a la ventana de Meta. El enlace viaja cifrado en una galleta, nunca en la dirección. */
export async function POST(req: Request) {
  const f = await req.formData().catch(() => null);
  const enlace = f?.get("enlace");
  if (!esEnlace(enlace) || !CONFIG_PAGINAS || !(await cx("enlace", { p_enlace: enlace }).catch(() => null)))
    return NextResponse.redirect(`${SITIO}/conectar/no-valido`, 303);
  const estado = randomBytes(24).toString("base64url");
  const u = new URL(`https://www.facebook.com/${VERSION}/dialog/oauth`);
  u.search = new URLSearchParams({
    client_id: APP_ID, redirect_uri: REGRESO, config_id: CONFIG_PAGINAS, response_type: "code", override_default_response_type: "true", state: estado,
  }).toString();
  const r = NextResponse.redirect(u, 303);
  r.cookies.set(GALLETA, cifrar(JSON.stringify({ enlace, en: f?.get("idioma") === "en", vence: Date.now() + 15 * 60_000 }), estado), {
    httpOnly: true, secure: SITIO.startsWith("https"), sameSite: "lax", path: "/api/conector/regreso", maxAge: 900,
  });
  return r;
}
