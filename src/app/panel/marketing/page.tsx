"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, CircleCheck, CircleX, FlaskConical, Plus, RefreshCw, Trophy } from "lucide-react";
import { Columns } from "@/components/panel/Columns";
import { Badge, Empty, FormModal, LoadError, Modal, PageHead, Stat, friendlyError, remove, rowProps, save, type Field } from "@/components/panel/ui";
import { supabaseBrowser } from "@/lib/supabase";
import { addDays, fdate, today } from "@/lib/tickets";
import {
  PILLARS, PLATFORMS, WINNER, ago, buildRows, compactNum, median, monthName, num, shiftMonth, stale,
  type Followers, type Month, type Reading, type Row, type Scope, type Video,
} from "@/lib/marketing";

type Note = { id: string; kind: "funciona" | "no_funciona" | "probar"; title: string; evidence: string | null; position: number };
type Plan = { id: string; day: string; title: string; kind: string; pillar: string | null; hook: string | null; status: string; video_id: string | null; notes: string | null };
type Strategy = {
  metas?: { id: string; label: string; target: number; unit: string; detail: string }[];
  pilares?: { id: string; orden: number; label: string; dura: string; para: string }[];
  semana?: { dia: number; servicio: string; gancho: string }[];
  receta?: { t: string; s: string; d: string }[];
  horario?: { h: string; t: string }[];
  reglas?: string[];
};
type Data = { videos: Video[]; latest: Reading[]; months: Month[]; followers: Followers[]; notes: Note[]; strategy: Strategy; plan: Plan[] };

const TABS = [["resumen", "Resumen"], ["videos", "Videos"], ["estrategia", "Estrategia"], ["plan", "Plan de la semana"]] as const;
const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const STATUS: Record<string, { label: string; color: string }> = {
  idea: { label: "Por hacer", color: "#7b869e" },
  en_proceso: { label: "En proceso", color: "#d99a00" },
  publicado: { label: "Listo", color: "#12a150" },
  descartado: { label: "Descartado", color: "#64748b" },
};
const NOTES = {
  funciona: { title: "Lo que funciona", Icon: CircleCheck },
  no_funciona: { title: "Lo que no funciona", Icon: CircleX },
  probar: { title: "Lo que estamos probando", Icon: FlaskConical },
} as const;

const planFields: Field[] = [
  { name: "title", label: "Qué se va a hacer", required: true, full: true },
  { name: "day", label: "Día", type: "date", required: true },
  { name: "kind", label: "Tipo", type: "select", required: true, options: [{ value: "video", label: "Video" }, { value: "foto", label: "Foto en Facebook" }, { value: "tarea", label: "Tarea" }] },
  { name: "pillar", label: "Tema", type: "select", options: Object.entries(PILLARS).map(([value, label]) => ({ value, label })) },
  { name: "status", label: "Avance", type: "select", required: true, options: Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label })) },
  { name: "hook", label: "Gancho (la primera frase)", full: true },
  { name: "notes", label: "Notas", type: "textarea" },
];

