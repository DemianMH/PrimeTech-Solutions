// Cálculos del módulo de Marketing (videos, meses, pilares y ganadores).

export type Platform = "youtube" | "tiktok" | "facebook";
export type Scope = Platform | "todas";

/** Colores validados para daltonismo sobre el fondo del panel. Siempre van con su nombre. */
export const PLATFORMS: { id: Platform; label: string; short: string; color: string; fans: string }[] = [
  { id: "youtube", label: "YouTube", short: "YT", color: "#e5484d", fans: "suscriptores" },
  { id: "tiktok", label: "TikTok", short: "TT", color: "#1aa898", fans: "seguidores" },
  { id: "facebook", label: "Facebook", short: "FB", color: "#3e7bfa", fans: "seguidores" },
];

export const PILLARS: Record<string, string> = {
  humor: "Humor de clientes",
  whatsapp: "WhatsApp y celular",
  marca: "Historia de marca",
  secretos: "Secretos de marcas",
  ianegocio: "IA para tu negocio",
  vende: "Vende un servicio",
  productos: "Productos de la tienda",
  // Temas de antes del 17 dic 2026: se conservan para el historial.
  casa: "Ahorro y casa",
  truco: "Truco de celular",
  historia: "Historia de Demi",
  alerta: "Alerta y seguridad",
  ia: "IA o noticia",
  otro: "Otro",
};

export type Video = {
  id: string; title: string; pillar: string; published_on: string; duration_s: number | null;
  url_youtube: string | null; url_tiktok: string | null; url_facebook: string | null; why: string | null; next_step: string | null;
};
export type Reading = {
  video_id: string; platform: Platform; read_on: string; views: number; likes: number | null; comments: number | null;
  shares: number | null; saves: number | null; avg_seconds: number | null; stay_pct: number | null; updated_at: string;
};
export type Month = { month: string; platform: Platform; views: number; new_followers: number | null; approx: boolean; read_on: string };
export type Followers = { platform: Platform; read_on: string; total: number };

export type Row = Video & { by: Partial<Record<Platform, Reading>>; total: number; complete: boolean; ratio: number | null; winner: boolean };

export const median = (list: number[]) => {
  if (!list.length) return 0;
  const s = [...list].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export const num = (n: number) => new Intl.NumberFormat("es-MX").format(Math.round(n));
export const compactNum = (n: number) => 
  n < 10000 ? num(n) : n < 1e6 ? `${(n / 1000).toLocaleString("es-MX", { maximumFractionDigits: 1 })} mil` : `${(n / 1e6).toLocaleString("es-MX", { maximumFractionDigits: 1 })} M`;

/** Un video es ganador si pasa de 3 veces la mediana. */
export const WINNER = 3;

/**
 * Une cada video con su última lectura. Con «todas», la mediana solo compara videos medidos en las 3 plataformas:
 * los más viejos solo tienen YouTube y la bajarían sin razón.
 */
export function buildRows(videos: Video[], latest: Reading[], scope: Scope): { rows: Row[]; median: number } {
  const map = new Map<string, Partial<Record<Platform, Reading>>>();
  latest.forEach((r) => map.set(r.video_id, { ...map.get(r.video_id), [r.platform]: r }));
  const base = videos.map((v) => {
    const by = map.get(v.id) || {};
    const total = scope === "todas" ? PLATFORMS.reduce((a, p) => a + (by[p.id]?.views || 0), 0) : by[scope]?.views || 0;
    const complete = scope === "todas" ? PLATFORMS.every((p) => by[p.id]) : Boolean(by[scope]);
    return { ...v, by, total, complete };
  });
  const med = median(base.filter((v) => v.complete).map((v) => v.total));
  const rows = base
    .map((v) => ({ ...v, ratio: v.complete && med ? v.total / med : null, winner: v.complete && med > 0 && v.total > med * WINNER }))
    .sort((a, b) => b.total - a.total);
  return { rows, median: med };
}

export const shiftMonth = (ym: string, n: number) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
export const monthName = (ym: string, short = false) => {
  const s = new Date(ym + "-15T12:00:00").toLocaleString("es-MX", short ? { month: "short" } : { month: "long", year: "numeric" });
  return (s.charAt(0).toUpperCase() + s.slice(1)).replace(".", "");
};

/** «hace 5 min», «hace 3 h», «hace 2 días». */
export const ago = (iso: string) => {
  const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 36) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} días`;
};

/** Más de un día y medio sin lecturas nuevas. */
export const stale = (iso: string) => Date.now() - Date.parse(iso) > 36 * 36e5;
