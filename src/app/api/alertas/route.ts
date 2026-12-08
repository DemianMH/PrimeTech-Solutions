import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";
import { sendPush } from "@/lib/push";
import { alertSig } from "@/lib/alerts";

export const dynamic = "force-dynamic";

async function handle(req: Request) {
  const u = new URL(req.url);
  const kind = u.searchParams.get("k") || "";
  const id = u.searchParams.get("id") || "";
  const date = u.searchParams.get("d") || "";
  const sig = u.searchParams.get("s") || "";
  const good = alertSig(kind, id, date);
  if (!process.env.DIGEST_SECRET || sig.length !== good.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(good)))
    return NextResponse.json({ ok: false, msg: "Enlace no válido" }, { status: 403 });

  const { data, error } = await supabaseServer().rpc("alert_mark", { p_secret: process.env.DIGEST_SECRET, p_kind: kind, p_id: id, p_date: date });
  if (error) return NextResponse.json({ ok: false, msg: error.message }, { status: 400 });
  const r = data as { ok: boolean; msg: string; next?: string };
  if (r.ok && r.msg !== "Ya estaba registrado")
    await sendPush({
      title: kind === "pago" ? "✅ Pago registrado" : "✅ Cobro registrado",
      message: `${r.msg}${r.next ? `\nSiguiente: ${r.next}` : ""}`,
      priority: 2,
      tags: ["white_check_mark"],
      click: `https://primetechsolutionsmx.org/panel/${kind === "pago" ? "pagos" : "suscripciones"}`,
    });
  return NextResponse.json(r);
}

export const POST = handle;
export const GET = handle;