/** Pide al sitio que lea YouTube en este momento. Devuelve un aviso si no se pudo. */
async function readYoutube(): Promise<string> {
  try {
    const { data } = await supabaseBrowser().auth.getSession();
    const r = await fetch("/api/marketing/youtube", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token || ""}` } });
    if (r.ok) return "";
    return (await r.json().catch(() => null))?.error || "No se pudo leer YouTube. Inténtalo de nuevo.";
  } catch {
    return "Sin conexión. Inténtalo de nuevo.";
  }
}

/** Carga todo y se actualiza solo: en cuanto la base cambia, al volver a la pestaña y cada 2 minutos. */
function useMarketing() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const turn = useRef(0);

  const load = useCallback(async () => {
    const mine = ++turn.current;
    const sb = supabaseBrowser();
    try {
      const r = await Promise.all([
        sb.from("mk_videos").select("*").order("published_on", { ascending: false }).limit(1000),
        sb.from("mk_latest").select("*").order("read_on", { ascending: false }).limit(1000),
        sb.from("mk_months").select("*").order("month"),
        sb.from("mk_followers").select("*").order("read_on", { ascending: false }).limit(400),
        sb.from("mk_notes").select("*").order("position"),
        sb.from("mk_strategy").select("key,value"),
        sb.from("mk_plan").select("*").gte("day", addDays(today(), -14)).order("day").order("id"),
      ]);
      if (mine !== turn.current) return;
      const bad = r.find((x) => x.error);
      if (bad) return setError(bad.error!.message);
      const [videos, latest, months, followers, notes, strategy, plan] = r.map((x) => x.data || []) as [Video[], Reading[], Month[], Followers[], Note[], { key: string; value: unknown }[], Plan[]];
      setError("");
      setData({ videos, latest, months, followers, notes, plan, strategy: Object.fromEntries(strategy.map((s) => [s.key, s.value])) as Strategy });
    } catch (e) {
      if (mine === turn.current) setError(e instanceof Error ? e.message : "Sin conexión");
    }
  }, []);

  useEffect(() => {
    load();
    readYoutube(); // lo que cambie llega por el canal de abajo
    const youtube = setInterval(() => document.visibilityState === "visible" && readYoutube(), 300000);
    const sb = supabaseBrowser();
    let wait: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      clearTimeout(wait);
      wait = setTimeout(load, 600); // una carga trae muchos cambios juntos: se lee una sola vez
    };
    const channel = sb.channel("marketing");
    ["mk_videos", "mk_readings", "mk_months", "mk_followers", "mk_notes", "mk_strategy", "mk_plan"].forEach((table) =>
      channel.on("postgres_changes", { event: "*", schema: "public", table }, soon)
    );
    channel.subscribe((s) => setLive(s === "SUBSCRIBED"));
    const back = () => document.visibilityState === "visible" && soon();
    document.addEventListener("visibilitychange", back);
    const every = setInterval(() => document.visibilityState === "visible" && load(), 120000);
    return () => {
      clearTimeout(wait);
      clearInterval(every);
      clearInterval(youtube);
      document.removeEventListener("visibilitychange", back);
      sb.removeChannel(channel);
    };
  }, [load]);

  return { data, error, live, load };
}

function Delta({ now, before, label }: { now: number | null; before: number | null; label: string }) {
  if (now == null || before == null) return <>Sin dato para comparar</>;
  const d = now - before;
  return <>{`${d >= 0 ? "+" : "−"}${num(Math.abs(d))} contra ${label}`}</>;
}

export default function MarketingPage() {
  const { data, error, live, load } = useMarketing();
  const [ym, setYm] = useState(today().slice(0, 7));
  const [scope, setScope] = useState<Scope>("todas");
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("resumen");
  const [open, setOpen] = useState<string | null>(null);
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [flash, setFlash] = useState("");
  const [reading, setReading] = useState(false);

  const { rows, median: med } = useMemo(() => buildRows(data?.videos || [], data?.latest || [], scope), [data, scope]);

  if (error && !data)
    return (
      <>
        <PageHead title="Marketing" />
        <LoadError msg={error} onRetry={load} />
      </>
    );
  if (!data) return <Empty>Cargando marketing…</Empty>;

  const shown = PLATFORMS.filter((p) => scope === "todas" || p.id === scope);
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(ym, i - 5));
  const cell = (m: string, p: string) => data.months.find((x) => x.month.startsWith(m) && x.platform === p);
  const addUp = (m: string, pick: (x: Month) => number | null) => {
    const l = shown.map((p) => cell(m, p.id)).map((x) => (x ? pick(x) : null)).filter((v): v is number => v != null);
    return l.length ? l.reduce((a, b) => a + b, 0) : null;
  };
  const videosIn = (m: string) => rows.filter((v) => v.published_on.startsWith(m));
  const prev = shiftMonth(ym, -1);
  const prevName = monthName(prev).split(" ")[0].toLowerCase();
  const views = addUp(ym, (x) => x.views);
  const fans = addUp(ym, (x) => x.new_followers);
  const approx = shown.some((p) => cell(ym, p.id)?.approx);
  const cut = shown.map((p) => cell(ym, p.id)?.read_on).filter((d): d is string => Boolean(d)).sort()[0];
  const totals = shown.map((p) => ({ ...p, total: data.followers.find((f) => f.platform === p.id)?.total ?? null }));
  const fansTotal = totals.reduce((a, t) => a + (t.total || 0), 0);
  const lastRead = PLATFORMS.map((p) => ({ ...p, at: data.latest.filter((r) => r.platform === p.id).map((r) => r.updated_at).sort().pop() }));
  const late = lastRead.filter((p) => p.at && stale(p.at));
  const thisMonth = today().slice(0, 7);
  const note = (m: string) => (m === thisMonth ? "en curso" : undefined);

  const monthRows = videosIn(ym).filter((v) => v.total > 0);
  const top = monthRows.slice(0, 5);
  const topMax = Math.max(1, ...top.map((v) => v.total));
  const winners = monthRows.filter((v) => v.winner);

  const pillars = Object.entries(PILLARS)
    .map(([id, label]) => {
      const l = rows.filter((v) => v.pillar === id && v.complete).map((v) => v.total);
      return { id, label, n: l.length, med: median(l) };
    })
    .filter((p) => p.n)
    .sort((a, b) => b.med - a.med);
  const pMax = Math.max(1, ...pillars.map((p) => p.med));

  const current = rows.find((v) => v.id === open) || null;
  const scopeName = scope === "todas" ? "las 3 plataformas" : PLATFORMS.find((p) => p.id === scope)!.label;

  const setStatus = async (p: Plan, status: string) => {
    const e = await save("mk_plan", { status, updated_at: new Date().toISOString() }, p.id);
    if (e) setFlash(friendlyError(e));
    load();
  };

  return (
    <>
      <PageHead
        title="Marketing"
        sub="Cómo van tus videos, qué funciona y qué sigue."
        actions={
          <button className="pa-btn" onClick={() => setEdit({ day: today(), kind: "video", status: "idea" })}>
            <Plus size={16} /> Agregar al plan
          </button>
        }
      />
      <div className={`mk-live ${live ? "on" : ""}`}>
        <i /> {live ? "En vivo" : "Conectando…"}
        {lastRead.map((p) => (
          <span key={p.id} title={p.at ? `Última lectura: ${fdate(p.at, true)}` : undefined}>
            · {p.label} {p.at ? ago(p.at) : "sin lecturas"}
          </span>
        ))}
        <button
          type="button"
          className="pa-link"
          disabled={reading}
          onClick={async () => {
            setReading(true);
            setFlash(await readYoutube());
            await load();
            setReading(false);
          }}
        >
          <RefreshCw size={13} /> {reading ? "Leyendo…" : "Leer YouTube ahora"}
        </button>
        {late.length > 0 && <strong>Faltan números nuevos de {late.map((p) => p.label).join(" y ")}. Se leen con tu computadora prendida y la app abierta.</strong>}
      </div>
      {error && <LoadError msg={error} onRetry={load} />}
      {flash && <p className="pa-flash" onClick={() => setFlash("")}>{flash}</p>}

      <div className="pa-tabs" role="tablist" aria-label="Secciones de marketing">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "active" : ""} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </div>

      {(tab === "resumen" || tab === "videos") && (
        <div className="pa-month mk-filters">
          <span className="mk-monthnav">
            <button className="pa-icon" onClick={() => setYm(shiftMonth(ym, -1))} aria-label="Mes anterior">
              <ChevronLeft size={18} />
            </button>
            <strong>{monthName(ym)}</strong>
            <button className="pa-icon" onClick={() => setYm(shiftMonth(ym, 1))} disabled={ym >= thisMonth} aria-label="Mes siguiente">
              <ChevronRight size={18} />
            </button>
          </span>
          <div className="pj2-toggle" role="group" aria-label="Plataforma">
            {[{ id: "todas" as Scope, label: "Todas" }, ...PLATFORMS].map((p) => (
              <button key={p.id} className={scope === p.id ? "active" : ""} aria-pressed={scope === p.id} onClick={() => setScope(p.id)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "resumen" && (
        <>
          <div className="pa-stats">
            <Stat
              label="Vistas hasta ahora"
              value={num(videosIn(ym).reduce((a, v) => a + v.total, 0))}
              hint={`De los ${videosIn(ym).length} videos de ${monthName(ym).split(" ")[0].toLowerCase()}`}
            />
            <Stat label="Vistas del mes en el canal" value={views == null ? "Sin dato" : `${approx ? "≈ " : ""}${compactNum(views)}`} hint={<Delta now={views} before={addUp(prev, (x) => x.views)} label={prevName} />} />
            <Stat label={scope === "youtube" ? "Suscriptores nuevos" : "Seguidores nuevos"} value={fans == null ? "Sin dato" : `${fans >= 0 ? "+" : "−"}${num(Math.abs(fans))}`} hint={<Delta now={fans} before={addUp(prev, (x) => x.new_followers)} label={prevName} />} />
            <Stat label={scope === "youtube" ? "Suscriptores en total" : "Seguidores en total"} value={num(fansTotal)} hint={totals.map((t) => `${t.label} ${t.total == null ? "sin dato" : num(t.total)}`).join(" · ")} />
          </div>

          {cut && <p className="mk-lead">Las vistas del canal incluyen también videos de otros meses. Cada red las cierra al día siguiente; último corte: {fdate(cut)}.</p>}

          <div className="mk-grid">
            <Columns
              title="Vistas por mes"
              series={shown}
              format={compactNum}
              active={ym}
              onPick={setYm}
              data={months.map((m) => ({ key: m, label: monthName(m, true), note: note(m), values: Object.fromEntries(shown.map((p) => [p.id, cell(m, p.id)?.views ?? null])) }))}
              caption={months.some((m) => shown.some((p) => cell(m, p.id)?.approx)) ? "TikTok solo muestra cifras redondeadas (por ejemplo, 4.8 mil)." : undefined}
            />
            <Columns
              title={scope === "youtube" ? "Suscriptores nuevos por mes" : "Seguidores nuevos por mes"}
              series={shown}
              format={num}
              active={ym}
              onPick={setYm}
              data={months.map((m) => ({ key: m, label: monthName(m, true), note: note(m), values: Object.fromEntries(shown.map((p) => [p.id, cell(m, p.id)?.new_followers ?? null])) }))}
            />
            <Columns
              title="Videos publicados por mes"
              series={[{ id: "n", label: "Videos", color: "#6d4fe0" }]}
              format={num}
              active={ym}
              onPick={setYm}
              data={months.map((m) => ({ key: m, label: monthName(m, true), note: note(m), values: { n: rows.filter((v) => v.published_on.startsWith(m)).length } }))}
            />
          </div>

          <section className="pa-card">
            <header>
              <h2>Los mejores videos de {monthName(ym).toLowerCase()}</h2>
              <button type="button" className="pa-link" onClick={() => setTab("videos")}>
                Ver todos
              </button>
            </header>
            {!top.length ? (
              <Empty>Aún no hay vistas registradas de los videos de este mes.</Empty>
            ) : (
              <>
                <p className="mk-lead">
                  {winners.length
                    ? `${winners.length === 1 ? "1 video pasó" : `${winners.length} videos pasaron`} de ${WINNER} veces lo normal. Un video típico lleva ${num(med)} vistas en ${scopeName}.`
                    : `Ninguno pasó de ${WINNER} veces lo normal. Un video típico lleva ${num(med)} vistas en ${scopeName}.`}
                </p>
                <ol className="mk-top">
                  {top.map((v, i) => (
                    <li key={v.id}>
                      <span className="mk-rank">{i + 1}</span>
                      <div>
                        <button type="button" className="mk-title" onClick={() => setOpen(v.id)}>
                          {v.title}
                        </button>
                        <small>
                          {PILLARS[v.pillar] || v.pillar} · {fdate(v.published_on)}
                          {v.winner && (
                            <span className="mk-win">
                              <Trophy size={12} /> Ganador
                            </span>
                          )}
                        </small>
                        <span className="mk-bar" aria-hidden>
                          <span style={{ width: `${(v.total / topMax) * 100}%` }}>
                            {shown.map((p) => (v.by[p.id]?.views ? <i key={p.id} title={`${p.label}: ${num(v.by[p.id]!.views)}`} style={{ flexGrow: v.by[p.id]!.views, background: p.color }} /> : null))}
                          </span>
                        </span>
                        <p className="mk-split">{shown.map((p) => `${p.label} ${v.by[p.id] ? num(v.by[p.id]!.views) : "sin dato"}`).join(" · ")}</p>
                        {v.why && <p className="mk-why">{v.why}</p>}
                        {v.next_step && (
                          <p className="mk-next">
                            <b>Qué sigue:</b> {v.next_step}
                          </p>
                        )}
                      </div>
                      <span className="mk-total">
                        <strong>{num(v.total)}</strong>
                        {v.ratio != null && <small>{v.ratio.toLocaleString("es-MX", { maximumFractionDigits: 1 })}× lo normal</small>}
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>

          <div className="mk-notes">
            {(Object.keys(NOTES) as (keyof typeof NOTES)[]).map((k) => {
              const { title, Icon } = NOTES[k];
              const l = data.notes.filter((n) => n.kind === k);
              return (
                <section key={k} className={`pa-card mk-note ${k}`}>
                  <h2>
                    <Icon size={18} /> {title}
                  </h2>
                  {l.length ? (
                    <ul>
                      {l.map((n) => (
                        <li key={n.id}>
                          <strong>{n.title}</strong>
                          {n.evidence && <p>{n.evidence}</p>}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty>Sin apuntes.</Empty>
                  )}
                </section>
              );
            })}
          </div>

          <section className="pa-card">
            <h2>Qué tema rinde más</h2>
            <p className="mk-lead">Vistas del video típico (mediana) de cada tema en {scopeName}, de todos los meses. Un tema con pocos videos todavía no demuestra nada.</p>
            <ul className="mk-pillars">
              {pillars.map((p) => (
                <li key={p.id}>
                  <span>
                    {p.label} <small>{p.n === 1 ? "1 video" : `${p.n} videos`}{p.n < 3 ? ", faltan más" : ""}</small>
                  </span>
                  <span className="mk-track">
                    <i style={{ width: `${(p.med / pMax) * 100}%` }} />
                  </span>
                  <strong>{num(p.med)}</strong>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {tab === "videos" && (
        <section className="pa-card flush mk-scroll">
          {!videosIn(ym).length ? (
            <Empty>No hay videos de {monthName(ym).toLowerCase()}.</Empty>
          ) : (
            <table className="pa-table mk-videos">
              <thead>
                <tr>
                  <th>Video</th>
                  <th>Fecha</th>
                  {shown.map((p) => (
                    <th key={p.id} className="n">{p.label}</th>
                  ))}
                  {scope === "todas" && <th className="n">Total</th>}
                  <th className="n">Contra lo normal</th>
                </tr>
              </thead>
              <tbody>
                {videosIn(ym).map((v) => (
                  <tr key={v.id} {...rowProps(() => setOpen(v.id))}>
                    <td className="main">
                      <strong>{v.title}</strong>
                      <small>{PILLARS[v.pillar] || v.pillar}</small>
                    </td>
                    <td className="pa-muted when">{fdate(v.published_on)}</td>
                    {shown.map((p) => (
                      <td key={p.id} data-l={p.label} className="n">{v.by[p.id] ? num(v.by[p.id]!.views) : <span className="pa-muted">sin dato</span>}</td>
                    ))}
                    {scope === "todas" && (
                      <td className="n" data-l="Total">
                        <strong>{num(v.total)}</strong>
                      </td>
                    )}
                    <td className="n">
                      {v.ratio == null ? "—" : `${v.ratio.toLocaleString("es-MX", { maximumFractionDigits: 1 })}×`}
                      {v.winner && (
                        <span className="mk-win">
                          <Trophy size={12} /> Ganador
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {tab === "estrategia" && <StrategyTab s={data.strategy} rows={buildRows(data.videos, data.latest, "todas")} ym={thisMonth} />}
      {tab === "plan" && <PlanTab plan={data.plan} onEdit={(p) => setEdit(p)} onStatus={setStatus} />}

      {current && <VideoModal v={current} onClose={() => setOpen(null)} />}
      {edit && (
        <FormModal
          title={edit.id ? "Editar plan" : "Agregar al plan"}
          fields={planFields}
          initial={edit}
          onClose={() => setEdit(null)}
          onSave={async (v) => {
            const e = await save("mk_plan", v, edit.id as string | undefined);
            load();
            return e;
          }}
          onDelete={edit.id ? async () => { const e = await remove("mk_plan", edit.id as string); load(); return e; } : undefined}
        />
      )}
    </>
  );
}

function StrategyTab({ s, rows, ym }: { s: Strategy; rows: { rows: Row[]; median: number }; ym: string }) {
  const month = rows.rows.filter((v) => v.published_on.startsWith(ym));
  const days = new Set(month.map((v) => v.published_on)).size;
  // Avance real de cada meta, calculado con los videos medidos.
  const progress: Record<string, number> = {
    promedio: median(month.filter((v) => v.complete).map((v) => v.total)),
    viral: month.filter((v) => v.total > 100000).length,
    diarios: days ? month.length / days : 0,
  };
  const weekday = new Date(today() + "T12:00:00").getDay();
  return (
    <>
      <div className="mk-goals">
        {(s.metas || []).map((m) => {
          const now = progress[m.id] ?? 0;
          const pct = Math.min(100, (now / m.target) * 100);
          return (
            <section key={m.id} className="pa-card">
              <h2>{m.label}</h2>
              <p className="mk-goal">
                <strong>{now.toLocaleString("es-MX", { maximumFractionDigits: now < 10 ? 1 : 0 })}</strong> de {num(m.target)}
              </p>
              <span className="mk-meter" role="meter" aria-label={m.label} aria-valuemin={0} aria-valuemax={m.target} aria-valuenow={Math.round(now * 10) / 10}>
                <i style={{ width: `${pct}%` }} />
              </span>
              <p className="mk-lead">{m.detail}</p>
            </section>
          );
        })}
      </div>
      <div className="pa-cols">
        <section className="pa-card">
          <h2>Los 6 videos de cada día, en orden</h2>
          <ol className="mk-steps">
            {(s.pilares || []).sort((a, b) => a.orden - b.orden).map((p) => (
              <li key={p.id}>
                <span className="mk-rank">{p.orden}</span>
                <div>
                  <strong>{p.label}</strong> <small>{p.dura}</small>
                  <p>{p.para}</p>
                </div>
              </li>
            ))}
          </ol>
          <h2 style={{ marginTop: "1.4rem" }}>Horario</h2>
          <ul className="mk-week">
            {(s.horario || []).map((h) => (
              <li key={h.h}>
                <strong>{h.h}</strong>
                <div>{h.t}</div>
              </li>
            ))}
          </ul>
        </section>
        <section className="pa-card">
          <h2>Qué se vende cada día</h2>
          <ul className="mk-week">
            {(s.semana || []).map((d) => (
              <li key={d.dia} className={d.dia === weekday ? "today" : ""}>
                <strong>
                  {DAYS[d.dia]}
                  {d.dia === weekday && <small>Hoy</small>}
                </strong>
                <div>
                  {d.servicio}
                  <p>«{d.gancho}»</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="pa-cols">
        <section className="pa-card">
          <h2>Cómo se arma cada video</h2>
          <ol className="mk-steps">
            {(s.receta || []).map((r, i) => (
              <li key={r.t}>
                <span className="mk-rank">{i + 1}</span>
                <div>
                  <strong>{r.t}</strong> <small>{r.s}</small>
                  <p>{r.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="pa-card">
          <h2>Reglas que no se rompen</h2>
          <ul className="mk-rules">
            {(s.reglas || []).map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

function PlanTab({ plan, onEdit, onStatus }: { plan: Plan[]; onEdit: (p: Plan) => void; onStatus: (p: Plan, s: string) => void }) {
  const [past, setPast] = useState(false);
  const pending = (p: Plan) => p.status === "idea" || p.status === "en_proceso";
  // Lo pendiente de días pasados sigue a la vista; lo terminado se guarda.
  const list = plan.filter((p) => past || p.day >= today() || pending(p));
  const hidden = plan.length - plan.filter((p) => p.day >= today() || pending(p)).length;
  const days = [...new Set(list.map((p) => p.day))];
  if (!plan.length) return <section className="pa-card"><Empty>El plan está vacío. Agrega la primera idea.</Empty></section>;
  return (
    <>
      {days.map((d) => (
        <section key={d} className="pa-card flush mk-day">
          <header>
            <h2>
              {DAYS[new Date(d + "T12:00:00").getDay()]} {fdate(d).replace(/ \d{4}$/, "")}
            </h2>
            {d === today() ? <Badge label="Hoy" color="#0b5fea" /> : d < today() ? <Badge label="Pendiente de antes" color="#d99a00" /> : null}
          </header>
          <ul>
            {list.filter((p) => p.day === d).map((p) => (
              <li key={p.id} className={p.status === "descartado" ? "off" : ""}>
                <button type="button" className="gp-info" onClick={() => onEdit(p)}>
                  <strong>{p.title}</strong>
                  <small>{[p.kind === "tarea" ? "Tarea" : p.kind === "foto" ? "Foto" : "Video", p.pillar ? PILLARS[p.pillar] : null].filter(Boolean).join(" · ")}</small>
                  {p.hook && <span className="mk-hook">«{p.hook}»</span>}
                  {p.notes && <span className="mk-hook">{p.notes}</span>}
                </button>
                <label className="mk-status">
                  <i style={{ background: STATUS[p.status]?.color }} />
                  <select value={p.status} aria-label={`Avance de ${p.title}`} onChange={(e) => onStatus(p, e.target.value)}>
                    {Object.entries(STATUS).map(([k, s]) => (
                      <option key={k} value={k}>{s.label}</option>
                    ))}
                  </select>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {(hidden > 0 || past) && (
        <label className="pa-switch">
          <input type="checkbox" checked={past} onChange={(e) => setPast(e.target.checked)} /> Ver lo ya terminado de las últimas 2 semanas
        </label>
      )}
    </>
  );
}

function VideoModal({ v, onClose }: { v: Row; onClose: () => void }) {
  const n = (x: number | null | undefined, s = "") => (x == null ? "sin dato" : `${num(x)}${s}`);
  const links = { youtube: v.url_youtube, tiktok: v.url_tiktok, facebook: v.url_facebook };
  return (
    <Modal title={v.title} onClose={onClose} wide>
      <p className="mk-lead">
        {PILLARS[v.pillar] || v.pillar} · publicado el {fdate(v.published_on)}
        {v.duration_s ? ` · ${v.duration_s} s` : ""}
      </p>
      <div className="mk-scroll">
        <table className="pa-table mk-detail">
          <thead>
            <tr>
              <th />
              {PLATFORMS.map((p) => (
                <th key={p.id} className="n">{p.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {([
              ["Vistas", (r?: Reading) => n(r?.views)],
              ["Me gusta", (r?: Reading) => n(r?.likes)],
              ["Comentarios", (r?: Reading) => n(r?.comments)],
              ["Compartidos", (r?: Reading) => n(r?.shares)],
              ["Segundos vistos en promedio", (r?: Reading) => n(r?.avg_seconds, " s")],
              ["Se quedó a verlo", (r?: Reading) => (r?.stay_pct == null ? "sin dato" : `${Number(r.stay_pct)} %`)],
              ["Leído", (r?: Reading) => (r ? ago(r.updated_at) : "sin dato")],
            ] as [string, (r?: Reading) => string][]).map(([label, get]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {PLATFORMS.map((p) => {
                  const t = get(v.by[p.id]);
                  return <td key={p.id} className={`n ${t === "sin dato" ? "pa-muted" : ""}`}>{t}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {v.why && (
        <>
          <h3 className="mk-h3">Qué pasó con este video</h3>
          <p className="mk-why">{v.why}</p>
        </>
      )}
      {v.next_step && (
        <p className="mk-next">
          <b>Qué sigue:</b> {v.next_step}
        </p>
      )}
      <div className="pa-links" style={{ marginTop: "1rem" }}>
        {PLATFORMS.map((p) => links[p.id] && (
          <a key={p.id} href={links[p.id]!} target="_blank" rel="noreferrer">
            <ArrowUpRight size={14} /> Ver en {p.label}
          </a>
        ))}
      </div>
    </Modal>
  );
}
