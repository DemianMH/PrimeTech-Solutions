import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Caminata } from "@/components/escena/Caminata";
import { BotonWhats, Lema, Telefono, tinta, Ventana } from "@/components/site/Piezas";
import { obra, obraPorSlug } from "@/lib/showcase";
import { siteConfig } from "@/lib/site";

type PageProps = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => obra.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const p = obraPorSlug((await params).slug);
  if (!p) return {};
  return {
    title: `${p.title}: ${p.category.toLowerCase()}`,
    description: p.description,
    alternates: { canonical: `/portafolio/${p.slug}` },
    openGraph: { title: `${p.title} | PrimeTech Solutions`, description: p.frase, images: [{ url: `/obra/${p.slug}.webp`, width: 1600, height: 1000, alt: `Sitio web de ${p.title}` }] },
  };
}

export default async function ProjectPage({ params }: PageProps) {
  const { slug } = await params;
  const i = obra.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const p = obra[i];
  const sig = obra[(i + 1) % obra.length];
  const url = `${siteConfig.domain}/portafolio/${slug}`;
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "CreativeWork", name: p.title, description: p.description, url, image: `${siteConfig.domain}/obra/${slug}.webp`, creator: { "@type": "Organization", name: siteConfig.name, url: siteConfig.domain } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Portafolio", item: `${siteConfig.domain}/portafolio` }, { "@type": "ListItem", position: 2, name: p.title, item: url }] },
  ];
  const puntos = p.highlights.length ? p.highlights : p.tags;
  return (
    <div className="sitio">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="ficha" style={tinta({ "--c": p.tono })}>
        <div className="dentro abre">
          <h1>
            <Lema>{p.title}</Lema>
          </h1>
          <div className="intro">
            <p>{p.frase}</p>
            <a className="boton tinta" href={p.url} target="_blank" rel="noreferrer">
              Abrir el sitio <ArrowUpRight size={20} aria-hidden="true" />
            </a>
          </div>
          <div className="escenario">
            <Ventana slug={slug} alt={`Página de inicio de ${p.title}`} sizes="92vw" priority />
            <Telefono slug={slug} alt={`${p.title} en el celular`} />
          </div>
        </div>
      </section>

      <section className="bloque">
        <div className="dentro dos">
          <h2>Qué hicimos</h2>
          <div>
            <p style={{ marginBottom: "2rem", maxWidth: "52ch" }}>{p.description}</p>
            <ul className="lista">
              {puntos.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {slug === "constructora-444" && <Caminata titulo="Camina por Torres Tadeo" texto="Hicimos el recorrido virtual de sus departamentos. Se abre en el celular, sin instalar nada." />}

      <section className="franja bloque" style={tinta({ "--f": "var(--cielo)" })}>
        <div className="dentro">
          <h2>De arriba a abajo</h2>
          <div className="completo">
            <Image src={`/obra/${slug}-largo.webp`} alt={`Página completa de ${p.title} en computadora`} width={1024} height={3072} sizes="(max-width: 760px) 70vw, 68vw" />
            <Image src={`/obra/${slug}-cel-largo.webp`} alt={`Página completa de ${p.title} en celular`} width={512} height={2048} sizes="24vw" />
          </div>
          <div className="botones" style={{ marginTop: "3rem" }}>
            <BotonWhats mensaje={`Hola PrimeTech, vi el proyecto ${p.title} y quiero algo parecido.`}>Quiero uno así</BotonWhats>
            <Link href="/portafolio" className="boton blanco">
              Ver todos
            </Link>
          </div>
        </div>
      </section>

      <Link href={`/portafolio/${sig.slug}`} className="siguiente" style={tinta({ "--c": sig.tono })}>
        <span className="dentro" style={{ display: "block" }}>
          Siguiente
          <strong>{sig.title}</strong>
        </span>
      </Link>
    </div>
  );
}
