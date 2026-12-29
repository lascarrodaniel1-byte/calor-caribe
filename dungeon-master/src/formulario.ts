// Formulario de personaje: el jugador rellena todo de una vez y el DM recibe una ficha completa,
// con los valores ya calculados (bono racial, PV), para guardarla sin hacer más preguntas.
import { ORIGEN_SALIDA } from "./guia_textos.js";
import { buscarDote, DOTES } from "./dotes.js";
import { PERSONALIDADES, VETERANIAS } from "./combate.js";
import { buscarHechizo, buscarTipo, tipoDe, TIPOS_MAGIA } from "./magia.js";
import { circuloMaxDru, HECHIZOS_DRUIDA, hechizoDru, hechizosMaxDru } from "./druida_base.js";
import { HECHIZOS_NUEVOS, NUEVOS_DRUIDA } from "./hechizos_base.js";
import { COMPETENCIAS_ELEGIBLES, hechizoArt, NOMBRE_HABILIDAD_ART } from "./artificiero_base.js";
import { PAQUETE_ARTIFICIERO } from "./reglas_clases_base.js";
import { VERSION_CAZADOR } from "./marca_caza_base.js";
import { CLASES, RAZAS } from "./mundo.js";
import { atributosDeRaza, rasgosDeRaza } from "./razas_reglas.js";
import { ESTILOS } from "./estilos.js";
import { RAZA_DRACONIANO, SIN_CANTOR_DRACONIANO, SIN_DON_DRACONIANO } from "./draconiano.js";
import { CLASE_CANTOR, INSTRUMENTOS, NOMBRE_PERICIA, PERICIAS_POSIBLES } from "./bardo_base.js";
import { avisoFormularioFuria } from "./furia_base.js";
import { avisoFormularioFurtivo } from "./degollador_base.js";
import { avisoFormularioArmaduraClase } from "./armadura_clase_base.js";
import { buscarSubespecie, DATOS_SUBESPECIES, RAZA_CON_SUBESPECIE } from "./subespecies.js";

export const ATRIBUTOS = ["fue", "des", "con", "int", "sab", "car"] as const;
export type Atributo = (typeof ATRIBUTOS)[number];
export const SERIE_ESTANDAR = [15, 14, 13, 12, 10, 8];
export const MAX_ACCION = 2000;

export const mod = (v: number) => Math.floor((v - 10) / 2);
const firma = (v: number) => (v >= 0 ? `+${v}` : `${v}`);

/** "+2 CON, +2 FUE, −1 CAR" (también con «-» ASCII) o "+1 a todos los atributos" → bono por atributo. */
export function bonosDeRaza(texto: string): Record<Atributo, number> {
  const b = { fue: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 };
  if (/todos los atributos/i.test(texto)) {
    const n = Number((/([+\-−]\d+)/.exec(texto)?.[1] ?? "0").replace("−", "-"));
    for (const a of ATRIBUTOS) b[a] = n;
    return b;
  }
  for (const m of texto.matchAll(/([+\-−]\d+)\s*(FUE|DES|CON|INT|SAB|CAR)/gi)) b[m[2].toLowerCase() as Atributo] += Number(m[1].replace("−", "-"));
  return b;
}

/** Bono de atributo de la clase (hoy solo el +1 CAR del Cantor de Pira), por atributo. */
export function bonosDeClase(nombre: string): Record<Atributo, number> {
  return { fue: 0, des: 0, con: 0, int: 0, sab: 0, car: 0, ...(CLASES.find((c) => c.nombre === nombre)?.bonoAtributo ?? {}) };
}

const DESCRIPCION_VETERANIA: Record<string, string> = {
  recluta: "pocas peleas a la espalda (los nervios te afectan mucho)",
  curtido: "unos años de oficio",
  veterano: "muchos años de oficio (cuesta sorprenderte)",
  leyenda: "una vida entera de batallas",
};

/** Géneros que ofrece el formulario; «Otro» deja escribir uno propio. */
export const GENEROS = [
  { id: "Masculino", nombre: "Masculino", pronombres: "él (artículos y adjetivos en masculino)" },
  { id: "Femenino", nombre: "Femenino", pronombres: "ella (artículos y adjetivos en femenino)" },
  { id: "No binario", nombre: "No binario", pronombres: "elle / sin marcas de género (usa la forma neutra: «elle», «le», o reformula: «la persona», «quien»)" },
] as const;
export const MAX_GENERO = 30;
export const pronombresDe = (g: string): string => GENEROS.find((x) => x.id === g)?.pronombres ?? `según lo que escribió el jugador: «${g}» (respétalo, sin suponer)`;

