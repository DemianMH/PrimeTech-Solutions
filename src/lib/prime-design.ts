export const designBrand = {
  name: "Prime Design",
  whatsapp: "523330620287",
  email: "contacto@primetechsolutionsmx.org",
};

export const designNav = [
  { label: "Catálogo", href: "/prime-design/catalogo" },
  { label: "Marca", href: "/prime-design/branding" },
  { label: "Redes", href: "/prime-design/marketing" },
  { label: "Invitaciones", href: "/prime-design/portafolio" },
];

export const catalogFiles = [
  "10mil-volantes.jpg",
  "5mil-volantes.jpg",
  "adherible-fasson.png",
  "albanene.png",
  "barniz-antigraffiti.png",
  "barniz-brillante.png",
  "canvas.png",
  "carpetas-brillante.jpg",
  "coroplast.png",
  "corte-vinil-120cm.png",
  "corte-vinil-58cm.png",
  "corte-vinil-esmerilado-120cm.png",
  "corte-vinil-esmerilado-58cm.png",
  "corte-vinil-espejo.png",
  "corte-vinil-fluorescente.png",
  "corte-vinil-textil.png",
  "corte-vinil.png",
  "couche-150gr.png",
  "couche-300gr.png",
  "display-60x160.png",
  "display-80x180.png",
  "display-arana.png",
  "doblez.png",
  "dtf.png",
  "estireno-cal15-fv.png",
  "estireno-cal15.png",
  "folders.png",
  "gafete-pvc.png",
  "hojas-membretadas-120gr.jpeg",
  "hojas-membretadas-1tinta.png",
  "hojas-membretadas-2tintas.jpg",
  "hojas-membretadas-carta-90gr.jpg",
  "hojas-membretadas-oficio.jpg",
  "hojas-membretadas.png",
  "iman-automotriz.png",
  "lamina-coroplast.png",
  "lamina-trovicel.png",
  "laminado-floor-graphic.png",
  "laminado-transparente.png",
  "lona-front.png",
  "lona-mate.jpg",
  "lona-mesh.png",
  "lona-terminados.jpg",
  "lona-translucida.jpg",
  "mousepad.png",
  "notas-bond-cuarto.jpeg",
  "notas-bond-media.jpg",
  "notas-bond-oficio.jpeg",
  "notas-carta-fv-copia.png",
  "notas-cuarto-copia.jpeg",
  "notas-media-copia.jpg",
  "notas-remision.png",
  "ojillos.png",
  "opalina-240gr.png",
  "pelicula-backlight.png",
  "pin-58mm.png",
  "playera-dtf-adulto.png",
  "playera-dtf-nino.png",
  "playera-sublimada-frente.png",
  "playera-sublimada-fv.png",
  "playera-sublimada.png",
  "recetarios-medicos.png",
  "recetas-bond-90gr.jpg",
  "recetas-color-120gr.png",
  "redondeo-esquina.png",
  "rollup.png",
  "tarjetas-frente-brillante.jpeg",
  "tarjetas-fv-brillante.jpg",
  "tarjetas-laminado-mate.png",
  "taza-blanca.png",
  "taza-interior-color.png",
  "taza-magica.png",
  "tela-bandera.png",
  "tripticos.png",
  "trovicel-3mm.png",
  "vinil-blanco-suaje.jpeg",
  "vinil-brillante.png",
  "vinil-color-impreso.jpg",
  "vinil-color-suaje.jpg",
  "vinil-esmerilado.jpg",
  "vinil-estatico.jpg",
  "vinil-holografico.jpeg",
  "vinil-laminado.jpeg",
  "vinil-mate.jpg",
  "vinil-microperforado.png",
  "vinil-reflejante-3m.jpg",
  "vinil-reflejante-suaje.jpg",
  "vinil-textil-impreso.png",
  "vinil-transparente-suaje.jpeg",
  "vinil-transparente.png",
  "volantes-bond-1tinta.jpg",
  "volantes-bond-color.jpg",
  "volantes-cuarto-carta.png",
  "volantes-media-carta.png",
  "volantes-media-frente.jpg",
  "volantes-media-fv.png",
];

