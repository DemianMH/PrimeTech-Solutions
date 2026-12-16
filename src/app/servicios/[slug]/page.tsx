import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Figura } from "@/components/escena/Figura";
import { BotonWhats, Cierre, Lema, Preguntas, Telefono, tinta, Ventana } from "@/components/site/Piezas";
import { automationProjects, paymentPolicy, processSteps, serviceBySlug, services, siteConfig } from "@/lib/site";
import { figuraServicio } from "@/lib/figuras";
import { obraPorSlug } from "@/lib/showcase";
import { Procesos } from "@/components/site/Procesos";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return services.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const service = serviceBySlug((await params).slug);
  if (!service) return { title: "Servicio no encontrado" };
  return { title: `${service.title} en Guadalajara`, description: service.summary, alternates: { canonical: `/servicios/${service.slug}` } };
}

export default async function ServiceDetailPage({ params }: PageProps) {
  const service = serviceBySlug((await params).slug);
  if (!service) notFound();
  const { forma, fondo, texto } = figuraServicio[service.slug];
  const mensaje = `Hola PrimeTech, quiero cotizar ${service.title}.`;
  const faq = [...service.faq, ["¿Cómo se paga?", paymentPolicy.join(" ")]];
  const muestra = service.slug === "sitios-web" ? ["abisai-handbags", "flotilla-nacional"].map((s) => obraPorSlug(s)!) : [];
  const url = `${siteConfig.domain}/servicios/${service.slug}`;
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Service", name: service.title, description: service.summary, url, areaServed: ["Guadalajara", "Zapopan", "México"], provider: { "@type": "LocalBusiness", name: siteConfig.name, url: siteConfig.domain, telephone: `+${siteConfig.phone}` } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Servicios", item: `${siteConfig.domain}/servicios` }, { "@type": "ListItem", position: 2, name: service.title, item: url }] },
  ];
  return (
    <div className="sitio">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="cabeza" style={tinta({ "--f": fondo, "--t": texto })}>
        <Figura forma={forma} />
        <div className="dentro">
          <div className="copia">
            <h1>
              <Lema>{service.shortTitle}</Lema>
            </h1>
            <p>{service.hook}</p>
            <div className="botones">
              <BotonWhats mensaje={mensaje} tono={fondo === "#ffc928" ? "tinta" : ""} />
              {service.slug === "venta-equipos" && (
                <Link className="boton blanco" href="/tienda">
                  Ver equipo recomendado
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {muestra.length > 0 && (
        <section className="obras" aria-label="Sitios que ya hicimos">
          {muestra.map((p) => (
            <article className="obra" key={p.slug} style={tinta({ "--c": p.tono })}>
              <Link href={`/portafolio/${p.slug}`} aria-label={`Ver el proyecto ${p.title}`} />
              <header>
                <h2>{p.title}</h2>
              </header>
              <div className="vista">
                <Ventana slug={p.slug} alt={`Sitio web de ${p.title}`} sizes="(max-width: 760px) 90vw, 45vw" />
                <Telefono slug={p.slug} />
              </div>
            </article>
          ))}
        </section>
      )}

      <section className="bloque">
        <div className="dentro dos">
          <h2>Qué incluye</h2>
          <ul className="lista">
            {service.deliverables.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="franja bloque" style={tinta({ "--f": "var(--azul-2)", "--t": "#fff" })}>
        <div className="dentro dos">
          <h2>Qué ganas</h2>
          <ul className="lista">
            {service.outcomes.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
      </section>

      {(service.slug === "automatizaciones" || service.slug === "chatbots-agentes-ia") && <Procesos lista={automationProjects} />}

      <section className="bloque">
        <div className="dentro">
          <h2>Cómo lo hacemos</h2>
          <ol className="pasos">
            {processSteps.map((step, i) => (
              <li key={step.title} style={tinta({ "--i": i, "--c": ["#8cc4ff", "#1f7bff", "#0a3cb4", "#ffc928"][i] })}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bloque" style={{ paddingTop: 0 }}>
        <div className="dentro dos">
          <h2>Antes de cotizar</h2>
          <Preguntas lista={faq} />
        </div>
      </section>
      <Cierre titulo={service.slug === "sitios-web" ? "¿Armamos la tuya?" : "¿Lo vemos juntos?"} mensaje={mensaje} />
    </div>
  );
}
