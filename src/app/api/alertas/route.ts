import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";
import { sendPush } from "@/lib/push";
import { alertSig } from "@/lib/alerts";

export const dynamic = "force-dynamic";

/** Solo POST: así la vista previa de un enlace nunca registra un pago por accidente. */
export async function POST(req: Request) {
  const u = new URL(req.url);
  const kind = u.searchParams.get("k") || "";
  const id = u.searchParams.get("id") || "";
  const date = u.searchParams.get("d") || "";
  const sig = u.searchParams.get("s") || "";
  const given = Buffer.from(sig);
  const good = Buffer.from(alertSig(kind, id, date));
  if (!process.env.DIGEST_SECRET || given.length !== good.length || !timingSafeEqual(given, good))
    return NextResponse.json({ ok: false, msg: "Enlace no válido" }, { status: 403 });

  const { data, error } = await supabaseServer().rpc("alert_mark", { p_secret: process.env.DIGEST_SECRET, p_kind: kind, p_id: id, p_date: date });
  if (error) return NextResponse.json({ ok: false, msg: error.message }, { status: 400 });
  const r = data as { ok: boolean; msg: string; next?: string; repetido?: boolean };
  if (r.ok && !r.repetido)
    await sendPush({
      title: kind === "prospecto" ? "✅ Seguimiento registrado" : kind === "pago" ? "✅ Pago registrado" : "✅ Cobro registrado",
      message: `${r.msg}${r.next ? `\nSiguiente: ${r.next}` : ""}`,
      priority: 2,
      tags: ["white_check_mark"],
      click: `https://primetechsolutionsmx.org/panel/${kind === "prospecto" ? "prospectos?vista=seguimiento" : kind === "pago" ? "pagos" : "suscripciones"}`,
    });
  return NextResponse.json(r);
}

