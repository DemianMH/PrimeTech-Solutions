import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Cierre, Cubos } from "@/components/site/Marca";
import { services } from "@/lib/site";

export const metadata: Metadata = {
  title: "Servicios",
  description: "Sitios web, chatbots con IA, automatizaciones, equipos, redes, nube y soporte para negocios en Guadalajara y todo México.",
  alternates: { canonical: "/servicios" },
};

/** Primero lo que más se vende. */
const orden = ["sitios-web", "chatbots-agentes-ia", "automatizaciones", "venta-equipos", "reparacion-equipo", "infraestructura", "nube", "cctv"];

export default function ServicesPage() {
  const lista = [...services].sort((a, b) => orden.indexOf(a.slug) - orden.indexOf(b.slug));
  return (
    <div className="m">
      <section className="m-hero">
        <Cubos />
        <div className="m-in m-page">
          <h1>¿Qué necesita tu negocio?</h1>
          <p>Entra al servicio que te interesa. Ahí ves qué incluye, cómo se paga y las preguntas más comunes.</p>
        </div>
      </section>
      <section className="m-sec">
        <div className="m-in m-lista">
          {lista.map((service) => {
            const Icon = service.icon;
            return (
              <Link href={`/servicios/${service.slug}`} key={service.slug}>
                <span className="m-hex" aria-hidden="true">
                  <Icon size={32} />
                </span>
                <div>
                  <h2>{service.title}</h2>
                  <p>{service.summary}</p>
                </div>
                <ArrowRight size={26} aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </section>
      <Cierre title="¿No sabes cuál te conviene?">
        <p>Cuéntanos qué te está costando trabajo y te decimos por dónde empezar.</p>
      </Cierre>
    </div>
  );
}