/** Estilos de artes marciales que una clase ofrece al crear el personaje (los de solo historia no salen; el Flagelante lleva el Haemajitsu fijo). */
export const estilosDeClase = (clase: string) =>
  clase === "Flagelante" ? ESTILOS.filter((e) => e.id === "haemajitsu") : ESTILOS.filter((e) => e.clases.includes(clase) && !e.soloHistoria);

/** Restricción de armadura que enseña la ayuda de la clase (Berserker: furia; Degollador: ataque furtivo). */
const NOTA_ARMADURA_CLASE: Record<string, string> = {
  "Berserker de Ceniza": "Armadura: con una de CA base mayor de 14 (cota de mallas, placas) no puede entrar en furia.",
  Degollador: "Armadura: solo hace ataque furtivo con armadura ligera (cuero o cuero tachonado); con media o pesada, no.",
};

/** Lo mismo con la reforma de armaduras (partidas nuevas, docs/ARMADURAS.md): qué armadura cuenta en cada clase. */
const NOTA_ARMADURA_NUEVA: Record<string, string> = {
  "Caballero Juramentado": "Armadura: es el único que lleva armadura pesada (cota de mallas, placas), con sus costes: desventaja en Sigilo y en pruebas de DES, más sed y vulnerabilidad al rayo.",
  "Mercenario del Cuervo": "Armadura: ligera y media y escudos; la pesada no cuenta (solo el Caballero la lleva).",
  "Berserker de Ceniza": "Armadura: solo pieles y cuero (y sus pieles especiales); la media y la pesada no cuentan. Defensa sin armadura: CA 10 + DES + CON, con escudo.",
  Degollador: "Armadura: solo hace ataque furtivo con armadura ligera (cuero o cuero tachonado); con media, no; la pesada no cuenta.",
  Flagelante: "Armadura: ninguna ni escudo; su hábito, vendajes y cilicio sí cuentan. CA 10 + DES + SAB + 1 y cicatrices que protegen en todo el cuerpo.",
};
const NOTA_ARMADURA_GENERAL = "Armadura: ligera y media y escudos; la pesada no cuenta (solo el Caballero la lleva).";

/** Nota de la ayuda de la clase (lo que cambia al crear el personaje). */
const NOTA_CLASE: Record<string, string> = {
  Flagelante: "En una partida nueva, a partir del nivel 3 elegirás una subclase (Merced, Yo astral, Dragón ascendente o Maestro borracho), una sola vez.",
  Segador: "Recolector de almas de Neter (CAR): guadaña de hueso y descarga de fuerza que suman Deuda con el dios; en una partida nueva conservas las almas de quien muere, desde el nivel 7 puedes quemarlas y en el 3 eliges subclase (Filo de la siega, Sembrador, Pastor de sombras o Acreedor) una sola vez.",
  [CLASE_CANTOR]: "+1 CAR de clase (CAR hasta 22). Elige un instrumento (narrativo; se guarda en el inventario) y 2 habilidades con Pericia (competencia doble). Armas muy ligeras y cuero, sin escudo. Su voz mueve la actitud de la gente y, desde el nivel 7, aprende unos pocos hechizos prestados (Secretos mágicos). No lo puede ser el Draconiano de Hollín.",
  Druida: "Invocador del páramo (SAB). Llama a un espíritu elemental (2 espacios de conjuro) o a una bestia (1) que lucha a tu lado (1 invocado, 2 desde el nivel 7), les das órdenes con la acción adicional y los curas con Tejer savia. Tus espacios de conjuro (2 al empezar; vuelven con el descanso largo) pagan hechizos e invocaciones. Sabes 2 hechizos elementales de una lista corta: en una partida nueva los eliges aquí. Cuero, rodela, bastón y honda; sin metal. Competencias: Naturaleza, Supervivencia, Trato con animales, Medicina y Percepción.",
  Artificiero: "Ingeniero de reliquias (INT). Infusiones: marcas objetos del grupo con un plano (arma de ceniza, escudo de pulsos…) hasta el descanso largo. Tu autómata de ceniza golpea con tu acción adicional y, desde el nivel 5, se funde contigo como armadura. Artefactos con usos: Granada, Ancla, Pulso, Torreta y Reparar. En una partida nueva tu magia de apoyo es fija (Piel de hierro y Vigor de ceniza). Competencias: Arcanos, Historia, Investigación, Juego de manos y herramientas de ingeniero, más 2 a elegir aquí. Cuero tachonado, escudo, martillo de guerra y ballesta.",
};

