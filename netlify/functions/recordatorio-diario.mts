// Alertas diarias al celular (ntfy), 8:00 a. m. hora de Guadalajara (14:00 UTC):
// - Una alerta por cada pago y cobro que se acerca (según «avisarme días antes») o está atrasado,
//   con botones para ir a pagar, avisar al cliente por WhatsApp y marcarlo como pagado/cobrado.
// - Una alerta por cada prospecto que contestó y al que toca escribirle, y una sola con los recordatorios.
// - Un resumen del día (entregas y tickets).
import { createHmac } from "node:crypto";
import { mensajeSiguiente, porCorreo } from "../../src/lib/prospectos";

type Cobro = { id: string; cliente: string; telefono: string | null; servicio: string; monto: number; moneda: string; fecha: string };
type Pago = { id: string; concepto: string; proveedor: string | null; monto: number; moneda: string; fecha: string; pay_url: string | null; scope: string };
type Lead = { id: string; negocio: string; contacto: string | null; num: string; estado: string; siguiente: string | null; fecha: string };
type Digest = {
  hoy: string;
  cobros: Cobro[];
  pagos: Pago[];
  entregas: { proyecto: string; cliente: string | null; fecha: string }[];
  tickets_abiertos: number;
  tickets_urgentes: number;
  prospectos?: Lead[];
};

