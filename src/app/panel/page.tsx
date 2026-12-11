"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Briefcase, CircleDollarSign, LifeBuoy, Wallet } from "lucide-react";
import { Dobles } from "@/components/panel/Dobles";
import { Badge, Empty, LoadError, PageHead, Stat, useQuery } from "@/components/panel/ui";
import { PRIORITY, STAGES, TICKET_STATUS, addDays, fdate, money, moneyAll, monthlyValue, sumMoney, today } from "@/lib/tickets";
import { monthName, shiftMonth } from "@/lib/marketing";

type T = { id: string; number: number; subject: string; status: string; priority: string; created_at: string; resolved_at: string | null; clients: { name: string } | null };
type S = { id: string; name: string; amount: number; currency: string; period: string; next_charge: string | null; clients: { name: string } | null };
type Tx = { kind: string; amount: number; currency?: string; paid: boolean; date: string; project_id: string | null; clients: { name: string } | null };
type P = { id: string; name: string; stage: string; due_date: string | null; amount: number | null; transactions: { kind: string; amount: number; currency?: string; paid: boolean }[] };
type E = { id: string; concept: string; provider: string | null; amount: number; currency: string; next_date: string; scope: string };
type Pendiente = { orden: string; href: string; titulo: string; nota: string; tarde?: boolean; monto?: string; color: string; Icon: typeof LifeBuoy };

const ABIERTOS = ["nuevo", "en_proceso", "en_espera"];
const EN_CURSO = ["prospecto", "diagnostico", "propuesta", "construccion", "entrega"];
const menos = (a: Record<string, number>, b: Record<string, number>) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((c) => [c, (a[c] || 0) - (b[c] || 0)]));
const pesos = (t: { currency?: string | null }) => (t.currency || "MXN") === "MXN";
const cuando = (d: string) => {
  const n = Math.round((Date.parse(d) - Date.parse(today())) / 864e5);
  return n < -1 ? `Atrasado ${-n} días` : n === -1 ? "Atrasado desde ayer" : n === 0 ? "Hoy" : n === 1 ? "Mañana" : `En ${n} días`;
};
const breve = (n: number, cur: string) => (cur === "MXN" ? "$" : "US$") + new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 }).format(n);
const soloMes = (m: string) => monthName(m).split(" ")[0].toLowerCase();

