/** Las piezas del logo y las figuras que arman. Todo sale de una misma cuadrícula de cubos. */
export type Forma = { pos: Float32Array; col: Float32Array; esc: Float32Array; n: number };

export const PIEZAS = 460;

type Celda = [number, number, number, string, number?];

const rgb = (hex: string) => {
  const v = parseInt(hex.slice(1), 16);
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return [lin(((v >> 16) & 255) / 255), lin(((v >> 8) & 255) / 255), lin((v & 255) / 255)];
};

/** Azar fijo: la animación se ve igual en cada visita. */
export function azar(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Convierte celdas en posiciones centradas; las piezas que sobran se esconden dentro de otra. */
function armar(celdas: Celda[], lado: number): Forma {
  const orden = [...celdas].sort((a, b) => a[0] + a[1] * 0.6 - (b[0] + b[1] * 0.6));
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const c of orden) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], c[k] as number);
    max[k] = Math.max(max[k], c[k] as number);
  }
  const f: Forma = { pos: new Float32Array(PIEZAS * 3), col: new Float32Array(PIEZAS * 3), esc: new Float32Array(PIEZAS), n: orden.length };
  for (let i = 0; i < PIEZAS; i++) {
    const sobra = i >= orden.length;
    const c = orden[sobra ? (i * 7) % orden.length : i];
    for (let k = 0; k < 3; k++) f.pos[i * 3 + k] = ((c[k] as number) - (min[k] + max[k]) / 2) * lado;
    f.col.set(rgb(c[3]), i * 3);
    f.esc[i] = sobra ? 0 : lado * (c[4] ?? 1);
  }
  return f;
}

function logo(t: string, p: string): Forma {
  const c: Celda[] = [];
  for (let y = 0; y < 15; y++) for (let x = -4; x <= 15; x++) for (let z = 0; z < 3; z++) {
    if ((y >= 12 && x <= 4) || (y < 12 && Math.abs(x) <= 1)) c.push([x, y, z + 3, t]);
    const dx = x - 2.7;
    const dy = y - 10;
    const r = dx > 0 ? Math.hypot(dx, dy) : Math.abs(dy);
    const enP = Math.abs(x) <= 1 || (x > 1 && r <= 4.55 && r >= 1.55);
    if (enP) c.push([x, y, z, p]);
  }
  return armar(c, 1 / 3);
}

function ventana(): Forma {
  const c: Celda[] = [];
  const W = 25;
  const H = 17;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const fila = H - 1 - y;
    let col = "#ffffff";
    let z = 0;
    if (fila < 2) {
      col = "#0b5fea";
      if (fila === 0 && x > 0 && x < 6 && x % 2) { col = ["#ff5a4f", "#ffc928", "#2fd08a"][(x - 1) / 2]; z = 0.35; }
    } else if (x >= 2 && x <= 11 && (fila === 4 || fila === 5)) { col = "#0a1330"; z = 0.5; }
    else if (x >= 2 && x <= 8 && fila === 6) { col = "#0a1330"; z = 0.5; }
    else if (x >= 2 && x <= 10 && (fila === 8)) { col = "#b7c6e6"; z = 0.2; }
    else if (x >= 2 && x <= 7 && (fila === 10 || fila === 11)) { col = "#ffc928"; z = 1.1; }
    else if (x >= 14 && x <= 22 && fila >= 4 && fila <= 11) { col = x + fila > 25 ? "#0b5fea" : "#7fb4ff"; z = 0.8 + (x + fila > 25 ? 0.5 : 0); }
    else if (fila >= 13 && fila <= 15 && x >= 2 && x <= 22 && (x - 2) % 7 < 6) { col = "#dfe8fa"; z = 0.4; }
    c.push([x, y, z, col]);
  }
  return armar(c, 0.235);
}

function chat(): Forma {
  const c: Celda[] = [];
  const burbuja = (x0: number, y0: number, w: number, h: number, z: number, col: string, cola: number) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const bx = Math.min(x, w - 1 - x);
      const by = Math.min(y, h - 1 - y);
      if (bx + by < 2) continue;
      c.push([x0 + x, y0 + y, z, col]);
    }
    for (let k = 0; k < 3; k++) for (let j = 0; j <= 2 - k; j++) c.push([cola > 0 ? x0 + 3 + j : x0 + w - 4 - j, y0 - 1 - k, z, col]);
  };
  burbuja(0, 9, 17, 10, 0, "#16b364", 1);
  burbuja(9, 0, 16, 8, 3, "#ffffff", -1);
  for (const x of [4, 8, 12]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) c.push([x + a - 0.5, 13 + b, 1.2, "#ffffff", 0.98]);
  for (let x = 0; x < 11; x++) c.push([11.5 + x, 5, 4, "#0a1330", 0.8]);
  for (let x = 0; x < 7; x++) c.push([11.5 + x, 3, 4, "#9fb2d8", 0.8]);
  return armar(c, 0.235);
}

