"use client";

import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { BotonWhats } from "@/components/site/Piezas";

const TOUR = "https://constructora444.com/tour-torres-tadeo/recorrido.html?d=depa1";
const RUTA = "/recorrido-444";
const JUEGOS = { a: { cuadros: 96, ancho: 1280, alto: 720 }, v: { cuadros: 72, ancho: 648, alto: 1152 } };
/** Por dónde va la cámara sobre el plano: [izquierda %, arriba %, giro en grados]. */
const PASOS = [[84,23.9,-135],[82.4,27,-124],[80.9,30.1,-114],[79,33.1,-103],[76.1,35.8,-94],[72.2,37.8,-83],[67.6,39.5,-75],[63,41,-82],[60,41.7,-104],[57.7,42,-127],[55.4,42.4,-151],[52.6,43.6,-172],[49.4,46.3,-179],[46.8,49.4,-176],[45,52.7,-173],[44.1,56,-167],[43.4,59.4,-160],[42.3,62.5,-149],[41.1,65.4,-137],[39.7,68.8,-135],[38.5,72.1,-142],[37.1,75.3,-150],[35.5,78.6,-154],[33.8,81.9,-157]];
const CUARTOS: [number, string][] = [[0, "Sala y comedor"], [0.27, "Cocina"], [0.45, "Pasillo"], [0.66, "Recámara"]];

