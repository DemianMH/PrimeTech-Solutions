import type { Metadata } from "next";
import { CierrePD } from "@/components/site/CierrePD";
import { Lema, Telefono, tinta } from "@/components/site/Piezas";
import { invitaciones } from "@/lib/prime-design";

export const metadata: Metadata = {
  title: { absolute: "Invitaciones web para bodas y cumpleaños | Prime Design" },
  alternates: { canonical: "/prime-design/portafolio" },
  description: "Invitaciones web para bodas, XV años y cumpleaños que se abren desde el celular. Mira invitaciones reales hechas por Prime Design.",
};

export default function DesignPortfolioPage() {
  return (
    <>
      <section className="franja" style={tinta({ "--f": "var(--rosa)", "--t": "#14121f" })}>
        <div className="dentro" style={{ paddingBlock: "9.5rem 4rem" }}>
          <h1>
            <Lema>Invitaciones que se abren, no se tiran.</Lema>
          </h1>
        </div>
      </section>
      <section className="invita" aria-label="Invitaciones">
        {invitaciones.map((v) => (
          <article key={v.slug} style={tinta({ "--c": v.tono, "--t": v.texto })}>
            <header>
              <h2>{v.titulo}</h2>
              <p>{v.tipo}</p>
            </header>
            <Telefono slug={v.slug} alt={`Invitación web: ${v.tipo.toLowerCase()} de ${v.titulo}`} />
            <a href={v.url} target="_blank" rel="noreferrer" aria-label={`Abrir la invitación de ${v.titulo}`} />
          </article>
        ))}
      </section>
      <CierrePD titulo="¿Qué celebras?" mensaje="Hola, quiero cotizar una invitación personalizada." fondo="var(--negro)" />
    </>
  );
}