/** Restricción de armadura de la clase según la partida (`nueva` = con la reforma de armaduras). */
export const armaduraDeClase = (clase: string, nueva: boolean): string => (nueva ? NOTA_ARMADURA_NUEVA[clase] ?? NOTA_ARMADURA_GENERAL : NOTA_ARMADURA_CLASE[clase] ?? "");

/** La nota de la clase sin hablar de «partidas nuevas»: dice solo lo que tendrá el personaje de ESTA partida (sus interruptores). */
export function notaDeClase(clase: string, i: { reglas_segador?: number; reglas_subclases?: number; reglas_clases?: number }): string {
  const nota = NOTA_CLASE[clase] ?? "";
  if (clase === "Flagelante") return (i.reglas_subclases ?? 0) >= 1 ? "A partir del nivel 3 eliges una subclase, una sola vez." : "";
  if (clase === "Segador") {
    const v = i.reglas_segador ?? 0;
    return `${nota.slice(0, nota.indexOf(";"))}.${v >= 1 ? " Conservas las almas de quien muere y, desde el nivel 7, puedes quemarlas." : ""}${v >= 2 ? " En el nivel 3 eliges subclase, una sola vez." : ""}`;
  }
  if (clase === "Druida") return nota.replace("en una partida nueva los eliges aquí", i.reglas_clases ? "los eliges aquí" : "te los guarda el DM");
  if (clase === "Artificiero") return nota.replace("En una partida nueva tu magia de apoyo es fija (Piel de hierro y Vigor de ceniza). ", i.reglas_clases ? "Tu magia de apoyo es fija (Piel de hierro y Vigor de ceniza). " : "");
  return nota;
}

