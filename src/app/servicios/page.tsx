import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Figura } from "@/components/escena/Figura";
import { Cierre, Lema, tinta } from "@/components/site/Piezas";
import { services } from "@/lib/site";
import { figuraServicio, ordenServicios } from "@/lib/figuras";

export const metadata: Metadata = {
  title: "Servicios: páginas web, chatbots con IA y automatización",
  description: "Sitios web, chatbots con IA, automatizaciones, equipos, redes, nube y soporte para negocios en Guadalajara y todo México.",
  alternates: { canonical: "/servicios" },
};

export default function ServicesPage() {
  return (
    <div className="sitio">
      <section className="cabeza" style={tinta({ "--f": "var(--amarillo)" })}>
        <Figura forma="logo" />
        <div className="dentro">
          <div className="copia">
            <h1>
              <Lema>¿Qué le falta a tu negocio?</Lema>
            </h1>
          </div>
        </div>
      </section>
      <section className="bloque">
        <div className="dentro">
          <ul className="gigantes">
            {ordenServicios.map((slug) => {
              const s = services.find((x) => x.slug === slug)!;
              const f = figuraServicio[slug].fondo;
              return (
                <li key={slug}>
                  <Link href={`/servicios/${slug}`} style={tinta({ "--h": f === "#0b5fea" || f === "#0a3cb4" ? "#a9c6ff" : f === "#ffffff" ? "#dce8ff" : f })}>
                    <div>
                      <h2>{s.shortTitle}</h2>
                      <p>{s.hook}</p>
                    </div>
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <Cierre titulo="¿No sabes cuál? Te decimos." mensaje="Hola PrimeTech, no sé qué servicio necesito y quiero que me orienten." />
    </div>
  );
}
