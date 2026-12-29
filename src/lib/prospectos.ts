// Prospectos: lo que comparten el panel y el servidor.

export const ESTADOS = ["Pendiente", "Enviado", "Respondió", "Cliente", "No contactar"] as const;
export const ZONAS = ["Zapopan", "Guadalajara y zona"] as const;
export const META_DIA = 10;

export type Prospecto = {
  id: string; clave: string; negocio: string; giro: string; zona: string; prioridad: "A" | "B"; num: string; contacto: string | null;
  sitio: string | null; tipo: string; dolor: string; servicio: string; mensaje: string; alcance: string | null;
  diagnostico: [string, string][]; estado: string; estado_on: string | null; notas: string | null; fuente: string; created_at: string;
};
export type Candidato = { clave: string; negocio: string; url: string | null; giro: string; zona: string; fuente: string; wa?: string; tel?: string; supuesto?: boolean };

type Giro = { es: RegExp; sa: string[]; osm: string[]; inegi: string[]; cosas: string; cliente: string; visual?: boolean };
/** `es`: palabras que confirman el giro en el título del sitio. `sa`: apartados de Sección Amarilla. `osm`: etiquetas de OpenStreetMap. `inegi`: palabras para el DENUE. */
export const GIROS: Record<string, Giro> = {
  Reclutamiento: { es: /reclut|vacante|empleo|personal|talento|recursos humanos|\brh\b|outsourcing|staffing|human/, sa: ["agencias-de-empleos", "recursos-humanos"], osm: ['"office"="employment_agency"'], inegi: ["reclutamiento", "colocacion de personal"], cosas: "sus vacantes", cliente: "el candidato" },
  Construcción: { es: /constru|obra|edifica|arquitect|remodela|ingenier|urbaniz|residenc/, sa: ["constructoras", "construcciones-en-general", "ingenieros-constructores", "arquitectos"], osm: ['"office"~"^(construction_company|architect|engineer)$"', '"craft"="builder"'], inegi: ["constructora", "edificacion"], cosas: "sus obras", cliente: "quien va a invertir", visual: true },
  Inmobiliaria: { es: /inmobil|bienes raices|propiedad|casas|departamento|terreno|preventa|real estate|realt|desarroll|avaluo|residenc/, sa: ["inmobiliarias", "bienes-raices", "fraccionadoras"], osm: ['"office"~"^(estate_agent|property_management)$"'], inegi: ["inmobiliaria"], cosas: "sus propiedades", cliente: "el comprador", visual: true },
  "Ropa y accesorios": { es: /ropa|moda|boutique|vestid|jeans|prenda|blusa|bolsa|lencer|traje|dama|textil|playera|fashion|bota|faja|danza/, sa: ["ropa", "boutiques", "ropa-fabricas", "ropa-deportiva", "vestidos-de-novia"], osm: ['"shop"~"^(clothes|boutique|bag|fashion_accessories|leather)$"'], inegi: ["ropa", "boutique"], cosas: "sus prendas", cliente: "la clienta" },
  Calzado: { es: /calzad|zapat|sandalia|tenis|bota|huarache/, sa: ["calzado", "zapaterias", "zapatos"], osm: ['"shop"="shoes"'], inegi: ["calzado"], cosas: "sus modelos", cliente: "el cliente" },
  Perfumes: { es: /perfum|fraganc|cosmet|aroma|esencia|maquill/, sa: ["perfumes", "perfumerias", "cosmeticos"], osm: ['"shop"~"^(perfumery|cosmetics)$"'], inegi: ["perfumeria"], cosas: "sus perfumes", cliente: "el cliente" },
  Joyería: { es: /joy|plata|\boro\b|anillo|argolla|reloj|broquel|bisuter|diamant/, sa: ["joyerias-y-relojerias", "joyerias"], osm: ['"shop"~"^(jewelry|watches)$"'], inegi: ["joyeria"], cosas: "sus piezas", cliente: "el cliente" },
  "Muebles y cocinas": { es: /mueble|cocina|closet|carpinter|sillas?\b|sala|colchon|mobiliario|decora|madera|interior/, sa: ["muebles", "cocinas-integrales", "carpinterias", "decoracion-de-interiores", "colchones", "muebles-para-oficina"], osm: ['"shop"~"^(furniture|kitchen|interior_decoration|bed)$"', '"craft"="carpenter"'], inegi: ["muebles", "cocinas integrales"], cosas: "sus muebles", cliente: "el cliente", visual: true },
  Uniformes: { es: /uniform|bordad|industrial|playera|bandera|corbata|seguridad/, sa: ["uniformes-industriales", "uniformes", "uniformes-escolares", "bordados"], osm: ['"craft"~"^(embroiderer|tailor)$"'], inegi: ["uniformes"], cosas: "sus uniformes", cliente: "la empresa que compra" },
  Eventos: { es: /evento|banquet|salon|terraza|boda|fiesta|taqui|mobiliario|renta|alquil|catering|quinta/, sa: ["banquetes", "eventos-sociales", "salones-para-fiestas", "salones-para-eventos", "renta-de-mobiliario", "alquiler-de-sillas-y-mesas"], osm: ['"amenity"="events_venue"', '"craft"="caterer"', '"shop"="party"'], inegi: ["salon de eventos", "banquetes"], cosas: "su salón o su montaje", cliente: "quien organiza el evento", visual: true },
  "Acabados y materiales": { es: /piso|cancel|persian|cortina|marmol|vidrio|alumin|herrer|ilumina|puerta|ventana|cantera|recubri|material|barro|acabado|alfombra|muro|block|granito|lampar|azulej|pvc/, sa: ["pisos", "canceles", "persianas", "marmol", "vidrios", "aluminio", "herrerias", "iluminacion", "materiales-para-construccion"], osm: ['"shop"~"^(tiles|flooring|curtain|lighting|glaziery|paint|bathroom_furnishing|building_materials)$"', '"craft"~"^(glaziery|window_construction|metal_construction|stonemason)$"'], inegi: ["pisos y recubrimientos", "canceleria"], cosas: "sus acabados", cliente: "el cliente", visual: true },
  Tiendas: { es: /tienda|regalo|ferreter|flor|papel|veterin|mascota|juguet|vino|electr|moto|optic|lente|refaccion|herramient/, sa: ["regalos", "ferreterias", "florerias", "papelerias", "veterinarias"], osm: ['"shop"~"^(gift|hardware|florist|stationery|pet|electronics|bicycle|toys|houseware|optician|alcohol)$"'], inegi: ["ferreteria", "floreria", "regalos"], cosas: "sus productos", cliente: "el cliente" },
  "Autos y refacciones": { es: /auto|refaccion|vehic|carro|renta de|car rental|llanta|amortigua|motor|camion|cars?\b/, sa: ["refaccionarias", "autos-usados", "renta-de-autos"], osm: ['"shop"~"^(car|car_parts|motorcycle|tyres)$"', '"amenity"="car_rental"'], inegi: ["refaccionaria", "venta de autos"], cosas: "sus autos o refacciones", cliente: "el cliente" },
  "Salud y belleza": { es: /dent|clinic|spa\b|optic|lente|dermat|belleza|estetic|salud|terapia|medic|facial|piel|vision|podolog/, sa: ["dentistas", "clinicas-de-belleza", "spas", "opticas", "medicos-dermatologos"], osm: ['"amenity"~"^(dentist|clinic|doctors)$"', '"shop"~"^(beauty|hairdresser|massage)$"'], inegi: ["dentista", "clinica de belleza"], cosas: "sus tratamientos", cliente: "el paciente" },
};

