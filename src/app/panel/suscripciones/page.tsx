"use client";

import { useEffect, useRef, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { Avatar, Badge, Empty, FormModal, LoadError, PageHead, Stat, friendlyError, save, remove, useQuery } from "@/components/panel/ui";
import { subscriptionFields } from "@/components/panel/forms";
import { supabaseBrowser } from "@/lib/supabase";
import { PERIODS, fdate, money, moneyAll, monthlyValue, sumMoney, today } from "@/lib/tickets";

type S = Record<string, unknown> & {
  id: string; client_id: string; name: string; amount: number; currency: string; period: string;
  next_charge: string | null; status: string; clients: { name: string; color: string; phone: string | null; logo_url: string | null } | null;
};

export default function SubscriptionsPage() {
  const subs = useQuery<S[]>((sb) => sb.from("subscriptions").select("*,clients(name,color,phone,logo_url)").order("next_charge") as never);
  const clients = useQuery<{ id: string; name: string }[]>((sb) => sb.from("clients").select("id,name").order("name") as never);
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [flash, setFlash] = useState("");
  const opts = (clients.data || []).map((c) => ({ value: c.id, label: c.name }));
  const active = (subs.data || []).filter((s) => s.status === "activa");
  const perMonth = sumMoney(active.filter((s) => s.period !== "anual"), (s) => monthlyValue(s.amount, s.period));
  const perYear = sumMoney(active.filter((s) => s.period === "anual"));
  const late = active.filter((s) => s.next_charge && s.next_charge < today());
  const monthEnd = today().slice(0, 7) + "-31";
  const dueThisMonth = sumMoney(active.filter((s) => s.next_charge && s.next_charge <= monthEnd));

  /** Registra el cobro como ingreso y mueve la fecha del próximo cobro. */
  const charge = async (s: S) => {
    if (!confirm(`¿Registrar cobro de ${money(s.amount, s.currency)} a ${s.clients?.name}?`)) return;
    if (!s.next_charge) return setFlash("Esta suscripción no tiene fecha de próximo cobro. Edítala y ponle una.");
    const { data, error } = await supabaseBrowser().rpc("registrar_vencimiento", { p_kind: "cobro", p_id: s.id, p_date: s.next_charge });
    if (error) return setFlash(friendlyError(error.message));
    const r = data as { ok: boolean; msg: string; next?: string; repetido?: boolean };
    setFlash(r.repetido ? "Ese cobro ya estaba registrado." : r.ok ? `Cobro registrado en Contabilidad.${r.next ? ` Próximo cobro: ${fdate(r.next)}.` : ""}` : r.msg);
    subs.reload();
  };

  // Desde la alerta del celular: /panel/suscripciones?cobrar=<id> abre el registro de ese cobro.
  const deepLink = useRef(false);
  useEffect(() => {
    if (deepLink.current || !subs.data) return;
    const id = new URLSearchParams(window.location.search).get("cobrar");
    const s = id && subs.data.find((x) => x.id === id);
    deepLink.current = true;
    if (s && s.status === "activa") charge(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subs.data]);

  const waLink = (s: S) => {
    const tel = (s.clients?.phone || "").replace(/\D/g, "").slice(-10);
    if (!tel) return null;
    const late = s.next_charge && s.next_charge < today();
    const text = `Hola, te recuerdo que ${late ? "quedó pendiente" : `el ${fdate(s.next_charge)} vence`} el pago de ${s.name} por ${money(s.amount, s.currency)}. ¡Gracias! — PrimeTech Solutions`;
    return `https://wa.me/52${tel}?text=${encodeURIComponent(text)}`;
  };

  return (
    <>
      <PageHead title="Suscripciones" sub="Servicios recurrentes de tus clientes y sus fechas de cobro." actions={<button className="pa-btn" onClick={() => setEdit({ currency: "MXN", period: "mensual", status: "activa", start_date: today(), next_charge: today(), remind_days: 3 })}>Nueva suscripción</button>} />
      {flash && <p className="pa-flash" onClick={() => setFlash("")}>{flash}</p>}
      <div className="pa-stats">
        <Stat label="Mensualidades" help="Lo que entra cada mes aunque no vendas nada nuevo. Un pago cada 3 meses se reparte entre 3." value={`${moneyAll(perMonth)} al mes`} hint="Incluye bimestrales, trimestrales y semestrales prorrateadas" accent="#8b45e0" />
        <Stat label="Renovaciones anuales" help="Lo que cobras una vez al año." value={`${moneyAll(perYear)} al año`} hint="Dominios y licencias anuales" accent="#0284c7" />
        <Stat label="Por cobrar este mes" value={moneyAll(dueThisMonth)} accent="#12a150" />
        <Stat label="Atrasadas" help="Cobros con fecha ya vencida. Escríbele al cliente o registra el pago." value={late.length} hint={late.length ? "Revisa los cobros en rojo" : "Al corriente"} accent="#dc2f3c" />
      </div>
      <section className="pa-card flush">
        {subs.error ? (
          <LoadError msg={subs.error} onRetry={subs.reload} />
        ) : subs.loading && !subs.data ? (
          <Empty>Cargando…</Empty>
        ) : !subs.data?.length ? (
          <Empty>Sin suscripciones. Agrega la primera.</Empty>
        ) : (
          <table className="pa-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Periodo</th>
                <th>Monto</th>
                <th>Próximo cobro</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {[...subs.data].sort((a, b) => Number(a.status !== "activa") - Number(b.status !== "activa")).map((s) => (
                <tr key={s.id} className={s.status === "activa" ? "" : "pa-dim"}>
                  <td>
                    <span className="pj2-cell">
                      <Avatar name={s.clients?.name || "?"} color={s.clients?.color} logo={s.clients?.logo_url} />
                      {s.clients?.name}
                    </span>
                  </td>
                  <td className="main">
                    <button className="pa-link" onClick={() => setEdit(s)}>
                      {s.name}
                    </button>
                  </td>
                  <td className="pa-muted">{PERIODS[s.period]?.label}</td>
                  <td className="push">{money(s.amount, s.currency)}</td>
                  <td data-l="Próximo cobro:" className={s.status === "activa" && s.next_charge && s.next_charge < today() ? "pa-late" : ""}>{fdate(s.next_charge)}</td>
                  <td>
                    <Badge label={s.status} color={s.status === "activa" ? "#12a150" : s.status === "pausada" ? "#d99a00" : "#7b869e"} />
                  </td>
                  <td>
                    {s.status === "activa" && (
                      <span className="pa-row-actions">
                        {waLink(s) && (
                          <a className="pa-btn ghost small" href={waLink(s)!} target="_blank" rel="noreferrer" title="Recordarle por WhatsApp">
                            <FaWhatsapp />
                          </a>
                        )}
                        <button className="pa-btn small" onClick={() => charge(s)}>
                          Registrar cobro
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {edit && (
        <FormModal
          title={edit.id ? "Editar suscripción" : "Nueva suscripción"}
          fields={subscriptionFields(opts)}
          initial={edit}
          onClose={() => setEdit(null)}
          onSave={async (v) => { const e = await save("subscriptions", v, edit.id as string | undefined); subs.reload(); return e; }}
          onDelete={edit.id ? async () => { const e = await remove("subscriptions", edit.id as string); subs.reload(); return e; } : undefined}
        />
      )}
    </>
  );
}
