import { NextResponse } from "next/server";
import { GIROS, ZONAS, llano, type Candidato } from "@/lib/prospectos";
import { claveDe, encuentra, revisa } from "@/lib/prospectos-servidor";
import { supabaseServer } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const maxDuration = 26;

const falla = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const corto = (x: unknown, n: number) => (typeof x === "string" ? x.trim().slice(0, n) : "");

/** Generador de leads. Solo con la sesión del administrador; todo se guarda con sus permisos. */
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (!token) return falla("Tu sesión expiró. Recarga la página.", 403);
  const sb = supabaseServer(token);
  const { data: admin } = await sb.rpc("is_admin");
  if (admin !== true) return falla("Tu sesión expiró. Recarga la página.", 403);

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const giro = corto(b?.giro, 60);
  const zona = corto(b?.zona, 60);
  if (!b || !Object.hasOwn(GIROS, giro) || !(ZONAS as readonly string[]).includes(zona)) return falla("Elige giro y zona.");

  if (b.accion === "buscar") {
    const vuelta = Math.min(9, Math.max(0, Math.trunc(Number(b.vuelta)) || 0));
    const { lista, fallas } = await encuentra(giro, zona, vuelta);
    const claves = lista.map((c) => c.clave);
    const desde = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
    const [a, v] = claves.length
      ? await Promise.all([sb.from("prospectos").select("clave").in("clave", claves), sb.from("prospectos_vistos").select("clave").in("clave", claves).gte("visto_on", desde)])
      : [{ data: [], error: null }, { data: [], error: null }];
    if (a.error || v.error) return falla("No se pudo leer tu lista. Intenta de nuevo.", 500);
    const ya = new Set([...(a.data || []), ...(v.data || [])].map((x) => x.clave));
    return NextResponse.json({ ok: true, candidatos: lista.filter((c) => !ya.has(c.clave)), repetidos: ya.size, fallas });
  }

  if (b.accion === "revisar") {
    const url = corto(b.url, 300) || null;
    const clave = url ? claveDe(url) : corto(b.clave, 40);
    if (!clave || (!url && !/^sa-\d+$/.test(clave))) return NextResponse.json({ ok: false, motivo: "Ese enlace no es un sitio propio" });
    const c: Candidato = { clave, url, giro, zona, negocio: corto(b.negocio, 120), fuente: corto(b.fuente, 40) || "A mano", wa: corto(b.wa, 20), tel: corto(b.tel, 20), supuesto: b.supuesto === true };

    const [{ data: hay }, { data: clientes, error: ec }] = await Promise.all([sb.from("prospectos").select("negocio").eq("clave", clave).limit(1), sb.from("clients").select("name,phone,website")]);
    if (ec) return falla("No se pudo leer tu lista de clientes. Intenta de nuevo.", 500);
    if (hay?.length) return NextResponse.json({ ok: false, negocio: hay[0].negocio, motivo: "Ya está en tu lista" });

    const r = await revisa(c);
    const diez = (s: unknown) => String(s || "").replace(/\D/g, "").slice(-10);
    const esCliente = (nombre: string, num: string) => (clientes || []).some((k) => (k.website && claveDe(k.website) === clave) || (num && diez(k.phone) === diez(num)) || (nombre && llano(k.name) === llano(nombre)));
    let motivo = r.ok ? "" : r.motivo;
    if (r.ok) {
      if (esCliente(String(r.lead.negocio), String(r.lead.num))) motivo = "Ya es tu cliente";
      else {
        const { data, error } = await sb.from("prospectos").insert(r.lead).select().single();
        if (!error) return NextResponse.json({ ok: true, lead: data });
        if (error.code !== "23505") {
          console.error("prospectos", error.message);
          return falla("No se pudo guardar. Intenta de nuevo.", 500);
        }
        motivo = "Ese WhatsApp ya está en tu lista";
      }
    }
    await sb.from("prospectos_vistos").upsert({ clave, motivo, visto_on: new Date().toISOString().slice(0, 10) });
    return NextResponse.json({ ok: false, negocio: c.negocio || clave, motivo });
  }
  return falla("Acción desconocida.");
}
