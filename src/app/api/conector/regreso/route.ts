import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { descifrar } from "@/lib/conector/cifrado";
import { canjear, conectarPaginas, type Conexion } from "@/lib/conector/meta";
import { GALLETA, REGRESO, SITIO } from "@/lib/conector/sesion";

export const dynamic = "force-dynamic";

/** Meta regresa aquí con un código de un solo uso. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const galletas = await cookies();
  let s: { enlace: string; en: boolean; vence: number };
  try {
    s = JSON.parse(descifrar(galletas.get(GALLETA)?.value || "", q.get("state") || ""));
    if (s.vence < Date.now()) throw new Error("vencido");
  } catch {
    return NextResponse.redirect(`${SITIO}/conectar/vencido`, 303);
  }
  const volver = (r: string) => {
    const u = new URL(`${SITIO}/conectar/${s.enlace}`);
    if (s.en) u.searchParams.set("lang", "en");
    u.searchParams.set("r", r);
    const res = NextResponse.redirect(u, 303);
    res.cookies.set(GALLETA, "", { path: "/api/conector/regreso", maxAge: 0 });
    return res;
  };
  const codigo = q.get("code");
  if (!codigo) return volver("cancelado");
  try {
    const hechas: Conexion[] = await conectarPaginas(s.enlace, await canjear(codigo, REGRESO));
    if (!hechas.length) return volver("sin-paginas");
    if (hechas.every((h) => h.ok)) return volver("listo");
    return volver(hechas.some((h) => h.motivo?.includes("otro enlace")) ? "otro-enlace" : "revisar");
  } catch (e) {
    console.error("conector regreso", e);
    return volver("error");
  }
}
