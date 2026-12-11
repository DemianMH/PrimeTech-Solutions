import { portfolioProjects } from "@/lib/site";

export type ShowcaseProject = {
  slug: string;
  title: string;
  category: string;
  url: string;
  /** El sitio permite mostrarse dentro de un iframe (sin X-Frame-Options / frame-ancestors). */
  embeddable: boolean;
  featured?: boolean;
  accent: string;
  shots: { desktop: string; mobile: string };
  description: string;
  impact: string;
  highlights: string[];
  tags: string[];
};

const live = (slug: string) => ({
  desktop: `/obra/${slug}-largo.webp`,
  mobile: `/obra/${slug}-cel-largo.webp`,
});

/** Proyectos más recientes: se muestran primero y destacados. */
const featuredProjects: ShowcaseProject[] = [
  {
    slug: "thu-crm",
    title: "THU CRM",
    category: "CRM de reclutamiento con IA",
    url: "https://crm.thu.com.mx/",
    embeddable: false,
    featured: true,
    accent: "#8b8ff0",
    shots: live("thu-crm"),
    description:
      "Sistema completo para THU Talento Humano que reúne vacantes, candidatos, conversaciones, pruebas psicométricas y contrataciones en un solo lugar, instalado en su propio servidor.",
    impact:
      "Cada candidato recorre el mismo camino, de la primera respuesta a la contratación, y el equipo ve en qué etapa va, quién lo atiende y qué sigue, con la IA haciendo el seguimiento y una persona aprobando lo importante.",
    highlights: [
      "Captura de candidatos desde WhatsApp, anuncios, bolsas, referidos y formularios, sin duplicados.",
      "Bandeja unificada de mensajes: WhatsApp oficial y no oficial, correo y más.",
      "Psicometría propia con informes de apoyo de IA y agenda de entrevistas con recordatorios.",
      "Permisos por rol y módulo, bloqueo por intentos y registro de lo que hace cada persona.",
    ],
    tags: ["CRM", "Reclutamiento", "IA", "WhatsApp", "Servidor propio"],
  },
  {
    slug: "thu-empleos",
    title: "THU Empleos",
    category: "Bolsa de trabajo con IA",
    url: "https://reclutamiento.thu.com.mx/",
    embeddable: false,
    featured: true,
    accent: "#6fb6ff",
    shots: live("thu-empleos"),
    description:
      "Bolsa de trabajo pública conectada al CRM: los candidatos buscan vacantes y se postulan, y las empresas publican vacantes con planes de suscripción mensual o anual.",
    impact:
      "Alimenta al CRM con candidatos calificados: la IA ayuda a cada persona a armar su CV, buscar en lenguaje natural y ver qué tanto encaja con cada vacante.",
    highlights: [
      "Creador de CV con IA en español o inglés, con descarga en PDF.",
      "Búsqueda en lenguaje natural y «encaje» por vacante (habilidades, zona, sueldo y experiencia).",
      "Planes para empresas: gratuito, básico, profesional y empresarial.",
      "Privacidad: el candidato decide quién ve su perfil y puede borrar sus datos.",
    ],
    tags: ["Bolsa de trabajo", "Suscripciones", "IA", "Privacidad"],
  },
  {
    slug: "flotilla-nacional",
    title: "Flotilla Nacional",
    category: "Plataforma de gestión de flotillas",
    url: "https://flotillanacional.com/",
    embeddable: false,
    featured: true,
    accent: "#c6f432",
    shots: live("flotilla-nacional"),
    description:
      "Plataforma para una empresa que coordina mantenimiento, suministros, telepeaje y una red de talleres para flotillas en todo México. El sitio explica el servicio y muestra cómo se ve la operación desde dentro.",
    impact:
      "Convierte un servicio complejo de logística en una experiencia clara: el cliente entiende el proceso, la cobertura y lo que verá en su portal antes de solicitar el diagnóstico.",
    highlights: [
      "Seguimiento visual del servicio en 7 etapas, de la solicitud al cierre.",
      "Mapa interactivo de cobertura nacional con proveedores vinculados.",
      "Portal cliente con vista demo: unidades, servicios, documentos, evidencias y finanzas.",
      "Diseño oscuro de alto contraste, SVG/WebP y sitemap para SEO.",
    ],
    tags: ["Portal cliente", "Logística", "Mapa interactivo", "B2B"],
  },
  {
    slug: "constructora-444",
    title: "Constructora 4:44",
    category: "Plataforma inmobiliaria y crowdfunding",
    url: "https://constructora444.com/",
    embeddable: false,
    featured: true,
    accent: "#e8b04b",
    shots: live("constructora-444"),
    description:
      "Sitio para una constructora e inmobiliaria de Guadalajara: venta de casas y departamentos, construcción para terceros, supervisión de obra y crowdfunding inmobiliario para inversionistas.",
    impact:
      "Une venta, inversión y confianza en un solo lugar: cada proyecto tiene su ficha con datos clave y el visitante puede agendar visita o pedir cotización sin salir del sitio.",
    highlights: [
      "Fichas de proyectos activos y entregados con unidades, superficie y precio.",
      "Formulario para agendar visita o llamada eligiendo proyecto y horario.",
      "Portales privados para inversionistas e inmobiliarias aliadas.",
      "Imágenes WebP responsivas y versión de logo para fondo claro y oscuro.",
    ],
    tags: ["Inmobiliaria", "Crowdfunding", "Portal privado", "Leads"],
  },
  {
    slug: "abisai-handbags",
    title: "Abisai Handbags",
    category: "Catálogo mayorista administrable",
    url: "https://abisaihandbags.com/",
    embeddable: false,
    featured: true,
    accent: "#e58fb1",
    shots: live("abisai-handbags"),
    description:
      "Catálogo para un importador y distribuidor de bolsas, carteras y mochilas al mayoreo en Zapopan, con envíos a todo México y colecciones por temporada.",
    impact:
      "Lleva al comprador mayorista del interés a la conversación: filtra por categoría o temporada, recibe una recomendación rápida y solicita acceso de mayoreo o escribe por WhatsApp.",
    highlights: [
      "Catálogo filtrable por categoría y temporada, con catálogos digitales.",
      "Asistente «Descúbrelo en 10 segundos» que recomienda según uso y estilo.",
      "Solicitud de acceso mayorista y sección de colaboraciones con marcas.",
      "Panel de administración para cargar y actualizar productos.",
    ],
    tags: ["Catálogo", "Mayoreo", "Panel admin", "WhatsApp"],
  },
];

