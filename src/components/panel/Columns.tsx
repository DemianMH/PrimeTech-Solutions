"use client";

import { useState } from "react";

export type Serie = { id: string; label: string; color: string };
export type Column = { key: string; label: string; values: Record<string, number | null>; note?: string };

/** Columnas (apiladas si hay varias series) con detalle al pasar el cursor o con el teclado, y tabla equivalente. */
export function Columns({ title, caption, series, data, active, onPick, format }: {
  title: string; caption?: string; series: Serie[]; data: Column[]; active?: string; onPick?: (key: string) => void; format: (n: number) => string;
}) {
  const [over, setOver] = useState<string | null>(null);
  const total = (c: Column) => {
    const known = series.map((s) => c.values[s.id]).filter((v): v is number => v != null);
    return known.length ? known.reduce((a, b) => a + b, 0) : null;
  };
  const max = Math.max(1, ...data.map((c) => total(c) || 0));
  const say = (c: Column) => `${c.label}: ${series.map((s) => `${s.label} ${c.values[s.id] == null ? "sin dato" : format(c.values[s.id]!)}`).join(", ")}`;
  return (
    <section className="pa-card mk-chart">
      <h2>{title}</h2>
      {series.length > 1 && (
        <ul className="mk-legend">
          {series.map((s) => (
            <li key={s.id}>
              <i style={{ background: s.color }} /> {s.label}
            </li>
          ))}
        </ul>
      )}
      <div className="mk-columns" onMouseLeave={() => setOver(null)}>
        {data.map((c) => {
          const t = total(c);
          return (
            <button
              key={c.key}
              type="button"
              className={c.key === active ? "active" : ""}
              aria-label={say(c)}
              aria-pressed={onPick ? c.key === active : undefined}
              onMouseEnter={() => setOver(c.key)}
              onFocus={() => setOver(c.key)}
              onBlur={() => setOver(null)}
              onClick={() => onPick?.(c.key)}
            >
              <span className="mk-plot">
                <b className={t == null ? "none" : ""}>{t == null ? "sin dato" : format(t)}</b>
                <span className="mk-stack" style={{ height: `${((t || 0) / max) * 100}%` }}>
                  {[...series].reverse().map((s) => (c.values[s.id] ? <i key={s.id} style={{ flexGrow: c.values[s.id]!, background: s.color }} /> : null))}
                </span>
              </span>
              <span className="mk-x">
                {c.label}
                {c.note && <small>{c.note}</small>}
              </span>
              {over === c.key && t != null && (
                <span className="mk-tip" role="presentation">
                  {series.map((s) => (
                    <span key={s.id}>
                      <i style={{ background: s.color }} />
                      <strong>{c.values[s.id] == null ? "—" : format(c.values[s.id]!)}</strong> {s.label}
                    </span>
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {caption && <p className="mk-caption">{caption}</p>}
      <details className="mk-table">
        <summary>Ver como tabla</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              {series.map((s) => (
                <th scope="col" key={s.id}>{s.label}</th>
              ))}
              {series.length > 1 && <th scope="col">Total</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.key}>
                <th scope="row">{c.label}</th>
                {series.map((s) => (
                  <td key={s.id}>{c.values[s.id] == null ? "sin dato" : format(c.values[s.id]!)}</td>
                ))}
                {series.length > 1 && <td>{total(c) == null ? "—" : format(total(c)!)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
