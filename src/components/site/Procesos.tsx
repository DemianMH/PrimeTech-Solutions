import { tinta } from "./Piezas";
import type { automationProjects } from "@/lib/site";

/** Procesos que ya corren con clientes: la luz pasa de paso en paso, como en el flujo real. */
export function Procesos({ lista }: { lista: typeof automationProjects }) {
  return (
    <section className="franja bloque" id="automatizaciones" style={tinta({ "--f": "var(--cielo)" })}>
      <div className="dentro">
        <h2>Ya trabajan solos</h2>
        <div className="procesos">
          {lista.map((p) => (
            <article key={p.client}>
              <h3>{p.client}</h3>
              <p>{p.title}</p>
              <ol className="cadena" aria-label={`Pasos para ${p.client}`}>
                {p.steps.map((s, i) => (
                  <li key={s} style={tinta({ "--i": i, "--n": p.steps.length })}>
                    {s}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
