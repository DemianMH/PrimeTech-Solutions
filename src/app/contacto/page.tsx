import type { Metadata } from "next";
import { Mail, MapPin } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { ContactForm } from "@/components/site/ContactForm";
import { Lema, tinta } from "@/components/site/Piezas";
import { paymentPolicy, siteConfig, whatsappUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Cuéntale a PrimeTech Solutions qué necesita tu negocio: sitio web, chatbot, automatización, equipo o soporte. Guadalajara, Jalisco.",
  alternates: { canonical: "/contacto" },
};

export default function ContactPage() {
  return (
    <div className="sitio">
      <section className="franja" style={tinta({ "--f": "var(--amarillo)" })}>
        <div className="dentro contacto">
          <div className="copia">
            <h1 style={{ fontSize: "clamp(2.9rem, 6.6vw, 7.6rem)" }}>
              <Lema>Cuéntanos tu idea.</Lema>
            </h1>
            <ul className="vias">
              <li>
                <a href={whatsappUrl("Hola PrimeTech, quiero un diagnóstico para mi negocio.")} target="_blank" rel="noreferrer">
                  <FaWhatsapp size={24} aria-hidden="true" /> 33 3062 0287
                </a>
              </li>
              <li>
                <a href={`mailto:${siteConfig.email}?subject=${encodeURIComponent("Quiero cotizar un proyecto")}`}>
                  <Mail size={24} aria-hidden="true" /> {siteConfig.email}
                </a>
              </li>
              <li>
                <span>
                  <MapPin size={24} aria-hidden="true" /> {siteConfig.location}
                </span>
              </li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </section>
      <section className="bloque">
        <div className="dentro dos">
          <h2>Cómo se paga</h2>
          <ul className="lista">
            {paymentPolicy.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
