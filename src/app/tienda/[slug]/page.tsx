import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotonPrecio, Foto } from "@/components/tienda/Equipos";
import { BotonWhats, tinta } from "@/components/site/Piezas";
import { siteConfig } from "@/lib/site";
import { aviso, equipoPorSlug, equipos, puestos, revisado } from "@/lib/tienda";

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => equipos.map((e) => ({ slug: e.slug }));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const e = equipoPorSlug((await params).slug);
  if (!e) return { title: "Equipo no encontrado" };
  const title = `${e.nombre}: ¿te conviene?`;
  const description = `${e.porque} A quién le sirve, a quién no y qué revisar antes de comprar.`;
  return {
    title,
    description,
    alternates: { canonical: `/tienda/${e.slug}` },
    openGraph: { title, description, url: `${siteConfig.domain}/tienda/${e.slug}`, siteName: siteConfig.name, locale: "es_MX", type: "article", images: [{ url: "/productos/compartir.jpg", width: 1200, height: 630, alt: "Equipo recomendado por PrimeTech para negocios" }] },
  };
}

export default async function EquipoPage({ params }: PageProps) {
  const e = equipoPorSlug((await params).slug);
  if (!e) notFound();
  const url = `${siteConfig.domain}/tienda/${e.slug}`;
  const notas = (lista: string[]) => ({ "@type": "ItemList", itemListElement: lista.map((name, i) => ({ "@type": "ListItem", position: i + 1, name })) });
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: e.nombre,
      brand: { "@type": "Brand", name: e.marca },
      image: `${siteConfig.domain}/productos/${e.slug}.webp`,
      description: e.porque,
      url,
      review: {
        "@type": "Review",
        name: `${e.nombre}: ¿te conviene?`,
        author: { "@type": "Organization", name: siteConfig.name, url: siteConfig.domain },
        datePublished: revisado.iso,
        reviewBody: e.consejo,
        positiveNotes: notas(e.bueno),
        negativeNotes: notas(e.ojo),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Tienda", item: `${siteConfig.domain}/tienda` },
        { "@type": "ListItem", position: 2, name: e.nombre, item: url },
      ],
    },
  ];
  const otros = equipos.filter((x) => x.puesto === e.puesto && x.slug !== e.slug).slice(0, 3);
  return (
    <div className="sitio">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="tv-portada ficha-equipo" style={tinta({ "--c": puestos[e.puesto].color })}>
        <div className="dentro">
          <div className="copia">
            <Link href="/tienda" className="enlace">
              Tienda
            </Link>
            <h1>{e.nombre}</h1>
            <p>{e.porque}</p>
            <div className="botones">
              <BotonPrecio e={e} />
            </div>
            <p className="tv-aviso">{aviso}</p>
          </div>
          <div className="tv-pieza">
            <Foto e={e} sizes="(max-width: 980px) 88vw, 46vw" priority />
          </div>
        </div>
      </section>

      <section className="tv-conviene" aria-label="¿Te conviene?">
        <div className="si">
          <h2>Te conviene si</h2>
          <ul>
            {e.si.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <div className="no">
          <h2>Mejor no si</h2>
          <ul>
            {e.no.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bloque">
        <div className="dentro tv-detalle">
          <div>
            <h3>Lo bueno</h3>
            <ul className="lista">
              {e.bueno.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="ojo">
            <h3>Ojo con esto</h3>
            <ul className="lista">
              {e.ojo.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="franja bloque" style={tinta({ "--f": "var(--azul-2)", "--t": "#fff" })}>
        <div className="dentro dos">
          <div style={{ display: "grid", gap: "1.4rem" }}>
            <h2>Nuestro consejo</h2>
            <p style={{ maxWidth: "44ch" }}>{e.consejo}</p>
            <div className="botones">
              <BotonWhats mensaje={`Hola PrimeTech, vi ${e.nombre} en su tienda y tengo una duda.`}>Tengo una duda</BotonWhats>
            </div>
          </div>
          <div>
            <dl className="tv-datos">
              {e.datos.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="tv-aviso">Datos de la ficha del producto, revisados el {revisado.texto}. No lo probamos en laboratorio. Foto del anuncio en Mercado Libre: confirma color y versión antes de pagar.</p>
          </div>
        </div>
      </section>

      <section className="bloque">
        <div className="dentro">
          <div className="tv-titulo">
            <h2>Compáralo con</h2>
            <Link href="/tienda#catalogo" className="enlace">
              Ver todo
            </Link>
          </div>
          <ul className="tv-lista">
            {otros.map((x) => (
              <li key={x.slug} style={tinta({ "--c": puestos[x.puesto].color })}>
                <Foto e={x} sizes="(max-width: 760px) 26vw, 150px" />
                <div>
                  <h3>
                    <Link href={`/tienda/${x.slug}`}>{x.nombre}</Link>
                  </h3>
                  <p>{x.porque}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