export const DATOS_FORMULARIO = {
  generos: GENEROS.map((g) => ({ id: g.id, nombre: g.nombre })),
  razas: RAZAS.map((r) => ({ nombre: r.nombre, bonos: r.atributos, valores: bonosDeRaza(r.atributos), bonosNuevos: atributosDeRaza(r.nombre, r.atributos, 1), valoresNuevos: bonosDeRaza(atributosDeRaza(r.nombre, r.atributos, 1)), bonosV2: atributosDeRaza(r.nombre, r.atributos, 2), valoresV2: bonosDeRaza(atributosDeRaza(r.nombre, r.atributos, 2)), bonosV3: atributosDeRaza(r.nombre, r.atributos, 3), valoresV3: bonosDeRaza(atributosDeRaza(r.nombre, r.atributos, 3)), descripcion: r.descripcion, rasgos: r.rasgos, rasgosNuevos: rasgosDeRaza(r.nombre, r.rasgos, 1) })),
  clases: CLASES.map((c) => ({ nombre: c.nombre, dado: c.dadoGolpe, principal: c.principal, equipo: c.equipo, equipoNuevo: c.equipoNuevo ?? c.equipo, armaduraNueva: armaduraDeClase(c.nombre, true), mago: c.nombre === "Hechicero", valores: bonosDeClase(c.nombre), nota: NOTA_CLASE[c.nombre] ?? "", armadura: armaduraDeClase(c.nombre, false) })),
  personalidades: Object.entries(PERSONALIDADES).map(([nombre, p]) => ({ nombre, nota: p.nota })),
  veteranias: VETERANIAS.map((v) => ({ nombre: v, nota: DESCRIPCION_VETERANIA[v] ?? "" })),
  /** Solo el Cantor de Pira: instrumento inicial (uno) y habilidades con Pericia (dos, entre las de oficio; por defecto Persuasión y Engaño). */
  cantor: { clase: CLASE_CANTOR, instrumentos: [...INSTRUMENTOS], pericias: PERICIAS_POSIBLES.map((id) => ({ id, nombre: NOMBRE_PERICIA[id] })), periciasPorDefecto: ["persuasion", "engano"] },
  /** Solo el Druida: hechizos elementales iniciales a elegir (círculo permitido al empezar; se guardan al crear en partidas nuevas). */
  druida: { clase: "Druida", max: hechizosMaxDru(1), hechizos: HECHIZOS_DRUIDA.filter((h) => h.circulo <= circuloMaxDru(1)).map((h) => ({ nombre: h.nombre, circulo: h.circulo, tema: h.tema, efecto: buscarHechizo(h.nombre)?.efecto ?? "" })) },
  /** Los treinta hechizos nuevos (solo partidas con `reglas_hechizos`): el formulario los enseña al elegir tipo o hechizos de Druida. */
  hechizosNuevos: HECHIZOS_NUEVOS.filter((h) => h.circulo <= 1).map((h) => ({ nombre: h.nombre, circulo: h.circulo, tipo: tipoDe(h), efecto: h.efecto, druida: NUEVOS_DRUIDA.includes(h.nombre) && h.circulo <= circuloMaxDru(1) })),
  /** Solo el Artificiero: sus hechizos fijos de protección y mejora (no elige) y las 2 competencias extra a elegir. */
  artificiero: { clase: "Artificiero", paquete: PAQUETE_ARTIFICIERO.map((n) => ({ nombre: n, circulo: hechizoArt(n)?.circulo ?? 1, efecto: buscarHechizo(n)?.efecto ?? "" })), competencias: COMPETENCIAS_ELEGIBLES.map((id) => ({ id, nombre: NOMBRE_HABILIDAD_ART[id] })), competenciasPorDefecto: ["medicina", "percepcion"] },
  tipos: TIPOS_MAGIA.filter((t) => t.licenciado).map((t) => ({ id: t.id, nombre: t.nombre })),
  /** Solo el Tritón de las Mareas: subespecies para elegir al crearlo (obligatoria si elige Tritón). */
  subespecies: { raza: RAZA_CON_SUBESPECIE, lista: DATOS_SUBESPECIES },
  /** Aviso al elegir Draconiano de Hollín (raza, texto): sin don mágico y debilidad a la magia. */
  avisoDraconiano: { raza: RAZA_DRACONIANO, texto: "⚠ Draconiano de Hollín: fuerte de cuerpo y frágil ante la magia. Debilidad a la magia: desventaja en las salvaciones contra hechizos y efectos mágicos; no puede recibir el don arcano MÁGICO (si tu tirada fue 20, queda sin don; el físico sí vale) y por eso no puede ser Hechicero ni Cantor de Pira." },
  linajes: [
    { id: "noble", nombre: "Noble" },
    { id: "rico", nombre: "Rico (mercader, banquero, familia acomodada)" },
    { id: "humilde", nombre: "Humilde (solo entra si el DM te tiró el don arcano MÁGICO antes de crear el personaje)" },
  ],
  estilos: Object.fromEntries(CLASES.map((c) => [c.nombre, estilosDeClase(c.nombre).map((e) => ({ id: e.id, nombre: e.nombre, centro: e.centro, principio: e.principio, fijo: c.nombre === "Flagelante" && e.id === "haemajitsu" }))])),
  serie: SERIE_ESTANDAR,
  /** Solo Berserker y Mercenario: las propuestas de trasfondo de la Salida. */
  salida: ORIGEN_SALIDA,
  dotes: DOTES.map((d) => ({ id: d.id, nombre: d.nombre, efecto: d.efecto, requisito: `${d.requisito.atributos.map((a) => a.toUpperCase()).join(" o ")} ${d.requisito.minimo}${d.requisito.clase ? `, solo ${d.requisito.clase}` : ""}`, opciones: d.opciones ?? [] })),
};

