import Image from "next/image";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { whatsappUrl } from "@/lib/site";

export const tinta = (vars: Record<string, string | number>) => vars as CSSProperties;

/** Título cuyas palabras entran una por una, como piezas. */
export function Lema({ children }: { children: string }) {
  return children.split(" ").map((p, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="lema" style={tinta({ "--i": i })}>
        {p}
      </span>
    </Fragment>
  ));
}

/** El sitio completo del cliente dentro de una ventana; avanza con el scroll de la página. */
export function Ventana({ slug, alt, sizes = "(max-width: 760px) 92vw, 60vw", priority }: { slug: string; alt: string; sizes?: string; priority?: boolean }) {
  return (
    <div className="ventana corre">
      <Image src={`/obra/${slug}-largo.webp`} alt={alt} width={1024} height={3072} sizes={sizes} priority={priority} />
    </div>
  );
}

export function Telefono({ slug, alt = "" }: { slug: string; alt?: string }) {
  return (
    <div className="telefono corre">
      <Image src={`/obra/${slug}-cel-largo.webp`} alt={alt} width={512} height={2048} sizes="(max-width: 760px) 28vw, 18vw" />
    </div>
  );
}

export function BotonWhats({ mensaje, children = "Cotizar por WhatsApp", tono = "" }: { mensaje: string; children?: ReactNode; tono?: string }) {
  return (
    <a className={`boton ${tono}`} href={whatsappUrl(mensaje)} target="_blank" rel="noreferrer">
      <FaWhatsapp size={21} aria-hidden="true" /> {children}
    </a>
  );
}

export function Preguntas({ lista }: { lista: string[][] }) {
  return (
    <div className="preguntas">
      {lista.map(([p, r]) => (
        <details key={p}>
          <summary>{p}</summary>
          <p>{r}</p>
        </details>
      ))}
    </div>
  );
}

/** Franja azul con la que termina cada página, justo antes del pie. */
export function Cierre({ titulo = "¿Armamos la tuya?", mensaje = "Hola PrimeTech, quiero cotizar un proyecto." }: { titulo?: string; mensaje?: string }) {
  return (
    <section className="franja bloque" style={tinta({ "--f": "var(--azul)", "--t": "#fff", paddingBottom: "clamp(3rem,6vw,6rem)" })}>
      <div className="dentro" style={{ display: "grid", gap: "2.4rem", justifyItems: "start" }}>
        <h2>{titulo}</h2>
        <div className="botones">
          <BotonWhats mensaje={mensaje} />
          <a className="boton blanco" href="/contacto">
            Mandar un mensaje
          </a>
        </div>
      </div>
    </section>
  );
}
