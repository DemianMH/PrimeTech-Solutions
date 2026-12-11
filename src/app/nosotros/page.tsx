import type { Metadata } from "next";
import Link from "next/link";
import { Figura } from "@/components/escena/Figura";
import { Cierre, Lema, tinta } from "@/components/site/Piezas";

export const metadata: Metadata = {
  title: "Nosotros: agencia de páginas web en Guadalajara",
  description: "PrimeTech Solutions: agencia de Guadalajara que hace sitios web, chatbots con IA y automatizaciones, explicados en palabras sencillas.",
  alternates: { canonical: "/nosotros" },
};

const valores: [string, string][] = [
  ["Primero el problema", "Si algo no lo necesitas, te lo decimos."],
  ["Avances que se ven", "Entregamos por partes y pides cambios a tiempo."],
  ["Tu información, cuidada", "Accesos y respaldos en orden desde el primer día."],
  ["Palabras sencillas", "Al terminar sabes usar lo que te entregamos."],
];

export default function AboutPage() {
  return (
    <div className="sitio">
      <section className="cabeza" style={tinta({ "--f": "#8cc4ff" })}>
        <Figura forma="blanco" />
        <div className="dentro">
          <div className="copia">
            <h1>
              <Lema>Tecnología de Guadalajara, en claro.</Lema>
            </h1>
            <p>Hacemos que los negocios se vean profesionales y contesten rápido.</p>
            <Link href="/portafolio" className="boton tinta">
              Ver lo que hemos hecho
            </Link>
          </div>
        </div>
      </section>
      <section className="bloque">
        <div className="dentro dos">
          <h2>Así trabajamos</h2>
          <ul className="lista">
            {valores.map(([t, x]) => (
              <li key={t}>
                <div>
                  <h3>{t}</h3>
                  <p style={{ fontWeight: 450, marginTop: "0.3rem" }}>{x}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Cierre titulo="Platícanos tu idea." />
    </div>
  );
}
