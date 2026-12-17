"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Textos } from "@/lib/conector/textos";
import { ICONOS, pedir, type CanalVista } from "./comun";

type Mensaje = { id: number; canal_id: string; salida: boolean; contacto: string; texto: string | null; tipo: string | null; nombre: string | null; created_at: string };

/** Lee y contesta los mensajes de las cuentas conectadas. */
export function Bandeja({ enlace, canales, t, en }: { enlace: string; canales: CanalVista[]; t: Textos; en: boolean }) {
  const [mensajes, setMensajes] = useState<Mensaje[] | null>(null);
  const [abierta, setAbierta] = useState("");
  const [texto, setTexto] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const fondo = useRef<HTMLDivElement>(null);

  const cargar = useCallback(async () => {
    const r = await pedir(enlace, t, { accion: "leer" });
    if (r.ok) setMensajes(r.mensajes as Mensaje[]);
  }, [enlace, t]);
  useEffect(() => {
    cargar();
    const i = setInterval(() => !document.hidden && cargar(), 5000);
    return () => clearInterval(i);
  }, [cargar]);

  const hilos = useMemo(() => {
    const m = new Map<string, Mensaje[]>();
    for (const x of mensajes || []) {
      const k = `${x.canal_id}|${x.contacto}`;
      m.set(k, [...(m.get(k) || []), x]);
    }
    return [...m.entries()].sort((a, b) => b[1][b[1].length - 1].id - a[1][a[1].length - 1].id);
  }, [mensajes]);
  const hilo = hilos.find(([k]) => k === abierta)?.[1];
  // Messenger e Instagram no dan el nombre, solo un identificador largo. En WhatsApp es el teléfono.
  const nombre = (l: Mensaje[]) =>
    l.find((x) => x.nombre)?.nombre || (canal(l[0].canal_id)?.tipo === "whatsapp" ? l[0].contacto : `${t.persona} ${l[0].contacto.slice(-4)}`);
  const canal = (id: string) => canales.find((c) => c.id === id);
  const ver = (x: Mensaje) => x.texto || `${t.adjunto}${x.tipo ? ` (${x.tipo})` : ""}`;

  useEffect(() => {
    fondo.current?.scrollTo({ top: fondo.current.scrollHeight });
  }, [abierta, hilo?.length]);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hilo || !texto.trim()) return;
    setEnviando(true);
    const r = await pedir(enlace, t, { accion: "enviar", canal: hilo[0].canal_id, contacto: hilo[0].contacto, texto });
    setEnviando(false);
    setError(r.ok ? "" : r.msg || t.falla);
    if (r.ok) setTexto("");
    cargar();
  };

  const wa = canales.filter((c) => c.tipo === "whatsapp");
  return (
    <>
      <section className="cx-caja">
        <h2>{t.bandeja}</h2>
        <p>{t.bandejaTexto}</p>
        {mensajes && !hilos.length ? (
          <p className="cx-vacio">{t.sinMensajes}</p>
        ) : (
          <div className={`cx-bandeja ${hilo ? "abierta" : ""}`}>
            <ul>
              {hilos.map(([k, l]) => {
                const c = canal(l[0].canal_id);
                const Icono = c && ICONOS[c.tipo];
                return (
                  <li key={k}>
                    <button type="button" className={k === abierta ? "activa" : ""} onClick={() => { setAbierta(k); setError(""); }}>
                      {Icono && <Icono aria-label={c.tipo} />}
                      <span><strong>{nombre(l)}</strong><small>{ver(l[l.length - 1])}</small></span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {hilo ? (
              <div className="cx-hilo">
                <header>
                  <button type="button" className="cx-boton claro cx-volver" onClick={() => setAbierta("")}>{t.volver}</button>
                  <strong>{nombre(hilo)}</strong> <small>{canal(hilo[0].canal_id)?.nombre}</small>
                </header>
                <div className="cx-globos" ref={fondo}>
                  {hilo.map((x) => (
                    <p key={x.id} className={x.salida ? "nuestro" : ""}>
                      {ver(x)}
                      <time dateTime={x.created_at}>{new Date(x.created_at).toLocaleTimeString(en ? "en-US" : "es-MX", { hour: "2-digit", minute: "2-digit" })}</time>
                    </p>
                  ))}
                </div>
                {error && <p className="cx-aviso" role="alert">{error}</p>}
                <form onSubmit={enviar}>
                  <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={t.escribe} aria-label={t.escribe} maxLength={2000} />
                  <button className="cx-boton" disabled={enviando || !texto.trim()}>{t.enviar}</button>
                </form>
              </div>
            ) : (
              <p className="cx-vacio">{t.elige}</p>
            )}
          </div>
        )}
      </section>
      {wa.length > 0 && <Plantilla enlace={enlace} canal={wa[0].id} t={t} en={en} />}
    </>
  );
}

function Plantilla({ enlace, canal, t, en }: { enlace: string; canal: string; t: Textos; en: boolean }) {
  const [aviso, setAviso] = useState<{ bien: boolean; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const crear = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setOcupado(true);
    const r = await pedir(enlace, t, { accion: "plantilla", canal, idioma: en ? "en_US" : "es_MX", ...f });
    setOcupado(false);
    setAviso(r.ok ? { bien: true, texto: t.creada(String(r.estado)) } : { bien: false, texto: r.msg || t.falla });
  };
  return (
    <section className="cx-caja">
      <h2>{t.plantilla}</h2>
      <p>{t.plantillaTexto}</p>
      {aviso && <p className={`cx-aviso ${aviso.bien ? "bien" : ""}`} role="status">{aviso.texto}</p>}
      <form className="cx-form" onSubmit={crear}>
        <label>{t.nombre}<input name="nombre" required pattern="[a-z0-9_]+" placeholder={en ? "appointment_reminder" : "recordatorio_cita"} /></label>
        <label>
          {t.categoria}
          <select name="categoria" defaultValue="UTILITY">
            <option value="UTILITY">{t.utilidad}</option>
            <option value="MARKETING">{t.marketing}</option>
          </select>
        </label>
        <label className="todo">{t.mensaje}<textarea name="texto" required maxLength={1024} /></label>
        <button className="cx-boton" disabled={ocupado}>{t.crear}</button>
      </form>
    </section>
  );
}