const SITE = "https://primetechsolutionsmx.org";
const money = (n: number, c = "MXN") => new Intl.NumberFormat("es-MX", { style: "currency", currency: c }).format(Number(n));
const fecha = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "short" });
const dias = (d: string, hoy: string) => Math.round((new Date(d + "T12:00:00").getTime() - new Date(hoy + "T12:00:00").getTime()) / 864e5);
const cuando = (d: string, hoy: string) => {
  const n = dias(d, hoy);
  return n < 0 ? `atrasado ${-n} ${-n === 1 ? "día" : "días"}` : n === 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días (${fecha(d)})`;
};
const sig = (k: string, id: string, d: string) =>
  createHmac("sha256", process.env.DIGEST_SECRET || "").update(`${k}:${id}:${d}`).digest("hex").slice(0, 32);
const markUrl = (k: string, id: string, d: string) => `${SITE}/api/alertas?k=${k}&id=${id}&d=${d}&s=${sig(k, id, d)}`;

async function push(body: Record<string, unknown>) {
  await fetch(process.env.NTFY_SERVER || "https://ntfy.sh", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(process.env.NTFY_TOKEN ? { Authorization: `Bearer ${process.env.NTFY_TOKEN}` } : {}) },
    body: JSON.stringify({ topic: process.env.NTFY_TOPIC, ...body }),
  });
}

export default async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !process.env.DIGEST_SECRET || !process.env.NTFY_TOPIC) return new Response("Falta configuración", { status: 500 });

  const r = await fetch(`${url}/rest/v1/rpc/daily_digest`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_secret: process.env.DIGEST_SECRET }),
  });
  if (!r.ok) return new Response(`Supabase ${r.status}`, { status: 500 });
  const d = (await r.json()) as Digest;

  // Pagos que tengo que hacer
  for (const p of d.pagos) {
    const n = dias(p.fecha, d.hoy);
    const actions: Record<string, unknown>[] = [];
    if (p.pay_url) actions.push({ action: "view", label: "Ir a pagar", url: p.pay_url });
    actions.push({ action: "http", label: "Ya lo pagué", url: markUrl("pago", p.id, p.fecha), method: "POST", clear: true });
    actions.push({ action: "view", label: "Abrir", url: `${SITE}/panel/pagos?pagar=${p.id}` });
    await push({
      title: `💸 Pagar ${p.concepto}${p.proveedor ? ` · ${p.proveedor}` : ""}`,
      message: `${money(p.monto, p.moneda)} · ${cuando(p.fecha, d.hoy)}${p.scope === "personal" ? " · personal" : ""}`,
      priority: n < 0 ? 5 : n <= 1 ? 4 : 3,
      tags: [n < 0 ? "warning" : "money_with_wings"],
      click: p.pay_url || `${SITE}/panel/pagos?pagar=${p.id}`,
      actions,
    });
  }

  // Cobros a mis clientes
  for (const c of d.cobros) {
    const n = dias(c.fecha, d.hoy);
    const tel = (c.telefono || "").replace(/\D/g, "").slice(-10);
    const texto = `Hola, te recuerdo que ${n < 0 ? "quedó pendiente" : n === 0 ? "hoy vence" : `el ${fecha(c.fecha)} vence`} el pago de ${c.servicio} por ${money(c.monto, c.moneda)}. ¡Gracias! — PrimeTech Solutions`;
    const actions: Record<string, unknown>[] = [];
    if (tel) actions.push({ action: "view", label: "WhatsApp al cliente", url: `https://wa.me/52${tel}?text=${encodeURIComponent(texto)}` });
    actions.push({ action: "http", label: "Ya me pagó", url: markUrl("cobro", c.id, c.fecha), method: "POST", clear: true });
    actions.push({ action: "view", label: "Abrir", url: `${SITE}/panel/suscripciones?cobrar=${c.id}` });
    await push({
      title: `💰 Cobrar a ${c.cliente}`,
      message: `${c.servicio} · ${money(c.monto, c.moneda)} · ${cuando(c.fecha, d.hoy)}`,
      priority: n < 0 ? 4 : 3,
      tags: [n < 0 ? "warning" : "moneybag"],
      click: `${SITE}/panel/suscripciones?cobrar=${c.id}`,
      actions,
    });
  }

  // Prospectos: los que ya contestaron van uno por uno, con el mensaje listo; los demás en una sola alerta.
  const leads = d.prospectos || [];
  const verLeads = `${SITE}/panel/prospectos?vista=seguimiento`;
  const activos = leads.filter((l) => ["Respondió", "Cotización"].includes(l.estado));
  for (const l of activos) {
    const texto = mensajeSiguiente(l);
    const correo = porCorreo(l);
    await push({
      title: `💬 Escríbele a ${l.negocio}`,
      message: `${correo ? `Por correo a ${correo}` : l.contacto && l.contacto !== "WhatsApp del negocio" ? `Con ${l.contacto}` : "Por WhatsApp"} · ${cuando(l.fecha, d.hoy)}\n\n${texto}`,
      priority: 4,
      tags: ["speech_balloon"],
      click: verLeads,
      actions: [
        correo ? { action: "view", label: "Abrir panel", url: verLeads } : { action: "view", label: "Mandar WhatsApp", url: `https://wa.me/${l.num}?text=${encodeURIComponent(texto)}` },
        { action: "http", label: "Ya le escribí", url: markUrl("prospecto", l.id, l.fecha), method: "POST", clear: true },
      ],
    });
  }
  const recordar = leads.filter((l) => l.estado === "Enviado");
  const cerrar = leads.filter((l) => l.estado === "Seguimiento");
  const lista = (l: Lead[]) => l.slice(0, 12).map((x) => `• ${x.negocio}`).join("\n") + (l.length > 12 ? `\ny ${l.length - 12} más` : "");
  if (recordar.length || cerrar.length)
    await push({
      title: `📋 Seguimiento de prospectos: ${recordar.length + cerrar.length}`,
      message: [recordar.length && `Mándales el recordatorio:\n${lista(recordar)}`, cerrar.length && `Si no contestaron, ciérralos:\n${lista(cerrar)}`].filter(Boolean).join("\n\n"),
      priority: 3,
      tags: ["clipboard"],
      click: verLeads,
      actions: [{ action: "view", label: "Abrir seguimiento", url: verLeads }],
    });

  // Resumen del día
  const lines: string[] = [];
  if (d.entregas.length) {
    lines.push("📦 Entregas:");
    d.entregas.forEach((e) => lines.push(`• ${e.proyecto}${e.cliente ? ` · ${e.cliente}` : ""} (${cuando(e.fecha, d.hoy)})`));
  }
  if (d.tickets_abiertos) lines.push(`🎫 ${d.tickets_abiertos} tickets abiertos${d.tickets_urgentes ? `, ${d.tickets_urgentes} urgentes` : ""}`);
  if (d.pagos.length || d.cobros.length)
    lines.push(`🗓️ ${d.pagos.length} pagos y ${d.cobros.length} cobros por atender (te mandé una alerta de cada uno).`);
  if (lines.length)
    await push({ title: "☀️ Tu día en PrimeTech", message: lines.join("\n"), priority: d.tickets_urgentes ? 4 : 3, tags: ["calendar"], click: `${SITE}/panel` });

  return new Response(`Alertas: ${d.pagos.length} pagos, ${d.cobros.length} cobros, ${leads.length} prospectos`);
};

export const config = { schedule: "0 14 * * *" };