export const T = {
  existencias: "Existencias y pedidos a mano", dudas: "Dudas y asesoría por chat", horario: "Sin atención fuera de horario", cotiza: "Cotizan a mano",
  pdf: "Catálogo en PDF", precios: "Sin precios o catálogo visible", vista: "Sin vista previa o recorrido 3D", citas: "Citas y fechas a mano",
  interesados: "Interesados y candidatos a mano", viejo: "Sitio viejo o sin portafolio", sinsitio: "Sin sitio web a la vista",
} as const;

type Plantilla = { dolor: string; servicio: string; textos: ((c: string, q: string) => string)[] };
/** Un dolor, un servicio y varias formas de decirlo. Solo se afirma lo que el sitio muestra. */
export const PLANTILLAS: Record<string, Plantilla> = {
  [T.vista]: { dolor: "No encontré recorrido ni vista en 3D en su sitio", servicio: "Recorrido 360° o render", textos: [
    (c, q) => `Revisé su sitio y no encontré recorrido 360° ni vista en 3D de ${c}. Así ${q} decide solo con fotos. Hago recorridos y renders que se abren desde el celular. ¿Les enseño un ejemplo?`,
    (c, q) => `En su página ${q} ve fotos de ${c}, pero no encontré forma de recorrerlo ni verlo terminado. Eso alarga la decisión. Hago renders y recorridos 360° para resolverlo antes de la visita. ¿Ya manejan algo así?`,
  ] },
  [T.pdf]: { dolor: "Parte de su información se consulta en PDF", servicio: "Catálogo en línea con filtros y pedido a WhatsApp", textos: [
    (c, q) => `Vi que en su sitio hay que abrir archivos PDF para consultar información. En el celular ${q} tiene que descargar, ampliar y luego preguntar. Hago catálogos en línea con buscador y pedido directo a WhatsApp. ¿Cada cuánto actualizan ${c}?`,
    (c) => `Su sitio enlaza varios PDF. Cada cambio obliga a rehacer el archivo y volver a enviarlo. Hago catálogos en línea para que ustedes mismos actualicen ${c} y el pedido llegue armado a WhatsApp. ¿Quién lo actualiza hoy?`,
  ] },
  [T.cotiza]: { dolor: "La cotización se pide por mensaje o formulario", servicio: "Cotizador en línea o bot que toma los datos", textos: [
    (c, q) => `En su sitio la cotización se pide por mensaje. Cada solicitud cuesta varias preguntas antes de poder dar un precio. Hago cotizadores donde ${q} captura todo y ustedes reciben los datos completos. ¿Cuántas cotizaciones hacen por semana?`,
    (c, q) => `Para saber cuánto cuestan ${c}, ${q} tiene que escribirles y esperar. Hago bots de WhatsApp que piden medidas, cantidades y fotos antes de que ustedes contesten. ¿Qué dato les falta más seguido al cotizar?`,
  ] },
  [T.precios]: { dolor: "No encontré precios ni catálogo con detalle", servicio: "Catálogo administrable con precios o rangos", textos: [
    (c, q) => `Revisé su sitio y no encontré precios ni rangos de ${c}. Entonces ${q} tiene que preguntar por mensaje o sigue buscando. Hago catálogos que ustedes mismos actualizan, con botón a WhatsApp. ¿Es lo que más les preguntan?`,
    (c) => `En su página no encontré un catálogo con precios de ${c}. Cada consulta termina siendo una conversación desde cero. Hago catálogos con fichas y rangos, y el mensaje llega ya con el producto elegido. ¿Lo han considerado?`,
  ] },
  [T.horario]: { dolor: "Su sitio publica un horario fijo de atención", servicio: "Bot de WhatsApp fuera de horario", textos: [
    (c, q) => `Su sitio publica un horario fijo de atención. Si ${q} escribe después de cerrar, el mensaje espera hasta el día siguiente. Hago bots de WhatsApp que contestan lo básico y dejan los datos listos. ¿Reciben muchos mensajes en la noche?`,
    (c) => `Vi su horario de atención en el sitio. Las preguntas sobre ${c} que llegan de noche o en domingo se quedan esperando. Hago bots de WhatsApp que responden y apartan al interesado. ¿Hoy quién contesta fuera de horario?`,
  ] },
  [T.dudas]: { dolor: "Venden en línea, pero las dudas llegan por chat", servicio: "Bot de WhatsApp conectado a la tienda", textos: [
    (c, q) => `Ya venden en línea, pero las dudas siguen llegando por WhatsApp. Cada respuesta tardada puede dejar un carrito a medias. Hago bots que contestan sobre ${c}, envíos y pagos a cualquier hora. ¿Qué es lo que más les preguntan?`,
    (c, q) => `Su tienda en línea ya cobra; lo que no encontré es una respuesta automática para dudas antes de pagar. Hago bots de WhatsApp que orientan a ${q === "el cliente" ? "quien compra" : q} y mandan el enlace correcto. ¿Cuántos chats atienden al día?`,
  ] },
  [T.citas]: { dolor: "No encontré agenda en línea; la cita se pide por mensaje", servicio: "Agenda con recordatorios por WhatsApp", textos: [
    (c, q) => `En su sitio no encontré agenda en línea; la cita se pide por mensaje. Eso ocupa a recepción y deja huecos cuando alguien no llega. Hago agendas por WhatsApp con recordatorio automático. ¿Cuántas citas se les caen por semana?`,
    (c, q) => `Para apartar lugar, ${q} tiene que escribirles y esperar respuesta. Hago agendas que muestran los horarios libres y mandan recordatorio por WhatsApp. ¿Hoy confirman las citas uno por uno?`,
  ] },
  [T.interesados]: { dolor: "Los candidatos llegan por mensaje, sin filtro a la vista", servicio: "Filtro de candidatos por WhatsApp y seguimiento", textos: [
    () => `En su sitio el candidato contacta por WhatsApp y no encontré un filtro previo. Alguien tiene que preguntar lo mismo a cada persona. Hago bots que piden datos, descartan y ordenan por vacante. ¿Cuántos candidatos revisan por semana?`,
    () => `Cuando una vacante jala, los mensajes se juntan y se pierde el seguimiento. Hago un sistema donde cada candidato entra por WhatsApp, contesta el filtro y queda ordenado por etapa. ¿Hoy lo llevan en Excel?`,
  ] },
  [T.viejo]: { dolor: "El sitio muestra un aviso de años anteriores", servicio: "Rediseño del sitio con portafolio", textos: [
    (c, q) => `El aviso al pie de su sitio es de hace varios años. Aunque sigan trabajando igual, ${q} puede pensar que está abandonado. Hago sitios nuevos que muestran ${c} y llevan directo a WhatsApp. ¿Ustedes pueden actualizar el suyo?`,
  ] },
  [T.sinsitio]: { dolor: "Su ficha del directorio no enlaza un sitio web", servicio: "Sitio web con catálogo y botón a WhatsApp", textos: [
    (c, q) => `Los encontré en Sección Amarilla y su ficha no enlaza un sitio web. Si ${q} quiere ver ${c} antes de escribir, no tiene dónde. Hago sitios sencillos con catálogo y botón a WhatsApp. ¿Ya tienen página o venden solo por redes?`,
    (c) => `En su ficha de Sección Amarilla aparece el teléfono, pero no una página donde ver ${c}. Hago sitios con fotos, ubicación y botón a WhatsApp que ustedes mismos actualizan. ¿Tienen alguna página que no esté enlazada ahí?`,
  ] },
};