/** Dos flechas que se persiguen: un proceso que se repite solo. */
function ciclo(): Forma {
  const c: Celda[] = [];
  for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
    const r = Math.hypot(x, y);
    const a = (Math.atan2(y, x) * 180) / Math.PI + 360;
    const mitad = (a % 180);
    if (r < 5.6 || r > 8.6 || mitad > 138) continue;
    const col = Math.floor((a % 360) / 180) ? "#0b5fea" : "#ffc928";
    for (const z of [0, 1]) c.push([x, y, z, col]);
  }
  for (const [s, col] of [[1, "#ffc928"], [-1, "#0b5fea"]] as const)
    for (let k = 0; k < 5; k++) for (let j = -(4 - k); j <= 4 - k; j++) for (const z of [0, 1]) {
      const ang = ((138 + k * 7) * Math.PI) / 180;
      const rr = 7.1 + j;
      c.push([s * Math.cos(ang) * rr, s * Math.sin(ang) * rr, z, col]);
    }
  return armar(c, 0.27);
}

function pd(): Forma {
  const c: Celda[] = [];
  const R = 5.6;
  const r = 2.1;
  const d = 3.85;
  for (let y = -12; y <= 12; y++) for (let x = -10; x <= 10; x++) {
    const a = Math.hypot(x + d, y);
    const b = Math.hypot(x - d, y);
    const p = (a <= R && a >= r) || (x >= -d - R && x <= -d - R + 3 && y <= 0 && y >= -11);
    const q = (b <= R && b >= r) || (x <= d + R && x >= d + R - 3 && y >= 0 && y <= 11);
    if (p) c.push([x, y, 1.2, p && q ? "#2a1a8a" : "#ff2e7e"]);
    if (q) c.push([x, y, -0.2, p && q ? "#2a1a8a" : "#00b4e6"]);
  }
  return armar(c, 0.26);
}

/** Relleno simple desde un dibujo de texto: cada letra es un color. */
function dibujo(filas: string[], tonos: Record<string, string>, fondo: number, lado: number): Forma {
  const c: Celda[] = [];
  filas.forEach((f, i) => {
    [...f].forEach((ch, x) => {
      if (!tonos[ch]) return;
      for (let z = 0; z < fondo; z++) c.push([x, filas.length - i, z, tonos[ch]]);
    });
  });
  return armar(c, lado);
}

function laptop(): Forma {
  const c: Celda[] = [];
  for (let y = 0; y < 13; y++) for (let x = 0; x < 19; x++) {
    const marco = x === 0 || x === 18 || y === 0 || y === 12;
    c.push([x, y + 1, -y * 0.28, marco ? "#0a1330" : x + y < 13 ? "#1f7bff" : "#0b5fea"]);
  }
  for (let z = 0; z < 10; z++) for (let x = 0; x < 19; x++) {
    const tecla = z > 0 && z < 6 && x > 0 && x < 18;
    const tacto = z > 6 && z < 9 && x > 6 && x < 12;
    c.push([x, 0, z + 1, tecla ? ((x + z) % 2 ? "#ffffff" : "#dfe8fa") : tacto ? "#ffc928" : "#b7c6e6"]);
  }
  return armar(c, 0.27);
}

const llave = () =>
  dibujo(
    ["..aaa....aaa", ".aaa......aaa", ".aaa......aaa", ".aaaa....aaaa", "..aaaaaaaaaa", "...aaaaaaaa", ".....aaaa", ".....bbbb", ".....bbbb", ".....bbbb", ".....bbbb", ".....bbbb", ".....bbbb", "....bbbbbb", "....bb..bb", "....bbbbbb", ".....bbbb"],
    { a: "#1f7bff", b: "#ffc928" }, 3, 0.31,
  );