export interface DatosFicha {
  /** La partida lleva `reglas_hechizos`: valen los hechizos nuevos. */
  hechizosNuevos?: boolean;
  nombre: string;
  jugador: string;
  /** Masculino, Femenino, No binario o el texto que escriba el jugador (hasta 30 caracteres). */
  genero: string;
  raza: string;
  clase: string;
  veterania: string;
  personalidad: string[];
  /** Valores antes del bono racial. */
  base: Record<Atributo, number>;
  /** "estandar" (15,14,13,12,10,8 una vez cada uno) o "tirada" (4d6kh3 seis veces). */
  metodo: "estandar" | "tirada";
  /** Hechicero: el tipo de magia con que empieza (lo que enseña su escuela). */
  tipo: string;
  /** Hechicero: noble, rico o humilde (solo el don arcano deja entrar a un humilde). */
  linaje: string;
  trasfondo: string;
  extra: string;
  /** Opcional: id del estilo de artes marciales que ofrece la clase (vacío o ausente = ninguno por ahora). */
  estilo?: string;
  /** Solo el Tritón de las Mareas: id de su subespecie (obligatoria al elegir Tritón). */
  subespecie?: string;
  /** Solo el Humano del Faro: su dote gratis y la opción que lleve. */
  dote?: string;
  opcion_dote?: string;
  /** Solo el Cantor de Pira: su instrumento inicial y las dos habilidades con Pericia. */
  instrumento?: string;
  pericias?: string[];
  /** Solo el Druida (partida con `reglas_clases`): sus 2 hechizos elementales iniciales. */
  hechizos?: string[];
  /** Solo el Artificiero: sus 2 competencias extra (entre Medicina, Percepción, Naturaleza, Supervivencia, Perspicacia y Sigilo). */
  competencias?: string[];
}

/** Atributos finales. `nuevas` = partida con `reglas_razas` (el Tritón con +2 CON, +1 FUE, −1 CAR); sin él, el bono de siempre. */
export function finales(f: DatosFicha, nuevas: boolean | number = false): Record<Atributo, number> {
  const r = RAZAS.find((x) => x.nombre === f.raza);
  const b = r ? bonosDeRaza(atributosDeRaza(r.nombre, r.atributos, nuevas)) : bonosDeRaza("");
  const c = bonosDeClase(f.clase);
  return Object.fromEntries(ATRIBUTOS.map((a) => [a, Math.max(1, f.base[a] + b[a] + c[a])])) as Record<Atributo, number>;
}

export function pvIniciales(f: DatosFicha, nuevas: boolean | number = false): number {
  const c = CLASES.find((x) => x.nombre === f.clase);
  return Math.max(1, (c?.dadoGolpe ?? 8) + mod(finales(f, nuevas).con));
}