/** Sitios con cabeceras verificadas que permiten mostrarse en iframe. */
const embeddableUrls = new Set([
  "https://czcprojects.com.mx",
  "https://tersusclean.com.mx",
  "https://portofinoconway.com",
  "https://berecardenascosmetologia.com.mx/",
]);

const accents = ["#38bdf8", "#a78bfa", "#34d399", "#fb7185", "#fbbf24", "#22d3ee", "#f472b6", "#60a5fa", "#4ade80", "#f97316"];

const slugFromImage = (path: string) => path.split("/").pop()!.replace(/-desktop\.png$/, "");

const legacyProjects: ShowcaseProject[] = portfolioProjects.map((project, index) => {
  const slug = slugFromImage(project.images.desktop);
  return {
    slug,
    title: project.title,
    category: project.category,
    url: project.url,
    embeddable: embeddableUrls.has(project.url),
    accent: accents[index % accents.length],
    shots: live(slug),
    description: project.description,
    impact: project.impact,
    highlights: [],
    tags: project.tags,
  };
});

export const showcaseProjects: ShowcaseProject[] = [...featuredProjects, ...legacyProjects];

/** Cómo se presenta cada sitio: una frase y su propio color de fondo (siempre claro, con texto oscuro). */
const vitrina: Record<string, [frase: string, tono: string]> = {
  "constructora-444": ["Departamentos que se recorren antes de construirse.", "#ffb27a"],
  "abisai-handbags": ["El catálogo de bolsas que se vende al mayoreo.", "#f4c6cf"],
  "flotilla-nacional": ["Camionetas de todo el país en una sola pantalla.", "#d3f25c"],
  "thu-empleos": ["Buscas trabajo como si platicaras.", "#c3cdff"],
  "thu-crm": ["De la primera respuesta a la contratación.", "#b9d6ff"],
  inapecc: ["Trámites de universidades, explicados paso a paso.", "#f2d077"],
  "portofino-conway": ["Del antojo al pedido, sin vueltas.", "#f6a48b"],
  "3a-rent": ["Maquinaria lista para rentar hoy.", "#ffbe5c"],
  "sadaca-industrial": ["Máquinas enormes, explicadas fácil.", "#b4d9c0"],
  "tersus-clean": ["Salas, colchones y autos: se cotiza por WhatsApp.", "#bcd3ff"],
  "czc-projects": ["Redes, paneles solares e instalaciones.", "#a6dcf2"],
  "bere-cardenas": ["Cursos de cosmetología con acceso para alumnos.", "#e9cfa9"],
  "revive-the-fire": ["Un ministerio que habla en dos idiomas.", "#ffd58a"],
};

/** Orden del portafolio. Solo entran sitios que siguen en línea. */
export const obra = Object.entries(vitrina).map(([slug, [frase, tono]]) => ({ ...showcaseProjects.find((p) => p.slug === slug)!, frase, tono }));
export type Obra = (typeof obra)[number];
export const obraPorSlug = (slug: string) => obra.find((p) => p.slug === slug);
