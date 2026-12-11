import type { Metadata } from "next";
import Image from "next/image";
import { CierrePD } from "@/components/site/CierrePD";
import { BotonWhats, Lema, tinta } from "@/components/site/Piezas";

export const metadata: Metadata = {
  title: { absolute: "Diseño para redes sociales en Guadalajara | Prime Design" },
  alternates: { canonical: "/prime-design/marketing" },
  description: "Publicaciones, historias, promociones y campañas locales diseñadas con la imagen de tu negocio.",
};

const incluye = ["Publicaciones e historias con tu imagen", "Promociones y anuncios locales", "Calendario de lo que sale y cuándo", "El mismo diseño listo para imprimir"];

export default function MarketingPage() {
  return (
    <>
      <section className="franja" style={tinta({ "--f": "var(--cian)", "--t": "#14121f" })}>
        <div className="dentro" style={{ paddingBlock: "9.5rem 4rem", display: "grid", gap: "2rem", justifyItems: "start" }}>
          <h1>
            <Lema>Publica algo que sí detenga el dedo.</Lema>
          </h1>
          <BotonWhats mensaje="Hola Prime Design, quiero diseño para mis redes." />
        </div>
      </section>
      <section className="tablero" aria-hidden="true">
        {[
          ["volantes", "#ffd60a"],
          ["pines", "#2a1a8a"],
          ["lona", "#ffc4da"],
          ["display", "#ff2e7e"],
        ].map(([p, c]) => (
          <div key={p} style={tinta({ "--c": c })}>
            <Image src={`/pd/${p}.webp`} alt="" width={900} height={900} sizes="(max-width: 760px) 50vw, 25vw" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          </div>
        ))}
      </section>
      <section className="bloque">
        <div className="dentro dos">
          <h2>Qué hacemos</h2>
          <ul className="lista">
            {incluye.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </section>
      <CierrePD titulo="¿Qué publicamos primero?" mensaje="Hola Prime Design, quiero diseño para mis redes." />
    </>
  );
}
