import { acercar, Estudio, Piezas } from "./piezas";
import type { NombreForma } from "./formas";

/** Una sola figura que se arma al entrar y voltea hacia el cursor. */
export function iniciarFigura(canvas: HTMLCanvasElement, forma: NombreForma, alEstarListo: () => void) {
  const piezas = new Piezas();
  const iso = forma === "logo" || forma === "blanco";
  let entrada = 0;
  let mx = 0;
  let my = 0;
  let listo = false;
  const est = new Estudio(canvas, (dt, t) => {
    mx = acercar(mx, est.hayPuntero ? Math.max(-1.4, Math.min(1.4, est.puntero.x)) : 0, 3, dt);
    my = acercar(my, est.hayPuntero ? Math.max(-1.4, Math.min(1.4, est.puntero.y)) : 0, 3, dt);
    const g = piezas.grupo;
    g.scale.setScalar(Math.min(est.altoMundo / 7, est.anchoMundo / 7.6));
    g.rotation.set((iso ? 0.5 : 0.2) - my * 0.14, (iso ? -0.72 : -0.48) + mx * 0.34 + (est.quieto ? 0 : Math.sin(t * 0.5) * 0.09), 0);
    entrada = est.quieto ? 1 : Math.min(1, entrada + dt / 1.8);
    piezas.mezclar(est, "nube", forma, entrada, dt, t);
    if (!listo) {
      listo = true;
      requestAnimationFrame(alEstarListo);
    }
  });
  est.scene.add(piezas.grupo);
  est.empezar();
  return () => est.cerrar();
}
