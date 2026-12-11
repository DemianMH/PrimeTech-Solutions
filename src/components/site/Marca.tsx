import Image from "next/image";
import type { ReactNode } from "react";
import { siteConfig } from "@/lib/site";

export const whatsappUrl = (text: string) => `https://wa.me/${siteConfig.phone}?text=${encodeURIComponent(text)}`;

/** Hexágono de puntas redondeadas: la forma del logo. Toma el color del texto. */
export function Hex() {
  return (
    <svg className="hex" viewBox="0 0 100 112" aria-hidden="true">
      <path d="M50 8 92 32v48L50 104 8 80V32Z" fill="currentColor" stroke="currentColor" strokeWidth="14" strokeLinejoin="round" />
    </svg>
  );
}

/** Cubos de línea del logo, como fondo de las franjas azules. */
export function Cubos() {
  return (
    <svg className="m-cubos" aria-hidden="true">
      <defs>
        <pattern id="cubos" width="156" height="270" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="3">
            <path d="M78 0v90L0 135l-78-45M78 90l78 45v90l-78 45-78-45v-90l78-45ZM78 180v90M78 180 0 135M78 180l78-45M156 135l78-45" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#cubos)" />
    </svg>
  );
}

/** Demi, la cara de PrimeTech en los videos. */
export function Demi({ pose, priority }: { pose: "saluda" | "explica"; priority?: boolean }) {
  return <Image className="demi" src={`/marca/demi-${pose}.webp`} alt="" width={645} height={1200} sizes="(max-width: 980px) 60vw, 480px" priority={priority} />;
}

/** Captura real de un sitio dentro de una ventana de navegador. */
export function Marco({ slug, alt, className = "", sizes, priority }: { slug: string; alt: string; className?: string; sizes: string; priority?: boolean }) {
  return (
    <div className={`m-marco ${className}`}>
      <Image src={`/portafolio/live/${slug}-desktop.jpg`} alt={alt} width={720} height={2400} sizes={sizes} priority={priority} />
    </div>
  );
}

export function Cierre({ title = "Cuéntanos qué necesita tu negocio.", mensaje = "Hola PrimeTech, quiero cotizar un proyecto.", children }: { title?: string; mensaje?: string; children: ReactNode }) {
  return (
    <section className="m-cierre" id="contacto">
      <div className="m-in">
        <div className="copy">
          <h2>{title}</h2>
          {children}
          <div className="m-btns">
            <a className="m-btn tinta" href={whatsappUrl(mensaje)} target="_blank" rel="noreferrer">
              Escribir por WhatsApp
            </a>
            <a className="m-btn borde" href="/contacto">
              Mandar un mensaje
            </a>
          </div>
        </div>
      </div>
      <Demi pose="explica" />
    </section>
  );
}
