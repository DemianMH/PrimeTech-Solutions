import { cx, contexto, type Canal } from "./base";
import { cifrar, descifrar, firma } from "./cifrado";
import { APP_ID, VERSION } from "./config";

const GRAPH = process.env.META_GRAPH_URL || "https://graph.facebook.com";
const secreto = () => process.env.META_APP_SECRET || "";

export class ErrorMeta extends Error {
  constructor(mensaje: string, public codigo = 0, public subcodigo = 0) {
    super(mensaje);
  }
}

async function graph<T>(metodo: "GET" | "POST" | "DELETE", ruta: string, token: string | null, datos: Record<string, unknown> = {}): Promise<T> {
  const u = new URL(`${GRAPH}/${VERSION}/${ruta}`);
  const prueba = token ? { appsecret_proof: firma(secreto(), token) } : {};
  const extra = metodo === "GET" ? { ...datos, ...prueba } : prueba;
  for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, String(v));
  const r = await fetch(u, {
    method: metodo,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(metodo === "POST" ? { "Content-Type": "application/json" } : {}) },
    body: metodo === "POST" ? JSON.stringify(datos) : undefined,
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new ErrorMeta(j.error?.message || `Meta respondió ${r.status}`, j.error?.code, j.error?.error_subcode);
  return j as T;
}

/** Avisos que la app recibe de Meta, por tipo de canal. */
const AVISOS = {
  page: "messages,messaging_postbacks,message_echoes",
  instagram: "messages,messaging_postbacks",
  whatsapp_business_account: "messages,account_update,history,smb_app_state_sync,smb_message_echoes",
};
export type Aviso = { objeto: string; estado: "listo" | "falta" | "ajeno" };
const tokenApp = () => `${APP_ID}|${secreto()}`;

/** Compara lo registrado en Meta con lo que necesitamos. «Ajeno»: ya apunta a otro sistema y no se toca. */
export async function verAvisos(direccion: string): Promise<Aviso[]> {
  type Registro = { object: string; callback_url?: string; active?: boolean; fields?: { name: string }[] };
  const { data } = await graph<{ data: Registro[] }>("GET", `${APP_ID}/subscriptions`, tokenApp());
  return Object.entries(AVISOS).map(([objeto, campos]) => {
    const r = data.find((x) => x.object === objeto);
    if (r?.callback_url && r.callback_url !== direccion) return { objeto, estado: "ajeno" };
    const tiene = new Set(r?.fields?.map((f) => f.name));
    return { objeto, estado: r?.active && campos.split(",").every((c) => tiene.has(c)) ? "listo" : "falta" };
  });
}

/** Registra en Meta los avisos que faltan. Meta comprueba la dirección en ese momento. */
export async function registrarAvisos(direccion: string, verificacion: string) {
  for (const { objeto, estado } of await verAvisos(direccion))
    if (estado === "falta")
      await graph("POST", `${APP_ID}/subscriptions`, tokenApp(), {
        object: objeto,
        callback_url: direccion,
        verify_token: verificacion,
        fields: AVISOS[objeto as keyof typeof AVISOS],
        include_values: true,
      });
  return verAvisos(direccion);
}

/** Cambia el código de un solo uso por el permiso. `regreso` solo va cuando se entró por redirección. */
export async function canjear(codigo: string, regreso?: string) {
  const r = await graph<{ access_token: string }>("GET", "oauth/access_token", null, {
    client_id: APP_ID,
    client_secret: secreto(),
    code: codigo,
    ...(regreso ? { redirect_uri: regreso } : {}),
  });
  return r.access_token;
}

type Pagina = { id: string; name: string; access_token?: string; instagram_business_account?: { id: string; username?: string } };
const CAMPOS = "id,name,access_token,instagram_business_account{id,username}";

/** Páginas que el cliente eligió en la ventana de Meta. */
async function paginas(token: string): Promise<Pagina[]> {
  const todas: Pagina[] = [];
  let despues = "";
  do {
    const r = await graph<{ data: Pagina[]; paging?: { next?: string; cursors?: { after?: string } } }>("GET", "me/accounts", token, {
      fields: CAMPOS,
      limit: 50,
      ...(despues ? { after: despues } : {}),
    });
    todas.push(...r.data);
    despues = r.paging?.next ? r.paging.cursors?.after || "" : "";
  } while (despues && todas.length < 500);
  if (todas.length) return todas;
  // Con algunos permisos de empresa la lista llega vacía: los identificadores vienen en el detalle del permiso.
  const d = await graph<{ data: { granular_scopes?: { scope: string; target_ids?: string[] }[] } }>("GET", "debug_token", tokenApp(), { input_token: token });
  const ids = new Set((d.data.granular_scopes || []).filter((g) => g.scope.startsWith("pages_")).flatMap((g) => g.target_ids || []));
  return Promise.all([...ids].map((id) => graph<Pagina>("GET", id, token, { fields: CAMPOS })));
}