export type Familia = { pieza: string; titulo: string; tono: string; texto?: string; busca: RegExp };
const P = "#ff2e7e";
const C = "#00b4e6";
const Y = "#ffd60a";
const V = "#2a1a8a";
/** Cada familia comparte pieza 3D y color; `busca` dice qué productos le tocan (gana la primera). */
export const familias: Familia[] = [
  { pieza: "tarjetas", titulo: "Tarjetas", tono: Y, busca: /^tarjetas/ },
  { pieza: "lona", titulo: "Lonas", tono: C, busca: /^lona|^ojillos/ },
  { pieza: "playera", titulo: "Playeras", tono: P, busca: /^playera|^dtf/ },
  { pieza: "taza", titulo: "Tazas", tono: Y, busca: /^taza/ },
  { pieza: "stickers", titulo: "Stickers y suaje", tono: V, texto: "#ffffff", busca: /suaje|^adherible|^iman/ },
  { pieza: "volantes", titulo: "Volantes", tono: "#a6e6f7", busca: /volantes/ },
  { pieza: "corte", titulo: "Corte de vinil", tono: Y, busca: /^corte|esmerilado|estatico|microperforado/ },
  { pieza: "vinil", titulo: "Viniles", tono: "#ffc4da", busca: /^vinil|^laminado/ },
  { pieza: "rollup", titulo: "Roll up", tono: P, busca: /^rollup/ },
  { pieza: "display", titulo: "Displays", tono: C, busca: /^display/ },
  { pieza: "bandera", titulo: "Banderas", tono: Y, busca: /bandera/ },
  { pieza: "triptico", titulo: "Trípticos", tono: "#a6e6f7", busca: /^tripticos/ },
  { pieza: "folder", titulo: "Folders", tono: P, busca: /^folders|^carpetas/ },
  { pieza: "hojas", titulo: "Hojas membretadas", tono: C, busca: /^hojas/ },
  { pieza: "notas", titulo: "Notas y recetas", tono: Y, busca: /^notas|^recet/ },
  { pieza: "gafete", titulo: "Gafetes", tono: "#ffc4da", busca: /^gafete/ },
  { pieza: "pines", titulo: "Pines", tono: V, texto: "#ffffff", busca: /^pin/ },
  { pieza: "mousepad", titulo: "Mousepads", tono: Y, busca: /^mousepad/ },
  { pieza: "lamina", titulo: "Láminas rígidas", tono: "#a6e6f7", busca: /coroplast|trovicel|estireno/ },
  { pieza: "canvas", titulo: "Canvas", tono: "#ffffff", busca: /^canvas/ },
  { pieza: "luz", titulo: "Cajas de luz", tono: Y, busca: /backlight/ },
  { pieza: "papel", titulo: "Papeles", tono: C, busca: /^couche|^opalina|^albanene/ },
  { pieza: "acabado", titulo: "Acabados", tono: P, busca: /^barniz|^doblez|^redondeo/ },
];
export const familiaDe = (slug: string) => familias.find((f) => f.busca.test(slug))!;

export type DesignProduct = {
  slug: string;
  title: string;
  category: string;
  image: string;
  use: string;
  specs: string[];
  formFields: string[];
};

const categoryRules = [
  { match: ["lona", "rollup", "display", "coroplast", "trovicel", "backlight", "tela-bandera", "estireno"], category: "Gran formato" },
  { match: ["vinil", "laminado", "adherible", "iman"], category: "Viniles y adhesivos" },
  { match: ["tarjetas", "volantes", "tripticos", "folders", "hojas", "notas", "recetas", "recetarios"], category: "Papelería comercial" },
  { match: ["playera", "taza", "mousepad", "pin", "dtf"], category: "Promocionales" },
  { match: ["barniz", "doblez", "ojillos", "redondeo"], category: "Acabados" },
  { match: ["couche", "opalina", "albanene", "canvas"], category: "Materiales" },
];

/** Palabras que en el nombre del archivo van sin acento, pegadas o abreviadas. */
const words: Record<string, string> = {
  "3m": "3M", "10mil": "10 mil", "5mil": "5 mil", "1tinta": "a 1 tinta", "2tintas": "a 2 tintas", arana: "araña", cal15: "calibre 15",
  couche: "couché", dtf: "DTF", estatico: "estático", estireno: "estireno", fv: "frente y vuelta", holografico: "holográfico", iman: "imán",
  lamina: "lámina", magica: "mágica", medicos: "médicos", nino: "niño", pelicula: "película", pin: "pin", pvc: "PVC", remision: "remisión",
  rollup: "roll up", translucida: "translúcida", tripticos: "trípticos",
};

