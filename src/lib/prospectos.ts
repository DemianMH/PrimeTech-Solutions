// Prospectos: lo que comparten el panel y el servidor.

/** Etapas en orden. Las tres últimas ya no piden nada. */
export const ESTADOS = ["Pendiente", "Enviado", "Seguimiento", "Respondió", "Cotización", "Cliente", "Sin respuesta", "No contactar"] as const;
export const ZONAS = ["Zapopan", "Guadalajara y zona"] as const;
export const META_DIA = 10;

export type Prospecto = {
  id: string; clave: string; negocio: string; giro: string; zona: string; prioridad: "A" | "B"; num: string; contacto: string | null;
  sitio: string | null; tipo: string; dolor: string; servicio: string; mensaje: string; alcance: string | null;
  diagnostico: [string, string][]; estado: string; estado_on: string | null; enviado_on?: string | null; proximo_on?: string | null; historial?: { on: string; que: string }[]; siguiente?: string | null; notas: string | null; fuente: string; created_at: string;
};
export type Candidato = { clave: string; negocio: string; url: string | null; giro: string; zona: string; fuente: string; wa?: string; tel?: string; supuesto?: boolean };

type Giro = { es: RegExp; sa: string[]; osm: string[]; inegi: string[]; cosas: string; cliente: string; visual?: boolean; citas?: boolean };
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
  Tiendas: { es: /tienda|regalo|ferreter|flor|papel|veterin|mascota|juguet|vino|electr|moto|optic|lente|refaccion|herramient/, sa: ["regalos", "ferreterias", "florerias", "papelerias"], osm: ['"shop"~"^(gift|hardware|florist|stationery|electronics|bicycle|toys|houseware|optician|alcohol)$"'], inegi: ["ferreteria", "floreria", "regalos"], cosas: "sus productos", cliente: "el cliente" },
  "Autos y refacciones": { es: /auto|refaccion|vehic|carro|renta de|car rental|llanta|amortigua|motor|camion|cars?\b/, sa: ["refaccionarias", "autos-usados", "renta-de-autos"], osm: ['"shop"~"^(car|car_parts|motorcycle|tyres)$"', '"amenity"="car_rental"'], inegi: ["refaccionaria", "venta de autos"], cosas: "sus autos o refacciones", cliente: "el cliente" },
  "Salud y belleza": { es: /dent|clinic|spa\b|optic|lente|dermat|belleza|estetic|salud|terapia|medic|facial|piel|vision|podolog/, sa: ["dentistas", "clinicas-de-belleza", "spas", "opticas", "medicos-dermatologos"], osm: ['"amenity"~"^(dentist|clinic|doctors)$"', '"shop"~"^(beauty|hairdresser|massage)$"'], inegi: ["dentista", "clinica de belleza"], cosas: "sus tratamientos", cliente: "el paciente", citas: true },
  "Restaurantes y cafés": { es: /restaur|cafe|pizz|taco|taquer|marisc|cocina|comida|burger|hambur|sushi|cenadur|birria|carnes|asador|bistro|\bbar\b|menu|grill/, sa: ["restaurantes", "cafeterias", "mariscos", "comida-para-llevar", "taquerias"], osm: ['"amenity"~"^(restaurant|cafe|fast_food|bar)$"'], inegi: ["restaurante", "cafeteria"], cosas: "sus platillos", cliente: "el comensal" },
  "Pastelerías y alimentos": { es: /pastel|panader|\bpan\b|reposter|dulce|chocolat|helad|carnicer|\bcarnes?\b|abarrot|alimento|gourmet|queso|botana|tequila|vinos?\b|licor|\bmiel\b/, sa: ["pastelerias", "panaderias", "dulcerias", "dulces", "carnicerias", "vinos-y-licores"], osm: ['"shop"~"^(bakery|pastry|confectionery|chocolate|butcher|deli|ice_cream|wine|beverages)$"'], inegi: ["pasteleria", "dulceria"], cosas: "sus productos", cliente: "el cliente" },
  "Escuelas y cursos": { es: /escuel|colegio|academi|curso|clases|guarder|kinder|preescolar|primaria|instituto|idioma|ingles|universi|educa|manejo|natacion|estancia infantil|montessori/, sa: ["escuelas", "colegios", "jardines-de-ninos", "guarderias", "escuelas-de-idiomas", "escuelas-de-computacion", "escuelas-de-manejo", "escuelas-de-natacion"], osm: ['"amenity"~"^(kindergarten|language_school|driving_school|music_school|college|prep_school|childcare)$"', '"amenity"="school"'], inegi: ["escuela", "academia"], cosas: "sus cursos y horarios", cliente: "quien busca inscribirse" },
  "Gimnasios y deporte": { es: /gimnas|\bgym\b|fitness|crossfit|yoga|pilates|deport|padel|cancha|entrena|box\b|danza|baile|natacion/, sa: ["gimnasios", "canchas-deportivas", "academias-de-baile", "articulos-deportivos"], osm: ['"leisure"~"^(fitness_centre|sports_centre|dance)$"', '"shop"="sports"'], inegi: ["gimnasio", "articulos deportivos"], cosas: "sus clases y planes", cliente: "quien quiere inscribirse", citas: true },
  "Despachos y asesoría": { es: /contador|contab|contable|fiscal|abogad|jurid|legal|\bley|notar|aduan|consultor|asesor|despacho|auditor|patente|tramite/, sa: ["contadores", "abogados", "despachos-juridicos", "agentes-aduanales", "consultorias"], osm: ['"office"~"^(lawyer|accountant|tax_advisor|notary|consulting|financial_advisor)$"'], inegi: ["despacho contable", "bufete juridico"], cosas: "sus servicios", cliente: "quien necesita asesoría", citas: true },
  "Seguros y finanzas": { es: /(agente|asesor|agencia|venta|promotor|correduria)[a-z ]{0,14} seguros|seguros (de|para|medic|y fianzas)|\bseguros$|asegurad|poliza|fianza|gastos medicos|credito|financier|prestamo|hipotec/, sa: ["seguros", "agentes-de-seguros"], osm: ['"office"~"^(insurance|financial)$"'], inegi: ["agente de seguros", "fianzas"], cosas: "sus seguros o planes", cliente: "quien quiere cotizar" },
  "Viajes y hoteles": { es: /hotel|hosta|viaje|tour|turis|excursion|agencia|reserva|suites|hosped|vuelo|crucero/, sa: ["agencias-de-viajes", "hoteles", "transporte-turistico", "autobuses-turismo"], osm: ['"tourism"~"^(hotel|hostel|guest_house|motel|apartment)$"', '"shop"="travel_agency"'], inegi: ["agencia de viajes", "hotel"], cosas: "sus paquetes o habitaciones", cliente: "el viajero" },
  "Veterinarias y mascotas": { es: /veterin|mascota|\bpets?\b|perr|canin|felin|animal|estetica can|acuario/, sa: ["veterinarias", "clinicas-veterinarias", "tiendas-de-mascotas"], osm: ['"amenity"="veterinary"', '"shop"~"^(pet|pet_grooming)$"'], inegi: ["veterinaria", "mascotas"], cosas: "sus servicios y productos", cliente: "el dueño de la mascota", citas: true },
  "Imprenta y publicidad": { es: /impren|impres|publicid|lona|rotul|anuncio|promocional|serigraf|etiquet|grafic|vinil|sublim|letrero|señal|senal/, sa: ["imprentas", "anuncios-luminosos", "publicidad", "articulos-promocionales", "lonas", "rotulos"], osm: ['"shop"~"^(copyshop|printing|signs)$"', '"craft"~"^(printer|signmaker|print_shop)$"', '"office"="advertising_agency"'], inegi: ["imprenta", "anuncios publicitarios"], cosas: "sus impresos", cliente: "el cliente" },
  "Servicios para casa y oficina": { es: /limpieza|fumiga|plaga|plomer|imperme|jardin|tapicer|aire acondicionado|climat|lavander|tintorer|electricist|manten|repara|alberca|cerrajer|mudanza/, sa: ["limpieza", "fumigaciones", "impermeabilizantes", "aire-acondicionado", "jardineria", "tapicerias", "tintorerias", "albercas"], osm: ['"shop"~"^(laundry|dry_cleaning|locksmith|swimming_pool)$"', '"craft"~"^(plumber|electrician|hvac|gardener|upholsterer|cleaning|pest_control|roofer|painter)$"'], inegi: ["fumigacion", "servicios de limpieza"], cosas: "sus servicios", cliente: "el cliente" },
  "Mudanzas y transporte": { es: /mudanza|flete|transport|logistic|paqueter|carga|grua|envio|almacen|bodega/, sa: ["mudanzas", "fletes", "transportes", "gruas", "paqueteria"], osm: ['"office"~"^(moving_company|logistics|courier)$"', '"shop"="storage_rental"'], inegi: ["mudanzas", "autotransporte de carga"], cosas: "sus fletes o mudanzas", cliente: "quien necesita mover algo" },
  "Talleres mecánicos": { es: /taller|mecanic|automotriz|hojalater|afinacion|frenos|llanta|suspension|transmision|detallado|car wash|autolavado|servicio automotriz|rines/, sa: ["talleres-mecanicos", "hojalateria-y-pintura"], osm: ['"shop"~"^(car_repair|motorcycle_repair)$"', '"amenity"="car_wash"'], inegi: ["taller mecanico", "hojalateria"], cosas: "sus servicios", cliente: "el dueño del auto", citas: true },
  "Industria y mayoreo": { es: /industri|maquin|empaque|carton|plasticos?\b|quimic|montacarga|fabric|manufactur|torno|\bcnc\b|acero|proveedor|mayoreo|distribuid|herramienta|valvula|tornill/, sa: ["maquinaria", "empaques", "cajas-de-carton", "plasticos", "productos-quimicos", "montacargas", "torno"], osm: ['"shop"~"^(trade|wholesale|chemist_wholesale|industrial)$"', '"craft"~"^(metal_construction|electronics_repair|plastics)$"'], inegi: ["maquinaria", "empaques de carton"], cosas: "sus productos", cliente: "el comprador" },
  "Energía solar y equipos": { es: /solar|fotovolt|panel|elevador|energia|bomba|calentador|purifica|filtro|\bagua\b/, sa: ["energia-solar", "paneles-solares", "elevadores", "computadoras"], osm: ['"shop"~"^(energy|computer|water_filter)$"', '"office"="energy_supplier"'], inegi: ["paneles solares", "elevadores"], cosas: "sus equipos", cliente: "quien quiere cotizar" },
  "Fotografía y video": { es: /fotogra|\bfoto|video|\bstudio|estudio|produccion|audiovisual/, sa: ["fotografos", "fotografia"], osm: ['"shop"~"^(photo|photo_studio)$"', '"craft"="photographer"'], inegi: ["fotografia"], cosas: "sus paquetes de foto", cliente: "el cliente", citas: true },
  "Terapias y consultorios": { es: /psicolog|terapi|nutri|fisio|rehabilit|laborator|analisis|consultorio|quiropr|adulto mayor|asilo|geriatr|medic|clinic|salud|hospital/, sa: ["psicologos", "nutriologos", "fisioterapia", "laboratorios-de-analisis-clinicos", "asilos", "hospitales"], osm: ['"healthcare"~"^(psychotherapist|physiotherapist|laboratory|nutrition_counselling|podiatrist|alternative|rehabilitation|speech_therapist)$"', '"amenity"="nursing_home"'], inegi: ["psicologia", "fisioterapia"], cosas: "sus consultas", cliente: "el paciente", citas: true },
  "Telas, libros y música": { es: /\btelas?\b|merceri|\bhilo|estambre|libro|librer|instrumento|musica|guitarra|biciclet|\bbici|cicl/, sa: ["telas", "mercerias", "libros", "instrumentos-musicales", "bicicletas"], osm: ['"shop"~"^(fabric|sewing|wool|books|musical_instrument|bicycle|art|craft)$"'], inegi: ["telas", "libreria"], cosas: "sus productos", cliente: "el cliente" },
};