export type Conexion = { nombre: string; tipo: string; ok: boolean; motivo?: string };

async function guardar(enlace: string, c: { tipo: string; externo_id: string; cuenta_id: string; nombre: string; coexistencia?: boolean; detalle?: string }, token: string): Promise<Conexion> {
  try {
    await cx("guardar_canal", {
      p_enlace: enlace,
      p: { ...c, estado: c.detalle ? "revisar" : "conectado", token_cifrado: cifrar(token, contexto(c)) },
    });
    return { nombre: c.nombre, tipo: c.tipo, ok: !c.detalle, motivo: c.detalle };
  } catch (e) {
    const otro = String(e).includes("ya_conectado_en_otro_proyecto");
    if (!otro) console.error("conector guardar", e);
    return { nombre: c.nombre, tipo: c.tipo, ok: false, motivo: otro ? "Ya está conectado en otro enlace." : "No se pudo guardar." };
  }
}

/** Activa los avisos de cada página y guarda su Facebook y su Instagram. */
export async function conectarPaginas(enlace: string, token: string) {
  const hechas: Conexion[] = [];
  for (const p of await paginas(token)) {
    if (!p.access_token) {
      hechas.push({ nombre: p.name, tipo: "facebook", ok: false, motivo: "Falta permiso para administrar los mensajes de esta página." });
      continue;
    }
    const detalle = await graph("POST", `${p.id}/subscribed_apps`, p.access_token, { subscribed_fields: "messages,messaging_postbacks,message_echoes" })
      .then(() => undefined)
      .catch((e) => {
        console.error("conector suscribir", p.id, e.message);
        return "Meta no activó los mensajes de esta página. Vuelve a conectarla con una cuenta que la administre.";
      });
    hechas.push(await guardar(enlace, { tipo: "facebook", externo_id: p.id, cuenta_id: p.id, nombre: p.name, detalle }, p.access_token));
    const ig = p.instagram_business_account;
    if (ig) hechas.push(await guardar(enlace, { tipo: "instagram", externo_id: ig.id, cuenta_id: p.id, nombre: ig.username ? `@${ig.username}` : p.name, detalle }, p.access_token));
  }
  return hechas;
}

/** WhatsApp: `coexistencia` es cuando el número sigue funcionando en la app del celular. */
export async function conectarWhatsapp(enlace: string, token: string, d: { cuenta: string; numero?: string; coexistencia: boolean }) {
  type Numero = { id: string; display_phone_number: string; verified_name?: string; is_on_biz_app?: boolean; platform_type?: string };
  const { data } = await graph<{ data: Numero[] }>("GET", `${d.cuenta}/phone_numbers`, token, { fields: "id,display_phone_number,verified_name,is_on_biz_app,platform_type" });
  const numeros = d.numero ? data.filter((n) => n.id === d.numero) : data;
  if (!numeros.length) throw new ErrorMeta("La cuenta no tiene un número listo.");
  await graph("POST", `${d.cuenta}/subscribed_apps`, token);
  const hechas: Conexion[] = [];
  for (const n of numeros) {
    const coexistencia = n.is_on_biz_app ?? d.coexistencia;
    let detalle: string | undefined;
    if (coexistencia) {
      // Contactos e historial se piden una sola vez, en las primeras 24 horas. El cliente puede no compartirlos.
      for (const sync_type of ["smb_app_state_sync", "history"])
        await graph("POST", `${n.id}/smb_app_data`, token, { messaging_product: "whatsapp", sync_type }).catch((e) => console.error("conector historial", sync_type, e.message));
    } else if (n.platform_type !== "CLOUD_API") {
      const pin = String(parseInt(firma(secreto(), n.id).slice(0, 12), 16) % 1_000_000).padStart(6, "0");
      detalle = await graph("POST", `${n.id}/register`, token, { messaging_product: "whatsapp", pin })
        .then(() => undefined)
        .catch((e) => {
          console.error("conector registrar", e.message);
          return "Falta registrar el número en WhatsApp. Escríbenos y lo terminamos contigo.";
        });
    }
    const nombre = [n.verified_name, n.display_phone_number].filter(Boolean).join(" · ");
    hechas.push(await guardar(enlace, { tipo: "whatsapp", externo_id: n.id, cuenta_id: d.cuenta, nombre, coexistencia, detalle }, token));
  }
  return hechas;
}