/** Errores del formulario (vacío = se puede enviar). */
export function validarFicha(f: DatosFicha): string[] {
  const e: string[] = [];
  if (f.nombre.trim().length < 2) e.push("Ponle nombre a tu personaje.");
  const gen = (f.genero ?? "").trim();
  if (gen.length < 2) e.push("Elige el género de tu personaje (o escribe el que prefieras).");
  else if (gen.length > MAX_GENERO || /[\n\r<>]/.test(gen)) e.push(`El género debe ser un texto corto (hasta ${MAX_GENERO} letras).`);
  if (!RAZAS.some((r) => r.nombre === f.raza)) e.push("Elige una raza.");
  const clase = CLASES.find((c) => c.nombre === f.clase);
  if (!clase) e.push("Elige una clase.");
  if (!(VETERANIAS as readonly string[]).includes(f.veterania)) e.push("Elige cuánta veteranía tiene.");
  if (f.personalidad.length < 1 || f.personalidad.length > 2 || new Set(f.personalidad).size !== f.personalidad.length || f.personalidad.some((p) => !(p in PERSONALIDADES)))
    e.push("Elige uno o dos rasgos de personalidad distintos.");
  const valores = ATRIBUTOS.map((a) => f.base[a]);
  if (valores.some((v) => !Number.isInteger(v) || v < 3 || v > 18)) e.push("Asigna un valor a cada atributo.");
  else if (f.metodo === "estandar" && [...valores].sort((a, b) => b - a).join() !== SERIE_ESTANDAR.join())
    e.push("Con la serie estándar usa cada valor (15, 14, 13, 12, 10, 8) una sola vez.");
  if (clase?.nombre === "Hechicero") {
    if (!buscarTipo(f.tipo ?? "")?.licenciado) e.push("El Hechicero elige el tipo de magia con que empieza (el que enseña su escuela).");
    if (!["noble", "rico", "humilde"].includes(f.linaje ?? "")) e.push("Di si el Hechicero es noble, rico o humilde (solo los nobles y los ricos entran en las escuelas de hechicería, salvo con el don arcano mágico).");
  }
  if (f.raza === RAZA_DRACONIANO && f.clase === "Hechicero") e.push(`El Draconiano de Hollín no puede ser Hechicero: ${SIN_DON_DRACONIANO}`);
  if (f.raza === RAZA_DRACONIANO && f.clase === CLASE_CANTOR) e.push(SIN_CANTOR_DRACONIANO);
  if (f.clase === CLASE_CANTOR) {
    if (!(INSTRUMENTOS as readonly string[]).includes(f.instrumento ?? "")) e.push(`El Cantor de Pira elige su instrumento: ${INSTRUMENTOS.join(", ")}.`);
    const per = f.pericias ?? [];
    if (per.length !== 2 || new Set(per).size !== 2 || per.some((x) => !(PERICIAS_POSIBLES as readonly string[]).includes(x))) e.push("El Cantor de Pira elige dos habilidades distintas con Pericia (competencia doble): Persuasión, Engaño, Interpretación, Percepción, Sigilo, Perspicacia o Historia.");
  }
  if (f.clase === "Druida" && f.hechizos) {
    const h = f.hechizos;
    const n = f.hechizosNuevos ? { reglas_hechizos: 1 } : undefined;
    if (h.length !== hechizosMaxDru(1) || new Set(h).size !== h.length || h.some((x) => !hechizoDru(x, n) || hechizoDru(x, n)!.circulo > circuloMaxDru(1))) e.push(`El Druida elige ${hechizosMaxDru(1)} hechizos elementales distintos de su lista (círculo ${circuloMaxDru(1)} como mucho al empezar).`);
  }
  if (f.clase === "Artificiero" && f.competencias) {
    const c = f.competencias;
    if (c.length !== 2 || new Set(c).size !== 2 || c.some((x) => !(COMPETENCIAS_ELEGIBLES as readonly string[]).includes(x))) e.push("El Artificiero elige dos competencias extra distintas: Medicina, Percepción, Naturaleza, Supervivencia, Perspicacia o Sigilo.");
  }
  if (f.raza === "Humano del Faro") {
    const d = buscarDote(f.dote ?? "");
    const fin = finales(f);
    if (!d) e.push("El Humano del Faro empieza con una dote gratis: elige una.");
    else if (d.requisito.clase && d.requisito.clase !== f.clase) e.push(`${d.nombre} es solo para ${d.requisito.clase}.`);
    else if (!d.requisito.atributos.some((a) => fin[a] >= d.requisito.minimo)) e.push(`${d.nombre} pide ${d.requisito.atributos.map((a) => a.toUpperCase()).join(" o ")} ${d.requisito.minimo} (con tus atributos finales).`);
    else if (d.opciones && !d.opciones.includes(f.opcion_dote ?? "")) e.push(`${d.nombre}: elige ${d.opciones.join(" o ")}.`);
  }
  if (f.raza === RAZA_CON_SUBESPECIE && !buscarSubespecie(f.subespecie)) e.push("El Tritón de las Mareas elige una subespecie (Tiburón, Raya, Pez espada, Anguila, Orca o Pez linterna): cambia su fisonomía y le da un rasgo de combate y otro de utilidad, pero no los atributos.");
  if (f.estilo && !estilosDeClase(f.clase).some((x) => x.id === f.estilo)) e.push("Ese estilo de artes marciales no lo ofrece tu clase: elige otro o ninguno.");
  if (f.trasfondo.trim().length < 20) e.push("Cuenta en unas líneas quién fue tu personaje y qué busca.");
  if (textoFicha(f).length > MAX_ACCION) e.push("El texto es demasiado largo: acorta el trasfondo o el equipo extra.");
  return e;
}

/** Aviso corto del formulario: el equipo inicial de la clase más el extra, ¿bloquean la furia de un Berserker (armadura de CA > 14)? "" si no. */
export const avisoFuriaFormulario = (clase: string, extra: string): string => avisoFormularioFuria(clase, CLASES.find((c) => c.nombre === clase)?.equipo ?? "", extra);

