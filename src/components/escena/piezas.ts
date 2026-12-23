import {
  Color,
  DirectionalLight,
  Group,
  HalfFloatType,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  NoToneMapping,
  Object3D,
  PCFShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  Plane,
  Raycaster,
  SRGBColorSpace,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { azar, FORMAS, PIEZAS, type Forma, type NombreForma } from "./formas";

export const suave = (t: number) => t * t * (3 - 2 * t);
export const limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const acercar = (a: number, b: number, vel: number, dt: number) => a + (b - a) * (1 - Math.exp(-vel * dt));

export function soporta3D() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2"));
  } catch {
    return false;
  }
}

/** Lo común a toda escena: cámara, luces, sombras y un solo reloj que se detiene cuando no se ve. */
export class Estudio {
  renderer: WebGLRenderer;
  scene = new Scene();
  camera = new PerspectiveCamera(30, 1, 0.1, 80);
  ancho = 1;
  alto = 1;
  puntero = new Vector2(0, 0);
  hayPuntero = false;
  quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private ids = 0;
  private antes = 0;
  private visible = true;
  private montado = false;
  private limpiar: (() => void)[] = [];

  constructor(public canvas: HTMLCanvasElement, private cuadro: (dt: number, t: number) => void) {
    const celular = matchMedia("(max-width: 760px)").matches;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = !celular;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, celular ? 1.75 : 2));
    this.camera.position.z = 18;

    const sol = new DirectionalLight("#ffffff", 2.3);
    sol.position.set(-5, 9, 9);
    sol.castShadow = !celular;
    sol.shadow.mapSize.set(1024, 1024);
    Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 2, far: 30 });
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.02;
    sol.shadow.radius = 4;
    this.scene.add(sol, new HemisphereLight("#ffffff", "#9fbcf2", 0.75));

    const medir = () => {
      const r = canvas.getBoundingClientRect();
      this.ancho = Math.max(1, r.width);
      this.alto = Math.max(1, r.height);
      this.renderer.setSize(this.ancho, this.alto, false);
      this.camera.aspect = this.ancho / this.alto;
      this.camera.updateProjectionMatrix();
      if (this.quieto) this.pintar(0);
    };
    const ro = new ResizeObserver(medir);
    ro.observe(canvas);
    const mover = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = canvas.getBoundingClientRect();
      this.puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.hayPuntero = true;
    };
    const salir = () => (this.hayPuntero = false);
    addEventListener("pointermove", mover, { passive: true });
    document.documentElement.addEventListener("pointerleave", salir);
    const io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible && this.montado) this.arrancar();
    });
    io.observe(canvas);
    const pestana = () => !document.hidden && this.montado && this.arrancar();
    document.addEventListener("visibilitychange", pestana);
    this.limpiar.push(() => ro.disconnect(), () => io.disconnect(), () => removeEventListener("pointermove", mover), () => document.documentElement.removeEventListener("pointerleave", salir), () => document.removeEventListener("visibilitychange", pestana));
    medir();
  }

  get altoMundo() {
    return 2 * this.camera.position.z * Math.tan((this.camera.fov * Math.PI) / 360);
  }
  get anchoMundo() {
    return this.altoMundo * this.camera.aspect;
  }

  /** La llama cada motor cuando ya puso sus piezas. Prepara todo por partes para no trabar la página. */
  async empezar() {
    const respiro = () => new Promise((r) => setTimeout(r, 30));
    await respiro();
    if (this.ids < 0) return;
    const pm = new PMREMGenerator(this.renderer);
    const sala = new RoomEnvironment();
    // El cuarto que se refleja se compila aparte, con los mismos ajustes que usará PMREM.
    const prueba = new WebGLRenderTarget(4, 4, { type: HalfFloatType });
    const tono = this.renderer.toneMapping;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.setRenderTarget(prueba);
    const compila = this.renderer.compileAsync(sala, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.toneMapping = tono;
    pm.compileCubemapShader();
    await compila;
    prueba.dispose();
    if (this.ids < 0) return;
    this.scene.environment = pm.fromScene(sala, 0.05, 0.1, 100, { size: 64 }).texture;
    this.scene.environmentIntensity = 0.55;
    sala.dispose();
    pm.dispose();
    await respiro();
    if (this.ids < 0) return;
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.ids < 0) return;
    this.montado = true;
    this.arrancar();
  }

  arrancar() {
    if (this.ids) return;
    this.antes = performance.now();
    const paso = (ahora: number) => {
      if (!this.visible || document.hidden) {
        this.ids = 0;
        return;
      }
      this.ids = requestAnimationFrame(paso);
      // Otra sección cubre toda la pantalla: no hay nada que pintar.
      if (document.documentElement.classList.contains("tapado")) {
        this.antes = ahora;
        return;
      }
      // Sin movimiento basta con repintar de vez en cuando (por si llegó una captura).
      if (this.quieto && ahora - this.antes < 250 && ahora > this.antes) return;
      const dt = Math.min(0.05, (ahora - this.antes) / 1000);
      this.antes = ahora;
      this.pintar(dt, ahora / 1000);
    };
    this.ids = requestAnimationFrame(paso);
  }

  pintar(dt: number, t = 0) {
    if (!this.montado) return;
    this.cuadro(dt, t);
    this.renderer.render(this.scene, this.camera);
  }

  cerrar() {
    cancelAnimationFrame(this.ids);
    this.ids = -1;
    this.limpiar.forEach((f) => f());
    this.scene.traverse((o) => {
      const m = o as InstancedMesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      for (const mat of [m.material].flat()) mat.dispose();
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}

/** El montón de cubos: pasa de una figura a otra y se aparta del cursor. */
export class Piezas {
  grupo = new Group();
  malla: InstancedMesh;
  private formas = new Map<NombreForma, Forma>();
  private retraso = new Float32Array(PIEZAS);
  private giro = new Float32Array(PIEZAS * 3);
  private fuera = new Float32Array(PIEZAS * 3);
  private empuje = new Float32Array(PIEZAS * 3);
  private o = new Object3D();
  private c = new Color();
  private rayo = new Raycaster();
  private plano = new Plane(new Vector3(0, 0, 1), 0);
  private toque = new Vector3();
  private inversa = new Matrix4();

  constructor() {
    this.malla = new InstancedMesh(
      new RoundedBoxGeometry(0.96, 0.96, 0.96, 2, 0.09),
      new MeshPhysicalMaterial({ roughness: 0.34, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.28 }),
      PIEZAS,
    );
    this.malla.castShadow = this.malla.receiveShadow = true;
    this.malla.frustumCulled = false;
    this.malla.setColorAt(0, this.c);
    this.grupo.add(this.malla);
    const r = azar(7);
    for (let i = 0; i < PIEZAS; i++) {
      this.retraso[i] = (i / PIEZAS) * 0.75 + r() * 0.25;
      for (let k = 0; k < 3; k++) {
        this.giro[i * 3 + k] = (r() - 0.5) * 5;
        this.fuera[i * 3 + k] = (r() - 0.5) * (k === 2 ? 5 : 3.4);
      }
    }
  }

  forma(n: NombreForma) {
    let f = this.formas.get(n);
    if (!f) this.formas.set(n, (f = FORMAS[n]()));
    return f;
  }

  /** Mezcla de `a` a `b`; `t` entre 0 y 1. */
  mezclar(est: Estudio, a: NombreForma, b: NombreForma, t: number, dt: number, tiempo: number, piso = -99) {
    const A = this.forma(a);
    const B = this.forma(b);
    const { o, c, malla } = this;
    let cerca = false;
    if (est.hayPuntero && !est.quieto) {
      this.rayo.setFromCamera(est.puntero, est.camera);
      this.plano.constant = -this.grupo.position.z;
      if (this.rayo.ray.intersectPlane(this.plano, this.toque)) {
        this.grupo.updateMatrixWorld();
        this.toque.applyMatrix4(this.inversa.copy(this.grupo.matrixWorld).invert());
        cerca = true;
      }
    }
    const radio = 1.15;
    for (let i = 0; i < PIEZAS; i++) {
      const j = i * 3;
      const p = a === b ? 0 : suave(limitar((t * 1.55 - this.retraso[i] * 0.55) / 1));
      const viaje = Math.sin(p * Math.PI);
      const flota = (a === "nube" ? 1 - p : 0) + (b === "nube" ? p : 0);
      let x = A.pos[j] + (B.pos[j] - A.pos[j]) * p + this.fuera[j] * viaje;
      let y = A.pos[j + 1] + (B.pos[j + 1] - A.pos[j + 1]) * p + this.fuera[j + 1] * viaje;
      let z = A.pos[j + 2] + (B.pos[j + 2] - A.pos[j + 2]) * p + this.fuera[j + 2] * viaje;
      if (flota && !est.quieto) y += Math.sin(tiempo * 0.6 + i) * 0.3 * flota;
      let ex = 0;
      let ey = 0;
      let ez = 0;
      if (cerca && flota < 0.5) {
        const dx = x - this.toque.x;
        const dy = y - this.toque.y;
        const dz = z - this.toque.z;
        const d = Math.hypot(dx, dy, dz * 0.4);
        if (d < radio) {
          const f = (1 - d / radio) ** 2 * 1.5;
          ex = (dx / (d + 0.2)) * f;
          ey = (dy / (d + 0.2)) * f;
          ez = f * 0.9;
        }
      }
      const e = this.empuje;
      const vel = ez ? 9 : 4;
      e[j] = acercar(e[j], ex, vel, dt);
      e[j + 1] = acercar(e[j + 1], ey, vel, dt);
      e[j + 2] = acercar(e[j + 2], ez, vel, dt);
      x += e[j];
      y += e[j + 1];
      z += e[j + 2];
      const g = viaje + flota * 0.8 + e[j + 2] * 0.5;
      const gira = flota && !est.quieto ? tiempo * 0.12 * flota : 0;
      o.position.set(x, y, z);
      o.rotation.set(this.giro[j] * (g + gira), this.giro[j + 1] * (g + gira), this.giro[j + 2] * g);
      // Bajo `piso` va el texto: ahí las piezas sueltas se encogen hasta desaparecer.
      const libre = flota > 0.3 ? limitar((y * this.grupo.scale.x + this.grupo.position.y - piso) / 1.1) : 1;
      o.scale.setScalar(Math.max(0.0001, (A.esc[i] + (B.esc[i] - A.esc[i]) * p) * libre));
      o.updateMatrix();
      malla.setMatrixAt(i, o.matrix);
      c.setRGB(A.col[j] + (B.col[j] - A.col[j]) * p, A.col[j + 1] + (B.col[j + 1] - A.col[j + 1]) * p, A.col[j + 2] + (B.col[j + 2] - A.col[j + 2]) * p);
      malla.setColorAt(i, c);
    }
    malla.instanceMatrix.needsUpdate = true;
    malla.instanceColor!.needsUpdate = true;
  }
}
