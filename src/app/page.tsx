import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Gamepad2 } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { SeasonDecor } from "@/components/experience/SeasonDecor";
import { Cierre, Cubos, Demi, Hex, Marco, whatsappUrl } from "@/components/site/Marca";
import { automationProjects, processSteps, services } from "@/lib/site";
import { featuredShowcase } from "@/lib/showcase";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const faqs: [string, string][] = [
  [
    "¿Cuánto cuesta una página web para mi negocio en Guadalajara?",
    "Depende del alcance: una landing cuesta menos que un sitio con catálogo, portal o panel administrable. Te damos una cotización cerrada después de un diagnóstico corto y sin costo.",
  ],
  [
    "¿Cuánto tarda en estar lista?",
    "Una landing puede estar en una a dos semanas; sitios con catálogo, portales o integraciones se entregan por etapas con avances visibles.",
  ],
  [
    "¿Pueden conectar un chatbot de WhatsApp con IA a mi negocio?",
    "Sí. Implementamos bots con IA conectados a WhatsApp, Instagram y Facebook, entrenados con tu información y con traspaso a una persona cuando hace falta.",
  ],
  [
    "¿Cómo son los pagos?",
    "En proyectos mayores a $2,500 MXN trabajamos 50% de anticipo y 50% al terminar, con 7 días hábiles de ajustes incluidos.",
  ],
];

const otros = ["venta-equipos", "reparacion-equipo", "infraestructura", "nube"];

export default function HomePage() {
  const whatsapp = whatsappUrl("Hola PrimeTech, quiero cotizar un proyecto.");
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return (
    <div className="m">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <section className="m-hero">
        <Cubos />
        <SeasonDecor />
        <div className="m-in m-home">
          <div className="m-home-copy">
            <h1>Tu negocio en internet, bien hecho.</h1>
            <p>
              Hacemos sitios web, chatbots con IA y automatizaciones para negocios de Guadalajara y de todo México. Sabes
              el precio y la fecha antes de empezar.
            </p>
            <div className="m-btns">
              <a href={whatsapp} target="_blank" rel="noreferrer" className="m-btn">
                <FaWhatsapp size={20} /> Cotizar por WhatsApp
              </a>
              <a href="#proyectos" className="m-btn linea">
                Ver proyectos
              </a>
            </div>
          </div>
          <div className="m-escena">
            <Hex />
            <Marco slug="constructora-444" alt="Sitio de Constructora 4:44" className="a" sizes="300px" priority />
            <Demi pose="saluda" priority />
            <Marco slug="abisai-handbags" alt="Sitio de Abisai Handbags" className="b" sizes="300px" priority />
          </div>
        </div>
      </section>

      <section className="m-sec" id="servicios">
        <div className="m-in">
          <h2>Tres formas de conseguir más clientes</h2>
          <div className="m-serv">
            <Link href="/servicios/sitios-web" className="grande">
              <div>
                <h3>Sitios web que venden</h3>
                <p>Hechos a la medida de tu negocio, rápidos en el celular, listos para Google y con WhatsApp a un toque.</p>
                <span className="m-link">
                  Ver sitios web <ArrowRight size={18} />
                </span>
              </div>
              <Marco slug="flotilla-nacional" alt="Sitio de Flotilla Nacional" sizes="(max-width: 980px) 90vw, 600px" />
            </Link>
            <Link href="/servicios/chatbots-agentes-ia">
              <h3>Chatbots con IA</h3>
              <p>Contestan a cualquier hora en WhatsApp, Instagram y tu página, y te pasan al cliente cuando ya quiere comprar.</p>
              <div className="m-chat" aria-label="Ejemplo de conversación">
                <span className="yo">¿Tienen servicio el sábado?</span>
                <span>Sí, de 9 a 2. ¿Te aparto un lugar?</span>
              </div>
            </Link>
            <Link href="/servicios/automatizaciones">
              <h3>Automatizaciones</h3>
              <p>Lo que hoy copias a mano pasa solo de un lugar a otro, y nadie se queda sin seguimiento.</p>
              <ul className="m-cadena" style={{ marginTop: "0.8rem" }}>
                {["Formulario", "Tu CRM", "WhatsApp"].map((s, i, l) => (
                  <li key={s}>
                    <span>{s}</span>
                    {i < l.length - 1 && <ArrowRight size={18} aria-hidden="true" />}
                  </li>
                ))}
              </ul>
            </Link>
          </div>
          <p className="m-tambien">
            También hacemos:
            {services
              .filter((s) => otros.includes(s.slug))
              .map((s) => (
                <Link key={s.slug} href={`/servicios/${s.slug}`} className="m-link">
                  {s.shortTitle}
                </Link>
              ))}
          </p>
        </div>
      </section>

      <section className="m-sec m-oscuro" id="proyectos">
        <div className="m-in">
          <h2>Trabajo real, de clientes reales</h2>
          <div className="m-proy">
            {featuredShowcase.map((p, i) => (
              <article key={p.slug}>
                <a href={p.url} target="_blank" rel="noreferrer">
                  <Marco slug={p.slug} alt={`Captura del sitio ${p.title}`} sizes={i < 2 ? "(max-width: 620px) 92vw, 580px" : "(max-width: 620px) 92vw, 380px"} />
                  <h3>
                    {p.title} <ArrowUpRight size={18} aria-label="(abre el sitio)" />
                  </h3>
                </a>
                <p>{p.category}</p>
              </article>
            ))}
          </div>
          <div className="m-juego">
            <div>
              <h3>Nuestro portafolio también es un videojuego</h3>
              <p>Camina por la calle, entra a cada proyecto y encuentra los premios escondidos.</p>
            </div>
            <Link href="/portafolio?vista=juego" className="m-btn tinta">
              <Gamepad2 size={20} /> Jugar
            </Link>
          </div>
        </div>
      </section>

      <section className="m-sec" id="automatizaciones">
        <div className="m-in">
          <h2>Procesos que ya trabajan solos</h2>
          <div className="m-auto">
            {automationProjects.map((p) => (
              <article key={p.title}>
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.result}</p>
                  <small>{p.client}</small>
                </div>
                <ol className="m-cadena" aria-label={`Pasos para ${p.client}`}>
                  {p.steps.map((s, i) => (
                    <li key={s}>
                      <span>{s}</span>
                      {i < p.steps.length - 1 && <ArrowRight size={18} aria-hidden="true" />}
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="m-sec m-suave" id="proceso">
        <div className="m-in">
          <h2>Cómo trabajamos contigo</h2>
          <ol className="m-pasos">
            {processSteps.map((step, i) => (
              <li key={step.title}>
                <b aria-hidden="true">{i + 1}</b>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="m-sec" id="preguntas">
        <div className="m-in m-faq">
          <h2>Lo que más nos preguntan</h2>
          <div>
            {faqs.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Cierre>
        <ul>
          <li>
            <Check size={20} /> Diagnóstico sin costo
          </li>
          <li>
            <Check size={20} /> Mitad al iniciar, mitad al entregar
          </li>
          <li>
            <Check size={20} /> 7 días hábiles de ajustes
          </li>
        </ul>
      </Cierre>
    </div>
  );
}
