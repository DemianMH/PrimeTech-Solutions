import { Color, Group, TextureLoader } from "three";
import { acercar, Estudio, limitar, Piezas, suave } from "./piezas";
import { Pantalla } from "./pantallas";
import type { NombreForma } from "./formas";

export type SitioEscena = { slug: string; tono: string };
type Pose = { x: number; y: number; e: number; rx: number; ry: number };

/** Cómo se acomoda cada figura: [computadora, celular]. `x` e `y` van en fracciones de la pantalla. */
const POSES: Record<string, [Pose, Pose]> = {
  logo: [{ x: 0.23, y: -0.03, e: 1.26, rx: 0.5, ry: -0.72 }, { x: 0, y: 0.185, e: 0.66, rx: 0.5, ry: -0.72 }],
  nube: [{ x: 0, y: 0, e: 1, rx: 0, ry: 0 }, { x: 0, y: 0, e: 0.8, rx: 0, ry: 0 }],
  ventana: [{ x: 0.2, y: 0, e: 1.3, rx: 0.14, ry: -0.5 }, { x: 0, y: 0.15, e: 0.66, rx: 0.16, ry: -0.42 }],
  chat: [{ x: -0.2, y: 0, e: 1.28, rx: 0.1, ry: 0.5 }, { x: 0, y: 0.15, e: 0.64, rx: 0.14, ry: 0.4 }],
  ciclo: [{ x: 0.21, y: 0, e: 1.42, rx: 0.3, ry: -0.5 }, { x: 0, y: 0.16, e: 0.78, rx: 0.3, ry: -0.4 }],
  pd: [{ x: -0.21, y: 0, e: 1.32, rx: 0.08, ry: 0.48 }, { x: 0, y: 0.15, e: 0.72, rx: 0.1, ry: 0.4 }],
  blanco: [{ x: 0.24, y: 0.02, e: 1.25, rx: 0.5, ry: -0.72 }, { x: 0, y: 0.2, e: 0.62, rx: 0.5, ry: -0.72 }],
};