export const T = {
  existencias: "Existencias y pedidos a mano", dudas: "Dudas y asesoría por chat", horario: "Sin atención fuera de horario", cotiza: "Cotizan a mano",
  pdf: "Catálogo en PDF", precios: "Sin precios o catálogo visible", vista: "Sin vista previa o recorrido 3D", citas: "Citas y fechas a mano",
  interesados: "Interesados y candidatos a mano", viejo: "Sitio viejo o sin portafolio", sinsitio: "Sin sitio web a la vista",
} as const;

type Plantilla = { dolor: string; servicio: string; textos: ((c: string, q: string) => string)[] };
/** Un dolor, un servicio y varias formas de decirlo. Primero qué hago (para que no crean que soy cliente), luego lo que muestra su sitio y al final una muestra fácil de aceptar. */
export const PLANTILLAS: Record<string, Plantilla> = {
  [T.vista]: { dolor: "No encontré recorrido ni vista en 3D en su sitio", servicio: "Recorrido 360° o render", textos: [
    (c, q) => `Hago renders y recorridos 360° para negocios. Revisé su sitio y no encontré recorrido ni vista en 3D de ${c}. Así ${q} decide solo con fotos. Con un enlace lo recorre desde su celular. ¿Le enseño uno que ya hice?`,
    (c, q) => `Hago renders y recorridos 360° para negocios. En su página ${q} ve fotos de ${c}, pero no encontré forma de recorrerlo ni verlo terminado. Eso alarga la decisión. ¿Le enseño un ejemplo en su celular?`,
  ] },
  [T.pdf]: { dolor: "Parte de su información se consulta en PDF", servicio: "Catálogo en línea con filtros y pedido a WhatsApp", textos: [
    (c, q) => `Hago catálogos en línea para negocios. En su sitio hay que abrir archivos PDF, y desde el celular ${q} tiene que descargar, ampliar y luego preguntar. En línea lo busca y lo pide por WhatsApp. ¿Le preparo una muestra con su propia información, sin costo?`,
    (c) => `Hago catálogos en línea para negocios. Su sitio enlaza varios PDF, y cada cambio obliga a rehacer el archivo y volver a enviarlo. En línea, ustedes mismos actualizan ${c}. ¿Le preparo una muestra con parte de esa información, sin costo?`,
  ] },
  [T.cotiza]: { dolor: "La cotización se pide por mensaje o formulario", servicio: "Cotizador en línea o bot que toma los datos", textos: [
    () => `Hago cotizadores en línea para negocios. En su sitio la cotización se pide por mensaje, y cada una cuesta varias preguntas antes de dar un precio. Con un cotizador les llega con los datos completos. ¿Le preparo un ejemplo con lo que más le cotizan, sin costo?`,
    (c, q) => `Hago chatbots de WhatsApp para negocios. Para saber cuánto cuestan ${c}, ${q} tiene que escribirles y esperar. Un chatbot puede pedir los datos y las fotos antes de que ustedes contesten. ¿Le enseño cómo tomaría una cotización?`,
  ] },
  [T.precios]: { dolor: "No encontré precios ni catálogo con detalle", servicio: "Catálogo administrable con precios o rangos", textos: [
    (c, q) => `Hago catálogos en línea para negocios. Revisé su sitio y no encontré precios ni rangos de ${c}. Entonces ${q} pregunta por mensaje o sigue buscando. ¿Le preparo una muestra con lo que más le preguntan, sin costo?`,
    (c) => `Hago catálogos en línea para negocios. En su página no encontré ${c} con precios o rangos, así que cada consulta empieza desde cero. Con un catálogo, el mensaje llega con la opción ya elegida. ¿Le preparo una muestra, sin costo?`,
  ] },
  [T.horario]: { dolor: "Su sitio publica un horario fijo de atención", servicio: "Bot de WhatsApp fuera de horario", textos: [
    (c, q) => `Hago chatbots de WhatsApp para negocios. Su sitio publica un horario fijo de atención. Si ${q} escribe después de cerrar, espera hasta el día siguiente o busca en otro lado. ¿Le enseño cómo contestaría un chatbot a esa hora?`,
    (c) => `Hago chatbots de WhatsApp para negocios. Vi su horario de atención. Las preguntas sobre ${c} que llegan de noche o en domingo se quedan esperando. Un chatbot contesta lo básico y les deja los datos. ¿Le enseño cómo lo haría?`,
  ] },
  [T.dudas]: { dolor: "Venden en línea, pero las dudas llegan por chat", servicio: "Bot de WhatsApp conectado a la tienda", textos: [
    (c) => `Hago chatbots de WhatsApp para negocios. Ya venden en línea, y no encontré respuesta automática para las dudas antes de pagar. Quien espera puede dejar el carrito a medias. ¿Le enseño cómo contestaría con ${c}?`,
    () => `Hago chatbots de WhatsApp para negocios. Su tienda en línea ya cobra; lo que no encontré es quién resuelva dudas de envío o de pago cuando están cerrados. Un chatbot puede hacerlo y mandar el enlace correcto. ¿Le enseño cómo contestaría?`,
  ] },
  [T.citas]: { dolor: "No encontré agenda en línea; la cita se pide por mensaje", servicio: "Agenda con recordatorios por WhatsApp", textos: [
    () => `Hago agendas y chatbots de WhatsApp para negocios. En su sitio no encontré agenda en línea; la cita se pide por mensaje. Eso ocupa a quien atiende y deja huecos cuando alguien no llega. ¿Le enseño cómo agendaría y mandaría el recordatorio?`,
    (c, q) => `Hago agendas y chatbots de WhatsApp para negocios. Para apartar lugar, ${q} tiene que escribirles y esperar respuesta. Con una agenda ve los horarios libres y recibe su recordatorio. ¿Le enseño cómo funcionaría con sus horarios?`,
  ] },
  [T.interesados]: { dolor: "Los candidatos llegan por mensaje, sin filtro a la vista", servicio: "Chatbot para seguimiento de candidatos", textos: [
    () => `Hago chatbots de WhatsApp para empresas. En su sitio el candidato contacta por WhatsApp y no encontré un filtro previo. Un chatbot puede hacer las primeras preguntas y dar seguimiento a cada persona. ¿Le enseño cómo contestaría a un candidato?`,
    () => `Hago chatbots de WhatsApp para empresas. Cuando una vacante atrae a muchas personas, varias se quedan sin respuesta. Un chatbot les contesta al momento, hace las primeras preguntas y les recuerda su entrevista. ¿Le enseño cómo lo haría?`,
  ] },
  [T.viejo]: { dolor: "El sitio muestra un aviso de años anteriores", servicio: "Rediseño del sitio con portafolio", textos: [
    (c, q) => `Hago páginas web para negocios. El aviso al pie de su sitio es de hace varios años. Aunque sigan trabajando igual, ${q} puede pensar que está abandonado. ¿Le enseño cómo se vería una página nueva con ${c}, sin costo?`,
  ] },
  [T.sinsitio]: { dolor: "Su ficha del directorio no enlaza un sitio web", servicio: "Sitio web con catálogo y botón a WhatsApp", textos: [
    (c, q) => `Hago páginas web para negocios. Los encontré en Sección Amarilla y su ficha no enlaza un sitio. Si ${q} quiere ver ${c} antes de escribir, no tiene dónde. ¿Le preparo una muestra con sus fotos, sin costo?`,
    (c) => `Hago páginas web para negocios. En su ficha de Sección Amarilla aparece el teléfono, pero no una página donde ver ${c}. Puede llevar fotos, ubicación y botón a WhatsApp. ¿Le preparo una muestra, sin costo?`,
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
      dolor: v("Dolor principal") || tipo, servicio: v("Servicio") || "Por definir", mensaje: v("Primer mensaje"), alcance: v("Páginas") || null, fuente: v("Fuente") || "Lista importada",
      diagnostico: ["1 ", "2 ", "3 ", "4 "].map((n) => { const [a, ...b] = v(n).split(": "); return [a, b.join(": ")]; }),
    });
  }
  return { datos, malos };
}

