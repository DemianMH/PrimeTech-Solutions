import { Resolver, lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { GIROS, PLANTILLAS, T, llano, type Candidato } from "./prospectos";

const AGENTE = "Mozilla/5.0 (compatible; RevisorWeb/1.0)";
// lookup() usa solo cuatro hilos: para probar decenas de nombres se pregunta directo a un DNS público.
const dns = new Resolver({ timeout: 1500, tries: 1 });
dns.setServers(["1.1.1.1", "8.8.8.8"]);
/** Páginas que no son el sitio propio del negocio. */
const AJENO = /(^|\.)(facebook|instagram|tiktok|twitter|x|youtube|linkedin|google|whatsapp|wa|linktr|seccionamarilla|mercadolibre|amazon|pinterest)\.(com|com\.mx|me|ee|mx|gl)$/;

export function claveDe(url: string) {
  try {
    const h = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.toLowerCase().replace(/^www\./, "");
    return h.includes(".") && !AJENO.test(h) ? h : "";
  } catch {
    return "";
  }
}

/* ---------- Leer páginas de fuera sin abrir la puerta a la red interna ---------- */

function privada(ip: string): boolean {
  if (ip.includes(":")) {
    const v = ip.toLowerCase();
    const v4 = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return v4 ? privada(v4[1]) : !/^[23]/.test(v);
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19));
}

async function segura(u: URL) {
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password) return false;
  const h = u.hostname.replace(/^\[|\]$/g, "");
  if (isIP(h)) return false;
  const ips = await lookup(h, { all: true }).catch(() => []);
  return ips.length > 0 && ips.every((i) => !privada(i.address));
}

