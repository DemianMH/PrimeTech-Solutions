import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Capas } from "@/components/site/Capas";
import { Lema, tinta } from "@/components/site/Piezas";
import { ProductQuoteForm } from "@/components/site/QuoteForm";
import { designProducts, familiaDe, getDesignProduct, productosDe } from "@/lib/prime-design";
import { siteConfig } from "@/lib/site";

type PageProps = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return designProducts.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const product = getDesignProduct((await params).slug);
  return {
    title: { absolute: `${product.title} en Guadalajara | Prime Design` },
    description: `${product.title}. ${product.use} Cotiza por WhatsApp.`,
    alternates: { canonical: `/prime-design/catalogo/${product.slug}` },
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const product = designProducts.find((item) => item.slug === slug);
  if (!product) notFound();
  const f = familiaDe(slug);
  const otros = productosDe(f).filter((p) => p.slug !== slug);
  const base = `${siteConfig.domain}/prime-design/catalogo`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Catálogo", item: base },
      { "@type": "ListItem", position: 2, name: product.title, item: `${base}/${slug}` },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Capas as="section" className="producto">
        <div style={tinta({ "--c": f.tono, "--t": f.texto ?? "#14121f", background: "var(--c)", color: "var(--t)" })}>
          <div className="dentro">
            <div className="copia">
              <h1>
                <Lema>{product.title}</Lema>
              </h1>
              <p>{product.use}</p>
              <a href="#cotizar" className={`boton ${f.texto ? "blanco" : ""}`}>
                Pedir cotización
              </a>
            </div>
            <div className="vista">
              <Image src={product.image} alt={`${product.title} de Prime Design`} width={1000} height={1000} sizes="(max-width: 860px) 90vw, 46vw" priority />
            </div>
          </div>
        </div>
      </Capas>
      <section className="bloque" id="cotizar">
        <div className="dentro dos">
          <div>
            <h2>Cotiza el tuyo</h2>
            <ul className="lista" style={{ marginTop: "2rem" }}>
              {product.specs.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <ProductQuoteForm product={product} />
        </div>
      </section>
      {otros.length > 0 && (
        <section className="franja" style={tinta({ "--f": f.tono, "--t": f.texto ?? "#14121f" })}>
          <div className="dentro" style={{ paddingBlock: "clamp(3rem,6vw,6rem)", display: "grid", gap: "1.6rem" }}>
            <h2>Más {f.titulo.toLowerCase()}</h2>
            <nav className="indice" aria-label={`Más ${f.titulo.toLowerCase()}`}>
              {otros.map((p) => (
                <Link key={p.slug} href={`/prime-design/catalogo/${p.slug}`}>
                  {p.title}
                </Link>
              ))}
            </nav>
          </div>
        </section>
      )}
    </>
  );
}