/* ---------- Seguimiento ---------- */

export const hoy = () => new Date().toLocaleDateString("en-CA");
/** Suma días hábiles: se salta fines de semana, Navidad, Año Nuevo, 1 de mayo y 16 de septiembre. */
export function habiles(desde: string, n: number) {
  const d = new Date(`${desde}T12:00:00`);
  while (n > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() % 6 && !["01-01", "05-01", "09-16", "12-25"].includes(d.toLocaleDateString("en-CA").slice(5))) n--;
  }
  return d.toLocaleDateString("en-CA");
}
/** Qué toca después de cada etapa y en cuántos días hábiles. */
export const PASO: Record<string, { que: string; dias: number }> = {
  Enviado: { que: "Mandar un recordatorio", dias: 3 },
  Seguimiento: { que: "Cerrar si no contestó", dias: 5 },
  Respondió: { que: "Contestarle y mandar una muestra", dias: 1 },
  Cotización: { que: "Preguntar qué decidió", dias: 3 },
};
export const fechaEnvio = (r: Prospecto) => r.enviado_on || (r.estado === "Pendiente" ? null : r.estado_on);
export const proximo = (r: Prospecto) => (PASO[r.estado] ? r.proximo_on || habiles(r.estado_on || hoy(), PASO[r.estado].dias) : null);
/** Todo lo que cambia al pasar a otra etapa. */
export function pasaA(r: Prospecto, estado: string): Partial<Prospecto> {
  const h = hoy();
  if (estado === "Pendiente") return { estado, estado_on: null, enviado_on: null, proximo_on: null, historial: [] };
  return { estado, estado_on: h, enviado_on: fechaEnvio(r) || (estado === "No contactar" ? null : h), proximo_on: PASO[estado] ? habiles(h, PASO[estado].dias) : null, historial: [...(r.historial || []), { on: h, que: estado }] };
}
const CONTESTO = ["Respondió", "Cotización", "Cliente"];
export const contesto = (r: Prospecto) => CONTESTO.includes(r.estado) || (r.historial || []).some((x) => CONTESTO.includes(x.que));

