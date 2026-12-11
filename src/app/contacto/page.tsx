import type { Metadata } from "next";
import { Mail, MapPin } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { ContactForm } from "@/components/site/ContactForm";
import { Cubos, whatsappUrl } from "@/components/site/Marca";
import { paymentPolicy, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Cuéntale a PrimeTech Solutions qué necesita tu negocio: sitio web, chatbot, automatización, equipo o soporte. Guadalajara, Jalisco.",
  alternates: { canonical: "/contacto" },
};

export default function ContactPage() {
  return (
    <div className="m">
      <section className="m-hero">
        <Cubos />
        <div className="m-in m-contacto">
          <div>
            <h1>Cuéntanos qué necesitas.</h1>
            <p>Dinos qué quieres resolver y para cuándo. Te contestamos con los siguientes pasos para cotizar.</p>
            <ul className="m-vias">
              <li>
                <a href={whatsappUrl("Hola PrimeTech, quiero un diagnóstico para mi negocio.")} target="_blank" rel="noreferrer">
                  <FaWhatsapp size={22} /> 33 3062 0287
                </a>
              </li>
              <li>
                <a href={`mailto:${siteConfig.email}?subject=${encodeURIComponent("Quiero cotizar un proyecto")}`}>
                  <Mail size={22} /> {siteConfig.email}
                </a>
              </li>
              <li>
                <span>
                  <MapPin size={22} /> {siteConfig.location}
                </span>
              </li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </section>
      <section className="m-sec">
        <div className="m-in m-faq">
          <h2>Cómo se paga</h2>
          <ul className="m-checks" style={{ listStyle: "disc", paddingLeft: "1.2rem" }}>
            {paymentPolicy.map((item) => (
              <li key={item} style={{ display: "list-item" }}>{item}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
