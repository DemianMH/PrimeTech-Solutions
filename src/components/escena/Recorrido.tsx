"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SitioEscena } from "./motor-recorrido";

export type SitioRecorrido = SitioEscena & { titulo: string; giro: string; url: string };

/** Fondo y lienzo fijos detrás de la portada. */
export function Lienzo({ sitios }: { sitios: SitioEscena[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fondo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cerrar: (() => void) | undefined;
    let vivo = true;
    const raiz = document.documentElement;
    const empezar = () =>
      import("./motor-recorrido").then((m) => {
        if (!vivo || !canvas.current || !fondo.current) return;
        try {
          cerrar = m.iniciarRecorrido(
            canvas.current,
            fondo.current,
            sitios,
            (i) => dispatchEvent(new CustomEvent("proyecto", { detail: i })),
            () => raiz.classList.add("con3d"),
          );
        } catch {
          raiz.classList.remove("con3d");
        }
      });
    // Primero el texto, luego la escena.
    const id = setTimeout(empezar, 60);
    return () => {
      vivo = false;
      clearTimeout(id);
      raiz.classList.remove("con3d");
      cerrar?.();
    };
  }, [sitios]);
  return (
    <>
      <div ref={fondo} className="fondo" aria-hidden="true" />
      <canvas ref={canvas} className="lienzo" aria-hidden="true" />
    </>
  );
}

/** Ficha del proyecto que está al frente. Sin 3D se leen todos, uno tras otro. */
export function FichasProyectos({ sitios }: { sitios: SitioRecorrido[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const al = (e: Event) => setI((e as CustomEvent<number>).detail);
    addEventListener("proyecto", al);
    return () => removeEventListener("proyecto", al);
  }, []);
  return (
    <ol className="fichas">
      {sitios.map((s, k) => (
        <li key={s.slug} className={k === i ? "activa" : k < i ? "antes" : ""}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/obra/${s.slug}.webp`} alt="" width={1600} height={1000} loading="lazy" />
          <div>
            <h3>{s.titulo}</h3>
            <p>{s.giro}</p>
          </div>
          <Link href={`/portafolio/${s.slug}`} className="boton tinta">
            Ver proyecto
          </Link>
        </li>
      ))}
    </ol>
  );
}