export default function PanelHome() {
  const hoy = today();
  const mes = hoy.slice(0, 7);
  const desde = `${shiftMonth(mes, -5)}-01`;
  const tickets = useQuery<T[]>((sb) => sb.from("tickets").select("id,number,subject,status,priority,created_at,resolved_at,clients(name)").order("created_at", { ascending: false }).limit(500) as never);
  const subs = useQuery<S[]>((sb) => sb.from("subscriptions").select("id,name,amount,currency,period,next_charge,clients(name)").eq("status", "activa").order("next_charge") as never);
  const txs = useQuery<Tx[]>((sb) => sb.from("transactions").select("kind,amount,currency,paid,date,project_id,clients(name)").gte("date", desde).eq("scope", "negocio") as never);
  const pagos = useQuery<E[]>((sb) => sb.from("scheduled_expenses").select("id,concept,provider,amount,currency,next_date,scope").eq("status", "activo").order("next_date") as never);
  const proyectos = useQuery<P[]>((sb) => sb.from("projects").select("id,name,stage,due_date,amount,transactions(kind,amount,currency,paid)").neq("stage", "cancelado") as never);
  const consultas = [tickets, subs, txs, pagos, proyectos];
  const failed = consultas.find((q) => q.error);
  const cargando = consultas.some((q) => q.loading && !q.data);
  const [dia, setDia] = useState<string | null>(null);

  const movs = useMemo(() => txs.data || [], [txs.data]);
  const abiertos = (tickets.data || []).filter((t) => ABIERTOS.includes(t.status));
  const suma = (m: string, kind: string) => sumMoney(movs.filter((t) => t.date.startsWith(m) && t.kind === kind && t.paid));
  const entro = suma(mes, "ingreso");
  const salio = suma(mes, "gasto");
  const antes = suma(shiftMonth(mes, -1), "ingreso").MXN || 0;
  const cambio = antes ? Math.round((((entro.MXN || 0) - antes) / antes) * 100) : null;
  const queda = menos(entro, salio);
  const mensual = sumMoney((subs.data || []).filter((s) => s.period !== "anual"), (s) => monthlyValue(s.amount, s.period));
  const anual = sumMoney((subs.data || []).filter((s) => s.period === "anual"));
  const deben = (proyectos.data || [])
    .map((p) => ({ p, falta: Number(p.amount || 0) - p.transactions.filter((t) => t.kind === "ingreso" && t.paid && pesos(t)).reduce((a, t) => a + Number(t.amount), 0) }))
    .filter((x) => x.falta > 0)
    .sort((a, b) => b.falta - a.falta);
  // Los pendientes ligados a un proyecto ya están en su saldo: aquí solo los sueltos, para no contarlos dos veces.
  const sueltos = sumMoney(movs.filter((t) => t.kind === "ingreso" && !t.paid && !t.project_id));
  const teDeben = menos(sueltos, { MXN: -deben.reduce((a, x) => a + x.falta, 0) });

  // Lo que toca hacer: urgente y atrasado primero, después lo de los próximos 3 días.
  const pronto = addDays(hoy, 3);
  const lista: Pendiente[] = [
    ...abiertos
      .filter((t) => t.status === "nuevo" || t.priority === "urgente" || t.priority === "alta")
      .map((t) => ({ orden: (t.priority === "urgente" ? "0" : "2" + hoy) + t.created_at, href: `/panel/tickets/${t.id}`, titulo: `Contesta: ${t.subject}`, nota: `${t.clients?.name || "Sin cliente"}, prioridad ${PRIORITY[t.priority].label.toLowerCase()}`, color: "#8ab8ff", Icon: LifeBuoy })),
    ...(subs.data || [])
      .filter((s) => s.next_charge && s.next_charge <= pronto)
      .map((s) => ({ orden: "2" + s.next_charge, href: "/panel/suscripciones", titulo: `Cobra a ${s.clients?.name}: ${s.name}`, nota: cuando(s.next_charge!), tarde: s.next_charge! < hoy, monto: money(s.amount, s.currency), color: "#8fe3b4", Icon: CircleDollarSign })),
    ...(pagos.data || [])
      .filter((e) => e.next_date <= pronto)
      .map((e) => ({ orden: "2" + e.next_date, href: "/panel/pagos", titulo: `Paga ${e.concept}${e.provider ? ` (${e.provider})` : ""}`, nota: cuando(e.next_date), tarde: e.next_date < hoy, monto: money(e.amount, e.currency), color: "#ffc928", Icon: Wallet })),
    ...(proyectos.data || [])
      .filter((p) => EN_CURSO.includes(p.stage) && p.due_date && p.due_date <= pronto)
      .map((p) => ({ orden: "2" + p.due_date, href: "/panel/proyectos", titulo: `Entrega ${p.name}`, nota: cuando(p.due_date!), tarde: p.due_date! < hoy, color: "#ffb3c7", Icon: Briefcase })),
  ].sort((a, b) => a.orden.localeCompare(b.orden));

  const meses = Array.from({ length: 6 }, (_, i) => shiftMonth(mes, i - 5)).map((m) => ({ m, label: monthName(m, true), inc: suma(m, "ingreso").MXN || 0, exp: suma(m, "gasto").MXN || 0 }));

  // Calendario: cinco semanas desde el lunes de esta semana.
  const lunes = addDays(hoy, -((new Date(hoy + "T12:00:00").getDay() + 6) % 7));
  const flujo = [
    ...(subs.data || []).filter((s) => s.next_charge).map((s) => ({ fecha: s.next_charge!, texto: `${s.clients?.name} · ${s.name}`, n: Number(s.amount), cur: s.currency || "MXN", href: "/panel/suscripciones" })),
    ...(pagos.data || []).map((e) => ({ fecha: e.next_date, texto: `${e.concept}${e.provider ? ` · ${e.provider}` : ""}${e.scope === "personal" ? " (personal)" : ""}`, n: -Number(e.amount), cur: e.currency || "MXN", href: "/panel/pagos" })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const en30 = flujo.filter((f) => f.fecha <= addDays(hoy, 30));
  const porEntrar = sumMoney(en30.filter((f) => f.n > 0).map((f) => ({ amount: f.n, currency: f.cur })));
  const porSalir = sumMoney(en30.filter((f) => f.n < 0).map((f) => ({ amount: -f.n, currency: f.cur })));
  const detalle = dia ? flujo.filter((f) => f.fecha === dia) : en30;

  const porCliente = [
    ...movs
      .filter((t) => t.kind === "ingreso" && t.paid && pesos(t))
      .reduce((m, t) => m.set(t.clients?.name || "Sin cliente", (m.get(t.clients?.name || "Sin cliente") || 0) + Number(t.amount)), new Map<string, number>()),
  ].sort((a, b) => b[1] - a[1]);
  const etapas = EN_CURSO.map((s) => ({ s, l: (proyectos.data || []).filter((p) => p.stage === s) }));
  const enCurso = etapas.reduce((a, e) => a + e.l.length, 0);
  const soporte = (proyectos.data || []).filter((p) => p.stage === "soporte").length;
  const resueltos = (tickets.data || []).filter((t) => t.resolved_at && t.resolved_at.slice(0, 10) >= addDays(hoy, -90));
  const horas = resueltos.length ? Math.max(1, Math.round(resueltos.reduce((a, t) => a + (Date.parse(t.resolved_at!) - Date.parse(t.created_at)) / 36e5, 0) / resueltos.length)) : null;
  const h = new Date().getHours();

  return (
    <>
      <PageHead title={h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"} sub={`Así va PrimeTech en ${soloMes(mes)}.`} actions={<Link className="pa-btn" href="/panel/tickets?nuevo=1">Nuevo ticket</Link>} />
      {failed && <LoadError msg={failed.error} onRetry={failed.reload} />}

      {!failed && (
        <section className={`hoy ${!cargando && !lista.length ? "listo" : ""}`} aria-label="Lo que toca hacer">
          <div>
            <h2>{cargando ? "Revisando…" : lista.length ? `${lista.length} ${lista.length === 1 ? "cosa" : "cosas"} por hacer` : "Todo al corriente"}</h2>
            <p>{cargando ? "Un momento." : lista.length ? "Primero lo urgente y lo atrasado. Da clic para resolverlo." : "Sin cobros, pagos, entregas ni tickets para los próximos 3 días."}</p>
          </div>
          {lista.length > 0 && (
            <ol>
              {lista.slice(0, 5).map((x, i) => (
                <li key={i}>
                  <Link href={x.href} style={{ ["--c" as string]: x.color }}>
                    <x.Icon aria-hidden="true" />
                    <span style={{ minWidth: 0 }}>
                      <strong>{x.titulo}</strong>
                      <small className={x.tarde ? "tarde" : ""}>{x.nota}</small>
                    </span>
                    {x.monto && <b>{x.monto}</b>}
                  </Link>
                </li>
              ))}
              {lista.length > 5 && <li>y {lista.length - 5} más</li>}
            </ol>
          )}
        </section>
      )}

      <div className="pa-stats">
        <Stat label="Entró este mes" value={moneyAll(entro)} hint={cambio == null ? "Sin ingresos el mes pasado" : `${cambio >= 0 ? "+" : "−"}${Math.abs(cambio)}% contra todo ${soloMes(shiftMonth(mes, -1))}`} accent="#0b5fea" help="Dinero que ya te pagaron este mes, solo del negocio." />
        <Stat label="Salió este mes" value={moneyAll(salio)} hint="Gastos ya pagados" accent="#f08c00" help="Gastos del negocio que ya pagaste este mes. Los personales no cuentan aquí." />
        <Stat label="Te quedó" value={moneyAll(queda)} hint={entro.MXN ? `${Math.round(((queda.MXN || 0) / entro.MXN) * 100)}% de lo que entró` : "Todavía sin ingresos"} accent="#12a150" help="Lo que entró menos lo que salió, antes de impuestos." />
        <Stat label="Te deben" value={moneyAll(teDeben)} hint={`${deben.length} ${deben.length === 1 ? "proyecto" : "proyectos"} con saldo`} accent="#ffc928" help="Lo que falta cobrar de tus proyectos, más los ingresos sueltos de los últimos 6 meses marcados como pendientes." />
        <Stat label="Fijo cada mes" value={moneyAll(mensual)} hint={Object.values(anual).some(Boolean) ? `más ${moneyAll(anual)} al año` : `${(subs.data || []).length} suscripciones`} accent="#8b45e0" help="Lo que entra cada mes por suscripciones, aunque no vendas nada nuevo." />
      </div>

      <div className="pa-dos">
        <section className="pa-card">
          <header>
            <h2>Últimos 6 meses{movs.some((t) => t.paid && !pesos(t)) && " (pesos)"}</h2>
            <Link href="/panel/contabilidad">Contabilidad</Link>
          </header>
          <Dobles datos={meses} activo={mes} />
        </section>
        <section className="pa-card">
          <header>
            <h2>Calendario de dinero</h2>
            <span className="fl-sum">
              <span className="pa-pos">+{moneyAll(porEntrar)}</span>
              <span className="pa-neg">−{moneyAll(porSalir)}</span>
            </span>
          </header>
          <div className="cal">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
              <span key={d}>{d}</span>
            ))}
            {Array.from({ length: 35 }, (_, i) => addDays(lunes, i)).map((d) => {
              const l = flujo.filter((f) => f.fecha === d);
              const una = (signo: number) => {
                const x = l.filter((f) => f.n * signo > 0);
                if (!x.length) return null;
                const mxn = x.filter((f) => f.cur === "MXN");
                const usar = mxn.length ? mxn : x;
                return <em className={signo > 0 ? "in" : "out"}>{(signo > 0 ? "+" : "−") + breve(usar.reduce((a, f) => a + Math.abs(f.n), 0), usar[0].cur)}</em>;
              };
              return (
                <button
                  key={d}
                  type="button"
                  disabled={!l.length}
                  aria-pressed={dia === d}
                  className={`${l.length ? "hay" : ""} ${d === hoy ? "hoy-es" : ""}`}
                  onClick={() => setDia(dia === d ? null : d)}
                  aria-label={`${fdate(d)}: ${l.length ? l.map((f) => `${f.n > 0 ? "entra" : "sale"} ${money(Math.abs(f.n), f.cur)}`).join(", ") : "sin movimientos"}`}
                >
                  <b>{Number(d.slice(8))}</b>
                  <div>
                    {una(1)}
                    {una(-1)}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <div className="pa-dos">
        <section className="pa-card">
          <header>
            <h2>{dia ? `Dinero del ${fdate(dia)}` : "Próximos cobros y pagos"}</h2>
            {dia && (
              <button type="button" className="pa-btn ghost small" onClick={() => setDia(null)}>
                Ver los 30 días
              </button>
            )}
          </header>
          {!detalle.length ? (
            <Empty>No hay cobros ni pagos programados en los próximos 30 días.</Empty>
          ) : (
            <ol className="fl-list">
              {detalle.map((f, i) => (
                <li key={i} className={f.n >= 0 ? "in" : "out"}>
                  <Link href={f.href}>
                    <time className={f.fecha < hoy ? "pa-late" : ""}>{fdate(f.fecha)}</time>
                    <span>{f.texto}</span>
                    <strong>{(f.n >= 0 ? "+" : "−") + money(Math.abs(f.n), f.cur)}</strong>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="pa-card">
          <header>
            <h2>Tickets abiertos</h2>
            <Link href="/panel/tickets">Ver todos</Link>
          </header>
          <p className="pa-muted" style={{ margin: "0 0 0.6rem" }}>
            {horas == null ? "Cuando cierres tickets verás aquí cuánto tardas en resolverlos." : `En promedio resuelves en ${horas < 48 ? `${horas} ${horas === 1 ? "hora" : "horas"}` : `${Math.round(horas / 24)} días`} (${resueltos.length} en 3 meses).`}
          </p>
          {!abiertos.length ? (
            <Empty>No hay tickets abiertos.</Empty>
          ) : (
            <ul className="pa-list">
              {abiertos.slice(0, 6).map((t) => (
                <li key={t.id}>
                  <Link href={`/panel/tickets/${t.id}`}>
                    <span className="pa-num">#{t.number}</span>
                    <span className="pa-grow">
                      <strong>{t.subject}</strong>
                      <small>{[t.clients?.name, fdate(t.created_at)].filter(Boolean).join(" · ")}</small>
                    </span>
                    <Badge {...TICKET_STATUS[t.status]} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="pa-tres">
        <section className="pa-card">
          <h2>Quién te paga más</h2>
          {!porCliente.length ? (
            <Empty>Registra ingresos con su cliente y aquí verás el orden.</Empty>
          ) : (
            <ul className="rango">
              {porCliente.slice(0, 5).map(([n, v]) => (
                <li key={n}>
                  <span>{n}</span>
                  <strong>{money(v)}</strong>
                  <i style={{ width: `${(v / porCliente[0][1]) * 100}%` }} />
                </li>
              ))}
            </ul>
          )}
          <p className="mk-caption">Pesos cobrados en los últimos 6 meses.</p>
        </section>
        <section className="pa-card">
          <header>
            <h2>Saldos por cobrar</h2>
            <Link href="/panel/proyectos">Proyectos</Link>
          </header>
          {!deben.length ? (
            <Empty>Ningún proyecto tiene saldo pendiente.</Empty>
          ) : (
            <ul className="rango">
              {deben.slice(0, 5).map(({ p, falta }) => (
                <li key={p.id}>
                  <span>{p.name}</span>
                  <strong>{money(falta)}</strong>
                  <i style={{ width: `${(falta / deben[0].falta) * 100}%`, ["--c" as string]: "#f08c00" }} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="pa-card">
          <header>
            <h2>Proyectos por etapa</h2>
            <Link href="/panel/proyectos">Tablero</Link>
          </header>
          {!enCurso ? (
            <Empty>{soporte ? `Nada en construcción. ${soporte} ${soporte === 1 ? "proyecto está" : "proyectos están"} en soporte.` : "Sin proyectos en curso."}</Empty>
          ) : (
            <ul className="rango">
              {etapas.map(({ s, l }) => (
                <li key={s}>
                  <span>
                    {STAGES[s].label} <small>{l.map((p) => p.name).join(", ")}</small>
                  </span>
                  <strong>{l.length}</strong>
                  <i style={{ width: `${(l.length / Math.max(1, ...etapas.map((e) => e.l.length))) * 100}%`, ["--c" as string]: l.length ? STAGES[s].color : "#dbe2f1" }} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
