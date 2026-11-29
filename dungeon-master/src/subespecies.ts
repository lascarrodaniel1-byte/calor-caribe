// Subespecies del Tritón de las Mareas (docs/BALANCE.md §23; PROPUESTA A CONFIRMAR). El Tritón sigue siendo UNA raza (mismos atributos y rasgos comunes);
// al crear el personaje se elige una subespecie, que NO cambia los atributos: da un rasgo propio de combate, otro de utilidad y un cambio de fisonomía.
// Módulo de datos SIN dependencias (solo tipos): lo importan mundo, formulario, rasgos, combate, recursos, velocidad, pruebas, ayuda, estado y mesa
// sin crear ciclos. La mecánica que aplica el motor vive en cada módulo; aquí solo el texto, los ids y las constantes.

export const RAZA_CON_SUBESPECIE = "Tritón de las Mareas";
/** Metros por asalto que nada el Tritón (el del Pez espada nada más). */
export const NADA_TRITON = 9;
export const NADA_PEZ_ESPADA = 12;
/** Alcance del Destello del Pez linterna y metros de carrera de la Embestida del Pez espada. */
export const ALCANCE_DESTELLO = 9;
export const CARRERA_EMBESTIDA = 6;
/** Dado extra de la Embestida y de la Descarga. */
export const DANO_EMBESTIDA = "1d6";
export const DANO_DESCARGA = "1d6";
/** Nombres de los usos por descanso corto (claves de `gastados`; coinciden con los de `recursos.ts`). */
export const USO_AGUIJON = "Aguijón de cola";
export const USO_DESCARGA = "Descarga eléctrica";
export const USO_DESTELLO = "Destello";

export interface Subespecie {
  id: string;
  nombre: string;
  /** Fisonomía: lo que ve cualquiera (público; sirve al formulario y a la ayuda). */
  aspecto: string;
  /** Rasgo de combate y de utilidad, en una frase cada uno (ficha, ayuda y formulario). */
  combate: string;
  utilidad: string;
  /** Lo que el MOTOR aplica solo (para el bloque «rasgos que el motor aplica» del DM). */
  auto: string[];
  /** Lo que NO se automatiza y el DM narra o decide (queda en la ficha). */
  dm: string[];
}

