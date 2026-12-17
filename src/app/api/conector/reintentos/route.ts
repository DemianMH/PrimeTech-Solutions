import { NextResponse } from "next/server";
import { cx } from "@/lib/conector/base";
import { claveReintentos, hayLlave, iguales } from "@/lib/conector/cifrado";
import { entregarTodos, type Pendiente } from "@/lib/conector/eventos";

export const dynamic = "force-dynamic";

/** La llama cada 10 minutos netlify/functions/conector-reintentos.mts. */
export async function POST(req: Request) {
  if (!hayLlave() || !iguales(req.headers.get("authorization") || "", `Bearer ${claveReintentos()}`)) return NextResponse.json({ ok: false }, { status: 403 });
  const lista = await cx<Pendiente[]>("pendientes");
  // De cinco en cinco, para que un sistema lento no detenga a los demás.
  for (let i = 0; i < lista.length; i += 5) await Promise.all(lista.slice(i, i + 5).map((p) => entregarTodos([p])));
  return NextResponse.json({ ok: true, intentados: lista.length });
}
