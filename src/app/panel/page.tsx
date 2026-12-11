"use client";

import Link from "next/link";
import { Badge, Empty, LoadError, PageHead, Stat, useQuery } from "@/components/panel/ui";
import { TICKET_STATUS, PRIORITY, STAGES, addDays, fdate, money, moneyAll, monthlyValue, sumMoney, today } from "@/lib/tickets";

type T = { id: string; number: number; subject: string; status: string; priority: string; created_at: string; clients: { name: string } | null };
type S = { id: string; name: string; amount: number; currency: string; period: string; next_charge: string | null; status: string; clients: { name: string } | null };
type Tx = { kind: string; amount: number; currency?: string; paid: boolean; date: string; scope: string };
type P = { id: string; name: string; stage: string; due_date: string | null; clients: { name: string } | null };

export default function PanelHome() {
  const month = today().slice(0, 7);
  const tickets = useQuery<T[]>((sb) =>
    sb.from("tickets").select("id,number,subject,status,priority,created_at,clients(name)").in("status", ["nuevo", "en_proceso", "en_espera"]).order("created_at", { ascending: false }) as never
  );
  const subs = useQuery<S[]>((sb) => sb.from("subscriptions").select("id,name,amount,currency,period,next_charge,status,clients(name)").eq("status", "activa").order("next_charge") as never);
  const txs = useQuery<Tx[]>((sb) => sb.from("transactions").select("kind,amount,currency,paid,date,scope").gte("date", `${month}-01`).eq("scope", "negocio") as never);
  const expenses = useQuery<{ id: string; concept: string; provider: string | null; amount: number; currency: string; next_date: string; scope: string }[]>((sb) =>
    sb.from("scheduled_expenses").select("id,concept,provider,amount,currency,next_date,scope").eq("status", "activo").order("next_date") as never
  );
  const owed = useQuery<{ name: string; amount: number; stage: string; transactions: { kind: string; amount: number; currency?: string; paid: boolean }[] }[]>((sb) =>
    sb.from("projects").select("name,amount,stage,transactions(kind,amount,currency,paid)").neq("stage", "cancelado") as never
  );
  const projects = useQuery<P[]>((sb) =>
    sb.from("projects").select("id,name,stage,due_date,clients(name)").not("stage", "in", "(soporte,cancelado,pausado)").order("due_date", { nullsFirst: false }) as never
  );
  const clients = useQuery<{ id: string }[]>((sb) => sb.from("clients").select("id").eq("status", "activo") as never);

  const monthTx = (kind: string, paid: boolean) => sumMoney((txs.data || []).filter((t) => t.date.startsWith(month) && t.kind === kind && t.paid === paid));
  const income = monthTx("ingreso", true);
  const expense = monthTx("gasto", true);
  const pending = monthTx("ingreso", false);
  const minus = (a: Record<string, number>, b: Record<string, number>) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((c) => [c, (a[c] || 0) - (b[c] || 0)]));
  const perMonth = sumMoney((subs.data || []).filter((s) => s.period !== "anual"), (s) => monthlyValue(s.amount, s.period));
  const perYear = sumMoney((subs.data || []).filter((s) => s.period === "anual"));
  const in15 = addDays(today(), 15);
  const failed = [tickets, subs, txs, expenses, owed, projects, clients].find((q) => q.error);
  const upcoming = (subs.data || []).filter((s) => s.next_charge && s.next_charge <= in15);
  const toPay = (expenses.data || []).filter((e) => e.next_date <= in15);
  const urgent = (tickets.data || []).filter((t) => t.priority === "urgente" || t.priority === "alta").length;
  const monthName = new Date().toLocaleString("es-MX", { month: "long" });

  // Flujo de los próximos 30 días: cobros esperados (suscripciones) contra pagos programados.
  const in30 = addDays(today(), 30);
  const flow = [
    ...(subs.data || []).filter((s) => s.next_charge && s.next_charge <= in30).map((s) => ({ date: s.next_charge!, label: `${s.clients?.name} · ${s.name}`, amount: Number(s.amount), currency: s.currency || "MXN", href: "/panel/suscripciones" })),
    ...(expenses.data || []).filter((e) => e.next_date <= in30).map((e) => ({ date: e.next_date, label: `${e.concept}${e.provider ? ` · ${e.provider}` : ""}${e.scope === "personal" ? " (personal)" : ""}`, amount: -Number(e.amount), currency: e.currency || "MXN", href: "/panel/pagos" })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const flowIn = sumMoney(flow.filter((f) => f.amount > 0));
  const flowOut = sumMoney(flow.filter((f) => f.amount < 0), (f) => -f.amount);
  const flowNet = minus(flowIn, flowOut);
  const projectsOwed = (owed.data || []).reduce((a, p) => {
    const paid = p.transactions.filter((t) => t.kind === "ingreso" && t.paid && (t.currency || "MXN") === "MXN").reduce((x, t) => x + Number(t.amount), 0);
    return a + Math.max(0, Number(p.amount || 0) - paid);
  }, 0);
  let running = 0;

  return (
    <>
      <PageHead title={`${new Date().getHours() < 12 ? "Buenos días" : new Date().getHours() < 19 ? "Buenas tardes" : "Buenas noches"}`} sub={`Así va PrimeTech en ${monthName}.`} actions={<Link className="pa-btn" href="/panel/tickets?nuevo=1">Nuevo ticket</Link>} />
      {failed && <LoadError msg={failed.error} onRetry={failed.reload} />}
      <div className="pa-stats">
        <Stat label="Tickets abiertos" value={tickets.data?.length ?? "…"} hint={urgent ? `${urgent} con prioridad alta` : "Sin urgencias"} accent="#38bdf8" />
        <Stat label={`Ingresos de ${monthName}`} value={moneyAll(income)} hint={Object.values(pending).some(Boolean) ? `${moneyAll(pending)} por cobrar` : "Todo cobrado"} accent="#4ade80" />
        <Stat label="Gastos del mes" value={moneyAll(expense)} hint={`Utilidad ${moneyAll(minus(income, expense))}`} accent="#fb923c" />
        <Stat label="Mensualidades" value={`${moneyAll(perMonth)} al mes`} hint={`+ ${moneyAll(perYear)} al año en renovaciones · ${clients.data?.length ?? 0} clientes activos`} accent="#c084fc" />
      </div>

      <section className="pa-card fl-card">
        <header>
          <h2>Flujo de los próximos 30 días</h2>
          <span className="fl-sum">
            <span className="pa-pos">+{moneyAll(flowIn)}</span>
            <span className="pa-neg">−{moneyAll(flowOut)}</span>
            <strong className={Object.values(flowNet).every((v) => v >= 0) ? "pa-pos" : "pa-neg"}>= {moneyAll(flowNet)}</strong>
          </span>
        </header>
        {projectsOwed > 0 && (
          <p className="fl-owed">
            Además te deben <strong>{money(projectsOwed)}</strong> de proyectos. <Link href="/panel/proyectos">Ver proyectos</Link>
          </p>
        )}
        {!flow.length ? (
          <Empty>No hay cobros ni pagos programados en los próximos 30 días.</Empty>
        ) : (
          <ol className="fl-list">
            {flow.map((f, i) => {
              if (f.currency === "MXN") running += f.amount;
              return (
                <li key={i} className={f.amount >= 0 ? "in" : "out"}>
                  <Link href={f.href}>
                    <time className={f.date < today() ? "pa-late" : ""}>{fdate(f.date)}</time>
                    <span>{f.label}</span>
                    <strong>{(f.amount >= 0 ? "+" : "−") + money(Math.abs(f.amount), f.currency)}</strong>
                    <small className={running >= 0 ? "" : "pa-neg"}>{(running < 0 ? "−" : "") + money(Math.abs(running))}</small>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="pa-cols">
        <section className="pa-card">
          <header>
            <h2>Tickets por atender</h2>
            <Link href="/panel/tickets">Ver todos</Link>
          </header>
          {!tickets.data?.length ? (
            <Empty>No hay tickets abiertos. 🎉</Empty>
          ) : (
            <ul className="pa-list">
              {tickets.data.slice(0, 8).map((t) => (
                <li key={t.id}>
                  <Link href={`/panel/tickets/${t.id}`}>
                    <span className="pa-num">#{t.number}</span>
                    <span className="pa-grow">
                      <strong>{t.subject}</strong>
                      <small>
                        {t.clients?.name} · {fdate(t.created_at)}
                      </small>
                    </span>
                    <Badge {...PRIORITY[t.priority]} />
                    <Badge {...TICKET_STATUS[t.status]} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="pa-card">
          <header>
            <h2>Cobros próximos (15 días)</h2>
            <Link href="/panel/suscripciones">Suscripciones</Link>
          </header>
          {!upcoming.length ? (
            <Empty>Sin cobros en los próximos 15 días.</Empty>
          ) : (
            <ul className="pa-list">
              {upcoming.map((s) => (
                <li key={s.id}>
                  <Link href="/panel/suscripciones">
                    <span className="pa-grow">
                      <strong>{s.clients?.name}</strong>
                      <small>{s.name}</small>
                    </span>
                    <span className={s.next_charge! < today() ? "pa-late" : ""}>{fdate(s.next_charge)}</span>
                    <strong>{money(s.amount, s.currency)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <header style={{ marginTop: "1.2rem" }}>
            <h2>Pagos por hacer (15 días)</h2>
            <Link href="/panel/pagos">Pagos</Link>
          </header>
          {!toPay.length ? (
            <Empty>Sin pagos en los próximos 15 días.</Empty>
          ) : (
            <ul className="pa-list">
              {toPay.map((e) => (
                <li key={e.id}>
                  <Link href="/panel/pagos">
                    <span className="pa-grow">
                      <strong>{e.concept}</strong>
                      <small>{e.provider || "—"}</small>
                    </span>
                    <span className={e.next_date < today() ? "pa-late" : ""}>{fdate(e.next_date)}</span>
                    <strong className="pa-neg">{money(e.amount, e.currency)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <header style={{ marginTop: "1.2rem" }}>
            <h2>Proyectos en curso</h2>
            <Link href="/panel/proyectos">Proyectos</Link>
          </header>
          {!projects.data?.length ? (
            <Empty>{(() => { const n = (owed.data || []).filter((p) => p.stage === "soporte").length; return n ? `Nada en construcción. ${n} ${n === 1 ? "proyecto está" : "proyectos están"} en soporte.` : "Sin proyectos en curso."; })()}</Empty>
          ) : (
            <ul className="pa-list">
              {projects.data.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link href="/panel/proyectos">
                    <span className="pa-grow">
                      <strong>{p.name}</strong>
                      <small>
                        {p.clients?.name || "Sin cliente"} · entrega {fdate(p.due_date)}
                      </small>
                    </span>
                    <Badge {...STAGES[p.stage]} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
