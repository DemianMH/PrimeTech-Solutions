import type { Metadata } from "next";
import Image from "next/image";
import { CierrePD } from "@/components/site/CierrePD";
import { BotonWhats, Lema, tinta } from "@/components/site/Piezas";

export const metadata: Metadata = {
  title: { absolute: "Diseño de logotipo y marca en Guadalajara | Prime Design" },
  alternates: { canonical: "/prime-design/branding" },
  description: "Logotipo, colores, tipografía y papelería para que tu negocio se vea igual en redes, impresos y ventas.",
};

const incluye = ["Logotipo en todas sus versiones", "Colores y letras definidos", "Guía para usarlo bien", "Tarjetas, hojas y piezas para vender"];

export default function BrandingPage() {
  return (
    <>
      <section className="franja" style={tinta({ "--f": "var(--rosa)", "--t": "#14121f" })}>
        <div className="dentro" style={{ paddingBlock: "9.5rem 4rem", display: "grid", gap: "2rem", justifyItems: "start" }}>
          <h1>
            <Lema>Que te reconozcan sin leerte.</Lema>
          </h1>
          <BotonWhats mensaje="Hola Prime Design, quiero diseñar mi marca." />
        </div>
      </section>
      <section className="tablero" aria-hidden="true">
        {/* eslint-disable @next/next/no-img-element */}
        <div style={tinta({ "--c": "#fff" })}><img src="/marca/prime-design-simbolo.svg" alt="" width={400} height={400} loading="lazy" /></div>
        <div style={tinta({ "--c": "var(--uva)" })}><img src="/marca/prime-design-simbolo-claro.svg" alt="" width={400} height={400} loading="lazy" /></div>
        <div style={tinta({ "--c": "var(--sol)" })}><b>Aa</b></div>
        <div style={tinta({ "--c": "var(--cian)" })}><Image src="/pd/tarjetas.webp" alt="" width={900} height={900} sizes="25vw" /></div>
        <div style={tinta({ "--c": "var(--cian)" })}><b>pd</b></div>
        <div style={tinta({ "--c": "#ffc4da" })}><Image src="/pd/hojas.webp" alt="" width={900} height={900} sizes="25vw" /></div>
        <div style={tinta({ "--c": "var(--sol)" })}><Image src="/pd/playera.webp" alt="" width={900} height={900} sizes="25vw" /></div>
        <div style={tinta({ "--c": "var(--rosa)" })}><img src="/marca/prime-design-simbolo-claro.svg" alt="" width={400} height={400} loading="lazy" /></div>
        {/* eslint-enable @next/next/no-img-element */}
      </section>
      <section className="bloque">
        <div className="dentro dos">
          <h2>Qué te llevas</h2>
          <ul className="lista">
            {incluye.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </section>
      <CierrePD titulo="Dale cara a tu negocio." mensaje="Hola Prime Design, quiero diseñar mi marca." />
    </>
  );
}