/** Equipo inicial de la clase: el de las partidas nuevas (reforma de armaduras) o el de siempre. El del Cazador (sin sal) depende de la versión de `reglas_clases`. */
export const equipoInicialDe = (clase: string, nuevas = false, clases: boolean | number = true): string => {
  const c = CLASES.find((x) => x.nombre === clase);
  const nuevo = clase === "Cazador de Brujas" ? clases === true || Number(clases ?? 0) >= VERSION_CAZADOR : true;
  return (nuevas && nuevo ? c?.equipoNuevo : undefined) ?? c?.equipo ?? "";
};

/** Aviso de armadura del formulario. Reglas antiguas: furia (Berserker, CA > 14) o ataque furtivo (Degollador, solo ligera). Partidas nuevas (`nuevas`): la armadura que su clase no puede llevar no cuenta, o el furtivo del Degollador con armadura media. "" si no hay. */
export const avisoArmaduraFormulario = (clase: string, extra: string, nuevas = false): string =>
  nuevas
    ? avisoFormularioArmaduraClase(clase, equipoInicialDe(clase, true), extra) || avisoFormularioFurtivo(clase, equipoInicialDe(clase, true), extra, true)
    : avisoFuriaFormulario(clase, extra) || avisoFormularioFurtivo(clase, CLASES.find((c) => c.nombre === clase)?.equipo ?? "", extra);

