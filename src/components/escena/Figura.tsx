"use client";

import { useEffect, useRef, useState } from "react";
import type { NombreForma } from "./formas";

/** Figura 3D hecha con las piezas del logo. Es decorativa: el texto de al lado dice lo mismo. */
export function Figura({ forma, className = "" }: { forma: NombreForma; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [listo, setListo] = useState(false);
  useEffect(() => {
    let cerrar: (() => void) | undefined;
    let vivo = true;
    import("./motor-figura").then((m) => {
      if (!vivo || !ref.current) return;
      try {
        cerrar = m.iniciarFigura(ref.current, forma, () => setListo(true));
      } catch {
        // Sin WebGL la página se queda con su texto.
      }
    });
    return () => {
      vivo = false;
      cerrar?.();
    };
  }, [forma]);
  return (
    <div className={`figura ${className}`} aria-hidden="true">
      <canvas ref={ref} className={listo ? "listo" : ""} />
    </div>
  );
}