function red(): Forma {
  const c: Celda[] = [];
  const nodos: [number, number, number, string][] = [[0, 0, 0, "#ffc928"], [9, 5, 2, "#1f7bff"], [-9, 4, -2, "#1f7bff"], [6, -7, -3, "#1f7bff"], [-7, -6, 3, "#1f7bff"], [0, 10, 0, "#0a3cb4"]];
  for (const [x, y, z, col] of nodos) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) c.push([x + a, y + b, z + d, col]);
    const pasos = Math.round(Math.hypot(x, y, z) / 1.1);
    for (let k = 2; k < pasos - 1; k++) c.push([(x * k) / pasos, (y * k) / pasos, (z * k) / pasos, "#ffffff", 0.6]);
  }
  for (const [a, b] of [[1, 5], [2, 5], [2, 4], [1, 3], [3, 4]]) for (let k = 2; k < 11; k++) {
    const t = k / 12;
    c.push([nodos[a][0] * (1 - t) + nodos[b][0] * t, nodos[a][1] * (1 - t) + nodos[b][1] * t, nodos[a][2] * (1 - t) + nodos[b][2] * t, "#8cc4ff", 0.5]);
  }
  return armar(c, 0.3);
}

const nubecita = () =>
  dibujo(
    [".......aaaaa", ".....aaaaaaaaa", "....aaaaaaaaaaa..aa", "..aaaaaaaaaaaaaaaaaa", ".aaaaaaaaabaaaaaaaaaa", ".aaaaaaaabbbaaaaaaaaa", "aaaaaaaabbbbbaaaaaaaaa", "aaaaaaaaabbbaaaaaaaaaa", ".aaaaaaaabbbaaaaaaaaa", "..aaaaaaabbbaaaaaaaa"],
    { a: "#ffffff", b: "#1f7bff" }, 2, 0.3,
  );

function camara(): Forma {
  const c: Celda[] = [];
  for (let x = 0; x < 13; x++) for (let y = 0; y < 6; y++) for (let z = 0; z < 6; z++) {
    if (x > 0 && x < 12 && y > 0 && y < 5 && z > 0 && z < 5) continue;
    c.push([x, y, z, y === 5 ? "#1f7bff" : x === 12 && y > 0 && y < 5 && z > 0 && z < 5 ? "#0a1330" : "#ffffff"]);
  }
  for (let y = -5; y < 0; y++) c.push([3, y, 2, "#b7c6e6"], [3, y, 3, "#b7c6e6"]);
  for (let x = 0; x < 7; x++) for (let z = 0; z < 6; z++) c.push([x, -6, z, "#0a3cb4"]);
  return armar(c, 0.33);
}

function pin(): Forma {
  const c: Celda[] = [];
  for (let y = -12; y <= 7; y++) for (let x = -7; x <= 7; x++) {
    const r = Math.hypot(x, y);
    const punta = y < 0 && Math.abs(x) <= 6.6 * (1 - Math.pow(-y / 12.5, 1.15));
    if (!((y >= 0 && r <= 7) || punta) || r < 2.9) continue;
    for (const z of [0, 1]) c.push([x, y, z, x + y > 3 ? "#1f7bff" : "#0b5fea"]);
  }
  return armar(c, 0.29);
}

const perdido = () =>
  dibujo(
    ["a..a..bbb..a..a", "a..a..b.b..a..a", "a..a..b.b..a..a", "aaaa..b.b..aaaa", "...a..b.b.....a", "...a..b.b.....a", "...a..bbb.....a"],
    { a: "#1f7bff", b: "#ffc928" }, 3, 0.42,
  );

/** Piezas sueltas flotando alrededor de los proyectos. */
function nube(): Forma {
  const r = azar(44);
  const f: Forma = { pos: new Float32Array(PIEZAS * 3), col: new Float32Array(PIEZAS * 3), esc: new Float32Array(PIEZAS), n: PIEZAS };
  const tonos = ["#1f7bff", "#0b5fea", "#ffffff", "#8cc4ff", "#ffc928"];
  for (let i = 0; i < PIEZAS; i++) {
    // Casi todas atrás de las pantallas; unas cuantas pasan por delante, pegadas a la orilla.
    const frente = i % 11 === 0;
    const lado = r() < 0.5 ? -1 : 1;
    f.pos.set(frente ? [lado * (4.6 + r() * 2.2), (r() - 0.5) * 24, 2 + r() * 2.5] : [(r() - 0.5) * 34, (r() - 0.5) * 30, -4 - r() * 13], i * 3);
    f.col.set(rgb(tonos[Math.floor(r() * r() * tonos.length)]), i * 3);
    f.esc[i] = 0.08 + r() * r() * 0.5;
  }
  return f;
}

export const FORMAS = {
  logo: () => logo("#1f7bff", "#0a3cb4"),
  nube,
  ventana,
  chat,
  ciclo,
  pd,
  laptop,
  llave,
  red,
  nubecita,
  camara,
  pin,
  perdido,
  blanco: () => logo("#ffffff", "#8cb6ff"),
};
export type NombreForma = keyof typeof FORMAS;
