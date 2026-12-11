import { Raycaster, TextureLoader, Vector2 } from "three";
import { acercar, Estudio } from "./piezas";
import { Pantalla } from "./pantallas";

const R = 16;
const COLS = 9;
const FILAS = 3;
const W = 5.4;
const H = 3.62;
const PASO = (W + 0.5) / R;

/** Muro curvo con todos los sitios: se jala, gira solo despacio y abre el que toques. */
export function iniciarMuro(canvas: HTMLCanvasElement, sitios: { slug: string; tono: string }[], alApuntar: (i: number) => void, alAbrir: (i: number) => void) {
  const cargador = new TextureLoader();
  const rayo = new Raycaster();
  const punta = new Vector2(9, 9);
  const placas: { p: Pantalla; c: number; f: number; i: number; e: number }[] = [];
  let giro = 0;
  let meta = 0;
  let inercia = 0;
  let jalando = false;
  let xPrevia = 0;
  let movido = 0;
  let sobre = -1;
  let entrada = 0;
  let my = 0;

  const est = new Estudio(canvas, (dt) => {
    const vertical = est.camera.aspect < 0.8;
    const fov = vertical ? 58 : 46;
    if (est.camera.fov !== fov) {
      est.camera.fov = fov;
      est.camera.updateProjectionMatrix();
    }
    if (!jalando) {
      meta += inercia * dt;
      inercia = acercar(inercia, est.quieto ? 0 : 0.045, 1.6, dt || 0.016);
    }
    giro = est.quieto ? meta : acercar(giro, meta, 9, dt);
    entrada = est.quieto ? 1 : Math.min(1, entrada + dt / 1.6);
    my = acercar(my, est.hayPuntero && !est.quieto ? est.puntero.y : 0, 2.5, dt);
    const total = COLS * PASO;
    for (const q of placas) {
      let a = (q.c + (q.f % 2) * 0.5) * PASO + giro * (q.f % 2 ? 1.12 : 1);
      a = ((((a + total / 2) % total) + total) % total) - total / 2;
      q.e = acercar(q.e, placas[sobre] === q ? 1 : 0, 8, dt);
      const ent = 1 - Math.pow(1 - Math.min(1, Math.max(0, entrada * 1.9 - q.f * 0.12 - Math.abs(a) * 0.5)), 3);
      const r = R - q.e * 1.5;
      const m = q.p.malla;
      m.visible = Math.abs(a) < 1.25;
      m.position.set(Math.sin(a) * r, 6.5 - q.f * (H + 0.5) - my * 0.7 - (1 - ent) * 12, -Math.cos(a) * r);
      m.rotation.y = -a;
      m.renderOrder = q.e > 0.02 ? 2 : 0;
      q.p.malla.material.uniforms.luz.value = sobre < 0 ? 1 : 0.62 + 0.38 * q.e;
    }
    if (est.hayPuntero && !jalando) {
      rayo.setFromCamera(punta, est.camera);
      const toque = rayo.intersectObjects(placas.filter((q) => q.p.malla.visible).map((q) => q.p.malla))[0];
      const n = toque && entrada >= 1 ? placas.findIndex((q) => q.p.malla === toque.object) : -1;
      if (n !== sobre) {
        sobre = n;
        canvas.classList.toggle("sobre", n >= 0);
        alApuntar(n < 0 ? -1 : placas[n].i);
      }
    } else if (!est.hayPuntero && sobre >= 0) {
      sobre = -1;
      alApuntar(-1);
    }
  });
  est.camera.position.set(0, 0, 2.5);

  for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLS; c++) {
    const i = (f * COLS + c + 0) % sitios.length;
    const p = new Pantalla("", W, H, sitios[i].tono);
    p.malla.material.uniforms.curva.value = 1 / (2 * R);
    est.scene.add(p.malla);
    placas.push({ p, c, f, i, e: 0 });
  }
  sitios.forEach((s, i) =>
    cargador.load(`/obra/${s.slug}-mini.webp`, (t) => {
      placas.filter((q) => q.i === i).forEach((q) => q.p.poner(t, est.renderer));
      if (est.quieto) est.pintar(0);
    }),
  );

  const ndc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    punta.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  const baja = (e: PointerEvent) => {
    jalando = true;
    movido = 0;
    xPrevia = e.clientX;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("jala");
  };
  const mueve = (e: PointerEvent) => {
    ndc(e);
    if (!jalando) return;
    const d = e.clientX - xPrevia;
    xPrevia = e.clientX;
    movido += Math.abs(d);
    meta += d * 0.0021;
    inercia = d * 0.07;
    if (est.quieto) est.pintar(0);
  };
  const sube = (e: PointerEvent) => {
    if (!jalando) return;
    jalando = false;
    canvas.classList.remove("jala");
    if (e.type === "pointercancel" || movido > 7) return;
    ndc(e);
    rayo.setFromCamera(punta, est.camera);
    const t = rayo.intersectObjects(placas.filter((q) => q.p.malla.visible).map((q) => q.p.malla))[0];
    if (t) alAbrir(placas.find((q) => q.p.malla === t.object)!.i);
  };
  canvas.addEventListener("pointerdown", baja);
  canvas.addEventListener("pointermove", mueve);
  canvas.addEventListener("pointerup", sube);
  canvas.addEventListener("pointercancel", sube);
  est.empezar();
  return () => {
    placas.forEach((q) => q.p.soltar());
    est.cerrar();
  };
}
