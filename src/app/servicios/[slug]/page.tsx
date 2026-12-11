import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { Cierre, Cubos, Hex, Marco, whatsappUrl } from "@/components/site/Marca";
import { paymentPolicy, processSteps, serviceBySlug, services } from "@/lib/site";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return services.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const service = serviceBySlug((await params).slug);
  if (!service) {
    return { title: "Servicio no encontrado" };
  }
  return {
    title: `${service.title} en Guadalajara`,
    description: service.summary,
    alternates: { canonical: `/servicios/${service.slug}` },
  };
}

export default async function ServiceDetailPage({ params }: PageProps) {
  const service = serviceBySlug((await params).slug);
  if (!service) {
    notFound();
  }
  const Icon = service.icon;
  const mensaje = `Hola PrimeTech, quiero cotizar ${service.title}.`;

  return (
    <div className="m">
      <section className="m-hero">
        <Cubos />
        <div className="m-in m-page dos">
          <div>
            <Link href="/servicios" className="m-back">
              <ArrowLeft size={18} /> Todos los servicios
            </Link>
            <h1>{service.title}</h1>
            <p>{service.summary}</p>
            <div className="m-btns">
              <a className="m-btn" href={whatsappUrl(mensaje)} target="_blank" rel="noreferrer">
                <FaWhatsapp size={20} /> Cotizar por WhatsApp
              </a>
              <Link href="/contacto" className="m-btn linea">
                Agendar diagnóstico
              </Link>
            </div>
          </div>
          {service.slug === "sitios-web" ? (
            <Marco slug="constructora-444" alt="Sitio de Constructora 4:44, hecho por PrimeTech" sizes="(max-width: 980px) 92vw, 520px" priority />
          ) : (
            <div className="m-icono" aria-hidden="true">
              <Hex />
              <Icon size={110} strokeWidth={1.6} />
            </div>
          )}
        </div>
      </section>

      <section className="m-sec">
        <div className="m-in m-detalle">
          <div>
            <h2>Qué incluye</h2>
            <ul className="m-checks">
              {service.deliverables.map((item) => (
                <li key={item}>
                  <Check size={22} strokeWidth={3} /> {item}
                </li>
              ))}
            </ul>
          </div>
          <aside className="m-nota-caja">
            <h2>Qué ganas</h2>
            <ul className="m-checks">
              {service.outcomes.map((outcome) => (
                <li key={outcome}>
                  <Check size={22} strokeWidth={3} /> {outcome}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <section className="m-sec m-suave">
        <div className="m-in">
          <h2>Cómo lo hacemos</h2>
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

      <section className="m-sec">
        <div className="m-in m-faq">
          <h2>Antes de cotizar</h2>
          <div>
            {service.faq.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
            <details>
              <summary>¿Cómo se paga?</summary>
              <p>{paymentPolicy.join(" ")}</p>
            </details>
          </div>
        </div>
      </section>

      <Cierre title={service.slug === "sitios-web" ? "Empecemos tu página." : undefined} mensaje={mensaje}>
        <p>El diagnóstico no cuesta y te contestamos con los siguientes pasos.</p>
      </Cierre>
    </div>
  );
}
