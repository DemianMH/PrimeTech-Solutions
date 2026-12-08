// Recordatorio diario al celular (ntfy): cobros, pagos y entregas de hoy/mañana o atrasados.
// Corre todos los días a las 8:00 a. m. hora de Guadalajara (14:00 UTC).

type Digest = {
  cobros: { cliente: string; servicio: string; monto: number; moneda: string; fecha: string }[];
  pagos: { concepto: string; proveedor: string | null; monto: number; moneda: string; fecha: string }[];
  entregas: { proyecto: string; cliente: string | null; fecha: string }[];
  tickets_abiertos: number;
  tickets_urgentes: number;
};

const money = (n: number, c = "MXN") => new Intl.NumberFormat("es-MX", { style: "currency", currency: c }).format(Number(n));
const hoy = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
const cuando = (d: string) => (d < hoy() ? "atrasado" : d === hoy() ? "hoy" : "mañana");

export default async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const secret = process.env.DIGEST_SECRET;
  const topic = process.env.NTFY_TOPIC;
  if (!url || !key || !secret || !topic) return new Response("Falta configuración", { status: 500 });

  const r = await fetch(`${url}/rest/v1/rpc/daily_digest`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_secret: secret }),
  });
  if (!r.ok) return new Response(`Supabase ${r.status}`, { status: 500 });
  const d = (await r.json()) as Digest;

  const lines: string[] = [];
  if (d.cobros.length) {
    lines.push("💰 Por cobrar:");
    d.cobros.forEach((c) => lines.push(`• ${c.cliente} · ${c.servicio} · ${money(c.monto, c.moneda)} (${cuando(c.fecha)})`));
  }
  if (d.pagos.length) {
    lines.push("💸 Por pagar:");
    d.pagos.forEach((p) => lines.push(`• ${p.concepto}${p.proveedor ? ` · ${p.proveedor}` : ""} · ${money(p.monto, p.moneda)} (${cuando(p.fecha)})`));
  }
  if (d.entregas.length) {
    lines.push("📦 Entregas:");
    d.entregas.forEach((e) => lines.push(`• ${e.proyecto}${e.cliente ? ` · ${e.cliente}` : ""} (${e.fecha < hoy() ? "atrasada" : e.fecha})`));
  }
  if (d.tickets_abiertos) lines.push(`🎫 ${d.tickets_abiertos} tickets abiertos${d.tickets_urgentes ? `, ${d.tickets_urgentes} urgentes` : ""}`);

  if (!lines.length) return new Response("Nada que avisar");

  const late = [...d.cobros.map((c) => c.fecha), ...d.pagos.map((p) => p.fecha)].some((f) => f < hoy());
  await fetch(process.env.NTFY_SERVER || "https://ntfy.sh", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(process.env.NTFY_TOKEN ? { Authorization: `Bearer ${process.env.NTFY_TOKEN}` } : {}) },
    body: JSON.stringify({
      topic,
      title: "☀️ Tu día en PrimeTech",
      message: lines.join("\n"),
      priority: late || d.tickets_urgentes ? 4 : 3,
      tags: ["calendar"],
      click: "https://primetechsolutionsmx.org/panel",
    }),
  });
  return new Response("Enviado");
};

export const config = { schedule: "0 14 * * *" };