/** El mensaje que recibe el DM: todo lo necesario para guardar la ficha sin preguntar nada más. */
export function textoFicha(f: DatosFicha, nuevas = false, razasNuevas: boolean | number = false, trasfondoNuevo = false, clasesNuevas: boolean | number = false): string {
  const c = CLASES.find((x) => x.nombre === f.clase);
  const fin = finales(f, razasNuevas);
  const r = RAZAS.find((x) => x.nombre === f.raza);
  const subsp = f.raza === RAZA_CON_SUBESPECIE ? buscarSubespecie(f.subespecie) : undefined;
  const attrs = ATRIBUTOS.map((a) => `${a.toUpperCase()} ${fin[a]} (${firma(mod(fin[a]))})`).join(", ");
  return [
    `FICHA DE PERSONAJE (formulario completo de ${f.jugador}). Guárdala YA con guardar_personaje, con jugador «${f.jugador}», sin pedir ningún dato más ni confirmar nada: usa exactamente estos valores.`,
    `Nombre: ${f.nombre.trim()}`,
    `Género: ${f.genero.trim()} (guárdalo con guardar_personaje {genero: «${f.genero.trim()}»}; en la narración úsalo para el trato: ${pronombresDe(f.genero.trim())})`,
    `Raza: ${f.raza}${subsp ? ` (subespecie ${subsp.nombre})` : ""} (${r ? atributosDeRaza(r.nombre, r.atributos, razasNuevas) : ""}) · Clase: ${f.clase} (d${c?.dadoGolpe}) · Nivel 1 · Veteranía: ${f.veterania}`,
    `Personalidad: ${f.personalidad.join(" y ")}`,
    `Atributos finales (${f.metodo === "tirada" ? "tiradas 4d6kh3" : "serie estándar"}, con el bono racial${f.clase === CLASE_CANTOR ? " y el +1 CAR del Cantor" : ""} ya sumado): ${attrs}`,
    `PV: ${pvIniciales(f, razasNuevas)} (dado de golpe máximo + mod. CON)`,
    f.clase === "Druida" ? (clasesNuevas && f.hechizos?.length ? `Druida: sus ${f.hechizos.length} hechizos elementales los eligió el jugador en el formulario: pásalos a guardar_personaje como hechizos: [${f.hechizos.map((x) => `«${x}»`).join(", ")}] (el motor los guarda y valida; no uses modificar_personaje). Sus invocaciones salen con usar_recurso en combate.` : "Druida: tras guardar la ficha, guarda sus 2 hechizos elementales (modificar_personaje {agregar_hechizos}; lista y tope en consultar_reglas {tema: clase, nombre: Druida}; mira su trasfondo para elegirlos). Sus invocaciones salen con usar_recurso en combate.") : null,
    f.clase === "Artificiero" ? `Artificiero: ${clasesNuevas ? `sus 2 hechizos de apoyo son fijos (${PAQUETE_ARTIFICIERO.join(" y ")}): guardar_personaje se los da solo, no los guardes tú` : "tras guardar la ficha, guarda sus 2 hechizos de apoyo (modificar_personaje {agregar_hechizos}; lista y tope en consultar_reglas {tema: clase, nombre: Artificiero})"}; ${f.competencias?.length === 2 ? `competencias extra elegidas por el jugador: ${f.competencias.map((x) => NOMBRE_HABILIDAD_ART[x] ?? x).join(" y ")} (guárdalas con artificiero {accion: competencias, competencias: [${f.competencias.map((x) => `«${x}»`).join(", ")}]})` : "elige 2 competencias extra con artificiero {accion: competencias} (mira su trasfondo)"}, sus planos con artificiero {accion: planos} y crea su autómata con artificiero {accion: automata_crear}.` : null,
    f.clase === CLASE_CANTOR ? `Instrumento: ${f.instrumento} (añádelo a inventario al guardar la ficha; es narrativo y cuenta como parte del equipo inicial). Pericias: ${(f.pericias ?? []).map((x) => NOMBRE_PERICIA[x] ?? x).join(" y ")} (pásalas a guardar_personaje como pericias: [${(f.pericias ?? []).map((x) => `«${x}»`).join(", ")}]). Su +1 CAR de clase ya está sumado.` : "",
    f.clase === "Hechicero" ? `Magia: tipo inicial «${f.tipo}» (guárdalo con tipos_magia: [«${f.tipo}»]), linaje «${f.linaje}» (pásalo como linaje). El don arcano ya lo tiró el DM antes de crear el personaje (guardar_personaje lo aplica solo); si es humilde y no tiene el don mágico, la escuela no lo admite: dile al jugador que cambie de linaje o de clase.` : "",
    `Equipo: el inicial de la clase (${equipoInicialDe(f.clase, nuevas, clasesNuevas)})${f.extra.trim() ? `; además: ${f.extra.trim()}` : ""}; más «Raciones de viaje (5)» y «Odre de agua (2)» en el inventario`,
    `Trasfondo: ${f.trasfondo.trim()}`,
    trasfondoNuevo ? `Trasfondo y ganchos (interno tuyo: no se lo muestres al jugador): guarda el trasfondo con guardar_personaje {trasfondo} y extrae 2-3 ganchos concretos de su historia (persona, deuda, enemigo, secreto, meta o lugar) con ganchos: [{tipo, texto}] en esa misma llamada; úsalos luego para tramas, PNJ y escenas.` : "",
    f.raza === RAZA_DRACONIANO ? `Draconiano de Hollín: no recibe el don arcano MÁGICO (si su tirada fue 20, queda sin don; el físico sí vale) y tiene desventaja en las salvaciones contra magia. guardar_personaje lo aplica solo.` : "",
    subsp ? `Subespecie: ${subsp.nombre} (guárdala con guardar_personaje {subespecie: «${subsp.id}»}; no cambia los atributos, que ya llevan el bono racial). Aspecto: ${subsp.aspecto}` : "",
    f.raza === "Humano del Faro" ? `Dote gratis del Humano del Faro: «${f.dote}»${f.opcion_dote ? ` (opción ${f.opcion_dote})` : ""} (pásala a guardar_personaje como dote${f.opcion_dote ? " y opcion_dote" : ""}).` : "",
    f.estilo ? `Estilo marcial: ${ESTILOS.find((x) => x.id === f.estilo)?.nombre ?? f.estilo} (guárdalo con arte_marcial {accion: aprender, quien: «${f.nombre.trim()}», arte: «${ESTILOS.find((x) => x.id === f.estilo)?.nombre ?? f.estilo}», via: «clase»} justo después de guardar_personaje)` : "",
    avisoArmaduraFormulario(f.clase, f.extra, nuevas),
    f.clase === "Cazador de Brujas" ? "Mascota: si el jugador nombró un halcón o un ratón (en el trasfondo o en el equipo extra), ese; si no, elige tú según su trasfondo, y guárdala con mascota {accion: elegir} justo después de guardar la ficha." : "",
    f.clase === "Caballero Juramentado" ? "Juramento: elige tú, sin preguntar, 1 a 3 votos de Ka'i (Verdad, Amparo, Lealtad, Luz, Descanso, Merced) acordes a su trasfondo y guárdalos con juramento {accion: jurar} justo después de guardar la ficha." : "",
  ]
    .filter(Boolean)
    .join("\n");
}
