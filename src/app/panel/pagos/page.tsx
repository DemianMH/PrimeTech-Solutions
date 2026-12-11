"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ExternalLink, Plus } from "lucide-react";
import { Avatar, Badge, Empty, FormModal, LoadError, PageHead, Stat, friendlyError, remove, save, useQuery } from "@/components/panel/ui";
import { expenseFields } from "@/components/panel/forms";
import { supabaseBrowser } from "@/lib/supabase";
import { PERIODS, fdate, money, moneyAll, monthlyValue, sumMoney, today } from "@/lib/tickets";

type E = Record<string, unknown> & {
  id: string; concept: string; provider: string | null; category: string | null; amount: number; currency: string;
  period: string; next_date: string; status: string; client_id: string | null; method: string | null; notes: string | null;
  pay_url: string | null; scope: string; remind_days: number;
  clients: { name: string; color: string; logo_url: string | null } | null;
};

const days = (d: string) => Math.round((new Date(d + "T12:00:00").getTime() - new Date(today() + "T12:00:00").getTime()) / 864e5);

function When({ d }: { d: string }) {
  const n = days(d);
  if (n < 0) return <span className="gp-when late">Atrasado {-n} {-n === 1 ? "día" : "días"}</span>;
  if (n === 0) return <span className="gp-when soon">Hoy</span>;
  if (n === 1) return <span className="gp-when soon">Mañana</span>;
  return <span className={`gp-when ${n <= 7 ? "soon" : ""}`}>En {n} días</span>;
}

