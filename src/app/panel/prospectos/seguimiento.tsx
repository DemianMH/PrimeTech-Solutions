"use client";

import { useMemo, useState } from "react";
import { BellRing, Check, ChevronDown, Copy, ExternalLink, Mail, MessageCircle, Pencil, Search } from "lucide-react";
import { Empty } from "@/components/panel/ui";
import { ESTADOS, PASO, contesto, fechaEnvio, hoy, llano, mensajeSiguiente, pasaA, porCorreo, proximo, respuestas, telefono, yaEscribi, type Prospecto } from "@/lib/prospectos";

export type Cambia = (r: Prospecto, v: Partial<Prospecto>) => Promise<string | null | undefined | void>;

const ETAPAS = ESTADOS.filter((e) => e !== "Pendiente");
/** «Seguimiento» ya es el nombre de esta vista: la etapa se muestra como «Recordado». */
const nombre = (e: string) => (e === "Seguimiento" ? "Recordado" : e);
const dia = (f: string) => new Date(`${f}T12:00:00`).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" });
const hace = (f: string) => {
  const n = Math.round((new Date(`${hoy()}T12:00:00`).getTime() - new Date(`${f}T12:00:00`).getTime()) / 864e5);
  return n <= 0 ? "hoy" : n === 1 ? "ayer" : `hace ${n} días`;
};
export const tocaHoy = (r: Prospecto) => { const p = proximo(r); return Boolean(p && p <= hoy()); };

export function Seguimiento({ datos, cambia, edita }: { datos: Prospecto[]; cambia: Cambia; edita: (r: Prospecto) => void }) {
  const [etapa, setEtapa] = useState("");
  const [q, setQ] = useState("");
  const todos = useMemo(() => datos.filter((r) => r.estado !== "Pendiente"), [datos]);
  const lista = useMemo(
    () => todos.filter((r) => (!etapa || r.estado === etapa) && llano(`${r.negocio} ${r.giro} ${r.tipo} ${r.servicio} ${r.num} ${r.notas || ""}`).includes(llano(q.trim())))
      .sort((a, b) => (proximo(a) || "9").localeCompare(proximo(b) || "9") || (fechaEnvio(b) || "").localeCompare(fechaEnvio(a) || "") || a.negocio.localeCompare(b.negocio)),
    [todos, etapa, q]
  );
  const enviados = todos.filter(fechaEnvio);
  const contestaron = enviados.filter(contesto).length;
  const grupos: [string, Prospecto[]][] = [
    ["Toca hoy", lista.filter(tocaHoy)],
    ["En espera", lista.filter((r) => proximo(r) && !tocaHoy(r))],
    ["Clientes", lista.filter((r) => r.estado === "Cliente")],
    ["Cerrados", lista.filter((r) => ["Sin respuesta", "No contactar"].includes(r.estado))],
  ];

  if (!todos.length) return <div className="pa-card"><Empty>Todavía no has enviado mensajes. Cuando marques uno como enviado, aparecerá aquí con la fecha en que toca volver a escribir.</Empty></div>;
  return (
    <>
      <div className="pr-etapas" role="group" aria-label="Filtrar por etapa">
        <button type="button" aria-pressed={!etapa} onClick={() => setEtapa("")}><strong>{todos.length}</strong> Todos</button>
        {ETAPAS.map((e) => {
          const n = todos.filter((r) => r.estado === e).length;
          return <button key={e} type="button" data-e={e} aria-pressed={etapa === e} disabled={!n && etapa !== e} onClick={() => setEtapa(etapa === e ? "" : e)}><strong>{n}</strong> {nombre(e)}</button>;
        })}
      </div>
      <div className="pr-res">
        <p><strong>{enviados.length} {enviados.length === 1 ? "enviado" : "enviados"}</strong> {contestaron ? `${contestaron} ${contestaron === 1 ? "contestó" : "contestaron"} (${Math.round((contestaron / enviados.length) * 100)}%)` : "Nadie marcado como «Respondió» todavía"}</p>
        <label className="pa-search">
          <Search size={17} aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar negocio, giro o nota" aria-label="Buscar en seguimiento" />
        </label>
      </div>
      {!lista.length && <div className="pa-card"><Empty>Ningún negocio coincide con esa búsqueda.</Empty></div>}
      {grupos.map(([t, l]) => l.length > 0 && (
        <section key={t} className={`pa-card pr-grupo ${t === "Toca hoy" ? "ya" : ""}`} aria-label={t}>
          <h2>{t === "Toca hoy" && <BellRing size={19} aria-hidden="true" />}{t} <small>{l.length}</small></h2>
          <div className="pr-cab" aria-hidden="true"><span>Negocio</span><span>Qué le ofreciste</span><span>Le escribiste</span><span>Qué sigue</span><span>Etapa</span></div>
          <ul>{l.map((r) => <Renglon key={r.id} r={r} cambia={cambia} edita={() => edita(r)} />)}</ul>
        </section>
      ))}
    </>
  );
}

