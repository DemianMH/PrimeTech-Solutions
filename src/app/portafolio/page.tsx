import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Muro, type PlacaMuro } from "@/components/escena/Muro";
import { Procesos } from "@/components/site/Procesos";
import { Cierre, Telefono, tinta, Ventana } from "@/components/site/Piezas";
import { erpAreas } from "@/lib/erp";
import { obra } from "@/lib/showcase";
import { automationProjects, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Portafolio de páginas web en Guadalajara",
  description: "Sitios web, plataformas y automatizaciones que PrimeTech Solutions ha hecho para negocios de Guadalajara y todo México. Todos siguen en línea.",
  alternates: { canonical: "/portafolio" },
};

const invitaciones: PlacaMuro[] = [
  ["luz-y-fabian", "Invitación de Luz y Fabián", "#e9b9bb"],
  ["cumple-cristian", "Invitación de Cristian", "#631b2b"],
  ["cumple-cesar-adrian", "Invitación de César Adrián", "#9e6b3c"],
  ["plantilla-cerulean", "Plantilla de boda", "#efe6dc"],
  ["plantilla-helpful", "Plantilla de boda romántica", "#d9d9d4"],
].map(([slug, titulo, tono]) => ({ slug, titulo, tono, href: "/prime-design/portafolio" }));
const muro: PlacaMuro[] = [...obra.map((p) => ({ slug: p.slug, titulo: p.title, tono: p.tono, href: `/portafolio/${p.slug}` })), ...invitaciones];
/** Uno de cada tres ocupa todo el ancho. */
const ancha = (i: number) => i % 3 === 0;

export default function PortfolioPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Portafolio de PrimeTech Solutions",
    itemListElement: obra.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: `${siteConfig.domain}/portafolio/${p.slug}` })),
  };
  return (
    <div className="sitio">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="muro">
        <Muro sitios={muro} />
      </section>

      <section className="obras" aria-label="Proyectos">
        {obra.map((p, i) => (
          <article className={`obra ${ancha(i) ? "ancha" : ""}`} key={p.slug} style={tinta({ "--c": p.tono })}>
            <header>
              <h2>{p.title}</h2>
              <p>{p.frase}</p>
            </header>
            <div className="vista">
              <Ventana slug={p.slug} alt={`Sitio web de ${p.title}`} sizes={ancha(i) ? "90vw" : "(max-width: 760px) 90vw, 45vw"} />
              <Telefono slug={p.slug} />
            </div>
            <Link href={`/portafolio/${p.slug}`} aria-label={`Ver el proyecto ${p.title}`} />
          </article>
        ))}
      </section>

      <Procesos lista={automationProjects} />

      <section className="franja bloque" id="erp" style={tinta({ "--f": "var(--azul-2)", "--t": "#fff" })}>
        <div className="dentro">
          <h2>Más de 30 módulos para Odoo</h2>
          <div className="modulos">
            {erpAreas.map((a) => (
              <details key={a.title}>
                <summary>
                  <Plus size={30} strokeWidth={3} color="#0b5fea" aria-hidden="true" />
                  {a.title}
                </summary>
                <ul>
                  {a.modules.map((m) => (
                    <li key={m}>{m.replace(/^Módulo de /, "")}</li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="franja bloque" style={tinta({ "--f": "var(--amarillo)" })}>
        <div className="dentro" style={{ display: "flex", flexWrap: "wrap", alignItems: "end", justifyContent: "space-between", gap: "2rem" }}>
          <h2 style={{ maxWidth: "11ch" }}>Este portafolio también se juega</h2>
          <Link href="/portafolio/juego" className="boton tinta">
            Jugar
          </Link>
        </div>
      </section>
      <Cierre titulo="¿Sigue el tuyo?" />
    </div>
  );
}
