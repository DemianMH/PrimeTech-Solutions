import type { Metadata } from "next";
import Link from "next/link";
import { FaYoutube } from "react-icons/fa";
import { Cierre, Cubos, Demi, Hex, Marco } from "@/components/site/Marca";
import { featuredShowcase } from "@/lib/showcase";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Nosotros",
  description: "PrimeTech Solutions: agencia de Guadalajara que hace sitios web, chatbots con IA y automatizaciones, explicados en palabras sencillas.",
  alternates: { canonical: "/nosotros" },
};

const valores: [string, string][] = [
  ["Primero el problema", "No vendemos tecnología por moda. Revisamos qué te está costando dinero o tiempo y, si algo no lo necesitas, te lo decimos."],
  ["Avances que puedes ver", "Entregamos por partes. Ves cómo va tu proyecto y pides cambios a tiempo, no hasta el final."],
  ["Tu información, cuidada", "Accesos, respaldos y permisos quedan ordenados desde el primer día."],
  ["Palabras sencillas", "Al terminar sabes usar lo que te entregamos, sin tecnicismos y sin depender de nosotros para todo."],
];

export default function AboutPage() {
  return (
    <div className="m">
      <section className="m-hero">
        <Cubos />
        <div className="m-in m-page dos">
          <div>
            <h1>Tecnología de Guadalajara, explicada en claro.</h1>
            <p>
              En PrimeTech Solutions ayudamos a negocios que quieren verse profesionales, contestar rápido y trabajar con
              herramientas que sí entienden.
            </p>
            <Link href="/portafolio" className="m-btn">
              Ver lo que hemos hecho
            </Link>
          </div>
          <div className="m-busto">
            <Hex />
            <Demi pose="saluda" priority />
          </div>
        </div>
      </section>

      <section className="m-sec">
        <div className="m-in">
          <h2>Así trabajamos</h2>
          <div className="m-valores">
            {valores.map(([title, text]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="m-sec m-oscuro">
        <div className="m-in">
          <h2>Algunos negocios con los que trabajamos</h2>
          <div className="m-proy tres">
            {featuredShowcase.slice(2, 5).map((p) => (
              <article key={p.slug}>
                <a href={p.url} target="_blank" rel="noreferrer">
                  <Marco slug={p.slug} alt={`Captura del sitio ${p.title}`} sizes="(max-width: 620px) 92vw, 380px" />
                  <h3>{p.title}</h3>
                </a>
                <p>{p.category}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="m-sec m-suave">
        <div className="m-in m-faq">
          <h2>¿Y quién es Demi?</h2>
          <div style={{ display: "grid", gap: "1.2rem", justifyItems: "start" }}>
            <p className="m-lead">
              Demi es la cara de nuestros videos. Cada semana explica trucos del celular, alertas de seguridad y cosas de
              tecnología que le sirven a cualquiera, en menos de un minuto.
            </p>
            <a className="m-link" href={siteConfig.youtube} target="_blank" rel="noreferrer">
              <FaYoutube size={20} /> Ver los videos en YouTube
            </a>
          </div>
        </div>
      </section>

      <Cierre title="Platiquemos de tu negocio.">
        <p>El diagnóstico no cuesta. Tú nos cuentas, nosotros te decimos por dónde empezar.</p>
      </Cierre>
    </div>
  );
}
