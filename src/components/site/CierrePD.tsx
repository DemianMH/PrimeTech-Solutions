import { BotonWhats, tinta } from "./Piezas";

export function CierrePD({ titulo = "¿Lo imprimimos?", mensaje = "Hola Prime Design, quiero una cotización de diseño o impresión.", fondo = "var(--uva)" }: { titulo?: string; mensaje?: string; fondo?: string }) {
  return (
    <section className="franja bloque" style={tinta({ "--f": fondo, "--t": "#fff" })}>
      <div className="dentro" style={{ display: "grid", gap: "2.4rem", justifyItems: "start" }}>
        <h2>{titulo}</h2>
        <BotonWhats mensaje={mensaje} tono="blanco" />
      </div>
    </section>
  );
}
