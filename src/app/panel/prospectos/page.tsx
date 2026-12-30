"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle, Pencil, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { Empty, FormModal, LoadError, PageHead, remove, save, type Field } from "@/components/panel/ui";
import { GIROS, META_DIA, NIVELES, T, ZONAS, calificador, claveSimple, fechaEnvio, hoy, leeCsv, llano, pasaA, telefono, type Candidato, type Prospecto, type Puntos } from "@/lib/prospectos";
import { supabaseBrowser } from "@/lib/supabase";
import { Seguimiento, tocaHoy, type Cambia } from "./seguimiento";
import "./prospectos.css";

const PILARES = ["Automatización y atención", "Web y conversión", "Visualización 3D / 360°", "Inventario y gestión"];
const POR_VEZ = 30;
const TODOS = "Todos los giros";

async function pide(cuerpo: Record<string, unknown>) {
  const { data } = await supabaseBrowser().auth.getSession();
  try {
    const r = await fetch("/api/prospectos", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` }, body: JSON.stringify(cuerpo) });
    return await r.json();
  } catch {
    return { ok: false, error: "No hubo respuesta. Revisa tu internet." };
  }
}

export default function ProspectosPage() {
  const [datos, setDatos] = useState<Prospecto[] | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [sinGiro, setSinGiro] = useState<Set<string>>(new Set());
  const [sinTipo, setSinTipo] = useState<Set<string>>(new Set());
  const [zona, setZona] = useState("");
  const [nivel, setNivel] = useState("");
  const [vista, setVista] = useState<"nuevos" | "seguimiento">("nuevos");
  const [tope, setTope] = useState(POR_VEZ);
  const [edita, setEdita] = useState<Prospecto | null>(null);
  const [aviso, setAviso] = useState("");
  const [recien, setRecien] = useState<Prospecto | null>(null);

  const carga = useCallback(async () => {
    const todo: Prospecto[] = [];
    for (let i = 0; ; i += 1000) {
      const r = await supabaseBrowser().from("prospectos").select("*").order("created_at", { ascending: false }).order("prioridad").order("clave").range(i, i + 999);
      if (r.error) return setError(r.error.message);
      todo.push(...(r.data as Prospecto[]));
      if (r.data.length < 1000) break;
    }
    setError("");
    setDatos(todo);
  }, []);
  useEffect(() => {
    carga();
    // Las alertas del celular abren directo en Seguimiento.
    if (new URLSearchParams(window.location.search).get("vista") === "seguimiento") setVista("seguimiento");
  }, [carga]);

  const pendientes = useMemo(() => (datos || []).filter((r) => r.estado === "Pendiente"), [datos]);
  const puntos = useMemo(() => {
    const f = calificador(datos || []);
    return new Map((datos || []).map((r) => [r.id, f(r)]));
  }, [datos]);
  const pasa = useCallback(
    (r: Prospecto, sin?: "giro" | "tipo") =>
      (sin === "giro" || !sinGiro.has(r.giro)) && (sin === "tipo" || !sinTipo.has(r.tipo)) && (!zona || r.zona === zona) && (!nivel || puntos.get(r.id)?.nivel === nivel) &&
      llano(`${r.negocio} ${r.dolor} ${r.tipo} ${r.servicio} ${r.giro} ${r.notas || ""}`).includes(llano(q.trim())),
    [sinGiro, sinTipo, zona, nivel, puntos, q]
  );
  const lista = useMemo(() => pendientes.filter((r) => pasa(r)).sort((a, b) => puntos.get(b.id)!.n - puntos.get(a.id)!.n), [pendientes, pasa, puntos]);
  useEffect(() => setTope(POR_VEZ), [sinGiro, sinTipo, zona, nivel, q]);

  const enviadosHoy = (datos || []).filter((r) => fechaEnvio(r) === hoy()).length;
  const porAtender = (datos || []).filter(tocaHoy).length;
  const filtrado = Boolean(q || zona || nivel || sinGiro.size || sinTipo.size);
  const limpia = () => {
    setQ(""); setZona(""); setNivel(""); setSinGiro(new Set()); setSinTipo(new Set());
  };

  const cambia: Cambia = async (r, v) => {
    const pon = (x: Partial<Prospecto>) => setDatos((d) => d && d.map((y) => (y.id === r.id ? { ...y, ...x } : y)));
    pon(v);
    const e = await save("prospectos", v, r.id);
    if (e) {
      pon(Object.fromEntries(Object.keys(v).map((k) => [k, r[k as keyof Prospecto]])));
      setAviso(`No se guardó el cambio de ${r.negocio}. Intenta de nuevo.`);
    } else setAviso("");
    return e;
  };

  const enviado = async (r: Prospecto) => {
    if (!(await cambia(r, pasaA(r, "Enviado")))) setRecien(r);
  };

  return (
    <>
      <PageHead
        title="Prospectos"
        sub="Encuentra negocios con WhatsApp publicado, mira su dolor principal y escríbeles tú."
        actions={
          <div className="pr-hoy">
            <span>{enviadosHoy >= META_DIA ? `${enviadosHoy} enviados hoy. Sigue mañana` : `${enviadosHoy} de ${META_DIA} enviados hoy`}</span>
            <i><b style={{ width: `${Math.min(100, (enviadosHoy / META_DIA) * 100)}%` }} /></i>
          </div>
        }
      />
      <div className="pr-modo pr-vistas" role="group" aria-label="Qué ver">
        <button type="button" aria-pressed={vista === "nuevos"} onClick={() => setVista("nuevos")}>Por escribir <b>{pendientes.length}</b></button>
        <button type="button" aria-pressed={vista === "seguimiento"} onClick={() => setVista("seguimiento")}>Seguimiento <b>{(datos?.length || 0) - pendientes.length}</b>{porAtender > 0 && <em>{porAtender} para hoy</em>}</button>
      </div>
      {aviso && <p className="pa-error" role="alert">{aviso}</p>}
      {/* Se oculta en lugar de quitarse para que una búsqueda en marcha no se corte. */}
      <div hidden={vista !== "nuevos"}><Generador yaHay={datos} recarga={carga} alGuardar={(p) => setDatos((d) => [p, ...(d || [])])} alVer={limpia} /></div>

      {error && <LoadError msg={error} onRetry={carga} />}
      {!datos && !error && <p className="pa-muted">Cargando prospectos…</p>}
      {datos && vista === "seguimiento" && <Seguimiento datos={datos} cambia={cambia} edita={setEdita} />}
      {datos && vista === "nuevos" && (
        <div className="pr-cuerpo">
          <Filtros>
            <label className="pa-search">
              <Search size={17} aria-hidden="true" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar negocio o dolor" aria-label="Buscar negocio o dolor" />
            </label>
            <Casillas titulo="Giro" todos={Object.keys(GIROS)} fuera={sinGiro} pon={setSinGiro} filas={pendientes.filter((r) => pasa(r, "giro")).map((r) => r.giro)} usados={pendientes.map((r) => r.giro)} />
            <Casillas titulo="Dolor" todos={Object.values(T)} fuera={sinTipo} pon={setSinTipo} filas={pendientes.filter((r) => pasa(r, "tipo")).map((r) => r.tipo)} usados={pendientes.map((r) => r.tipo)} />
            <div className="pr-sel">
              <label>Zona<select value={zona} onChange={(e) => setZona(e.target.value)}><option value="">Todas</option>{ZONAS.map((z) => <option key={z}>{z}</option>)}</select></label>
              <label>Probabilidad de respuesta<select value={nivel} onChange={(e) => setNivel(e.target.value)}><option value="">Todas</option>{NIVELES.map((n) => <option key={n}>{n}</option>)}</select></label>
            </div>
          </Filtros>
          <div>
            <div className="pr-res">
              <p aria-live="polite"><strong>{lista.length} {lista.length === 1 ? "negocio" : "negocios"}</strong> por escribir, primero los más probables</p>
              {filtrado && <button type="button" className="pa-btn ghost small" onClick={limpia}>Quitar filtros</button>}
            </div>
            {recien && <p className="pr-recien" role="status"><Check size={18} aria-hidden="true" /> <span><strong>{recien.negocio}</strong> pasó a Seguimiento.</span> <button type="button" className="pa-btn ghost small" onClick={async () => { if (!(await cambia(recien, pasaA(recien, "Pendiente")))) setRecien(null); }}>Deshacer</button></p>}
            {lista.length === 0 && <div className="pa-card"><Empty>{pendientes.length ? "Ningún negocio coincide. Marca al menos un giro y un dolor, o quita los filtros." : datos.length ? "Ya les escribiste a todos. Genera más aquí arriba." : "Todavía no hay prospectos. Genera los primeros aquí arriba."}</Empty></div>}
            {lista.slice(0, tope).map((r, i) => {
              const p = puntos.get(r.id)!;
              const nuevo = !i || puntos.get(lista[i - 1].id)!.nivel !== p.nivel;
              return (
                <Fragment key={r.id}>
                  {nuevo && <h2 className="pr-nivel" data-n={p.nivel}>{TITULO[p.nivel]} <small>{lista.filter((x) => puntos.get(x.id)!.nivel === p.nivel).length}</small></h2>}
                  <Ficha r={r} p={p} enviado={() => enviado(r)} edita={() => setEdita(r)} />
                </Fragment>
              );
            })}
            {lista.length > tope && <button type="button" className="pa-btn ghost" onClick={() => setTope(tope + POR_VEZ)}>Ver {Math.min(POR_VEZ, lista.length - tope)} más</button>}
          </div>
        </div>
      )}
      {edita && (
        <FormModal
          title={edita.negocio}
          fields={edita.estado === "Pendiente" ? CAMPOS : SEGUIR}
          initial={edita}
          onClose={() => setEdita(null)}
          onSave={async (v) => (await cambia(edita, v as Partial<Prospecto>)) || undefined}
          onDelete={async () => {
            // Se anota como visto para que el generador no lo vuelva a traer.
            const v = await supabaseBrowser().from("prospectos_vistos").upsert({ clave: edita.clave, motivo: "Lo eliminaste", visto_on: "2999-12-31" });
            const e = v.error?.message || (await remove("prospectos", edita.id));
            if (!e) setDatos((d) => d && d.filter((x) => x.id !== edita.id));
            return e;
          }}
        />
      )}
    </>
  );
}

const TITULO = { Alta: "Principales: probabilidad alta", Media: "Buenos: probabilidad media", Baja: "Al final: probabilidad baja" };

const CAMPOS: Field[] = [
  { name: "negocio", label: "Negocio", required: true },
  { name: "prioridad", label: "Prioridad", type: "select", required: true, options: [{ value: "A", label: "A" }, { value: "B", label: "B" }] },
  { name: "dolor", label: "Dolor principal", required: true, full: true },
  { name: "servicio", label: "Qué ofrecer", required: true, full: true },
  { name: "mensaje", label: "Primer mensaje", type: "textarea", required: true },
  { name: "notas", label: "Notas", type: "textarea", placeholder: "Con quién hablaste, qué te dijo, cuándo volver a escribir…" },
];

const SEGUIR: Field[] = [
  { name: "negocio", label: "Negocio", required: true },
  { name: "contacto", label: "Con quién hablas", placeholder: "Nombre y, si le escribes por correo, su dirección" },
  { name: "siguiente", label: "Siguiente mensaje", type: "textarea", placeholder: "Si lo dejas vacío se usa el de su etapa", hint: "Es el que te llega al celular el día que toca." },
  { name: "notas", label: "Notas", type: "textarea", placeholder: "Qué te dijo, qué falta…" },
];

/* ---------- Generador ---------- */

type Renglon = { negocio: string; ok: boolean; texto: string };

function Generador({ yaHay, recarga, alGuardar, alVer }: { yaHay: Prospecto[] | null; recarga: () => Promise<void>; alGuardar: (p: Prospecto) => void; alVer: () => void }) {
  const [modo, setModo] = useState<"buscar" | "enlaces" | "lista">("buscar");
  const [giro, setGiro] = useState(TODOS);
  const [zona, setZona] = useState<string>("Zapopan");
  const [meta, setMeta] = useState(10);
  const [enlaces, setEnlaces] = useState("");
  const [corre, setCorre] = useState(false);
  const [paso, setPaso] = useState("");
  const [filas, setFilas] = useState<Renglon[]>([]);
  const [cierre, setCierre] = useState("");
  const alto = useRef(false);
  useEffect(() => () => { alto.current = true; }, []);

  const nuevos = filas.filter((f) => f.ok).length;

  const importa = async (archivo?: File) => {
    if (!archivo || !yaHay) return;
    setCorre(true); setFilas([]); setCierre(""); setPaso("Leyendo la lista…");
    const { datos, malos } = leeCsv(await archivo.text());
    const usado = new Set(yaHay.flatMap((r) => [r.clave, r.num]));
    const nuevosDatos = datos.filter((d) => {
      const libre = !usado.has(d.clave as string) && !usado.has(d.num as string);
      usado.add(d.clave as string).add(d.num as string);
      return libre;
    });
    const { error } = nuevosDatos.length ? await supabaseBrowser().from("prospectos").insert(nuevosDatos) : { error: null };
    if (!error) await recarga();
    setCorre(false); setPaso("");
    setCierre(error ? "No se pudo guardar la lista. Intenta de nuevo." : [
      `${nuevosDatos.length} prospectos importados.`,
      datos.length > nuevosDatos.length && `${datos.length - nuevosDatos.length} ya estaban en tu lista.`,
      malos > 0 && `${malos} renglones sin los datos necesarios.`,
    ].filter(Boolean).join(" "));
  };

  const arranca = async (e: React.FormEvent) => {
    e.preventDefault();
    alto.current = false;
    setCorre(true); setFilas([]); setCierre("");
    let hallados = 0, revisados = 0, problema = "";
    const caidas = new Set<string>();

    const revisaTodos = async (l: Candidato[], limite: number) => {
      const cola = [...l];
      const uno = async () => {
        while (cola.length && !alto.current && !problema && hallados < limite) {
          const c = cola.shift()!;
          setPaso(`Revisando ${c.negocio || c.clave}…`);
          const r = await pide({ accion: "revisar", ...c });
          if (r.error) { problema = r.error; return; }
          revisados++;
          if (r.ok) { hallados++; alGuardar(r.lead); }
          setFilas((f) => [{ negocio: r.lead?.negocio || r.negocio || c.negocio || c.clave, ok: r.ok, texto: r.ok ? r.lead.tipo : r.motivo }, ...f]);
        }
      };
      await Promise.all([uno(), uno(), uno(), uno()]);
    };

    if (modo === "enlaces") {
      const l = [...new Set(enlaces.split(/[\s,]+/).filter(Boolean))].slice(0, 20);
      await revisaTodos(l.map((url) => ({ clave: claveSimple(url), negocio: "", url, giro, zona, fuente: "A mano" })), Infinity);
    } else {
      // Con todos los giros se da una pasada a cada uno, en orden al azar para que la lista salga variada.
      const pasos = giro === TODOS
        ? [0, 1].flatMap((v) => Object.keys(GIROS).sort(() => Math.random() - 0.5).map((g) => [g, v] as const))
        : Array.from({ length: 10 }, (_, v) => [giro, v] as const);
      for (const [g, vuelta] of pasos) {
        if (hallados >= meta || alto.current || problema) break;
        setPaso(giro === TODOS ? `Buscando en ${g}…` : vuelta ? "Buscando más negocios…" : "Buscando negocios en los directorios…");
        const r = await pide({ accion: "buscar", giro: g, zona, vuelta });
        if (!r.ok) { problema = r.error || "La búsqueda no respondió."; break; }
        r.fallas.forEach((x: string) => caidas.add(x));
        // Con todos los giros, ninguno se lleva más de la quinta parte.
        await revisaTodos(r.candidatos, giro === TODOS ? Math.min(meta, hallados + Math.ceil(meta / 5)) : meta);
      }
    }
    setCorre(false); setPaso("");
    setCierre([
      problema,
      `${hallados === 1 ? "1 lead nuevo guardado" : `${hallados} leads nuevos guardados`} de ${revisados} ${revisados === 1 ? "negocio revisado" : "negocios revisados"}.`,
      alto.current && "Lo detuviste.",
      !problema && !alto.current && modo === "buscar" && hallados < meta && "No encontré más en los directorios. Prueba otra zona u otro giro.",
      caidas.size > 0 && `No respondió a tiempo: ${[...caidas].join(", ")}.`,
    ].filter(Boolean).join(" "));
  };

  return (
    <section className="pa-card pr-gen" aria-labelledby="pr-gen-t">
      <header>
        <h2 id="pr-gen-t">Generar leads</h2>
        <div className="pr-modo" role="group" aria-label="Forma de buscar">
          <button type="button" aria-pressed={modo === "buscar"} disabled={corre} onClick={() => setModo("buscar")}>Por giro</button>
          <button type="button" aria-pressed={modo === "enlaces"} disabled={corre} onClick={() => { setModo("enlaces"); if (giro === TODOS) setGiro("Tiendas"); }}>Con su enlace</button>
          <button type="button" aria-pressed={modo === "lista"} disabled={corre} onClick={() => setModo("lista")}>Importar lista</button>
        </div>
      </header>
      {modo === "lista" ? (
        <label className="pr-archivo">Archivo CSV de prospectos<input type="file" accept=".csv,text/csv" disabled={corre || !yaHay} onChange={(e) => { importa(e.target.files?.[0]); e.target.value = ""; }} /></label>
      ) : (
      <form onSubmit={arranca}>
        <label>Giro<select value={giro} disabled={corre} onChange={(e) => setGiro(e.target.value)}>{modo === "buscar" && <option>{TODOS}</option>}{Object.keys(GIROS).sort((a, b) => a.localeCompare(b)).map((g) => <option key={g}>{g}</option>)}</select></label>
        <label>Zona<select value={zona} disabled={corre} onChange={(e) => setZona(e.target.value)}>{ZONAS.map((z) => <option key={z}>{z}</option>)}</select></label>
        {modo === "buscar" ? (
          <label>Cuántos<select value={meta} disabled={corre} onChange={(e) => setMeta(Number(e.target.value))}>{[5, 10, 20].map((n) => <option key={n} value={n}>{n} leads</option>)}</select></label>
        ) : (
          <label className="pr-ancho">Sitios web, uno por renglón<textarea required value={enlaces} disabled={corre} onChange={(e) => setEnlaces(e.target.value)} placeholder="negocio.com.mx" /></label>
        )}
        {corre ? <button type="button" className="pa-btn ghost" onClick={() => { alto.current = true; setPaso("Deteniendo…"); }}>Detener</button> : <button className="pa-btn"><Sparkles size={17} aria-hidden="true" /> {modo === "buscar" ? "Generar leads" : "Revisar sitios"}</button>}
      </form>
      )}
      {(corre || cierre) && (
        <div className="pr-avance">
          <p role="status">{corre ? <><i className="pr-gira" aria-hidden="true" /> {paso} <strong>{nuevos} {nuevos === 1 ? "nuevo" : "nuevos"}</strong></> : cierre}</p>
          {!corre && nuevos > 0 && <button type="button" className="pa-btn ghost small" onClick={alVer}>Ver pendientes</button>}
          {filas.length > 0 && <ul>{filas.map((f, i) => <li key={filas.length - i} className={f.ok ? "ok" : ""}><strong>{f.negocio}</strong><span>{f.ok ? `Guardado: ${f.texto}` : f.texto}</span></li>)}</ul>}
        </div>
      )}
    </section>
  );
}

/* ---------- Filtros ---------- */

function Filtros({ children }: { children: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <aside className={`pa-card pr-lado ${abierto ? "abierto" : ""}`}>
      <button type="button" className="pr-abre" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}><SlidersHorizontal size={18} aria-hidden="true" /> Filtros <span>{abierto ? "Cerrar" : "Abrir"}</span></button>
      <div>{children}</div>
    </aside>
  );
}

function Casillas({ titulo, todos, fuera, pon, filas, usados }: { titulo: string; todos: string[]; fuera: Set<string>; pon: (s: Set<string>) => void; filas: string[]; usados: string[] }) {
  const cuenta = (l: string[], v: string) => l.reduce((n, x) => n + Number(x === v), 0);
  const ops = todos.filter((v) => usados.includes(v)).sort((a, b) => cuenta(usados, b) - cuenta(usados, a));
  return (
    <fieldset className="pr-casillas">
      <legend>{titulo}</legend>
      <div className="pr-todo">
        <button type="button" onClick={() => pon(new Set())} aria-label={`${titulo}: marcar todos`}>Todos</button>
        <button type="button" onClick={() => pon(new Set(ops))} aria-label={`${titulo}: desmarcar todos`}>Ninguno</button>
      </div>
      {ops.map((v) => (
        <div key={v} className="pr-op">
          <label>
            <input type="checkbox" checked={!fuera.has(v)} onChange={() => { const s = new Set(fuera); if (!s.delete(v)) s.add(v); pon(s); }} />
            <span>{v}</span> <small>{cuenta(filas, v)}</small>
          </label>
          <button type="button" onClick={() => pon(new Set(ops.filter((x) => x !== v)))} aria-label={`Ver solo ${v}`}>Solo</button>
        </div>
      ))}
    </fieldset>
  );
}

/* ---------- Un prospecto ---------- */

function Ficha({ r, p, enviado, edita }: { r: Prospecto; p: Puntos; enviado: () => void; edita: () => void }) {
  const [copiado, setCopiado] = useState("");
  const copia = async () => {
    try {
      await navigator.clipboard.writeText(r.mensaje);
      setCopiado("Copiado");
    } catch {
      setCopiado("Selecciona el texto");
    }
    setTimeout(() => setCopiado(""), 2500);
  };
  return (
    <article className="pa-card pr-ficha">
      <div>
        <h2>{r.negocio}</h2>
        <p className="pr-meta">{r.giro}, {r.zona}</p>
        <p className="pr-tel">{telefono(r.num)}<small>{r.contacto}</small></p>
        <div className="pr-dolor"><mark>{r.tipo}</mark><strong>{r.dolor}</strong><span>Ofrecer: {r.servicio}</span></div>
        <div className="pr-prob" data-n={p.nivel}><strong>Probabilidad {p.nivel.toLowerCase()}</strong><ul>{p.porque.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
      <div>
        <p className="pr-msg">{r.mensaje}</p>
        <div className="pr-botones">
          <a className="pa-btn small pr-wa" href={`https://wa.me/${r.num}?text=${encodeURIComponent(r.mensaje)}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> Abrir en WhatsApp</a>
          <button type="button" className="pa-btn small" onClick={enviado}><Check size={15} aria-hidden="true" /> Ya lo envié</button>
          <button type="button" className="pa-btn ghost small" onClick={copia}><Copy size={15} aria-hidden="true" /> {copiado || "Copiar"}</button>
          {r.sitio && <a className="pa-btn ghost small" href={r.sitio} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} aria-hidden="true" /> Su sitio</a>}
          <button type="button" className="pa-btn ghost small" onClick={edita}><Pencil size={15} aria-hidden="true" /> Editar</button>
        </div>
        {r.notas && <p className="pr-notas">{r.notas}</p>}
      </div>
      <details>
        <summary>Diagnóstico{r.alcance ? ` (${r.alcance})` : ""}</summary>
        <table><tbody>{r.diagnostico.map((d, i) => <tr key={PILARES[i]}><td>{PILARES[i]}</td><td>{d[0]}</td><td>{d[1]}</td></tr>)}</tbody></table>
        <p className="pr-meta">Fuente: {r.fuente}</p>
      </details>
    </article>
  );
}
