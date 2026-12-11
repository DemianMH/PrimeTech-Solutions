import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CierrePD } from "@/components/site/CierrePD";
import { Lema, tinta } from "@/components/site/Piezas";
import { familias, productosDe } from "@/lib/prime-design";

export const metadata: Metadata = {
  title: { absolute: "Catálogo de impresión: lonas, viniles, tarjetas y más | Prime Design" },
  alternates: { canonical: "/prime-design/catalogo" },
  description: "Catálogo de lonas, viniles, tarjetas, volantes, promocionales, papelería y acabados. Elige uno y pide tu cotización por WhatsApp.",
};

export default function DesignCatalogPage() {
  return (
    <>
      <section className="franja" style={tinta({ "--f": "var(--sol)" })}>
        <div className="dentro" style={{ paddingBlock: "9rem 3rem", display: "grid", gap: "2rem" }}>
          <h1>
            <Lema>¿Qué vas a imprimir?</Lema>
          </h1>
          <nav className="indice" aria-label="Productos">
            {familias.map((f) => (
              <a key={f.pieza} href={`#${f.pieza}`}>
                {f.titulo}
              </a>
            ))}
          </nav>
        </div>
      </section>
      <div className="catalogo">
        {familias.map((f, i) => (
          <section key={f.pieza} id={f.pieza} className="familia" style={tinta({ "--c": f.tono, "--t": f.texto ?? "#14121f" })}>
            <div className="marco">
              <Image src={`/pd/${f.pieza}.webp`} alt={`${f.titulo} de Prime Design`} width={900} height={900} sizes="(max-width: 640px) 90vw, (max-width: 980px) 45vw, 30vw" priority={i < 2} />
            </div>
            <h2>{f.titulo}</h2>
            <ul>
              {productosDe(f).map((p) => (
                <li key={p.slug}>
                  <Link href={`/prime-design/catalogo/${p.slug}`}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="familia" style={tinta({ "--c": "var(--negro)", "--t": "#fff", alignContent: "center", gridTemplateRows: "auto" })}>
          <h2>¿No lo ves? Pregúntanos.</h2>
        </section>
      </div>
      <CierrePD />
    </>
  );
}