export const RECORDATORIO = "Hola, soy Demian, el de las páginas web y chatbots. Retomo mi mensaje por si se perdió. ¿Le mando el ejemplo para que lo vea cuando tenga un momento? Si no le interesa, dígame y no le insisto.";
/** El mensaje que toca mandar: el escrito para ese negocio o, si no hay, el de su etapa. */
export const mensajeSiguiente = (r: { estado: string; siguiente?: string | null }) =>
  r.siguiente || ({
    Enviado: RECORDATORIO,
    Respondió: "Hola. Retomo lo que platicamos. ¿Le preparo la muestra o prefiere que lo dejemos para más adelante?",
    Cotización: "Hola. ¿Pudo revisar la propuesta? Si algo no va con lo que necesita, dígame qué y lo ajustamos.",
  } as Record<string, string>)[r.estado] || "";
/** Cuando con esa persona se habla por correo y no por WhatsApp. */
export const porCorreo = (r: { contacto?: string | null }) => r.contacto?.match(/[^\s:,<]+@[^\s,>]+/)?.[0] || "";
/** Ya le escribió: a los enviados se les marca el recordatorio; a los demás se les pone otra fecha. */
export function yaEscribi(r: Prospecto): Partial<Prospecto> {
  if (r.estado === "Enviado") return { ...pasaA(r, "Seguimiento"), siguiente: null };
  return { siguiente: null, proximo_on: habiles(hoy(), 3), historial: [...(r.historial || []), { on: hoy(), que: "Le volví a escribir" }] };
}
/** Qué contestar según lo que respondan. Nada de precios, plazos ni resultados que no estén confirmados. */
export function respuestas(r: Prospecto): [string, string][] {
  const g = GIROS[r.giro];
  const visual = r.giro === "Construcción" || r.giro === "Inmobiliaria";
  const interes =
    r.giro === "Reclutamiento" ? "Con gusto. ¿Qué tres preguntas le hace siempre a un candidato antes de citarlo? Con eso le enseño cómo contestaría el chatbot y cómo le daría seguimiento."
    : visual ? "Este recorrido lo hice para una constructora de Guadalajara: https://constructora444.com/tour-torres-tadeo/recorrido.html?d=depa1 Si me pasa planos o fotos de una propiedad, le digo qué se puede hacer y cuánto costaría."
    : g?.citas || r.tipo === T.citas || r.tipo === T.horario ? "¿Me comparte las cinco preguntas que más le hacen? Con eso le enseño cómo respondería el asistente."
    : "Le preparo una muestra con tres de sus productos o servicios para que la vea en su celular. ¿Me manda fotos y los datos que siempre le preguntan?";
  return [
    ["Le interesa", interes],
    ["Cree que eres cliente", "¡Mucho gusto! No es para comprar, le escribo porque hago páginas web y chatbots para negocios. Justo lo que me acaba de preguntar lo puede contestar el cliente solo, y a usted le llega completo por WhatsApp. ¿Le enseño un ejemplo?"],
    ["Ya tiene quien se lo haga", "Qué bueno que ya lo tienen. No le pido cambiar nada: le preparo la muestra y la compara. ¿Qué le gustaría que hiciera y que hoy no hace el que tiene?"],
    ["Pregunta el precio", "Depende de lo que necesite, por eso primero le mando el alcance y el precio cerrado por escrito. Trabajo por mi cuenta, así que no paga costos de agencia. ¿Qué le urge resolver primero?"],
    ["Dice que está caro", "Lo entiendo. ¿Es el monto total o pagarlo de una vez? Podemos empezar solo con la parte que más tiempo le quita y dejar lo demás para después."],
    ["Lo va a pensar", "Claro, tómese su tiempo. Para ayudarle a decidir, ¿qué le falta saber: el costo, el tiempo o cómo funcionaría en su negocio?"],
    ["Decide otra persona", "Perfecto. ¿Me dice a quién se lo mando? O le preparo un resumen corto para que usted se lo reenvíe."],
    ["No le interesa", "Gracias por contestarme. Que les vaya muy bien."],
    ["Pregunta de dónde salió su número", r.sitio ? "De su propia página web, en el botón de WhatsApp. Si prefiere que no le escriba, lo quito de mi lista ahora mismo." : "De su ficha pública en Sección Amarilla. Si prefiere que no le escriba, lo quito de mi lista ahora mismo."],
  ];
}

