"use client";

import { useState } from "react";
import { money } from "@/lib/tickets";

export const INGRESO = "#0b5fea";
export const GASTO = "#f08c00";
export type MesDoble = { m: string; label: string; inc: number; exp: number };

const corto = (n: number) =>
  (n < 0 ? "−" : "") + "$" + new Intl.NumberFormat("es-MX", Math.abs(n) < 10000 ? { maximumFractionDigits: 0 } : { notation: "compact", maximumFractionDigits: 1 }).format(Math.abs(n));

/** Ingresos contra gastos, mes por mes. Abajo, lo que quedó. */
export function Dobles({ datos, activo, onPick }: { datos: MesDoble[]; activo?: string; onPick?: (m: string) => void }) {
  const [sobre, setSobre] = useState<string | null>(null);
  const max = Math.max(1, ...datos.flatMap((d) => [d.inc, d.exp]));
  return (
    <>
      <ul className="mk-legend">
        <li><i style={{ background: INGRESO }} /> Entró</li>
        <li><i style={{ background: GASTO }} /> Salió</li>
        <li>Abajo de cada mes: lo que te quedó</li>
      </ul>
      <div className="dobles" onMouseLeave={() => setSobre(null)}>
        {datos.map((d) => {
          const nada = !d.inc && !d.exp;
          return (
            <button
              key={d.m}
              type="button"
              className={d.m === activo ? "active" : ""}
              aria-label={`${d.label}: entró ${money(d.inc)}, salió ${money(d.exp)}, quedó ${money(d.inc - d.exp)}`}
              onMouseEnter={() => setSobre(d.m)}
              onFocus={() => setSobre(d.m)}
              onBlur={() => setSobre(null)}
              onClick={() => onPick?.(d.m)}
            >
              <span className="palos">
                {d.inc > 0 && <i style={{ height: `${(d.inc / max) * 100}%`, background: INGRESO }} />}
                {d.exp > 0 && <i style={{ height: `${(d.exp / max) * 100}%`, background: GASTO }} />}
              </span>
              <span className="mes">
                {d.label}
                <b className={d.inc < d.exp ? "neg" : ""}>{nada ? "—" : corto(d.inc - d.exp)}</b>
              </span>
              {sobre === d.m && !nada && (
                <span className="mk-tip">
                  <span><i style={{ background: INGRESO }} /> <strong>{money(d.inc)}</strong> entró</span>
                  <span><i style={{ background: GASTO }} /> <strong>{money(d.exp)}</strong> salió</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