export const SUBESPECIES: Subespecie[] = [
  {
    id: "tiburon", nombre: "Tiburón",
    aspecto: "Piel gris áspera, como lija, y dientes en hilera que asoman al sonreír.",
    combate: "Mordisco: ataque natural 1d6 + FUE perforante, sin arma (se usa con atacar {arma: «Mordisco»}).",
    utilidad: "Olfato de sangre: ventaja para rastrear o notar a alguien herido o sangrando a menos de 18 m, también bajo el agua.",
    auto: ["Mordisco (atacar con arma «Mordisco»: 1d6 + FUE perforante, sin pasar dano ni arma)", "Olfato de sangre (ventaja en Percepción o Supervivencia si el motivo habla de sangre, herida, olor, olfato o rastro)"],
    dm: ["Olfato de sangre: el alcance de 18 m y si el objetivo sangra de verdad lo decide el DM (el motor solo da la ventaja por el motivo de la prueba)"],
  },
  {
    id: "raya", nombre: "Raya",
    aspecto: "Cuerpo de Tritón normal, sin nada que lo delate en tierra; al sumergirse extiende unas membranas laterales, bajo los brazos y a lo largo de los costados, y se aplana contra el fondo.",
    combate: "Aguijón de cola: ataque natural 1d4 + FUE de veneno que deja envenenado (salvación de CON, CD 8 + competencia + CON). Una vez por descanso corto.",
    utilidad: "Aplanarse: sumergido, ventaja en Sigilo y para esconderse de quien está encima o en la orilla, y pasa por rendijas del ancho de un puño menos. Solo en el agua; en tierra, no.",
    auto: ["Aguijón de cola (atacar con arma «Aguijón de cola»: 1d4 + FUE veneno, envenenado con la salvación de CON a CD 8 + competencia + CON; el motor gasta el uso, 1 por descanso corto)", "Aplanarse (ventaja en Sigilo si está en el agua y el motivo dice que se esconde del agua, la orilla, la superficie o de quien está encima)"],
    dm: ["Aplanarse: quién cuenta como «encima o en la orilla» y qué rendija cabe lo juzga el DM; no funciona fuera del agua"],
  },
  {
    id: "pez_espada", nombre: "Pez espada",
    aspecto: "Rostro alargado y afilado, en forma de lanza, con la nariz que casi parece una punta.",
    combate: "Embestida: tras moverse al menos 6 m en línea recta hacia el objetivo (en agua o tierra), su primer ataque cuerpo a cuerpo del asalto hace +1d6 de daño perforante. Una vez por asalto.",
    utilidad: "Nada 12 m por asalto en vez de 9.",
    auto: ["Nada 12 m por asalto (velocidad de combate)", "Embestida (+1d6 al primer ataque cuerpo a cuerpo del asalto si el último movimiento sobre el plano fue de 6 m o más en línea recta hacia el objetivo; sin plano, atacar con rasgo «embestida»)"],
    dm: ["Embestida: sin plano, el DM decide si hubo carrera recta de 6 m. El dado extra es del tipo del arma (perforante si no empuña nada)"],
  },
  {
    id: "anguila", nombre: "Anguila",
    aspecto: "Piel lisa y brillante, como aceitada, y ojos pequeños y oscuros.",
    combate: "Descarga: una vez por descanso corto, un ataque cuerpo a cuerpo hace +1d6 eléctrico; el objetivo salva CON (CD 8 + competencia + CON) o queda paralizado un turno.",
    utilidad: "Resistencia al daño eléctrico (mitad).",
    auto: ["Resistencia al daño eléctrico (mitad; el aviso lo dice)", "Descarga (atacar {rasgo: «descarga»} en un cuerpo a cuerpo: +1d6 eléctrico y paralizado breve con la salvación de CON; el motor gasta el uso, 1 por descanso corto)"],
    dm: [],
  },
  {
    id: "orca", nombre: "Orca",
    aspecto: "Piel negra y blanca, en manchas netas, y una sonrisa fácil; es de las gentes más sociables del agua.",
    combate: "Cazador de manada: ayudar a un aliado es una acción adicional suya (una vez por asalto) y ataca con +1 si un aliado ya está junto al objetivo.",
    utilidad: "Ecolocalización: bajo el agua percibe a 18 m a su alrededor aunque esté a oscuras o en aguas turbias (ventaja en Percepción por oído o sonar).",
    auto: ["Cazador de manada (ayudar como acción adicional; +1 al ataque con un aliado a menos de 2,2 m del objetivo sobre el plano, o con rasgo «manada»)", "Ecolocalización (ventaja en Percepción bajo el agua si el motivo habla de oído, sonar, eco, ruido u oscuridad)"],
    dm: ["Ecolocalización: el radio de 18 m y qué «ve» con el sonar (forma y movimiento, no color ni escritura) lo narra el DM"],
  },
  {
    id: "pez_linterna", nombre: "Pez linterna",
    aspecto: "Abisal, de piel muy oscura, con un bulbo de luz fría en la frente que late cuando se emociona.",
    combate: "Destello: una vez por descanso corto, como reacción o acción, deslumbra a un enemigo a 9 m a la vista: cegado un turno si falla la salvación de CON (CD 8 + competencia + CON).",
    utilidad: "Visión en la oscuridad de 36 m (en lugar de 18) y luz propia de 3 m a voluntad.",
    auto: ["Destello (usar_recurso {recurso: «Destello», objetivo}: salvación de CON, cegado breve; el motor gasta el uso, 1 por descanso corto)"],
    dm: ["Visión en la oscuridad de 36 m y luz propia de 3 m: los aplica el DM al describir la escena (si apaga el bulbo, no alumbra)", "Destello: gasta su acción o su reacción; el DM comprueba que el enemigo lo ve y está a 9 m"],
  },
];

export const IDS_SUBESPECIE = SUBESPECIES.map((s) => s.id) as [string, ...string[]];