export default function ScheduledExpensesPage() {
  const list = useQuery<E[]>((sb) => sb.from("scheduled_expenses").select("*,clients(name,color,logo_url)").order("next_date") as never);
  const clients = useQuery<{ id: string; name: string }[]>((sb) => sb.from("clients").select("id,name").order("name") as never);
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [flash, setFlash] = useState("");
  const [showAll, setShowAll] = useState(false);
  const opts = (clients.data || []).map((c) => ({ value: c.id, label: c.name }));

  const active = (list.data || []).filter((e) => e.status === "activo");
  const monthEnd = today().slice(0, 7) + "-31";
  const late = active.filter((e) => days(e.next_date) < 0);
  const week = active.filter((e) => days(e.next_date) >= 0 && days(e.next_date) <= 7);
  const month = active.filter((e) => days(e.next_date) > 7 && e.next_date <= monthEnd);
  const later = active.filter((e) => e.next_date > monthEnd && days(e.next_date) > 7);
  const sum = (l: E[]) => moneyAll(sumMoney(l));
  const dueThisMonth = active.filter((e) => e.next_date <= monthEnd);
  const fixedMonthly = moneyAll(sumMoney(active.filter((e) => e.period !== "anual"), (e) => monthlyValue(e.amount, e.period)));
  const yearly = active.filter((e) => e.period === "anual");
  const others = (list.data || []).filter((e) => e.status !== "activo");

  /** Registra el gasto en Contabilidad y mueve la fecha al siguiente periodo. */
  const pay = async (e: E) => {
    if (!confirm(`¿Marcar como pagado «${e.concept}» por ${money(e.amount, e.currency)}?`)) return;
    const { data, error } = await supabaseBrowser().rpc("registrar_vencimiento", { p_kind: "pago", p_id: e.id, p_date: e.next_date });
    if (error) return setFlash(friendlyError(error.message));
    const r = data as { ok: boolean; msg: string; next?: string; repetido?: boolean };
    setFlash(r.repetido ? "Ese pago ya estaba registrado." : r.ok ? `Pago registrado en Contabilidad.${r.next ? ` Próximo pago: ${fdate(r.next)}.` : ""}` : r.msg);
    list.reload();
  };

  // Desde la alerta del celular: /panel/pagos?pagar=<id> abre el registro de ese pago.
  const deepLink = useRef(false);
  useEffect(() => {
    if (deepLink.current || !list.data) return;
    const id = new URLSearchParams(window.location.search).get("pagar");
    const e = id && list.data.find((x) => x.id === id);
    deepLink.current = true;
    if (e && e.status === "activo") pay(e);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.data]);

  const group = (title: string, items: E[], tone = "") =>
    !!items.length && (
      <section className={`pa-card flush gp-group ${tone}`}>
        <header>
          <h2>{title}</h2>
          <strong>{sum(items)}</strong>
        </header>
        <ul>
          {items.map((e) => (
            <li key={e.id}>
              <div className="gp-date">
                <b>{new Date(e.next_date + "T12:00:00").getDate()}</b>
                <small>{new Date(e.next_date + "T12:00:00").toLocaleString("es-MX", { month: "short" })}</small>
              </div>
              <button type="button" className="gp-info" onClick={() => setEdit(e)}>
                <strong>{e.concept}</strong>
                <small>
                  {[e.provider, PERIODS[e.period]?.label, e.method].filter(Boolean).join(" · ")}
                  {e.scope === "personal" && <span className="gp-personal">Personal</span>}
                </small>
                {e.clients && (
                  <span className="gp-client">
                    <Avatar name={e.clients.name} color={e.clients.color} logo={e.clients.logo_url} /> {e.clients.name}
                  </span>
                )}
              </button>
              <div className="gp-right">
                <strong>{money(e.amount, e.currency)}</strong>
                <When d={e.next_date} />
              </div>
              <span className="pa-row-actions">
                {e.pay_url && (
                  <a className="pa-btn ghost small" href={e.pay_url} target="_blank" rel="noreferrer">
                    <ExternalLink size={14} /> Ir a pagar
                  </a>
                )}
                <button type="button" className="pa-btn small" onClick={() => pay(e)}>
                  <Check size={14} /> Pagado
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <>
      <PageHead
        title="Pagos por hacer"
        sub="Programa tus gastos (dominios, hosting, licencias, renta…) y márcalos como pagados para que pasen a Contabilidad."
        actions={
          <button className="pa-btn" onClick={() => setEdit({ currency: "MXN", period: "mensual", status: "activo", next_date: today(), category: "Hosting y dominios", method: "Tarjeta", scope: "negocio", remind_days: 3 })}>
            <Plus size={16} /> Programar pago
          </button>
        }
      />
      {flash && <p className="pa-flash" onClick={() => setFlash("")}>{flash}</p>}

      <div className="pa-stats">
        <Stat label="Por pagar este mes" help="Pagos programados con fecha de este mes." value={sum(dueThisMonth)} hint={`${dueThisMonth.length} pagos`} accent="#e8710a" />
        <Stat label="Próximos 7 días" help="Para que apartes el dinero desde hoy." value={sum(week)} hint={week[0] ? `Siguiente: ${week[0].concept}` : "Nada esta semana"} accent="#d99a00" />
        <Stat label="Atrasados" value={late.length} hint={late.length ? sum(late) : "Al corriente"} accent="#dc2f3c" />
        <Stat label="Gastos fijos" help="Lo que pagas cada mes aunque no vendas." value={`${fixedMonthly} al mes`} hint={yearly.length ? `+ ${sum(yearly)} al año` : "Sin pagos anuales"} accent="#8b45e0" />
      </div>

      {list.error ? (
        <LoadError msg={list.error} onRetry={list.reload} />
      ) : list.loading && !list.data ? (
        <Empty>Cargando…</Empty>
      ) : !active.length ? (
        <section className="pa-card">
          <Empty>No tienes pagos programados. Agrega el primero con «Programar pago».</Empty>
        </section>
      ) : (
        <>
          {group("Atrasados", late, "late")}
          {group("Esta semana", week, "soon")}
          {group("Resto del mes", month)}
          {group("Más adelante", later)}
        </>
      )}

      {!!others.length && (
        <>
          <label className="pa-switch" style={{ margin: "0.5rem 0 0.8rem" }}>
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Ver pausados y terminados ({others.length})
          </label>
          {showAll && (
            <section className="pa-card flush">
              <ul className="pa-list padded">
                {others.map((e) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => setEdit(e)}>
                      <span className="pa-grow">
                        <strong>{e.concept}</strong>
                        <small>{[e.provider, e.clients?.name].filter(Boolean).join(" · ")}</small>
                      </span>
                      <strong>{money(e.amount, e.currency)}</strong>
                      <Badge label={e.status} color={e.status === "pausado" ? "#d99a00" : "#7b869e"} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {edit && (
        <FormModal
          title={edit.id ? "Editar pago programado" : "Programar pago"}
          fields={expenseFields(opts)}
          initial={edit}
          onClose={() => setEdit(null)}
          onSave={async (v) => { const e = await save("scheduled_expenses", v, edit.id as string | undefined); list.reload(); return e; }}
          onDelete={edit.id ? async () => { const e = await remove("scheduled_expenses", edit.id as string); list.reload(); return e; } : undefined}
        />
      )}
    </>
  );
}
