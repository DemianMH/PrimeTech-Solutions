import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Caminata } from "@/components/escena/Caminata";
import { FichasProyectos, Lienzo } from "@/components/escena/Recorrido";
import { BotonWhats, Lema, Preguntas, tinta } from "@/components/site/Piezas";
import { EquipoDeHoy } from "@/components/tienda/Equipos";
import { services } from "@/lib/site";
import { diaDeHoy } from "@/lib/tienda";
import { obraPorSlug } from "@/lib/showcase";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// La franja de la tienda cambia cada día.
export const revalidate = 1800;

const faqs = [
  [
    "¿Cuánto cuesta una página web para mi negocio en Guadalajara?",
    "Depende del alcance: una landing cuesta menos que un sitio con catálogo, portal o panel administrable. Te damos una cotización cerrada después de un diagnóstico corto y sin costo.",
  ],
  ["¿Cuánto tarda en estar lista?", "Una landing puede estar en una a dos semanas; sitios con catálogo, portales o integraciones se entregan por etapas con avances visibles."],
  [
    "¿Pueden conectar un chatbot de WhatsApp con IA a mi negocio?",
    "Sí. Implementamos bots con IA conectados a WhatsApp, Instagram y Facebook, entrenados con tu información y con traspaso a una persona cuando hace falta.",
  ],
  ["¿Cómo son los pagos?", "En proyectos mayores a $2,500 MXN trabajamos 50% de anticipo y 50% al terminar, con 7 días hábiles de ajustes incluidos."],
];

const sitios = ["constructora-444", "abisai-handbags", "flotilla-nacional", "thu-empleos", "portofino-conway", "inapecc", "3a-rent"].map((slug) => {
  const p = obraPorSlug(slug)!;
  return { slug, tono: p.tono, titulo: p.title, giro: p.frase, url: p.url };
});
const otros: [string, string][] = [
  ["venta-equipos", "#ffc928"],
  ["reparacion-equipo", "#a9c6ff"],
  ["infraestructura", "#ffc928"],
  ["nube", "#a9c6ff"],
];

/** Cada `data-escena` es una parada: las piezas del logo se desarman y arman la siguiente figura. */
const parada = (escena: string, fondo: string, texto = "#0a1330") => ({ "data-escena": escena, "data-fondo": fondo, style: tinta({ "--f": fondo, "--n": sitios.length, color: texto }) });

export default function HomePage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <div className="sitio portada">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <Lienzo sitios={sitios} />

      <section className="esc inicio" {...parada("logo", "#dce8ff")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="poster" src="/marca/primetech-simbolo.svg" alt="" width={600} height={600} />
        <div className="dentro">
          <div className="copia">
            <h1>
              <Lema>Páginas web hechas pieza por pieza.</Lema>
            </h1>
            <p>Sitios, chatbots y automatizaciones para negocios de Guadalajara y todo México.</p>
            <div className="botones">
              <BotonWhats mensaje="Hola PrimeTech, quiero cotizar un proyecto." />
            </div>
          </div>
        </div>
      </section>

      <section className="paseo" id="proyectos" {...parada("nube", "#eef3fd")}>
        <div className="dentro">
          <h2 className="titulo">Sitios que ya hicimos</h2>
          <FichasProyectos sitios={sitios} />
        </div>
      </section>

      <Caminata />

      <section className="esc larga" id="servicios" {...parada("ventana", "#ffc928")}>
        <div className="dentro">
          <div className="copia">
            <h2>Sitios web</h2>
            <p>A la medida de tu negocio y cómodos desde el celular.</p>
            <Link href="/servicios/sitios-web" className="boton tinta">
              Qué incluye
            </Link>
          </div>
        </div>
      </section>

      <section className="esc der larga" {...parada("chat", "#0b5fea", "#ffffff")}>
        <div className="dentro">
          <div className="copia">
            <h2>Chatbots con IA</h2>
            <p>Contestan a cualquier hora y te pasan al cliente cuando hace falta.</p>
            <Link href="/servicios/chatbots-agentes-ia" className="boton">
              Cómo funcionan
            </Link>
          </div>
        </div>
      </section>

      <section className="esc larga" {...parada("ciclo", "#dce8ff")}>
        <div className="dentro">
          <div className="copia">
            <h2>Todo en automático</h2>
            <p>Lo que hoy copias a mano pasa solo de un lugar a otro.</p>
            <Link href="/servicios/automatizaciones" className="boton azul">
              Ver automatizaciones
            </Link>
          </div>
        </div>
      </section>

      <section className="esc der larga" {...parada("pd", "#ffffff")}>
        <div className="dentro">
          <div className="copia">
            <h2>También lo imprimimos</h2>
            <p>Lonas, tarjetas, playeras e invitaciones con Prime Design.</p>
            <Link href="/prime-design" className="boton" style={tinta({ "--cara": "#ff2e7e", "--canto": "#a8094a", "--txt": "#14060c" })}>
              Entrar a Prime Design
            </Link>
          </div>
        </div>
      </section>

      <div style={{ position: "relative", background: "#fff" }}>
        <EquipoDeHoy dia={diaDeHoy()} />
        <section className="bloque">
          <div className="dentro">
            <ul className="gigantes">
              {otros.map(([slug, h]) => (
                <li key={slug}>
                  <Link href={`/servicios/${slug}`} style={tinta({ "--h": h })}>
                    <h3>{services.find((s) => s.slug === slug)!.shortTitle}</h3>
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="bloque" style={{ paddingTop: 0 }} id="preguntas">
          <div className="dentro dos">
            <h2>Lo que nos preguntan</h2>
            <Preguntas lista={faqs} />
          </div>
        </section>
      </div>

      <section className="esc" id="contacto" {...parada("blanco", "#0b5fea", "#ffffff")}>
        <div className="dentro">
          <div className="copia">
            <h2>¿Armamos la tuya?</h2>
            <p>El diagnóstico no cuesta.</p>
            <div className="botones">
              <BotonWhats mensaje="Hola PrimeTech, quiero cotizar un proyecto." />
              <Link href="/contacto" className="boton blanco">
                Mandar un mensaje
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
