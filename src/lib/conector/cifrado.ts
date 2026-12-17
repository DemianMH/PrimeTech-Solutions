import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

// De una sola llave (CONECTOR_LLAVE) salen las demás, cada una para una cosa distinta.
// La base de datos solo recibe la suya, así que no puede abrir los permisos guardados.

function llave() {
  const k = process.env.CONECTOR_LLAVE || "";
  if (k.length < 40) throw new Error("Falta CONECTOR_LLAVE");
  return k;
}
const deriva = (uso: string) => createHmac("sha256", llave()).update(uso).digest("hex");

export const hayLlave = () => (process.env.CONECTOR_LLAVE || "").length >= 40;
export const llaveBase = () => deriva("base");
export const claveWebhook = () => deriva("webhook").slice(0, 40);
export const claveReintentos = () => deriva("reintentos");
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const firma = (clave: string, cuerpo: string | Buffer) => createHmac("sha256", clave).update(cuerpo).digest("hex");

export function iguales(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const claveDe = (uso: string) => Buffer.from(hkdfSync("sha256", llave(), "", uso, 32));

/** AES-256-GCM. `contexto` amarra el dato a su dueño: copiado a otro canal no se puede abrir. */
export function cifrar(texto: string, contexto: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", claveDe("permisos"), iv).setAAD(Buffer.from(contexto));
  const datos = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return ["v1", iv, c.getAuthTag(), datos].map((x) => (typeof x === "string" ? x : x.toString("base64url"))).join(".");
}

export function descifrar(sellado: string, contexto: string) {
  const [v, iv, tag, datos] = sellado.split(".");
  if (v !== "v1" || !iv || !tag || !datos) throw new Error("Dato cifrado no válido");
  const d = createDecipheriv("aes-256-gcm", claveDe("permisos"), Buffer.from(iv, "base64url"), { authTagLength: 16 });
  d.setAAD(Buffer.from(contexto)).setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(datos, "base64url")), d.final()]).toString("utf8");
}

/** Comprueba el «signed_request» con que Meta avisa de una baja. */
export function leerSolicitud(solicitud: string, secreto: string): { user_id?: string } | null {
  const [f, datos] = solicitud.split(".");
  if (!f || !datos || !secreto) return null;
  const buena = createHmac("sha256", secreto).update(datos).digest();
  const dada = Buffer.from(f, "base64url");
  if (dada.length !== buena.length || !timingSafeEqual(dada, buena)) return null;
  try {
    return JSON.parse(Buffer.from(datos, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}