/** "volantes-media-fv" → "Volantes media frente y vuelta" */
const titleFromFile = (file: string) => {
  const text = file
    .replace(/\.(jpg|jpeg|png|webp)$/i, "")
    .split("-")
    .map((w) => words[w] || w.replace(/^(\d+)x(\d+)$/, "$1 × $2 cm").replace(/^(\d+)(gr|cm|mm)$/, (_, n, u) => `${n} ${u === "gr" ? "g" : u}`))
    .join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const slugFromFile = (file: string) => file.replace(/\.(jpg|jpeg|png|webp)$/i, "");

export function getDesignProduct(slug: string): DesignProduct {
  const file = catalogFiles.find((item) => slugFromFile(item) === slug) || catalogFiles[0];
  const lower = file.toLowerCase();
  const category =
    categoryRules.find((rule) => rule.match.some((word) => lower.includes(word)))?.category || "Impresión";
  const isLona = lower.includes("lona");
  const isVinyl = lower.includes("vinil") || lower.includes("adherible");
  const isApparel = lower.includes("playera") || lower.includes("dtf");
  const isPromo = isApparel || lower.includes("taza") || lower.includes("pin") || lower.includes("mousepad");
  const isPaper = ["tarjetas", "volantes", "tripticos", "folders", "hojas", "notas", "recetas"].some((word) =>
    lower.includes(word)
  );

  const formFields = [
    "Nombre y WhatsApp",
    "Cantidad aproximada",
    "¿Con diseño o sin diseño?",
    "Fecha ideal de entrega",
    "Subir archivo o indicar si necesita diseño",
  ];

  if (isLona || isVinyl) {
    formFields.splice(2, 0, "Medida final en cm o metros", "Uso: interior, exterior, evento o aparador");
  }
  if (isPaper) {
    formFields.splice(2, 0, "Tamaño final", "Impresión: frente o frente y vuelta", "Tipo de papel o acabado");
  }
  if (isPromo) {
    formFields.splice(2, 0, "Talla, color o variante", "Ubicación del estampado", "Número de tintas o arte");
  }

  return {
    slug,
    title: titleFromFile(file),
    category,
    image: `/pd/${familiaDe(slug).pieza}.webp`,
    use: getProductUse(lower, category),
    specs: getProductSpecs(lower, category),
    formFields,
  };
}

export const designProducts = catalogFiles.map((file) => getDesignProduct(slugFromFile(file)));

function getProductUse(file: string, category: string) {
  if (file.includes("lona")) return "Ideal para fachadas, eventos, promociones, anuncios temporales y puntos de venta.";
  if (file.includes("vinil")) return "Sirve para rotulación, etiquetas, aparadores, vehículos, decoración y señalización.";
  if (file.includes("tarjetas")) return "Ayuda a presentar tu marca con una primera impresión profesional y consistente.";
  if (file.includes("volantes") || file.includes("tripticos")) return "Perfecto para promociones, menús, campañas locales y activaciones comerciales.";
  if (file.includes("playera") || file.includes("taza") || file.includes("pin")) return "Producto útil para equipos, eventos, regalos corporativos y merchandising.";
  if (file.includes("hojas") || file.includes("folders")) return "Fortalece documentos, propuestas, entregas y comunicación institucional.";
  if (category === "Acabados") return "Agrega protección, mejor tacto y un acabado más profesional a tus impresos.";
  return "Pensado para que tu marca se vea clara, cuidada y lista para vender mejor.";
}

function getProductSpecs(file: string, category: string) {
  const base = ["Cotización por medida, cantidad y acabado", "Opción con diseño o con archivo listo", "Revisión antes de producir"];
  if (file.includes("lona")) return ["Medida personalizada", "Opciones de ojillos, bastilla o refuerzo", "Material según uso interior o exterior", ...base];
  if (file.includes("vinil")) return ["Suaje, impresión o corte según producto", "Acabado mate, brillante, transparente o especial", "Aplicación según superficie", ...base];
  if (category === "Papelería comercial") return ["Frente o frente y vuelta", "Papel y gramaje según presupuesto", "Acabados como laminado, doblez o redondeo", ...base];
  if (category === "Promocionales") return ["Color, talla o variante", "Área de impresión", "Cantidad por modelo", ...base];
  return base;
}

/** Invitaciones web reales: todas abren. */
export const invitaciones = [
  { slug: "luz-y-fabian", titulo: "Luz y Fabián", tipo: "Boda", url: "https://luzyfabian.netlify.app/", tono: "#8d2f3c", texto: "#ffffff" },
  { slug: "cumple-cesar-adrian", titulo: "César Adrián", tipo: "Cumpleaños vaquero", url: "https://cumplecesaradrian.netlify.app/", tono: "#ffd60a", texto: "#14121f" },
  { slug: "cumple-cristian", titulo: "Cristian", tipo: "Fiesta sorpresa", url: "https://cumplecristian.netlify.app/", tono: "#2a1a8a", texto: "#ffffff" },
  { slug: "plantilla-cerulean", titulo: "Ana y Nikita", tipo: "Plantilla de boda", url: "https://cerulean-chaja-b31358.netlify.app/", tono: "#ffc4da", texto: "#14121f" },
  { slug: "plantilla-helpful", titulo: "Pavel y Alina", tipo: "Plantilla de boda", url: "https://helpful-sfogliatella-b5b011.netlify.app/", tono: "#a6e6f7", texto: "#14121f" },
];

export const productosDe = (f: Familia) => designProducts.filter((p) => familiaDe(p.slug) === f);
