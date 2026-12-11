// Catálogos compartidos del sistema de tickets, proyectos, contabilidad y suscripciones.

export const TICKET_STATUS: Record<string, { label: string; color: string }> = {
  nuevo: { label: "Nuevo", color: "#0284c7" },
  en_proceso: { label: "En proceso", color: "#d99a00" },
  en_espera: { label: "Esperando al cliente", color: "#8b45e0" },
  resuelto: { label: "Resuelto", color: "#12a150" },
  cerrado: { label: "Cerrado", color: "#7b869e" },
};

export const PRIORITY: Record<string, { label: string; color: string }> = {
  baja: { label: "Baja", color: "#7b869e" },
  normal: { label: "Normal", color: "#0284c7" },
  alta: { label: "Alta", color: "#e8710a" },
  urgente: { label: "Urgente", color: "#dc2f3c" },
};

export const STAGES: Record<string, { label: string; color: string }> = {
  prospecto: { label: "Prospecto", color: "#7b869e" },
  diagnostico: { label: "Diagnóstico", color: "#0284c7" },
  propuesta: { label: "Propuesta", color: "#8b45e0" },
  construccion: { label: "Construcción", color: "#d99a00" },
  entrega: { label: "Entrega", color: "#e8710a" },
  soporte: { label: "Soporte", color: "#12a150" },
  pausado: { label: "Pausado", color: "#64748b" },
  cancelado: { label: "Cancelado", color: "#dc2f3c" },
};

export const PERIODS: Record<string, { label: string; months: number }> = {
  mensual: { label: "Mensual", months: 1 },
  bimestral: { label: "Bimestral", months: 2 },
  trimestral: { label: "Trimestral", months: 3 },
  semestral: { label: "Semestral", months: 6 },
  anual: { label: "Anual", months: 12 },
  unico: { label: "Pago único", months: 0 },
};

export const TX_CATEGORIES = {
  ingreso: ["Proyecto", "Suscripción", "Soporte técnico", "Venta de equipo", "Reparación", "Otro ingreso"],
  gasto: ["Equipo / material", "Hosting y dominios", "Software y licencias", "Publicidad", "Transporte", "Comisiones", "Otro gasto"],
};

/** Categorías para tus finanzas personales (separadas del negocio). */
export const PERSONAL_CATEGORIES = {
  ingreso: ["Sueldo / nómina", "Otro ingreso personal"],
  gasto: ["Casa y servicios", "Comida", "Familia", "Deudas y abonos", "Salud", "Transporte personal", "Entretenimiento", "Otro gasto personal"],
};

export const SCOPES = [
  { value: "negocio", label: "Negocio (PrimeTech)" },
  { value: "personal", label: "Personal" },
];

export const SUPPORT_CATEGORIES = [
  "Soporte técnico",
  "Reparación de software",
  "Reparación de hardware",
  "Compra de equipo (laptop, PC, periféricos)",
  "Impresoras y arrendamiento",
  "Redes e internet",
];

export const money = (n: number | string | null | undefined, currency = "MXN") =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(n || 0));

/** Suma montos separando pesos y dólares: nunca se mezclan monedas. */
export function sumMoney<T extends { amount: number | string; currency?: string | null }>(list: T[], value: (t: T) => number = (t) => Number(t.amount)) {
  const out: Record<string, number> = {};
  list.forEach((t) => (out[t.currency || "MXN"] = (out[t.currency || "MXN"] || 0) + value(t)));
  return out;
}

/** «$1,200.00» o «$1,200.00 + USD 50.00» si hay dólares. */
export function moneyAll(t: Record<string, number>) {
  const usd = Object.entries(t).filter(([c, v]) => c !== "MXN" && v);
  if (!usd.length) return money(t.MXN || 0);
  return [...(t.MXN ? [money(t.MXN)] : []), ...usd.map(([c, v]) => money(v, c))].join(" + ");
}

export const fdate = (d: string | null | undefined, withTime = false) => {
  if (!d) return "—";
  const date = d.length === 10 ? new Date(d + "T12:00:00") : new Date(d);
  return date.toLocaleString("es-MX", withTime
    ? { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
    : { day: "numeric", month: "short", year: "numeric" });
};

/** Suma meses a una fecha AAAA-MM-DD. Si el mes destino es más corto, usa su último día (31 ene → 28 feb). */
export function addMonths(d: string, months: number) {
  const [y, m, day] = d.split("-").map(Number);
  const last = new Date(Date.UTC(y, m + months, 0)).getUTCDate(); // último día del mes destino
  return new Date(Date.UTC(y, m - 1 + months, Math.min(day, last))).toISOString().slice(0, 10);
}

/** Suma días a una fecha AAAA-MM-DD. */
export function addDays(d: string, days: number) {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day + days)).toISOString().slice(0, 10);
}

/** Lo que una suscripción representa al mes. */
export function monthlyValue(amount: number, period: string) {
  const m = PERIODS[period]?.months || 0;
  return m ? Number(amount) / m : 0;
}

export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const PER: Record<string, string> = {
  mensual: "al mes", bimestral: "cada 2 meses", trimestral: "cada 3 meses",
  semestral: "cada 6 meses", anual: "al año", unico: "pago único",
};

/** Resumen de lo que paga un cliente tal cual (sin prorratear): «$700 al año», «$500 al mes». */
export function subsSummary(subs: { amount: number; period: string; status: string; currency?: string }[]) {
  const by = new Map<string, number>();
  subs.filter((s) => s.status === "activa").forEach((s) => {
    const k = `${s.period}|${s.currency || "MXN"}`;
    by.set(k, (by.get(k) || 0) + Number(s.amount));
  });
  const order = Object.keys(PERIODS);
  return [...by.entries()]
    .sort((a, b) => order.indexOf(a[0].split("|")[0]) - order.indexOf(b[0].split("|")[0]))
    .map(([k, v]) => {
      const [period, cur] = k.split("|");
      return `${money(v, cur)} ${PER[period] || ""}`;
    });
}
