import type { Metadata } from "next";
import Link from "next/link";
import { Catalogo, PortadaTienda, TambienHoy } from "@/components/tienda/Equipos";
import { BotonWhats, Preguntas, tinta } from "@/components/site/Piezas";
import { siteConfig } from "@/lib/site";
import { diaDeHoy, equipos, revisado } from "@/lib/tienda";

// Se vuelve a armar cada media hora; además el navegador corrige el día si hace falta.
export const revalidate = 1800;

const url = `${siteConfig.domain}/tienda`;
const titulo = "Laptops y equipo de cómputo recomendado para negocios";
const descripcion = "Laptops, monitores, terminales de cobro, impresoras y más. Te decimos a quién le conviene cada equipo y a quién no. Recomendación nueva cada día.";

export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  alternates: { canonical: "/tienda" },
  openGraph: { title: titulo, description: descripcion, url, siteName: siteConfig.name, locale: "es_MX", type: "website", images: [{ url: "/productos/compartir.jpg", width: 1200, height: 630, alt: "Equipo recomendado por PrimeTech para negocios" }] },
  twitter: { card: "summary_large_image", images: ["/productos/compartir.jpg"] },
};

const reglas: [string, string][] = [
  ["Memoria: 16 GB", "Con 8 GB funciona, pero se siente lenta al abrir muchas pestañas. Es lo primero que hay que revisar."],
  ["Disco: que diga SSD", "Si dice disco duro o HDD, va a tardar en prender. Con 512 GB vas cómodo; con 256 GB, usa la nube."],
  ["Pantalla: Full HD", "Muchas económicas dicen solo HD. Cabe menos en la pantalla y cansa más."],
  ["Teclado en español", "Pide una foto al vendedor. En modelos importados suele venir en inglés y sin letra ñ."],
];

const faqs = [
  ["¿Ustedes venden estos equipos?", "No. La compra, el envío y la garantía son con el vendedor en Mercado Libre. Nosotros elegimos, explicamos y, si quieres, dejamos el equipo listo para trabajar."],
  ["¿Cómo eligen qué recomendar?", `Buscamos equipo útil para un negocio, revisamos la ficha completa y solo entran productos con 4.7 estrellas o más entre sus compradores. La última revisión fue el ${revisado.texto}.`],
  ["¿Ganan dinero si compro?", "Sí. Son enlaces de afiliado: si compras, Mercado Libre puede pagarnos una comisión y tú pagas lo mismo. Por eso también te decimos cuándo no te conviene."],
  ["¿Por qué no ponen el precio?", "Porque cambia varias veces al día. El botón te lleva al precio real de este momento."],
  ["¿Me ayudan a elegir?", "Sí. Escríbenos por WhatsApp para qué lo quieres y cuánto piensas gastar, y te decimos cuál."],
];

export default function TiendaPage() {
  const dia = diaDeHoy();
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: titulo,
      description: descripcion,
      url,
      inLanguage: "es-MX",
      publisher: { "@id": `${siteConfig.domain}/#negocio` },
      mainEntity: { "@type": "ItemList", numberOfItems: equipos.length, itemListElement: equipos.map((e, i) => ({ "@type": "ListItem", position: i + 1, name: e.nombre, url: `${url}/${e.slug}` })) },
    },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Inicio", item: siteConfig.domain }, { "@type": "ListItem", position: 2, name: "Tienda", item: url }] },
  ];
  return (
    <div className="sitio">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PortadaTienda dia={dia} />

      <section className="bloque">
        <div className="dentro">
          <div className="tv-titulo">
            <h2>También hoy</h2>
            <p>Mañana ponemos otros.</p>
          </div>
          <TambienHoy dia={dia} />
        </div>
      </section>

      <section className="franja bloque" style={tinta({ "--f": "var(--azul-2)", "--t": "#fff" })}>
        <div className="dentro dos">
          <h2>Antes de comprar una laptop</h2>
          <dl className="tv-reglas">
            {reglas.map(([t, d]) => (
              <div key={t}>
                <dt>{t}</dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bloque" id="catalogo">
        <div className="dentro">
          <div className="tv-titulo">
            <h2>Todo el equipo</h2>
          </div>
          <Catalogo />
        </div>
      </section>

      <section className="bloque" style={{ paddingTop: 0 }}>
        <div className="dentro dos">
          <h2>Cuentas claras</h2>
          <Preguntas lista={faqs} />
        </div>
      </section>

      <section className="franja bloque" style={tinta({ "--f": "var(--azul)", "--t": "#fff" })}>
        <div className="dentro" style={{ display: "grid", gap: "2rem", justifyItems: "start" }}>
          <h2>Tú lo compras, nosotros lo dejamos listo</h2>
          <p style={{ maxWidth: "46ch" }}>Pasamos tus archivos, instalamos tus programas y configuramos correo y respaldo.</p>
          <div className="botones">
            <BotonWhats mensaje="Hola PrimeTech, vi la tienda y quiero ayuda para elegir o configurar un equipo.">Pedir ayuda</BotonWhats>
            <Link className="boton blanco" href="/servicios/venta-equipos">
              Cotizar equipo con nosotros
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
