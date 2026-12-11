import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Capas } from "@/components/site/Capas";
import { CierrePD } from "@/components/site/CierrePD";
import { BotonWhats, Lema, Telefono, tinta } from "@/components/site/Piezas";
import { familias, invitaciones } from "@/lib/prime-design";

export const metadata: Metadata = {
  title: { absolute: "Impresión y diseño en Guadalajara: lonas, tarjetas y playeras | Prime Design" },
  alternates: { canonical: "/prime-design" },
  description: "Lonas, tarjetas, playeras, viniles, volantes, tazas e invitaciones web. Diseño e impresión para negocios y eventos en Guadalajara.",
  openGraph: { title: "Prime Design", description: "Diseño e impresión en Guadalajara.", images: [{ url: "/marca/compartir-pd.jpg", width: 1200, height: 630, alt: "Prime Design: diseño e impresión" }] },
};

/** [pieza, x, y, ancho, profundidad, plano] en computadora y [x, y, ancho] en celular. */
const capas: [string, string, string, string, number, number, string, string, string][] = [
  ["lona", "55%", "13%", "41%", -14, 1, "30%", "15%", "72%"],
  ["rollup", "48.5%", "17%", "11.5%", -26, 1, "3%", "12%", "25%"],
  ["playera", "61%", "39%", "29%", 22, 2, "40%", "30%", "58%"],
  ["taza", "47%", "62%", "17%", 42, 3, "2%", "39%", "36%"],
  ["tarjetas", "79%", "61%", "20%", 58, 3, "62%", "49%", "40%"],
];
const riel = ["tarjetas", "playera", "lona", "vinil", "taza", "volantes", "stickers"].map((p) => familias.find((f) => f.pieza === p)!);

export default function PrimeDesignPage() {
  return (
    <>
      <Capas as="section" className="pd-inicio">
        {capas.map(([p, x, y, w, d, z, xm, ym, wm], i) => (
          <div className="capa" key={p} style={tinta({ "--x": x, "--y": y, "--w": w, "--d": d, "--z": z, "--i": i, "--xm": xm, "--ym": ym, "--wm": wm })}>
            <Image className="pieza" src={`/pd/${p}.webp`} alt="" width={1000} height={900} sizes="(max-width: 980px) 70vw, 42vw" priority={i < 3} />
          </div>
        ))}
        <div className="dentro">
          <h1>
            <Lema>Tu idea, impresa.</Lema>
          </h1>
          <div className="botones">
            <BotonWhats mensaje="Hola Prime Design, quiero una cotización de diseño o impresión." />
            <Link href="/prime-design/catalogo" className="boton blanco">
              Ver catálogo
            </Link>
          </div>
        </div>
      </Capas>

      <section className="riel" aria-label="Lo que más imprimimos" style={tinta({ "--n": riel.length })}>
        <div>
          <ul>
            {riel.map((f) => (
              <li key={f.pieza} style={tinta({ "--c": f.tono, "--t": f.texto ?? "#14121f" })}>
                <div className="marco">
                  <Image src={`/pd/${f.pieza}.webp`} alt={`${f.titulo} impresas por Prime Design`} width={1000} height={900} sizes="(max-width: 980px) 80vw, 55vw" />
                </div>
                <h2>{f.titulo}</h2>
                <Link href={`/prime-design/catalogo#${f.pieza}`} aria-label={`Ver ${f.titulo.toLowerCase()} en el catálogo`} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="franja" style={tinta({ "--f": "#fff" })}>
        <div className="dentro bloque" style={{ paddingBottom: 0, display: "flex", flexWrap: "wrap", gap: "2rem", alignItems: "end", justifyContent: "space-between" }}>
          <h2 style={{ maxWidth: "12ch" }}>Invitaciones que se abren en el celular</h2>
          <Link href="/prime-design/portafolio" className="boton">
            Ver invitaciones
          </Link>
        </div>
        <div className="dentro" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "clamp(0.7rem, 4vw, 5rem)", overflow: "clip", paddingTop: "4rem" }}>
          {invitaciones.slice(0, 3).map((v, i) => (
            <div key={v.slug} className="sube" style={{ maxWidth: "23rem", width: "100%", justifySelf: "center", marginTop: ["0", "4rem", "1.6rem"][i], marginBottom: "-6rem" }}>
              <Telefono slug={v.slug} alt={`Invitación web de ${v.titulo}`} />
            </div>
          ))}
        </div>
      </section>

      <section className="pd-dos">
        <Link href="/prime-design/branding" style={tinta({ "--c": "var(--rosa)", "--t": "#14121f" })}>
          <h2>Tu marca</h2>
          <Image src="/pd/folder.webp" alt="" width={900} height={1000} sizes="(max-width: 760px) 80vw, 30rem" />
        </Link>
        <Link href="/prime-design/marketing" style={tinta({ "--c": "var(--cian)", "--t": "#14121f" })}>
          <h2>Tus redes</h2>
          <Image src="/pd/stickers.webp" alt="" width={1000} height={1000} sizes="(max-width: 760px) 80vw, 30rem" />
        </Link>
      </section>
      <CierrePD />
    </>
  );
}