const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
/** Un id, un nombre («Pez espada») o con otras mayúsculas o tildes → la subespecie. */
export function buscarSubespecie(texto: string | undefined): Subespecie | undefined {
  if (!texto) return undefined;
  const k = sinTildes(texto).replace(/\s+/g, "_");
  return SUBESPECIES.find((s) => s.id === k || sinTildes(s.nombre).replace(/\s+/g, "_") === k);
}

type ConSub = { raza: string; subespecie?: string };
/** La subespecie de un personaje (solo el Tritón la tiene; el sin subespecie, o con una desconocida, no tiene ninguna). */
export const subespecieDe = (p: ConSub): Subespecie | undefined => (p.raza === RAZA_CON_SUBESPECIE ? buscarSubespecie(p.subespecie) : undefined);
export const esSubespecie = (p: ConSub, id: string): boolean => subespecieDe(p)?.id === id;
/** «Tritón de las Mareas (Tiburón)»; sin subespecie, la raza a secas. */
export const razaConSubespecie = (p: ConSub): string => { const s = subespecieDe(p); return s ? `${p.raza} (${s.nombre})` : p.raza; };
/** Metros por asalto que nada un Tritón: 9, o 12 el Pez espada. */
export const nadaDe = (p: ConSub): number => (esSubespecie(p, "pez_espada") ? NADA_PEZ_ESPADA : NADA_TRITON);

/** Línea de la ficha: aspecto aparte; aquí el rasgo de combate y el de utilidad. */
export function lineaFicha(p: ConSub): string {
  const s = subespecieDe(p);
  return s ? `  Subespecie ${s.nombre}: ${s.combate} ${s.utilidad}` : "";
}

/** Texto de ayuda / catálogo de UNA subespecie. */
export const textoSubespecie = (s: Subespecie): string => `${s.nombre}. ${s.aspecto}\n  Combate: ${s.combate}\n  Utilidad: ${s.utilidad}`;
/** El catálogo de las seis (comando /razas, consultar_reglas y ayuda de la raza; NO va en el prompt fijo). */
export const textoSubespecies = (): string =>
  `Subespecies del Tritón de las Mareas (se elige UNA al crear el personaje; no cambia los atributos, el cuerpo común del Tritón sigue igual):\n${SUBESPECIES.map((s) => `- ${textoSubespecie(s)}`).join("\n")}`;

/** Datos para el formulario de la página. */
export const DATOS_SUBESPECIES = SUBESPECIES.map((s) => ({ id: s.id, nombre: s.nombre, aspecto: s.aspecto, combate: s.combate, utilidad: s.utilidad }));

/** Lo que el motor aplica solo a este personaje (para el DM) y lo que debe narrar él. */
export const autoSubespecie = (p: ConSub): string[] => { const s = subespecieDe(p); return s ? s.auto.map((x) => `${s.nombre}: ${x}`) : []; };
export const paraElDM = (p: ConSub): string[] => { const s = subespecieDe(p); return s ? s.dm.map((x) => `${s.nombre}: ${x}`) : []; };

const SANGRE = /sangr|herid|olor|olfat|huel|rastro|husme|sangre/;
const ESCONDE_DE_ARRIBA = /agua|orilla|superficie|encima|arriba|bote|barca|barco|nave|muelle|fondo|aplan|cieno|lodo|arena/;
const OIDO = /oid|escuch|sonar|eco|ruido|sonido|oscur|turb|ciego a ciegas|a ciegas/;
/** Ventaja de la subespecie en una prueba de habilidad según su motivo (y si está en el agua). Devuelve el nombre del rasgo, o null. */
export function ventajaPrueba(p: ConSub, habilidad: string | undefined, motivoSinTildes: string, enAgua: boolean): string | null {
  const s = subespecieDe(p);
  if (!s || !habilidad) return null;
  if (s.id === "tiburon" && (habilidad === "percepcion" || habilidad === "supervivencia") && SANGRE.test(motivoSinTildes)) return "Olfato de sangre";
  if (s.id === "raya" && habilidad === "sigilo" && enAgua && ESCONDE_DE_ARRIBA.test(motivoSinTildes)) return "Aplanarse";
  if (s.id === "orca" && habilidad === "percepcion" && enAgua && OIDO.test(motivoSinTildes)) return "Ecolocalización";
  return null;
}