export function iniciarRecorrido(canvas: HTMLCanvasElement, fondo: HTMLElement, sitios: SitioEscena[], alCambiar: (i: number) => void, alEstarListo: () => void) {
  const piezas = new Piezas();
  const obra = new Group();
  const cargador = new TextureLoader();
  const secciones = [...document.querySelectorAll<HTMLElement>("[data-escena]")];
  const colores = secciones.map((s) => new Color(s.dataset.fondo!));
  const mezcla = new Color();
  let medidas: { top: number; alto: number }[] = [];
  let scroll = scrollY;
  let listo = false;
  let activo = -1;
  let mx = 0;
  let my = 0;
  let entrada = 0;

  let modo: "ancho" | "alto" | null = null;
  let grandes: Pantalla[] = [];
  let chicas: Pantalla[] = [];
  const montarPantallas = (m: "ancho" | "alto") => {
    modo = m;
    [...grandes, ...chicas].forEach((p) => {
      obra.remove(p.malla);
      p.soltar();
      p.malla.geometry.dispose();
      p.malla.material.dispose();
    });
    grandes = sitios.map((s) => (m === "ancho" ? new Pantalla(`/obra/${s.slug}-largo.webp`, 8.4, 5.5, s.tono) : new Pantalla(`/obra/${s.slug}-cel-largo.webp`, 3.1, 6.1, s.tono)));
    chicas = m === "ancho" ? sitios.map((s) => new Pantalla(`/obra/${s.slug}-cel-largo.webp`, 1.62, 3.4, s.tono)) : [];
    grandes.forEach((p) => obra.add(p.malla));
    chicas.forEach((p) => {
      p.malla.renderOrder = 2;
      p.malla.material.uniforms.curva.value = 0;
      obra.add(p.malla);
    });
  };

  const medir = () => {
    medidas = secciones.map((s) => ({ top: s.getBoundingClientRect().top + scrollY, alto: s.offsetHeight }));
  };
  medir();
  const ro = new ResizeObserver(medir);
  ro.observe(document.body);

  const est = new Estudio(canvas, (dt, t) => {
    const vh = innerHeight;
    scroll = est.quieto || Math.abs(scrollY - scroll) > vh * 3 ? scrollY : acercar(scroll, scrollY, 9, dt);
    const vertical = est.camera.aspect < 0.8;
    if (modo !== (vertical ? "alto" : "ancho")) montarPantallas(vertical ? "alto" : "ancho");

    let i = 0;
    while (i < medidas.length - 1 && scroll + vh * 0.95 > medidas[i + 1].top) i++;
    const ini = Math.max(0, i - 1);
    let k = i === 0 ? 1 : limitar((scroll + vh * 0.95 - medidas[i].top) / (vh * 0.85));
    if (est.quieto) k = k > 0.5 ? 1 : 0;
    const a = secciones[ini].dataset.escena as NombreForma;
    const b = secciones[i].dataset.escena as NombreForma;

    mezcla.copy(colores[ini]).lerpHSL(colores[ini], 0).lerp(colores[i], suave(k));
    fondo.style.backgroundColor = `#${mezcla.getHexString()}`;

    const nube = (b === "nube" ? k : 0) + (a === "nube" && a !== b ? 1 - k : 0);
    const cual = vertical ? 1 : 0;
    const A = POSES[a][cual];
    const B = POSES[b][cual];
    const m = suave(k);
    const mez = (q: keyof Pose) => A[q] + (B[q] - A[q]) * m;
    const ajuste = vertical ? Math.min(1, est.camera.aspect / 0.46) : Math.min(1, est.camera.aspect / 1.6);
    if (!est.quieto) {
      mx = acercar(mx, est.hayPuntero ? est.puntero.x : 0, 3, dt);
      my = acercar(my, est.hayPuntero ? est.puntero.y : 0, 3, dt);
    }
    const g = piezas.grupo;
    g.position.set(mez("x") * est.anchoMundo, mez("y") * est.altoMundo, 0);
    // La figura acompaña al texto de su sección cuando la sección se va.
    const resto = i < medidas.length - 1 ? 0 : Math.max(0, scroll - medidas[i].top);
    g.position.y += (resto / vh) * est.altoMundo;
    g.scale.setScalar(mez("e") * ajuste);
    const vaiven = est.quieto ? 0 : 1 - nube;
    g.rotation.set(mez("rx") - my * 0.12 * vaiven, mez("ry") + (mx * 0.28 + Math.sin(t * 0.5) * 0.07) * vaiven, 0);
    if (nube > 0) g.position.y += ((scroll - medidas[1].top) / vh) * 0.55 * nube;

    if (entrada < 1 && listo) entrada = est.quieto ? 1 : Math.min(1, entrada + dt / 1.7);
    if (i === 0 && entrada < 1) piezas.mezclar(est, "nube", "logo", entrada, dt, t);
    else piezas.mezclar(est, a, b, i === 0 ? 1 : k, dt, t, nube > 0.6 && a === "nube" || (b === "nube" && k > 0.8) ? est.altoMundo * (vertical ? -0.2 : -0.24) : -99);

    // Recorrido por los proyectos
    const o = secciones.findIndex((s) => s.dataset.escena === "nube");
    const M = medidas[o];
    const n = sitios.length;
    const crudo = limitar((scroll - M.top) / Math.max(1, M.alto - vh), 0, 0.9999) * n;
    const base = Math.min(n - 1, Math.floor(crudo));
    const frac = crudo - base;
    const p = est.quieto ? base : base + (base < n - 1 ? suave(limitar((frac - 0.72) / 0.28)) : 0);
    const ahora = Math.round(p);
    if (ahora !== activo && nube > 0) alCambiar((activo = ahora));
    // Pasados los proyectos ya no vuelven a asomarse detrás de la siguiente sección.
    obra.visible = nube > 0.02 && scroll < M.top + M.alto;
    if (obra.visible) {
      const escala = vertical ? Math.min(1, est.anchoMundo / 4.3) : Math.min(1, est.anchoMundo / 11.5);
      obra.scale.setScalar(escala);
      const llega = suave(nube);
      const R = vertical ? 7 : 12;
      const paso = vertical ? 0.62 : 0.78;
      grandes.forEach((s, q) => {
        const d = q - p;
        const ang = d * paso;
        const cerca = Math.abs(d) < 2.4;
        s.malla.visible = cerca;
        const c = chicas[q];
        if (c) c.malla.visible = cerca;
        if (!cerca) return;
        s.cargar(cargador, est.renderer);
        s.malla.position.set(Math.sin(ang) * R, 0.85 + (vertical ? 0.35 : 0) - d * 0.7 - (1 - llega) * 9, (Math.cos(ang) - 1) * R);
        s.malla.rotation.set(-my * 0.05, ang * 0.85 + mx * 0.09, d * -0.03);
        const u = s.malla.material.uniforms;
        const lee = q === base ? suave(limitar((frac - 0.08) / 0.62)) : q < base ? 1 : 0;
        u.bajar.value = est.quieto ? 0 : lee * 0.92;
        u.luz.value = 1 - Math.min(0.28, Math.abs(d) * 0.28);
        u.alfa.value = limitar(2.3 - Math.abs(d));
        if (c) {
          c.cargar(cargador, est.renderer);
          c.malla.position.copy(s.malla.position).add({ x: 4.35 * Math.cos(ang), y: -0.75, z: 1.5 } as never);
          c.malla.rotation.set(-my * 0.07, ang * 0.85 + mx * 0.16 - 0.16, 0);
          const v = c.malla.material.uniforms;
          v.bajar.value = u.bajar.value;
          v.alfa.value = u.alfa.value * llega;
          v.luz.value = u.luz.value;
        }
      });
    }
    if (!listo) {
      listo = true;
      requestAnimationFrame(alEstarListo);
    }
  });
  est.scene.add(piezas.grupo, obra);
  if (est.quieto) {
    const al = () => requestAnimationFrame((t) => est.pintar(0, t / 1000));
    addEventListener("scroll", al, { passive: true });
    al();
  }
  est.empezar();
  // Las capturas se piden con calma, después de la portada.
  const espera = setTimeout(() => [...grandes, ...chicas].forEach((p) => p.cargar(cargador, est.renderer)), 2500);
  return () => {
    clearTimeout(espera);
    ro.disconnect();
    [...grandes, ...chicas].forEach((p) => p.soltar());
    est.cerrar();
  };
}