/* ---------- Probabilidad de que contesten ---------- */

export const NIVELES = ["Alta", "Media", "Baja"] as const;
export type Puntos = { n: number; nivel: (typeof NIVELES)[number]; porque: string[] };

/** Qué tan fácil es ver el problema en su propio sitio: entre más evidente, más fácil que contesten. */
const EVIDENTE: Record<string, number> = { [T.pdf]: 12, [T.viejo]: 12, [T.precios]: 9, [T.interesados]: 9, [T.cotiza]: 8, [T.citas]: 7, [T.existencias]: 7, [T.horario]: 5, [T.vista]: 4, [T.dudas]: 3, [T.sinsitio]: 2 };
/** Negocios donde el WhatsApp casi siempre lo ve recepción, un conmutador o un área de compras. */
const CON_FILTRO = ["Industria y mayoreo", "Escuelas y cursos", "Viajes y hoteles", "Seguros y finanzas", "Energía solar y equipos"];
const DIRECTO = ["Joyería", "Muebles y cocinas", "Ropa y accesorios", "Eventos", "Fotografía y video", "Pastelerías y alimentos", "Imprenta y publicidad", "Acabados y materiales"];

/** Estimación por señales públicas, corregida con lo que de verdad ha contestado cada giro. No es una garantía. */
export function calificador(todos: Prospecto[]) {
  const listo = habiles(hoy(), 0);
  const medidos = todos.filter((r) => fechaEnvio(r) && (contesto(r) || habiles(fechaEnvio(r)!, 3) <= listo));
  const base = medidos.filter(contesto).length / (medidos.length || 1);
  const real = new Map<string, number>();
  if (medidos.length >= 10) for (const g of new Set(medidos.map((r) => r.giro))) {
    const l = medidos.filter((r) => r.giro === g);
    if (l.length >= 3) real.set(g, Math.max(-15, Math.min(15, Math.round(((l.filter(contesto).length + 5 * base) / (l.length + 5) - base) * 60))));
  }
  return (r: Prospecto): Puntos => {
    const s: [number, string][] = [];
    const d = r.diagnostico.map((x) => x.join(" "));
    if (r.contacto && r.contacto !== "WhatsApp del negocio") s.push([18, "Contacto directo con quien decide"]);
    if (r.fuente === "Lista importada") s.push([12, "Mensaje hecho a su medida"]);
    s.push([EVIDENTE[r.tipo] || 0, EVIDENTE[r.tipo] >= 8 ? "El problema se ve en su propio sitio" : ""]);
    if (r.zona === "Zapopan") s.push([5, "Está en Zapopan, cerca de ti"]);
    if (r.prioridad === "A") s.push([8, "Lo que haces le queda bien"]);
    if (DIRECTO.includes(r.giro)) s.push([7, "En su giro venden por WhatsApp"]);
    if (CON_FILTRO.includes(r.giro)) s.push([-8, "Suele contestar recepción"]);
    if (/^Chat|: Chat|Chat en el sitio/.test(d[0] || "")) s.push([-8, "Primero contesta un chat automático"]);
    if (/tienda o carrito/.test(d[1] || "")) s.push([-4, ""]);
    if (/\b(grupo|corporativo|m[eé]xico|consulting|solutions|desarrollos|universidad|instituto|hospital|hotel)\b/i.test(r.negocio)) s.push([-7, "Parece empresa con más filtros"]);
    const a = real.get(r.giro);
    if (a) s.push([a, a > 0 ? "Este giro te ha contestado más" : "Este giro te ha contestado menos"]);
    const n = 40 + s.reduce((t, x) => t + x[0], 0);
    return { n, nivel: n >= 75 ? "Alta" : n >= 60 ? "Media" : "Baja", porque: s.filter((x) => x[1]).sort((x, y) => Math.abs(y[0]) - Math.abs(x[0])).map((x) => x[1]).slice(0, 4) };
  };
}