/** Recorrido virtual de Torres Tadeo: al bajar por la página se camina por el departamento. */
export function Caminata({ titulo = "Camina antes de construir", texto = "Recorridos virtuales: tu cliente entra desde su celular, sin instalar nada." }: { titulo?: string; texto?: string }) {
  const seccion = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const cuarto = useRef<HTMLParagraphElement>(null);
  const punto = useRef<HTMLElement>(null);

  useEffect(() => {
    const s = seccion.current!;
    const c = lienzo.current!;
    const ctx = c.getContext("2d");
    if (!ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const raiz = document.documentElement;
    const parado = matchMedia("(max-aspect-ratio: 4/5)");
    const ahorra = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    let fotos: (HTMLImageElement | undefined)[] = [];
    let listas: boolean[] = [];
    let juego: keyof typeof JUEGOS = "a";
    let turno = 0;
    let cerca = false;
    let id = 0;
    let antes = 0;
    let p = -1;
    let pintado = -1;

    const meta = () => {
      const r = s.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    };
    const pintar = () => {
      const n = fotos.length;
      if (!n) return;
      const quiero = Math.round(Math.max(0, p) * (n - 1));
      let k = -1;
      for (let d = 0; d < n && k < 0; d++) k = listas[quiero - d] ? quiero - d : listas[quiero + d] ? quiero + d : -1;
      if (k >= 0 && k !== pintado) {
        ctx.drawImage(fotos[k]!, 0, 0, c.width, c.height);
        c.style.opacity = "1";
        // Los que siguen se descomprimen antes de necesitarlos.
        for (const q of [k + 1, k + 2, k - 1]) if (listas[q]) fotos[q]!.decode().catch(() => {});
        pintado = k;
      }
    };
    const rotulos = () => {
      s.dataset.parte = p < 0.1 ? "inicio" : p > 0.86 ? "fin" : "medio";
      const nombre = CUARTOS.findLast(([desde]) => p >= desde)?.[1] ?? CUARTOS[0][1];
      if (cuarto.current!.textContent !== nombre) cuarto.current!.textContent = nombre;
      const u = p * (PASOS.length - 1);
      const i = Math.min(PASOS.length - 2, Math.floor(u));
      const [x, y, g] = PASOS[i].map((v, q) => v + (PASOS[i + 1][q] - v) * (u - i));
      punto.current!.style.cssText = `left:${x}%;top:${y}%;rotate:${g}deg`;
    };
    const paso = (ahora: number) => {
      const dt = Math.min(0.05, Math.max(0, ahora - antes) / 1000);
      antes = ahora;
      const m = meta();
      p = p < 0 ? m : p + (m - p) * (1 - Math.exp(-11 * dt));
      if (Math.abs(m - p) < 0.0004) p = m;
      pintar();
      rotulos();
      id = p === m ? 0 : requestAnimationFrame(paso);
    };
    const mover = () => {
      const r = s.getBoundingClientRect();
      // Mientras tapa toda la pantalla, la escena del logo descansa.
      raiz.classList.toggle("tapado", r.top <= 0 && r.bottom >= innerHeight);
      if (id || r.bottom < -innerHeight || r.top > innerHeight * 2) return;
      antes = performance.now();
      id = requestAnimationFrame(paso);
    };

    /** Primero unos cuantos cuadros repartidos y luego los de en medio: se puede caminar casi de inmediato. */
    const cargar = async () => {
      const mio = ++turno;
      juego = parado.matches ? "v" : "a";
      const { cuadros, ancho, alto } = JUEGOS[juego];
      fotos = Array(cuadros);
      listas = Array(cuadros).fill(false);
      pintado = -1;
      c.style.opacity = "0";
      c.width = ancho;
      c.height = alto;
      const orden: number[] = [];
      for (const salto of ahorra ? [12, 4] : [12, 6, 3, 1]) for (let k = 0; k < cuadros; k += salto) if (!orden.includes(k)) orden.push(k);
      const uno = async () => {
        for (let k = orden.shift(); k !== undefined && mio === turno; k = orden.shift()) {
          const q = k;
          const img = new Image();
          img.src = `${RUTA}/${juego}/${String(q).padStart(3, "0")}.webp`;
          fotos[q] = img;
          await img.decode().then(() => {
            if (mio !== turno) return;
            listas[q] = true;
            const n = Math.round(Math.max(0, p) * (cuadros - 1));
            if (pintado < 0 || Math.abs(q - n) < Math.abs(pintado - n)) mover();
          }, () => {});
        }
      };
      await Promise.all(Array.from({ length: 6 }, uno));
    };
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || cerca) return;
      cerca = true;
      cargar();
    }, { rootMargin: "150% 0px" });
    io.observe(s);
    const girar = () => cerca && cargar();
    parado.addEventListener("change", girar);
    addEventListener("scroll", mover, { passive: true });
    addEventListener("resize", mover);
    mover();
    return () => {
      turno++;
      cancelAnimationFrame(id);
      io.disconnect();
      parado.removeEventListener("change", girar);
      removeEventListener("scroll", mover);
      removeEventListener("resize", mover);
      raiz.classList.remove("tapado");
    };
  }, []);

  return (
    <section ref={seccion} className="caminata" id="recorrido-virtual" data-parte="inicio">
      <div className="cuadro">
        <picture>
          <source media="(max-aspect-ratio: 4/5)" srcSet={`${RUTA}/v/000.webp`} />
          <img src={`${RUTA}/a/000.webp`} alt="Sala, comedor y cocina de un departamento de Torres Tadeo dentro del recorrido virtual" width={1280} height={720} loading="lazy" />
        </picture>
        <canvas ref={lienzo} aria-hidden="true" />
        <div className="planito" aria-hidden="true">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${RUTA}/plano.webp`} alt="" width={374} height={595} loading="lazy" />
            <i ref={punto} style={{ left: "84%", top: "23.9%", rotate: "-135deg" }} />
          </div>
        </div>
        <div className="dentro">
          <div className="dichos">
            <div className="abre">
              <h2>{titulo}</h2>
              <p>{texto}</p>
            </div>
            <p className="cuarto" ref={cuarto} aria-hidden="true">
              Sala y comedor
            </p>
            <p className="cierra">Tu proyecto también se puede caminar</p>
          </div>
          <div className="botones">
            <a className="boton" href={TOUR} target="_blank" rel="noreferrer">
              Camínalo tú <ArrowUpRight size={20} aria-hidden="true" />
            </a>
            <BotonWhats tono="blanco" mensaje="Hola PrimeTech, vi el recorrido virtual y quiero uno para mi proyecto.">
              Quiero uno así
            </BotonWhats>
          </div>
          <p className="credito">Torres Tadeo, de Constructora 4:44. Imágenes ilustrativas.</p>
        </div>
      </div>
    </section>
  );
}