function Renglon({ r, cambia, edita }: { r: Prospecto; cambia: Cambia; edita: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const [copiado, setCopiado] = useState("");
  const copia = async (clave: string, t: string) => {
    try {
      await navigator.clipboard.writeText(t);
      setCopiado(clave);
      setTimeout(() => setCopiado(""), 2500);
    } catch { /* el texto queda a la vista para copiarlo a mano */ }
  };
  const envio = fechaEnvio(r);
  const sigue = proximo(r);
  const wa = `https://wa.me/${r.num}`;
  const manda = mensajeSiguiente(r);
  const correo = porCorreo(r);
  return (
    <li className={abierto ? "abierto" : ""}>
      <div className="pr-fila">
        <div className="pr-neg"><strong>{r.negocio}</strong><span>{r.giro}, {r.zona}</span><span className="pr-num">{telefono(r.num)}</span>{r.contacto && r.contacto !== "WhatsApp del negocio" && <span>{r.contacto}</span>}</div>
        <div data-t="Qué le ofreciste"><strong>{r.servicio}</strong><span>{r.tipo}</span></div>
        <div data-t="Le escribiste">{envio ? <><strong>{dia(envio)}</strong><span>{hace(envio)}</span></> : <span>Sin envío</span>}</div>
        <div data-t="Qué sigue">{sigue ? <><strong>{PASO[r.estado].que}</strong><label className="pr-prox"><input type="date" value={sigue} aria-label={`Fecha para volver con ${r.negocio}`} onChange={(e) => e.target.value && cambia(r, { proximo_on: e.target.value })} /></label></> : <span>Nada pendiente</span>}</div>
        <div data-t="Etapa"><select value={r.estado} data-e={r.estado} aria-label={`Etapa de ${r.negocio}`} onChange={(e) => cambia(r, pasaA(r, e.target.value))}>{ESTADOS.map((s) => <option key={s} value={s}>{s === "Pendiente" ? "Regresar a pendientes" : nombre(s)}</option>)}</select></div>
      </div>
      {r.notas && <p className="pr-notas">{r.notas}</p>}
      {manda && sigue && (
        <div className="pr-sigue">
          <h3>{tocaHoy(r) ? "Mándale esto hoy" : `Mándale esto el ${dia(sigue)}, si no te ha escrito`}{correo && `, por correo a ${correo}`}</h3>
          <p>{manda}</p>
        </div>
      )}
      <div className="pr-botones">
        {manda && correo && <a className="pa-btn small" href="https://mail.zoho.com/zm/#mail/folder/sent" target="_blank" rel="noopener noreferrer"><Mail size={16} aria-hidden="true" /> Abrir mis enviados</a>}
        {manda && !correo && <a className="pa-btn small pr-wa" href={`${wa}?text=${encodeURIComponent(manda)}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> Mandar por WhatsApp</a>}
        {manda && <button type="button" className="pa-btn ghost small" onClick={() => copia("sigue", manda)}><Copy size={15} aria-hidden="true" /> {copiado === "sigue" ? "Copiado" : "Copiar"}</button>}
        {manda && <button type="button" className="pa-btn ghost small" onClick={() => cambia(r, yaEscribi(r))}><Check size={15} aria-hidden="true" /> Ya se lo mandé</button>}
        {!manda && <a className="pa-btn small pr-wa" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> Abrir chat</a>}
        {["Enviado", "Seguimiento"].includes(r.estado) && <button type="button" className="pa-btn ghost small" onClick={() => cambia(r, pasaA(r, "Respondió"))}><Check size={15} aria-hidden="true" /> Me contestó</button>}
        {r.estado === "Seguimiento" && tocaHoy(r) && <button type="button" className="pa-btn ghost small" onClick={() => cambia(r, pasaA(r, "Sin respuesta"))}>No contestó</button>}
        <button type="button" className="pa-btn ghost small" onClick={edita}><Pencil size={15} aria-hidden="true" /> Editar</button>
        <button type="button" className="pr-mas" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>{abierto ? "Ocultar" : "Ver mensaje e historial"} <ChevronDown size={16} aria-hidden="true" /></button>
      </div>
      {abierto && (
        <div className="pr-detalle">
          <div>
            <h3>Primer mensaje</h3>
            <p className="pr-msg">{r.mensaje}</p>
            <h3>Historial</h3>
            <ol>{(r.historial?.length ? r.historial : [{ on: r.estado_on || hoy(), que: r.estado }]).map((x, i) => <li key={i}><strong>{nombre(x.que)}</strong> {dia(x.on)}</li>)}</ol>
            {r.sitio && <a className="pa-btn ghost small" href={r.sitio} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} aria-hidden="true" /> Su sitio</a>}
          </div>
          <div>
            <h3>Qué contestarle</h3>
            {respuestas(r).map(([t, x]) => (
              <div key={t} className="pr-resp"><strong>{t}</strong><p>{x}</p><button type="button" className="pa-btn ghost small" onClick={() => copia(t, x)}><Copy size={15} aria-hidden="true" /> {copiado === t ? "Copiado" : "Copiar"}</button></div>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}
