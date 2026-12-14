"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type PlacaMuro = { slug: string; tono: string; titulo: string; href: string };

export function Muro({ sitios }: { sitios: PlacaMuro[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const [i, setI] = useState(-1);
  const [plano, setPlano] = useState(false);
  // Enlaces viejos del juego. No va en next.config: Netlify guarda una sola copia de /portafolio sin ver el «?vista».
  useEffect(() => {
    if (new URLSearchParams(location.search).get("vista") === "juego") router.replace("/portafolio/juego");
  }, [router]);
  useEffect(() => {
    let cerrar: (() => void) | undefined;
    let vivo = true;
    import("./motor-muro").then((m) => {
      if (!vivo || !ref.current) return;
      try {
        cerrar = m.iniciarMuro(ref.current, sitios, setI, (n) => (sitios[n].href.startsWith("http") ? window.open(sitios[n].href, "_blank", "noopener") : router.push(sitios[n].href)));
      } catch {
        setPlano(true); // Sin WebGL: las mismas capturas, quietas.
      }
    });
    return () => {
      vivo = false;
      cerrar?.();
    };
  }, [sitios, router]);
  return (
    <>
      {plano ? (
        <div className="plano" aria-hidden="true">
          {sitios.slice(0, 12).map((s) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={s.slug} src={`/obra/${s.slug}-mini.webp`} alt="" />
          ))}
        </div>
      ) : (
        <canvas ref={ref} aria-hidden="true" />
      )}
      <div className="copia">
        <h1>Portafolio</h1>
        <p className="nombre" aria-hidden="true">
          {i >= 0 ? sitios[i].titulo : plano ? "" : "Jala el muro"}
        </p>
      </div>
    </>
  );
}