export const telefono = (n: string) => {
  const d = n.replace(/^52(?=\d{10}$)/, "");
  return d.length !== 10 ? n : /^(33|55|81)/.test(d) ? `${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}` : `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
};
export const llano = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const claveSimple = (url: string) => url.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];

/** Lee la lista en CSV (la misma que se descarga de la auditoría). Devuelve los renglones válidos y cuántos no lo son. */
export function leeCsv(t: string) {
  const filas: string[][] = [[""]];
  let dentro = false;
  const s = t.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const f = filas[filas.length - 1];
    if (dentro) {
      if (c !== '"') f[f.length - 1] += c;
      else if (s[i + 1] === '"') { f[f.length - 1] += c; i++; }
      else dentro = false;
    } else if (c === '"') dentro = true;
    else if (c === ",") f.push("");
    else if (c === "\n") filas.push([""]);
    else if (c !== "\r") f[f.length - 1] += c;
  }
  const [cab, ...resto] = filas.filter((f) => f.length > 1);
  const datos: Record<string, unknown>[] = [];
  let malos = 0;
  for (const f of resto) {
    const v = (n: string) => (f[(cab || []).findIndex((c) => c.trim().startsWith(n))] || "").trim();
    let num = v("WhatsApp").replace(/\D/g, "");
    if (num.length === 10) num = `52${num}`;
    const sitio = v("Sitio");
    const tipo = v("Tipo de dolor");
    if (!/^52\d{10}$/.test(num) || !/^https?:\/\//.test(sitio) || !v("Negocio") || !v("Primer mensaje") || !Object.hasOwn(GIROS, v("Giro")) || !(Object.values(T) as string[]).includes(tipo)) { malos++; continue; }
    datos.push({
      clave: claveSimple(sitio), negocio: v("Negocio"), giro: v("Giro"), zona: v("Zona"), prioridad: v("Prioridad") === "A" ? "A" : "B", num, contacto: v("Contacto") || null, sitio, tipo,
      dolor: v("Dolor principal") || tipo, servicio: v("Servicio") || "Por definir", mensaje: v("Primer mensaje"), alcance: v("Páginas") || null, fuente: "Lista importada",
      diagnostico: ["1 ", "2 ", "3 ", "4 "].map((n) => { const [a, ...b] = v(n).split(": "); return [a, b.join(": ")]; }),
    });
  }
  return { datos, malos };
}