/** Le quita a Meta la orden de mandarnos mensajes, si ningún otro canal usa la misma página o cuenta. */
export async function desconectar(c: Pick<Canal, "tipo" | "externo_id" | "cuenta_id" | "token_cifrado"> & { quedan: number }) {
  if (c.quedan > 0) return;
  await graph("DELETE", `${c.cuenta_id}/subscribed_apps`, descifrar(c.token_cifrado, contexto(c))).catch((e) => console.error("conector desconectar", e.message));
}

export type Envio = {
  contacto: string;
  texto?: string;
  archivo?: { tipo: "image" | "video" | "audio" | "document"; url: string; nombre?: string };
  plantilla?: { nombre: string; idioma: string; componentes?: unknown[] };
};

/** Manda un mensaje por el canal, lo deja en la bandeja y devuelve su identificador. */
export async function enviar(c: Canal, m: Envio) {
  const token = descifrar(c.token_cifrado, contexto(c));
  try {
    let id: string;
    if (c.tipo === "whatsapp") {
      const a = m.archivo;
      const cuerpo = m.plantilla
        ? { type: "template", template: { name: m.plantilla.nombre, language: { code: m.plantilla.idioma }, ...(m.plantilla.componentes ? { components: m.plantilla.componentes } : {}) } }
        : a
        ? { type: a.tipo, [a.tipo]: { link: a.url, ...(a.tipo !== "audio" && m.texto ? { caption: m.texto } : {}), ...(a.tipo === "document" && a.nombre ? { filename: a.nombre } : {}) } }
        : { type: "text", text: { body: m.texto, preview_url: true } };
      const r = await graph<{ messages: { id: string }[] }>("POST", `${c.externo_id}/messages`, token, { messaging_product: "whatsapp", recipient_type: "individual", to: m.contacto, ...cuerpo });
      id = r.messages[0].id;
    } else {
      const mandar = (message: unknown) => graph<{ message_id: string }>("POST", `${c.cuenta_id}/messages`, token, { recipient: { id: m.contacto }, messaging_type: "RESPONSE", message });
      if (m.archivo) {
        const tipo = m.archivo.tipo === "document" ? "file" : m.archivo.tipo;
        id = (await mandar({ attachment: { type: tipo, payload: { url: m.archivo.url } } })).message_id;
        if (m.texto) await anotar(c, (await mandar({ text: m.texto })).message_id, { contacto: m.contacto, texto: m.texto });
      } else id = (await mandar({ text: m.texto })).message_id;
    }
    const soloArchivo = m.archivo && c.tipo !== "whatsapp";
    await anotar(c, id, {
      contacto: m.contacto,
      tipo: m.plantilla ? "plantilla" : m.archivo?.tipo || "texto",
      texto: m.plantilla ? `Plantilla «${m.plantilla.nombre}»` : soloArchivo ? null : m.texto ?? null,
    });
    return id;
  } catch (e) {
    if (e instanceof ErrorMeta && e.codigo === 190)
      await cx("estado_canal", { p_canal: c.id, p_estado: "revisar", p_detalle: "El permiso venció o fue retirado. Hay que conectar otra vez." }).catch(() => {});
    throw e;
  }
}

const anotar = (c: Canal, id: string, d: Record<string, unknown>) =>
  cx("enviado", { p_canal: c.id, p_clave: `${c.tipo}:${id}`, p_datos: { tipo: "texto", eco: true, mensaje_id: id, ...d } }).catch((e) => console.error("conector anotar", e));

export async function crearPlantilla(c: Canal, p: { nombre: string; idioma: string; categoria: string; texto: string }) {
  return graph<{ id: string; status: string }>("POST", `${c.cuenta_id}/message_templates`, descifrar(c.token_cifrado, contexto(c)), {
    name: p.nombre,
    language: p.idioma,
    category: p.categoria,
    components: [{ type: "BODY", text: p.texto }],
  });
}

/** Explica los errores más comunes de Meta en palabras sencillas. */
export function explicar(e: unknown) {
  if (!(e instanceof ErrorMeta)) return "No se pudo completar. Inténtalo de nuevo.";
  if (e.codigo === 190) return "El permiso venció o fue retirado. Hay que conectar otra vez.";
  if (e.codigo === 131047 || e.subcodigo === 2018278) return "Pasaron más de 24 horas desde el último mensaje de esta persona. Meta ya no deja contestar con texto libre.";
  if (e.codigo === 10 || (e.codigo >= 200 && e.codigo < 300)) return "Falta un permiso de Meta para hacer esto.";
  return `Meta respondió: ${e.message}`;
}
