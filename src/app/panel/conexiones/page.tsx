"use client";

import { useEffect, useState } from "react";
import { FaFacebook, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { Badge, Empty, FormModal, LoadError, Modal, PageHead, friendlyError, remove, save, useQuery, type Field } from "@/components/panel/ui";
import { supabaseBrowser } from "@/lib/supabase";
import { siteConfig } from "@/lib/site";

type Canal = { id: string; tipo: "facebook" | "instagram" | "whatsapp"; nombre: string; estado: string; detalle: string | null; coexistencia: boolean };
type Proyecto = { id: string; nombre: string; client_id: string | null; enlace: string; webhook_url: string | null; webhook_clave: string; api_hash: string | null; bandeja: boolean; activo: boolean; clients: { name: string } | null; cx_canales: Canal[] };
type Fallo = { id: number; error: string | null; estado: string; intentos: number; created_at: string; cx_proyectos: { nombre: string } | null };
type Baja = { codigo: string; origen: string; created_at: string };
type Estado = { secreto: boolean; base: boolean; avisos: { objeto: string; estado: "listo" | "falta" | "ajeno" }[] | null; error: string | null };

const ICONO = { facebook: FaFacebook, instagram: FaInstagram, whatsapp: FaWhatsapp };
const COLOR: Record<string, string> = { conectado: "#12a150", revisar: "#d99a00", desconectado: "#dc2f3c" };
const TEXTO: Record<string, string> = { conectado: "Conectado", revisar: "Falta un paso", desconectado: "Sin conexión" };
const AVISO: Record<string, string> = { page: "Facebook", instagram: "Instagram", whatsapp_business_account: "WhatsApp" };
const enlaceDe = (p: Proyecto) => `${siteConfig.domain}/conectar/${p.enlace}`;

export default function ConexionesPage() {
  const proyectos = useQuery<Proyecto[]>((sb) => sb.from("cx_proyectos").select("*,clients(name),cx_canales(id,tipo,nombre,estado,detalle,coexistencia)").order("created_at", { ascending: false }) as never);
  const fallos = useQuery<Fallo[]>((sb) => sb.from("cx_eventos").select("id,error,estado,intentos,created_at,cx_proyectos(nombre)").not("error", "is", null).neq("estado", "entregado").order("id", { ascending: false }).limit(10) as never);
  const bajas = useQuery<Baja[]>((sb) => sb.from("cx_bajas").select("codigo,origen,created_at").eq("atendida", false).order("created_at") as never);
  const clientes = useQuery<{ id: string; name: string }[]>((sb) => sb.from("clients").select("id,name").order("name") as never);
  const [edita, setEdita] = useState<Partial<Proyecto> | null>(null);
  const [datos, setDatos] = useState<Proyecto | null>(null);
  const [flash, setFlash] = useState("");

  const campos: Field[] = [
    { name: "nombre", label: "Nombre del negocio", required: true, full: true, hint: "El cliente lo ve al abrir su enlace." },
    { name: "client_id", label: "Cliente del panel", type: "select", full: true, options: (clientes.data || []).map((c) => ({ value: c.id, label: c.name })) },
    { name: "webhook_url", label: "Dirección de n8n", type: "url", full: true, placeholder: "https://…/webhook/…", hint: "A dónde mandamos sus mensajes. La puedes poner después." },
    { name: "bandeja", label: "Ver y contestar mensajes desde su enlace", type: "checkbox" },
    { name: "activo", label: "Activo", type: "checkbox" },
  ];

  const copiar = async (texto: string, que: string) => {
    await navigator.clipboard.writeText(texto);
    setFlash(`${que}: copiado.`);
  };
  const atender = async (b: Baja) => {
    if (!confirm("¿Ya borraste los datos de esta persona o cuenta?")) return;
    const { error } = await supabaseBrowser().from("cx_bajas").update({ atendida: true }).eq("codigo", b.codigo);
    if (error) setFlash(friendlyError(error.message));
    bajas.reload();
  };

  return (
    <>
      <PageHead
        title="Conexiones"
        sub="Tus clientes conectan su Facebook, Instagram o WhatsApp con un enlace, y sus mensajes llegan a tu n8n."
        actions={<button className="pa-btn" onClick={() => setEdita({ activo: true, bandeja: false })}>Nuevo enlace</button>}
      />
      {flash && <p className="pa-flash" role="status" onClick={() => setFlash("")}>{flash}</p>}
      <Preparacion copiar={copiar} />

      {Boolean(bajas.data?.length) && (
        <section className="pa-card">
          <header><h2>Datos por borrar</h2></header>
          <ul className="cxp-lista">
            {bajas.data!.map((b) => (
              <li key={b.codigo} className="cxp-fila">
                <span className="pa-grow"><strong>Folio {b.codigo}</strong><small>{b.origen === "datos" ? "Pidió borrar sus datos" : "Retiró el permiso en Meta"} el {new Date(b.created_at).toLocaleDateString("es-MX")}. Plazo: 30 días.</small></span>
                <button className="pa-btn small" onClick={() => atender(b)}>Marcar atendido</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {proyectos.error ? (
        <section className="pa-card"><LoadError msg={proyectos.error} onRetry={proyectos.reload} /></section>
      ) : !proyectos.data ? (
        <section className="pa-card"><Empty>Cargando…</Empty></section>
      ) : !proyectos.data.length ? (
        <section className="pa-card"><Empty>Crea el primer enlace y mándaselo a tu cliente.</Empty></section>
      ) : (
        proyectos.data.map((p) => (
          <section key={p.id} className={`pa-card ${p.activo ? "" : "pa-dim"}`}>
            <header>
              <div>
                <h2>{p.nombre}</h2>
                <small className="pa-muted">{[p.clients?.name, p.webhook_url ? "Entrega a n8n" : "Sin n8n todavía", p.bandeja && "Con bandeja", !p.activo && "Apagado"].filter(Boolean).join(" · ")}</small>
              </div>
              <span className="pa-row-actions cxp-acciones">
                <button className="pa-btn small" onClick={() => copiar(enlaceDe(p), "Enlace del cliente")}>Copiar enlace</button>
                <button className="pa-btn ghost small" onClick={() => setDatos(p)}>Datos para n8n</button>
                <button className="pa-btn ghost small" onClick={() => setEdita(p)}>Editar</button>
              </span>
            </header>
            {!p.cx_canales.length ? (
              <p className="pa-muted">Su cliente todavía no conecta ninguna cuenta.</p>
            ) : (
              <ul className="cxp-lista">
                {p.cx_canales.map((c) => {
                  const Icono = ICONO[c.tipo];
                  return (
                    <li key={c.id} className="cxp-fila">
                      <Icono size={20} aria-hidden="true" />
                      <span className="pa-grow"><strong>{c.nombre}</strong>{(c.detalle || c.coexistencia) && <small>{c.detalle || "También funciona en su celular"}</small>}</span>
                      <Badge label={TEXTO[c.estado] || c.estado} color={COLOR[c.estado] || "#7b869e"} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))
      )}

      {Boolean(fallos.data?.length) && (
        <section className="pa-card">
          <header><h2>Mensajes que no entraron a n8n</h2></header>
          <ul className="cxp-lista">
            {fallos.data!.map((f) => (
              <li key={f.id} className="cxp-fila">
                <span className="pa-grow">
                  <strong>{f.cx_proyectos?.nombre}</strong>
                  <small>{new Date(f.created_at).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short", hour12: false })}. {f.error}. {f.estado === "fallido" ? "Ya no se intentará." : `Intentos: ${f.intentos}. Se intentará otra vez.`}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {edita && (
        <FormModal
          title={edita.id ? "Editar enlace" : "Nuevo enlace"}
          fields={campos}
          initial={edita}
          onClose={() => setEdita(null)}
          onSave={async (v) => { const e = await save("cx_proyectos", v, edita.id); proyectos.reload(); return e; }}
          onDelete={edita.id && !edita.cx_canales?.length ? async () => { const e = await remove("cx_proyectos", edita.id!); proyectos.reload(); return e; } : undefined}
        />
      )}
      {datos && <DatosN8n p={datos} copiar={copiar} onClose={() => { setDatos(null); proyectos.reload(); }} />}
    </>
  );
}

function Dato({ nombre, valor, nota, copiar }: { nombre: string; valor: string; nota: string; copiar: (t: string, q: string) => void }) {
  return (
    <div className="cxp-dato">
      <strong>{nombre}</strong>
      <p>{nota}</p>
      <code>{valor}</code>
      <button className="pa-btn ghost small" onClick={() => copiar(valor, nombre)}>Copiar</button>
    </div>
  );
}

function DatosN8n({ p, copiar, onClose }: { p: Proyecto; copiar: (t: string, q: string) => void; onClose: () => void }) {
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [enlace, setEnlace] = useState("");
  const rpc = async (f: string, aviso: string, poner: (v: string) => void) => {
    if (aviso && !confirm(aviso)) return;
    const { data, error } = await supabaseBrowser().rpc(f, { p_proyecto: p.id });
    setError(error ? friendlyError(error.message) : "");
    if (data) poner(data as string);
  };
  return (
    <Modal title={`n8n para ${p.nombre}`} onClose={onClose} wide>
      <div className="cxp-datos">
        <Dato copiar={copiar} nombre="Para contestar" nota="Tu flujo manda aquí la respuesta, con POST." valor={`${siteConfig.domain}/api/conector/enviar`} />
        {clave ? (
          <Dato copiar={copiar} nombre="Clave para contestar" nota="Guárdala ahora en n8n como credencial Bearer. No se vuelve a mostrar." valor={clave} />
        ) : (
          <div className="cxp-dato">
            <strong>Clave para contestar</strong>
            <p>{p.api_hash ? "Ya hay una clave. Si creas otra, la anterior deja de servir." : "Todavía no hay clave."}</p>
            <button className="pa-btn small" onClick={() => rpc("cx_nueva_clave", p.api_hash ? "La clave actual dejará de servir. ¿Crear otra?" : "", setClave)}>{p.api_hash ? "Cambiar clave" : "Crear clave"}</button>
          </div>
        )}
        <Dato copiar={copiar} nombre="Firma de los mensajes" nota="Con ella n8n puede comprobar que un mensaje viene de aquí (encabezado X-PrimeTech-Firma)." valor={p.webhook_clave} />
        {enlace ? (
          <Dato copiar={copiar} nombre="Enlace nuevo del cliente" nota="El anterior ya no abre." valor={`${siteConfig.domain}/conectar/${enlace}`} />
        ) : (
          <div className="cxp-dato">
            <strong>Enlace del cliente</strong>
            <p>Si llegó a manos de alguien más, cámbialo. Sus cuentas siguen conectadas.</p>
            <button className="pa-btn ghost small" onClick={() => rpc("cx_nuevo_enlace", "El enlace actual dejará de abrir. ¿Crear otro?", setEnlace)}>Cambiar enlace</button>
          </div>
        )}
        {error && <p className="pa-error" role="alert">{error}</p>}
      </div>
    </Modal>
  );
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

/** Lista de lo que falta para arrancar. Desaparece cuando todo está listo. */
function Preparacion({ copiar }: { copiar: (t: string, q: string) => void }) {
  const [e, setE] = useState<Estado | null>(null);
  const [llave, setLlave] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const cargar = async (method = "GET") => {
    setOcupado(true);
    const { data } = await supabaseBrowser().auth.getSession();
    const r = await fetch("/api/conector/estado", { method, headers: { Authorization: `Bearer ${data.session?.access_token}` } }).catch(() => null);
    setOcupado(false);
    if (r?.ok) setE(await r.json());
    else setError("No se pudo revisar el conector. Recarga la página.");
  };
  useEffect(() => void cargar(), []);

  /** La llave se crea en este navegador. La base de datos solo guarda la huella de una derivada. */
  const crear = async () => {
    if (e?.base && !confirm("Ya hay una llave funcionando. Si la cambias, todos tus clientes tendrán que conectar otra vez. ¿Seguro?")) return;
    const k = hex(crypto.getRandomValues(new Uint8Array(32)).buffer as ArrayBuffer);
    const enc = new TextEncoder();
    const clave = await crypto.subtle.importKey("raw", enc.encode(k), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const deBase = hex(await crypto.subtle.sign("HMAC", clave, enc.encode("base")));
    const { error } = await supabaseBrowser().rpc("cx_activar", { p_hash: hex(await crypto.subtle.digest("SHA-256", enc.encode(deBase))) });
    if (error) return setError(friendlyError(error.message));
    setLlave(k);
  };

  if (!e) return error ? <p className="pa-error" role="alert">{error}</p> : null;
  const avisos = Boolean(e.avisos?.every((a) => a.estado === "listo"));
  const ajenos = e.avisos?.filter((a) => a.estado === "ajeno").map((a) => AVISO[a.objeto]) || [];
  if (avisos && !llave) return null;
  const paso = (listo: boolean, texto: string) => <li className={listo ? "hecho" : ""}>{listo ? "Listo: " : "Falta: "}{texto}</li>;
  return (
    <section className="pa-card">
      <header><h2>Antes de usarlo</h2></header>
      <ul className="cxp-pasos">
        {paso(e.secreto, "clave secreta de la app en Netlify, con el nombre META_APP_SECRET.")}
        {paso(e.base, "llave del conector en Netlify, con el nombre CONECTOR_LLAVE.")}
        {paso(avisos, "avisar a Meta a dónde mandar los mensajes.")}
      </ul>
      {llave ? (
        <div className="cxp-dato">
          <p>Copia la llave y pégala en Netlify como CONECTOR_LLAVE. No se vuelve a mostrar y no la mandes por mensaje.</p>
          <div className="cxp-botones">
            <button className="pa-btn" onClick={() => copiar(llave, "Llave del conector")}>Copiar llave</button>
            <button className="pa-btn ghost" onClick={() => { setLlave(""); cargar(); }}>Ya la pegué</button>
          </div>
        </div>
      ) : (
        !e.base && <button className="pa-btn" onClick={crear}>Crear llave del conector</button>
      )}
      {e.avisos?.some((a) => a.estado === "falta") && (
        <button className="pa-btn" disabled={ocupado} onClick={() => cargar("POST")}>{ocupado ? "Registrando…" : "Registrar avisos en Meta"}</button>
      )}
      {ajenos.length > 0 && <p style={{ marginTop: "0.8rem" }}>{ajenos.join(" y ")}: los mensajes ya van a otro sistema, así que no se cambió nada.</p>}
      {e.error && <p className="pa-error" role="alert">{e.error}</p>}
      {error && <p className="pa-error" role="alert">{error}</p>}
    </section>
  );
}