async function leer(url: string, ms: number): Promise<{ url: string; html: string } | null> {
  const corte = AbortSignal.timeout(ms);
  let u = new URL(url);
  try {
    for (let salto = 0; salto < 5; salto++) {
      if (!(await segura(u))) return null;
      const r = await fetch(u, { redirect: "manual", signal: corte, cache: "no-store", headers: { "User-Agent": AGENTE, "Accept-Language": "es-MX,es", Accept: "text/html" } });
      const a = r.headers.get("location");
      if (r.status >= 300 && r.status < 400 && a) {
        await r.body?.cancel();
        u = new URL(a, u);
        continue;
      }
      if (!r.ok || !/html/i.test(r.headers.get("content-type") || "") || !r.body) return null;
      const partes: Uint8Array[] = [];
      let n = 0;
      const lector = r.body.getReader();
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        partes.push(value);
        n += value.length;
        if (n > 2_500_000) {
          await lector.cancel();
          break;
        }
      }
      const b = Buffer.concat(partes);
      const juego = `${r.headers.get("content-type")} ${b.subarray(0, 2048).toString("latin1")}`.match(/charset=["']?([\w-]+)/i)?.[1] || "utf-8";
      let html: string;
      try { html = new TextDecoder(juego).decode(b); } catch { html = b.toString("utf8"); }
      return { url: u.href, html };
    }
  } catch {
    /* no abrió o tardó demasiado */
  }
  return null;
}

/* ---------- Entender una página ---------- */

const ENT: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", copy: "©" };
const desescapa = (s: string) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, e: string) => {
  if (e[0] !== "#") return ENT[e.toLowerCase()] ?? m;
  const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : m;
});
const texto = (h: string) => desescapa(h.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");

export function normaliza(n: string) {
  let d = n.replace(/\D/g, "");
  if (d.length === 13 && d.startsWith("521")) d = `52${d.slice(3)}`;
  if (d.length === 10) d = `52${d}`;
  return d.length === 12 && d.startsWith("52") && !/(\d)\1{6}/.test(d) ? d : "";
}

function whatsapps(html: string) {
  let t = desescapa(html).replace(/\\\//g, "/");
  try {
    t = t.replace(/(?:%[0-9a-f]{2})+/gi, (m) => { try { return decodeURIComponent(m); } catch { return m; } });
  } catch { /* se queda como venía */ }
  const out = new Set<string>();
  for (const m of t.matchAll(/(?:wa\.me\/|whatsapp\.com\/send\/?\?(?:[^"'<> ]*&)?phone=|whatsapp:\/\/send\/?\?(?:[^"'<> ]*&)?phone=)\s*\+?([\d \-()]{10,20})/gi)) {
    const n = normaliza(m[1]);
    if (n) out.add(n);
  }
  return [...out];
}

const BOTS: [string, RegExp][] = [["Tidio", /tidio\.co/], ["ManyChat", /manychat/], ["Tawk", /tawk\.to/], ["Zendesk", /zdassets|zopim/], ["Intercom", /intercomcdn|intercom\.io/], ["Crisp", /crisp\.chat/], ["Landbot", /landbot/], ["JivoChat", /jivosite|jivochat/], ["Kommo", /kommo|amocrm/], ["Botmaker", /botmaker/], ["Chatbase", /chatbase/]];

/* ---------- Revisar un sitio ---------- */

export type Hallado = { ok: true; lead: Record<string, unknown> } | { ok: false; motivo: string };

const elige = <X,>(l: X[], clave: string) => l[[...clave].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % l.length];
export const redacta = (tipo: string, giro: string, clave: string) =>
  `Hola, soy Demian, de PrimeTech Solutions. ${elige(PLANTILLAS[tipo].textos, clave)(GIROS[giro].cosas, GIROS[giro].cliente)}`;

const nombreBien = (n: string) => {
  const s = n.replace(/Ã(?=[A-Z])/g, "Ñ").replace(/\s+/g, " ").trim().slice(0, 90);
  return s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s.&-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/ (De|Del|La|Las|Los|El|Y|En) /g, (m) => m.toLowerCase()) : s;
};

export async function revisa(c: Candidato): Promise<Hallado> {
  const G = GIROS[c.giro];
  const arma = (o: { num: string; sitio: string | null; tipo: string; prioridad: string; alcance: string; zona: string; negocio: string; diagnostico: [string, string][] }) => ({
    ok: true as const,
    lead: { clave: c.clave, giro: c.giro, contacto: "WhatsApp del negocio", dolor: PLANTILLAS[o.tipo].dolor, servicio: PLANTILLAS[o.tipo].servicio, mensaje: redacta(o.tipo, c.giro, c.clave), fuente: c.fuente, ...o },
  });

  if (!c.url) {
    const num = normaliza(c.wa || "");
    if (!num) return { ok: false, motivo: "Sin WhatsApp publicado" };
    return arma({ num, sitio: null, tipo: T.sinsitio, prioridad: "B", alcance: "ficha del directorio", zona: c.zona, negocio: nombreBien(c.negocio), diagnostico: [
      ["❓ Por verificar", "WhatsApp publicado en el directorio"], ["❓ Por verificar", "Su ficha no enlaza sitio web; puede tener uno"], ["❓ Por verificar", "Sin sitio que revisar"], ["❓ Por verificar", "Sin sitio que revisar"]] });
  }

  const base = /^https?:\/\//i.test(c.url) ? c.url : `https://${c.url}`;
  const inicio = (await leer(base.replace(/^http:/i, "https:"), 4500)) || (await leer(base.replace(/^https:/i, "http:"), 4000));
  if (!inicio) return { ok: false, motivo: "Su sitio no abrió" };
  const casa = new URL(inicio.url);
  if (!claveDe(inicio.url)) return { ok: false, motivo: "No tiene sitio propio" };

  const ligas = new Set<string>();
  for (const m of inicio.html.matchAll(/href=["']([^"'#]+)/gi)) {
    try {
      const h = new URL(desescapa(m[1]), casa);
      if (h.hostname === casa.hostname && h.href !== casa.href && !/\.(css|js|png|jpe?g|webp|svg|ico|gif|pdf|xml|zip|woff2?|mp4)(\?|$)|\/feed|wp-json|xmlrpc|cart|login|cuenta|privac|termin|\?/i.test(h.href)) ligas.add(h.href);
    } catch { /* enlace mal escrito */ }
  }
  const orden = [...ligas].sort((a, b) => Number(/contact|nosotros|propiedad|desarroll|proyecto|cat[aá]l|tienda|product|modelo|precio|cotiza|cita/i.test(b)) - Number(/contact|nosotros|propiedad|desarroll|proyecto|cat[aá]l|tienda|product|modelo|precio|cotiza|cita/i.test(a)));
  const otras = (await Promise.all(orden.slice(0, 5).map((h) => leer(h, 3000)))).filter((p): p is { url: string; html: string } => Boolean(p));

  const pags = [inicio, ...otras];
  const todo = pags.map((p) => p.html).join("\n");
  const bajo = todo.toLowerCase();
  const visible = pags.map((p) => texto(p.html)).join(" ");
  const v = llano(visible);

  const local = /zapopan|guadalajara|tlaquepaque|tonala|tlajomulco|jalisco/.test(v);
  if (c.supuesto) {
    // Dominio deducido del nombre: solo cuenta si el sitio confirma que es ese negocio.
    const t = (c.tel || "").replace(/\D/g, "").slice(-10);
    if (!(t.length === 10 && desescapa(todo).replace(/[\s().+-]/g, "").includes(t)) && !(local && llano(c.negocio).split(/\W+/).filter((x) => x.length > 3).slice(0, 3).every((x) => v.includes(x)))) return { ok: false, motivo: "No se confirmó que el sitio sea suyo" };
  }
  if (!local && c.zona !== "Zapopan" && c.fuente === "A mano") return { ok: false, motivo: "Su sitio no menciona Zapopan ni Guadalajara" };
  if (c.fuente !== "A mano") {
    // El directorio a veces clasifica mal: el título, la descripción o el nombre deben hablar del giro.
    const frente = llano(desescapa([c.negocio, c.clave, inicio.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], inicio.html.match(/<meta[^>]+name=["']description["'][^>]*>/i)?.[0], ...(inicio.html.match(/<h[12]\b[\s\S]*?<\/h[12]>/gi) || []).map(texto)].join(" ")));
    if (!G.es.test(frente) || (/limpieza|lavado de|fumiga/.test(frente) && !G.es.test("limpieza"))) return { ok: false, motivo: "Su sitio es de otro giro" };
  }
  const nums = whatsapps(todo);
  const num = nums.find((n) => n.startsWith("5233")) || nums[0];
  if (!num) return { ok: false, motivo: "Sin WhatsApp publicado en su sitio" };
  // Lada de otra ciudad en un directorio local: casi siempre es una cadena nacional.
  if (c.fuente !== "A mano" && !num.startsWith("5233")) return { ok: false, motivo: "Su WhatsApp es de otra ciudad (posible cadena)" };

  const carrito = /add-to-cart|add_to_cart|agregar al carrito|a[ñn]adir al carrito|agregar a carrito|comprar ahora|cart\/add|nuvemshop|tiendanube/.test(bajo);
  const precios = new Set(visible.match(/\$\s?\d[\d,.]+/g) || []).size;
  const tour = [...new Set(`${v} ${(bajo.match(/<iframe[^>]+/g) || []).join(" ")}`.match(/matterport|kuula|recorridos? virtual(?:es)?|tour virtual|virtual tour|360[°º]|visita virtual|recorrido 3d|\brenders?\b/g) || [])];
  const pdf = new Set(bajo.match(/href=["'][^"']+\.pdf/g) || []).size;
  const bots = BOTS.filter(([, r]) => r.test(bajo)).map(([n]) => n);
  const horario = (visible.match(/\blun(?:es|\.)?\s*(?:a|-|–)\s*(?:vie|s[áa]b|dom)[a-zé.]*[^<|]{0,40}/i)?.[0] || "").trim();
  const anio = Math.max(0, ...[...visible.matchAll(/(?:©|copyright)[^\n]{0,30}?(20[0-2]\d)/gi)].map((m) => Number(m[1])));
  const agenda = /calendly|agendapro|doctoralia|setmore|reservar? en l[ií]nea|agenda en l[ií]nea|agendar? (?:tu )?cita en l[ií]nea|bookly|simplybook/.test(bajo);
  const hoy = new Date().getFullYear();

  const tipo =
    c.giro === "Reclutamiento" ? T.interesados
    : anio > 2000 && anio <= hoy - 4 ? T.viejo
    : pdf >= 3 && !carrito ? T.pdf
    : G.visual && !tour.length ? T.vista
    : G.citas && !agenda ? T.citas
    : carrito && !bots.length ? T.dudas
    : !carrito && precios < 3 && /cotiza/.test(v) ? T.cotiza
    : !carrito && precios < 3 ? T.precios
    : /\d/.test(horario) && !bots.length ? T.horario
    : "";
  if (!tipo) return { ok: false, motivo: "Ya tiene resuelto lo principal" };

  const alcance = `${pags.length} página${pags.length > 1 ? "s" : ""} revisada${pags.length > 1 ? "s" : ""}`;
  const titulo = desescapa(inicio.html.match(/property=["']og:site_name["'][^>]*content=["']([^"']+)/i)?.[1] || inicio.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.split(/\s[|–—-]\s/)[0] || c.clave);
  return arma({
    num, sitio: casa.origin, tipo, alcance,
    negocio: nombreBien(c.negocio || titulo),
    zona: v.includes("zapopan") ? "Zapopan" : "Guadalajara y zona",
    prioridad: G.visual || c.giro === "Reclutamiento" || ((tipo === T.pdf || tipo === T.cotiza || tipo === T.precios) && pags.length >= 3) ? "A" : "B",
    diagnostico: [
      bots.length ? ["⚠️ Básico", `Chat en el sitio: ${bots.join(", ")}`] : /\d/.test(horario) ? ["⚠️ Básico", `WhatsApp con horario fijo: ${horario.slice(0, 48)}`] : ["❓ Por verificar", "Botón de WhatsApp; sin chat automático visible"],
      carrito ? ["✅ Tiene", "Sitio propio con tienda o carrito"] : ["⚠️ Básico", precios > 3 ? "Sitio propio con precios, sin carrito" : "Sitio propio informativo, casi sin precios"],
      tour.length ? ["⚠️ Básico", `Menciona: ${tour.slice(0, 2).join(", ")}`] : ["❓ Por verificar", G.visual ? `Sin recorrido ni render en ${alcance}` : "No es prioridad en su giro"],
      carrito ? ["⚠️ Básico", "Se compra en línea; existencia real por verificar"] : ["❓ Por verificar", `Sin disponibilidad clara en ${alcance}`],
    ],
  });
}

/* ---------- Encontrar negocios ---------- */

const SA_ZONA: Record<string, string> = { Zapopan: "zapopan", "Guadalajara y zona": "guadalajara" };
const CAJA: Record<string, string> = { Zapopan: "20.62,-103.50,20.80,-103.375", "Guadalajara y zona": "20.60,-103.40,20.75,-103.26" };
const CENTRO: Record<string, string[]> = { Zapopan: ["20.7214,-103.3907", "20.6690,-103.4230"], "Guadalajara y zona": ["20.6767,-103.3475", "20.6420,-103.3930"] };

async function seccionAmarilla(giro: string, zona: string, vuelta: number) {
  const out: Candidato[] = [];
  const r = await Promise.all(GIROS[giro].sa.map((s) => leer(`https://www.seccionamarilla.com.mx/resultados/${s}/jalisco/${SA_ZONA[zona]}/${vuelta + 1}`, 7000)));
  const sin: { n: string; tel: string }[] = [];
  for (const p of r) {
    if (!p) continue;
    const por = new Map<string, Record<string, string>>();
    for (const m of p.html.matchAll(/<a\b[^>]*business-click[^>]*>/g)) {
      const at = Object.fromEntries([...m[0].matchAll(/([\w-]+)="([^"]*)"/g)].map((x) => [x[1], desescapa(x[2])]));
      if (!at["data-item-id"]) continue;
      const o = por.get(at["data-item-id"]) || { n: at["data-item-name"] || "" };
      o[at["data-click-type"]] = at.href || "";
      por.set(at["data-item-id"], o);
    }
    for (const [id, o] of por) {
      const web = (o.pagina_web || "").split("?")[0];
      const clave = web && claveDe(web);
      if (clave) out.push({ clave, negocio: o.n, url: web, giro, zona, fuente: "Sección Amarilla" });
      else if (o.whatsapp) out.push({ clave: `sa-${id}`, negocio: o.n, url: null, giro, zona, fuente: "Sección Amarilla", wa: o.whatsapp.match(/phone=(\d+)/)?.[1] });
      else sin.push({ n: o.n, tel: (o.telefono || "").replace("tel:", "") });
    }
  }
  // Sin sitio en su ficha: se prueba el dominio con su nombre; revisa() confirma después que sea suyo.
  const prueba = await Promise.all(sin.map(async ({ n, tel }) => {
    const s = llano(n).replace(/\b(s\.? ?a\.? ?(de|p\.?i\.?)? ?(c\.? ?v\.?)?|sapi|s de rl|de cv|sc)\b\.?/g, "").replace(/[^a-z0-9]/g, "");
    if (s.length < 7 || s.length > 32) return [];
    const hay = await Promise.all([".com.mx", ".com", ".mx"].map((t) => dns.resolve4(s + t).then(() => s + t, () => "")));
    return hay.filter(Boolean).map((d): Candidato => ({ clave: d, negocio: n, url: `https://${d}`, giro, zona, fuente: "Sección Amarilla", tel, supuesto: true }));
  }));
  return { lista: [...out, ...prueba.flat()], ok: r.some(Boolean) };
}

async function mapa(giro: string, zona: string) {
  const q = `[out:json][timeout:8];(${GIROS[giro].osm.flatMap((e) => ["website", "contact:website"].map((w) => `nwr[${e}]["name"]["${w}"](${CAJA[zona]});`)).join("")});out tags;`;
  try {
    const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": "RevisorWeb/1.0" }, signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!r.ok) return { lista: [], ok: false };
    const j = (await r.json()) as { elements: { tags: Record<string, string> }[] };
    const lista = j.elements.map(({ tags: t }): Candidato => { const url = (t.website || t["contact:website"]).split(";")[0].trim(); return { clave: claveDe(url), negocio: t.name, url, giro, zona, fuente: "OpenStreetMap" }; });
    // Un dominio que se repite mucho es una cadena: ahí no decide la sucursal.
    return { lista: lista.filter((c) => c.clave && lista.filter((x) => x.clave === c.clave).length <= 3), ok: true };
  } catch {
    return { lista: [], ok: false };
  }
}

/** Directorio oficial del INEGI. Solo se usa si existe INEGI_TOKEN. */
async function inegi(giro: string, zona: string) {
  const token = process.env.INEGI_TOKEN;
  if (!token) return null;
  const r = await Promise.all(GIROS[giro].inegi.flatMap((w) => CENTRO[zona].map(async (c) => {
    try {
      const x = await fetch(`https://www.inegi.org.mx/app/api/denue/v1/consulta/Buscar/${encodeURIComponent(w)}/${c}/5000/${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(8000), cache: "no-store" });
      const j = await x.json();
      return Array.isArray(j) ? (j as Record<string, string>[]) : null;
    } catch {
      return null;
    }
  })));
  const lista = r.flatMap((x) => x || []).filter((x) => x.Sitio_internet).map((x): Candidato => ({ clave: claveDe(x.Sitio_internet.toLowerCase()), negocio: x.Nombre, url: x.Sitio_internet.toLowerCase(), giro, zona, fuente: "INEGI" }));
  return { lista: lista.filter((c) => c.clave), ok: r.some(Boolean) };
}

export async function encuentra(giro: string, zona: string, vuelta: number) {
  const [sa, osm, ine] = await Promise.all([seccionAmarilla(giro, zona, vuelta), vuelta === 0 ? mapa(giro, zona) : null, vuelta === 0 ? inegi(giro, zona) : null]);
  const unicos = new Map<string, Candidato>();
  for (const c of [...(ine?.lista || []), ...(osm?.lista || []), ...sa.lista]) if (!unicos.has(c.clave)) unicos.set(c.clave, c);
  const fallas = [!sa.ok && "Sección Amarilla", osm && !osm.ok && "OpenStreetMap", ine && !ine.ok && "INEGI"].filter(Boolean) as string[];
  return { lista: [...unicos.values()], fallas };
}
