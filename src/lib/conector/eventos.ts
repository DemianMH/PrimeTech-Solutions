import { cx } from "./base";
import { firma, hash } from "./cifrado";
import { APP_ID } from "./config";

/** Lo que recibe n8n: siempre la misma forma, venga de Facebook, Instagram o WhatsApp. */
export type Evento = {
  canal: "facebook" | "instagram" | "whatsapp";
  evento: "mensaje" | "boton" | "estado" | "historial" | "contactos";
  tipo?: string;
  contacto?: string;
  nombre?: string;
  texto?: string | null;
  eco: boolean;
  mensaje_id?: string;
  fecha: string;
  original: unknown;
};
export type Recibido = { externo: string; clave: string; datos: Evento };
export type Aviso = { recibidos: Recibido[]; retiradas: string[] };

/* eslint-disable @typescript-eslint/no-explicit-any */
const fecha = (ms: number) => new Date(Number.isFinite(ms) && ms > 0 ? ms : Date.now()).toISOString();

function dePagina(canal: "facebook" | "instagram", e: any): Recibido[] {
  return (e.messaging || []).flatMap((m: any): Recibido[] => {
    const eco = Boolean(m.message?.is_echo);
    // Lo que mandó esta misma app ya quedó anotado al enviarlo.
    if (eco && String(m.message.app_id || "") === APP_ID) return [];
    const base = { canal, contacto: String((eco ? m.recipient : m.sender)?.id || ""), eco, fecha: fecha(Number(m.timestamp)), original: m };
    if (!base.contacto) return [];
    if (m.message?.mid && !m.message.is_deleted)
      return [{
        externo: String(e.id),
        clave: `${canal}:${m.message.mid}`,
        datos: { ...base, evento: "mensaje", tipo: m.message.text ? "texto" : m.message.attachments?.[0]?.type || "otro", texto: m.message.text ?? null, mensaje_id: m.message.mid },
      }];
    if (m.postback)
      return [{
        externo: String(e.id),
        clave: `${canal}:${m.postback.mid || hash(JSON.stringify(m))}`,
        datos: { ...base, evento: "boton", tipo: "boton", texto: m.postback.title || m.postback.payload || null, mensaje_id: m.postback.mid },
      }];
    return [];
  });
}

const textoWa = (m: any): string | null =>
  m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? m[m.type]?.caption ?? null;

function deWhatsapp(cambio: any): Recibido[] {
  const v = cambio.value || {};
  const externo = String(v.metadata?.phone_number_id || "");
  if (!externo) return [];
  const canal = "whatsapp" as const;
  const uno = (m: any, eco: boolean): Recibido => {
    const contacto = String((eco ? m.to || m.to_user_id : m.from || m.from_user_id) || "");
    const persona = (v.contacts || []).find((c: any) => c.wa_id === contacto || c.user_id === contacto) || (v.contacts || [])[0];
    return {
      externo,
      clave: `${canal}:${m.id}`,
      datos: {
        canal, evento: "mensaje", tipo: m.type === "text" ? "texto" : m.type, contacto, nombre: persona?.profile?.name || persona?.profile?.username,
        texto: textoWa(m), eco, mensaje_id: m.id, fecha: fecha(Number(m.timestamp) * 1000), original: m,
      },
    };
  };
  if (cambio.field === "messages")
    return [
      ...(v.messages || []).map((m: any) => uno(m, false)),
      // De los estados solo interesa el que falló: avisa que el mensaje no llegó.
      ...(v.statuses || []).filter((s: any) => s.status === "failed").map((s: any): Recibido => ({
        externo,
        clave: `${canal}:fallo:${s.id}`,
        datos: { canal, evento: "estado", tipo: "fallido", texto: s.errors?.[0]?.title || null, eco: false, mensaje_id: s.id, fecha: fecha(Number(s.timestamp) * 1000), original: s },
      })),
    ];
  if (cambio.field === "smb_message_echoes") return (v.message_echoes || []).map((m: any) => uno(m, true));
  if (cambio.field === "history" || cambio.field === "smb_app_state_sync")
    return [{
      externo,
      clave: `${canal}:${cambio.field}:${hash(JSON.stringify(v))}`,
      datos: { canal, evento: cambio.field === "history" ? "historial" : "contactos", eco: false, fecha: fecha(Date.now()), original: v },
    }];
  return [];
}

/** Traduce el aviso de Meta. Lo que no reconoce lo ignora. */
export function leerAviso(a: any): Aviso {
  const r: Aviso = { recibidos: [], retiradas: [] };
  for (const e of a?.entry || []) {
    if (a.object === "page") r.recibidos.push(...dePagina("facebook", e));
    else if (a.object === "instagram") r.recibidos.push(...dePagina("instagram", e));
    else if (a.object === "whatsapp_business_account")
      for (const c of e.changes || []) {
        if (c.field === "account_update") {
          if (c.value?.event === "PARTNER_REMOVED") r.retiradas.push(String(c.value.waba_info?.waba_id || e.id));
        } else r.recibidos.push(...deWhatsapp(c));
      }
  }
  return r;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export type Pendiente = { id: number; url: string | null; clave: string; datos: unknown };

/** Entrega un mensaje a n8n, firmado. Si falla, queda para el siguiente intento. */
export async function entregar(p: Pendiente) {
  if (!p.url) return cx("resultado", { p_id: p.id, p_error: null }); // sin n8n: solo se usa la bandeja
  const cuerpo = JSON.stringify(p.datos);
  let error: string | null = null;
  try {
    const r = await fetch(p.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-PrimeTech-Firma": `sha256=${firma(p.clave, cuerpo)}`, "X-PrimeTech-Evento": String(p.id) },
      body: cuerpo,
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) error = `Tu sistema respondió ${r.status}`;
  } catch (e) {
    error = e instanceof Error && e.name === "TimeoutError" ? "Tu sistema tardó más de 10 segundos" : "No se pudo abrir la dirección de tu sistema";
  }
  return cx("resultado", { p_id: p.id, p_error: error });
}

/** En orden dentro de cada tanda: las respuestas de n8n dependen de qué llegó primero. */
export async function entregarTodos(lista: Pendiente[]) {
  for (const p of lista) await entregar(p).catch((e) => console.error("conector entregar", e));
}
