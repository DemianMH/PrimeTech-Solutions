"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Badge, Empty, FormModal, LoadError, PageHead, Stat, remove, save, useQuery, rowProps } from "@/components/panel/ui";
import { txFields } from "@/components/panel/forms";
import { PERIODS, addMonths, fdate, money, moneyAll, sumMoney, today } from "@/lib/tickets";
import { supabaseBrowser } from "@/lib/supabase";

type Tx = Record<string, unknown> & {
  id: string; date: string; kind: "ingreso" | "gasto"; amount: number; currency?: string; scope: string; concept: string; category: string | null; method: string | null;
  paid: boolean; client_id: string | null; project_id: string | null; clients: { name: string } | null; projects: { name: string } | null;
};

const shift = (ym: string, n: number) => {
  const d = new Date(ym + "-15T12:00:00");
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 7);
};
const monthLabel = (ym: string, short = false) => {
  const s = new Date(ym + "-15T12:00:00").toLocaleString("es-MX", short ? { month: "short" } : { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Borra un movimiento. Si era el cobro de una suscripción, regresa su «próximo cobro» un periodo. */
async function deleteTx(row: Record<string, unknown>) {
  const e = await remove("transactions", row.id as string);
  if (e) return e;
  const sb = supabaseBrowser();
  // Si era el cobro de una suscripción o el pago de un gasto programado, ofrece regresar su fecha.
  if (row.subscription_id) {
    const { data: sub } = await sb.from("subscriptions").select("period,next_charge").eq("id", row.subscription_id as string).single();
    const months = sub ? PERIODS[sub.period]?.months || 0 : 0;
    if (!sub?.next_charge || !months) return;
    const back = addMonths(sub.next_charge, -months);
    if (confirm(`Este movimiento era el cobro de una suscripción. ¿Regreso su próximo cobro de ${fdate(sub.next_charge)} a ${fdate(back)}?`))
      await sb.from("subscriptions").update({ next_charge: back }).eq("id", row.subscription_id as string);
  } else if (row.scheduled_expense_id) {
    const { data: ex } = await sb.from("scheduled_expenses").select("period,next_date,status").eq("id", row.scheduled_expense_id as string).single();
    if (!ex) return;
    const months = PERIODS[ex.period]?.months || 0;
    if (!months && ex.status === "terminado") {
      if (confirm("Este movimiento era un pago programado único. ¿Lo vuelvo a poner como pendiente?"))
        await sb.from("scheduled_expenses").update({ status: "activo" }).eq("id", row.scheduled_expense_id as string);
      return;
    }
    if (!months) return;
    const back = addMonths(ex.next_date, -months);
    if (confirm(`Este movimiento era un pago programado. ¿Regreso su fecha de ${fdate(ex.next_date)} a ${fdate(back)}?`))
      await sb.from("scheduled_expenses").update({ next_date: back }).eq("id", row.scheduled_expense_id as string);
  }
}

/** Excel ejecuta como fórmula lo que empieza con = + - @: se antepone un apóstrofo a los textos. */
const csvSafe = (v: unknown) => {
  const s = String(v ?? "").replace(/"/g, '""');
  return typeof v === "string" && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};

const compact = (n: number) => (n < 0 ? "−" : "") + "$" + new Intl.NumberFormat("es-MX", Math.abs(n) < 10000 ? { maximumFractionDigits: 0 } : { notation: "compact", maximumFractionDigits: 1 }).format(Math.abs(n));

export default function AccountingPage() {
  const [ym, setYm] = useState(today().slice(0, 7));
  const from = shift(ym, -5) + "-01";
  const txs = useQuery<Tx[]>((sb) => sb.from("transactions").select("*,clients(name),projects(name)").gte("date", from).order("date", { ascending: false }) as never, [from]);
  const clients = useQuery<{ id: string; name: string }[]>((sb) => sb.from("clients").select("id,name").order("name") as never);
  const projects = useQuery<{ id: string; name: string }[]>((sb) => sb.from("projects").select("id,name").order("name") as never);
  const [edit, setEdit] = useState<{ kind: "ingreso" | "gasto"; row: Record<string, unknown> } | null>(null);
  const [filter, setFilter] = useState<"todo" | "ingreso" | "gasto" | "pendiente">("todo");
  const [scope, setScope] = useState<"negocio" | "personal" | "todo">("negocio");
  const scoped = useMemo(() => (txs.data || []).filter((t) => scope === "todo" || (t.scope || "negocio") === scope), [txs.data, scope]);
  const newScope = scope === "personal" ? "personal" : "negocio";

  const monthTx = useMemo(() => scoped.filter((t) => t.date.startsWith(ym)), [scoped, ym]);
  const isMxn = (t: Tx) => (t.currency || "MXN") === "MXN";
  // Gráficas y utilidad van en pesos. Los dólares se muestran aparte: no se suman como si fueran pesos.
  const sum = (list: Tx[], kind: string, paid?: boolean) =>
    list.filter((t) => isMxn(t) && t.kind === kind && (paid === undefined || t.paid === paid)).reduce((a, t) => a + Number(t.amount), 0);
  const all = (kind: string, paid: boolean) => moneyAll(sumMoney(monthTx.filter((t) => t.kind === kind && t.paid === paid)));
  const hasUsd = monthTx.some((t) => !isMxn(t));
  const income = sum(monthTx, "ingreso", true);
  const expense = sum(monthTx, "gasto", true);

  const months = Array.from({ length: 6 }, (_, i) => shift(ym, i - 5));
  const series = months.map((m) => {
    const l = scoped.filter((t) => t.date.startsWith(m));
    return { m, inc: sum(l, "ingreso", true), exp: sum(l, "gasto", true) };
  });
  const max = Math.max(1, ...series.flatMap((s) => [s.inc, s.exp]));

  const byCat = (kind: string) => {
    const map = new Map<string, number>();
    monthTx.filter((t) => isMxn(t) && t.kind === kind && t.paid).forEach((t) => map.set(t.category || "Sin categoría", (map.get(t.category || "Sin categoría") || 0) + Number(t.amount)));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  };
  const byClient = (() => {
    const map = new Map<string, number>();
    monthTx.filter((t) => isMxn(t) && t.kind === "ingreso" && t.paid).forEach((t) => map.set(t.clients?.name || "Sin cliente", (map.get(t.clients?.name || "Sin cliente") || 0) + Number(t.amount)));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  })();

  const rows = monthTx.filter((t) => filter === "todo" || (filter === "pendiente" ? !t.paid : t.kind === filter));
  const cOpts = (clients.data || []).map((c) => ({ value: c.id, label: c.name }));
  const pOpts = (projects.data || []).map((p) => ({ value: p.id, label: p.name }));

  const exportCsv = () => {
    const head = "Fecha,Ámbito,Tipo,Concepto,Categoría,Cliente,Proyecto,Forma de pago,Estado,Monto,Moneda";
    const lines = monthTx.map((t) =>
      [t.date, t.scope || "negocio", t.kind, t.concept, t.category, t.clients?.name, t.projects?.name, t.method, t.paid ? "Pagado" : "Pendiente", (t.kind === "gasto" ? -1 : 1) * Number(t.amount), t.currency || "MXN"]
        .map((v) => `"${csvSafe(v)}"`)
        .join(",")
    );
    const blob = new Blob(["﻿" + [head, ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `contabilidad-${scope}-${ym}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <>
      <PageHead
        title="Contabilidad"
        sub="Ingresos, gastos y lo que falta por cobrar, mes por mes. Montos sin IVA."
        actions={
          <>
            <button className="pa-btn ghost" onClick={exportCsv}>
              <Download size={15} /> Excel (CSV)
            </button>
            <button className="pa-btn ghost" onClick={() => setEdit({ kind: "gasto", row: { date: today(), paid: true, category: newScope === "personal" ? "Otro gasto personal" : "Otro gasto", scope: newScope } })}>
              + Gasto
            </button>
            <button className="pa-btn" onClick={() => setEdit({ kind: "ingreso", row: { date: today(), paid: true, category: newScope === "personal" ? "Sueldo / nómina" : "Proyecto", method: "Transferencia", scope: newScope } })}>
              + Ingreso
            </button>
          </>
        }
      />
      <div className="pa-month">
        <div className="pj2-toggle">
          {([["negocio", "Negocio"], ["personal", "Personal"], ["todo", "Todo"]] as const).map(([k, l]) => (
            <button key={k} aria-pressed={scope === k} className={scope === k ? "active" : ""} onClick={() => setScope(k)}>
              {l}
            </button>
          ))}
        </div>
        <span className="mk-monthnav">
        <button className="pa-icon" onClick={() => setYm(shift(ym, -1))} aria-label="Mes anterior">
          <ChevronLeft size={18} />
        </button>
        <strong>{monthLabel(ym)}</strong>
        <button className="pa-icon" onClick={() => setYm(shift(ym, 1))} aria-label="Mes siguiente">
          <ChevronRight size={18} />
        </button>
        </span>
      </div>
      {txs.error && <LoadError msg={txs.error} onRetry={txs.reload} />}
      <div className="pa-stats">
        <Stat label="Ingresos cobrados" value={all("ingreso", true)} accent="#4ade80" />
        <Stat label="Gastos pagados" value={all("gasto", true)} accent="#fb923c" />
        <Stat label={scope === "personal" ? "Lo que te queda" : "Utilidad"} value={money(income - expense)} hint={[income ? `${Math.round(((income - expense) / income) * 100)}% de margen` : "", hasUsd ? "solo pesos, sin contar dólares" : ""].filter(Boolean).join(" · ") || undefined} accent="#38bdf8" />
        <Stat label="Por cobrar" value={all("ingreso", false)} hint={monthTx.some((t) => t.kind === "gasto" && !t.paid) ? `${all("gasto", false)} por pagar` : undefined} accent="#facc15" />
      </div>

      <div className="pa-cols">
        <section className="pa-card">
          <h2>Últimos 6 meses{hasUsd && " (pesos)"}</h2>
          <div className="pa-bars">
            {series.map((s) => (
              <button key={s.m} className={s.m === ym ? "active" : ""} onClick={() => setYm(s.m)} title={`${money(s.inc)} / ${money(s.exp)}`}>
                <div>
                  <i style={{ height: `${(s.inc / max) * 100}%` }} className="inc" />
                  <i style={{ height: `${(s.exp / max) * 100}%` }} className="exp" />
                </div>
                <span>{monthLabel(s.m, true)}</span>
                <em className={!s.inc && !s.exp ? "zero" : s.inc - s.exp < 0 ? "neg" : ""}>{!s.inc && !s.exp ? "—" : compact(s.inc - s.exp)}</em>
              </button>
            ))}
          </div>
          <p className="pa-legend">
            <span className="inc" /> Ingresos <span className="exp" /> Gastos
          </p>
        </section>
        <section className="pa-card">
          <h2>Ingresos por cliente</h2>
          {byClient.length ? (
            <ul className="pa-break">
              {byClient.map(([k, v]) => (
                <li key={k}>
                  <span>{k}</span>
                  <i style={{ width: `${(v / income) * 100}%` }} />
                  <strong>{money(v)}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Sin ingresos este mes.</Empty>
          )}
          <h2 style={{ marginTop: "1rem" }}>Gastos por categoría</h2>
          {byCat("gasto").length ? (
            <ul className="pa-break exp">
              {byCat("gasto").map(([k, v]) => (
                <li key={k}>
                  <span>{k}</span>
                  <i style={{ width: `${(v / expense) * 100}%` }} />
                  <strong>{money(v)}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Sin gastos este mes.</Empty>
          )}
        </section>
      </div>

      <div className="pa-tabs">
        {(
          [
            ["todo", "Todo"],
            ["ingreso", "Ingresos"],
            ["gasto", "Gastos"],
            ["pendiente", "Pendientes"],
          ] as const
        ).map(([k, l]) => (
          <button key={k} className={filter === k ? "active" : ""} onClick={() => setFilter(k)}>
            {l}
          </button>
        ))}
      </div>
      <section className="pa-card flush">
        {!rows.length ? (
          <Empty>Sin movimientos en {monthLabel(ym)}.</Empty>
        ) : (
          <table className="pa-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Concepto</th>
                <th>Categoría</th>
                <th>Cliente / proyecto</th>
                <th>Estado</th>
                <th style={{ textAlign: "right" }}>Monto</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id} {...rowProps(() => setEdit({ kind: t.kind, row: t }))}>
                  <td className="pa-muted">{fdate(t.date)}</td>
                  <td className="main">
                    {t.concept}
                    {scope === "todo" && t.scope === "personal" && <span className="gp-personal">Personal</span>}
                  </td>
                  <td className="pa-muted">{t.category}</td>
                  <td className="pa-muted">{[t.clients?.name, t.projects?.name].filter(Boolean).join(" · ") || "—"}</td>
                  <td>{t.paid ? <Badge label={t.kind === "ingreso" ? "Cobrado" : "Pagado"} color="#4ade80" /> : <Badge label={t.kind === "ingreso" ? "Por cobrar" : "Por pagar"} color="#facc15" />}</td>
                  <td className={`push ${t.kind === "ingreso" ? "pa-pos" : "pa-neg"}`} style={{ textAlign: "right" }}>
                    {(t.kind === "gasto" ? "−" : "") + money(t.amount, t.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {edit && (
        <FormModal
          title={`${edit.row.id ? "Editar" : "Nuevo"} ${edit.kind}`}
          fields={txFields(edit.kind, cOpts, pOpts)}
          initial={edit.row}
          onClose={() => setEdit(null)}
          onSave={async (v) => {
            const e = await save("transactions", { ...v, kind: edit.kind, paid: Boolean(v.paid) }, edit.row.id as string | undefined);
            txs.reload();
            return e;
          }}
          onDelete={edit.row.id ? async () => { const e = await deleteTx(edit.row); txs.reload(); return e; } : undefined}
        />
      )}
    </>
  );
}
