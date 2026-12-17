"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FaFacebook, FaWhatsapp } from "react-icons/fa";
import { APP_ID, VERSION } from "@/lib/conector/config";
import { textos, type Textos } from "@/lib/conector/textos";
import { Bandeja } from "./Bandeja";
import { ICONOS, pedir, type CanalVista, type Datos } from "./comun";

type FB = {
  init: (o: Record<string, unknown>) => void;
  login: (cb: (r: { authResponse?: { code?: string } | null }) => void, o: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    FB?: FB;
    fbAsyncInit?: () => void;
  }
}

export function Conectar({ enlace, datos, resultado, en, configWhatsapp, hayPaginas }: { enlace: string; datos: Datos; resultado?: string; en: boolean; configWhatsapp: string; hayPaginas: boolean }) {
  const t = textos[en ? "en" : "es"];
  const router = useRouter();
  const [aviso, setAviso] = useState<{ bien: boolean; texto: string } | null>(resultado && t.resultados[resultado] ? { bien: resultado === "listo", texto: t.resultados[resultado] } : null);
  const [ocupado, setOcupado] = useState("");

  const quitar = async (c: CanalVista) => {
    if (!confirm(t.seguroQuitar(c.nombre))) return;
    setOcupado(c.id);
    const r = await pedir(enlace, t, { accion: "quitar", canal: c.id });
    setOcupado("");
    setAviso(r.ok ? null : { bien: false, texto: r.msg || t.falla });
    router.refresh();
  };

  return (
    <>
      <header className="cx-cabeza">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/primetech-logo.svg" width={158} height={48} alt="PrimeTech Solutions" />
        <h1>{t.titulo(datos.nombre)}</h1>
        <p>{t.sub}</p>
      </header>

      {aviso && <p className={`cx-aviso ${aviso.bien ? "bien" : ""}`} role="status">{aviso.texto}</p>}

      <div className="cx-opciones">
        {hayPaginas && (
          <section className="cx-caja">
            <h2><FaFacebook color="#0866ff" aria-hidden="true" /> {t.paginas}</h2>
            <p>{t.paginasTexto}</p>
            <form action="/api/conector/iniciar" method="post" onSubmit={() => setOcupado("paginas")}>
              <input type="hidden" name="enlace" value={enlace} />
              <input type="hidden" name="idioma" value={en ? "en" : "es"} />
              <button className="cx-boton" aria-busy={ocupado === "paginas"}>{ocupado === "paginas" ? t.abriendo : t.paginasBoton}</button>
            </form>
          </section>
        )}
        {configWhatsapp && (
          <section className="cx-caja">
            <h2><FaWhatsapp color="#12a150" aria-hidden="true" /> {t.wa}</h2>
            <p>{t.waTexto}</p>
            <p className="cx-nota">{t.waAviso}</p>
            <BotonWhatsapp
              enlace={enlace}
              t={t}
              config={configWhatsapp}
              alTerminar={(a) => {
                setAviso(a);
                router.refresh();
              }}
            />
          </section>
        )}
      </div>

      <section className="cx-caja">
        <h2>{t.conectadas}</h2>
        {!datos.canales.length ? (
          <p>{t.ninguna}</p>
        ) : (
          <ul className="cx-canales">
            {datos.canales.map((c) => {
              const Icono = ICONOS[c.tipo];
              return (
                <li key={c.id}>
                  <Icono size={22} aria-hidden="true" />
                  <div>
                    <strong>{c.nombre}</strong>
                    <small className={c.estado}>{t.estados[c.estado] || c.estado}{c.detalle && !en ? `. ${c.detalle}` : ""}</small>
                  </div>
                  <button type="button" className="cx-boton claro" disabled={ocupado === c.id} onClick={() => quitar(c)}>{t.quitar}</button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {datos.bandeja && datos.canales.length > 0 && <Bandeja enlace={enlace} canales={datos.canales} t={t} en={en} />}

      <footer className="cx-pie">
        <Link href="/privacidad">{t.privacidad}</Link>
        <Link href="/eliminacion-de-datos">{t.borrar}</Link>
      </footer>
    </>
  );
}

/** Registro de WhatsApp de Meta, con coexistencia: el cliente sigue usando su celular. */
function BotonWhatsapp({ enlace, t, config, alTerminar }: { enlace: string; t: Textos; config: string; alTerminar: (a: { bien: boolean; texto: string }) => void }) {
  const [listo, setListo] = useState(false);
  const [paso, setPaso] = useState<"" | "abriendo" | "guardando">("");
  const sesion = useRef<{ cuenta?: string; numero?: string; coexistencia: boolean } | null>(null);
  const esperando = useRef<(() => void) | null>(null);

  useEffect(() => {
    const oir = (e: MessageEvent) => {
      let host = "";
      try {
        host = new URL(e.origin).hostname;
      } catch {}
      if (host !== "facebook.com" && !host.endsWith(".facebook.com")) return;
      try {
        const m = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        if (m?.type !== "WA_EMBEDDED_SIGNUP" || !String(m.event).startsWith("FINISH")) return;
        sesion.current = {
          cuenta: m.data?.waba_id || m.data?.messaging_account_ids?.[0],
          numero: m.data?.phone_number_id,
          coexistencia: Boolean(m.data?.is_on_biz_app) || m.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING",
        };
        esperando.current?.();
      } catch {} // otros mensajes de Facebook no traen JSON
    };
    addEventListener("message", oir);
    const iniciar = () => {
      window.FB?.init({ appId: APP_ID, autoLogAppEvents: false, xfbml: false, version: VERSION });
      setListo(true);
    };
    if (window.FB) iniciar();
    else {
      window.fbAsyncInit = iniciar;
      if (!document.getElementById("fb-sdk")) {
        const s = document.createElement("script");
        s.id = "fb-sdk";
        s.src = "https://connect.facebook.net/es_LA/sdk.js";
        s.async = true;
        s.crossOrigin = "anonymous";
        document.body.appendChild(s);
      }
    }
    return () => removeEventListener("message", oir);
  }, []);

  const guardar = async (codigo: string) => {
    setPaso("guardando");
    // El código y los datos de la cuenta llegan por separado y sin orden fijo.
    if (!sesion.current) await Promise.race([new Promise<void>((ok) => (esperando.current = ok)), new Promise((ok) => setTimeout(ok, 8000))]);
    const r = await pedir(enlace, t, { accion: "whatsapp", codigo, ...(sesion.current as object | null) });
    setPaso("");
    alTerminar(r.ok ? { bien: true, texto: t.resultados.listo } : { bien: false, texto: r.msg || t.resultados.error });
  };

  const abrir = () => {
    sesion.current = null;
    setPaso("abriendo");
    window.FB?.login(
      (r) => {
        const codigo = r.authResponse?.code;
        if (codigo) void guardar(codigo);
        else {
          setPaso("");
          alTerminar({ bien: false, texto: t.resultados.cancelado });
        }
      },
      { config_id: config, response_type: "code", override_default_response_type: true, extras: { version: "v5", setup: {} } }
    );
  };

  return (
    <button type="button" className="cx-boton verde" disabled={!listo || Boolean(paso)} onClick={abrir}>
      {paso === "guardando" ? t.guardando : paso ? t.abriendo : t.waBoton}
    </button>
  );
}
