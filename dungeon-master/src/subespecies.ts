// Subespecies del Tritón de las Mareas (docs/BALANCE.md §23; PROPUESTA A CONFIRMAR). El Tritón sigue siendo UNA raza (mismos atributos y rasgos comunes);
// al crear el personaje se elige una subespecie, que NO cambia los atributos: da un rasgo propio de combate, otro de utilidad y un cambio de fisonomía.
// Módulo de datos SIN dependencias (solo tipos): lo importan mundo, formulario, rasgos, combate, recursos, velocidad, pruebas, ayuda, estado y mesa
// sin crear ciclos. La mecánica que aplica el motor vive en cada módulo; aquí solo el texto, los ids y las constantes.

import { nvl } from "./niveles.js";

export const RAZA_CON_SUBESPECIE = "Tritón de las Mareas";
/** Metros por asalto que nada el Pez espada (el Tritón base nada 12 m: `velocidadNado` en mundo.ts) (velocidad.ts). */
export const NADA_PEZ_ESPADA = 15;
/** Metros de visión en la oscuridad del Pez linterna (el resto de visión en la oscuridad es de 18 m: `visionEnOscuridad`, degollador_base.ts). */
export const VISION_PEZ_LINTERNA = 36;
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
export const USO_PULSO = "Pulso";

/** Tiburón (BALANCE §23, PROPUESTA A CONFIRMAR): el Mordisco es una ACCIÓN ADICIONAL una vez por asalto, 1d6 perforante SIN sumar FUE (como el Golpe de cola del Draconiano). */
export const ARMA_MORDISCO = "Mordisco";
export const DANO_MORDISCO = "1d6";
export const MORDISCO_SUMA_FUE = false;
/** Niveles BASE (se desplazan con `nvl()` al usarlos) en los que el Tiburón gana +1,5 m de velocidad (tierra y natación, acumulable) y +1 DES (solo en el primero y el último: 5 y 13). */
export const NIVELES_VEL_TIBURON = [5, 9, 13] as const;
export const NIVELES_DES_TIBURON = [5, 13] as const;
export const BONO_VEL_TIBURON = 1.5;
/** Metros extra de velocidad del Tiburón según su nivel (0 / 1,5 / 3 / 4,5). */
export const bonoVelocidadTiburon = (nivel: number): number => BONO_VEL_TIBURON * NIVELES_VEL_TIBURON.filter((n) => nivel >= nvl(n)).length;

/** Orca: alcance de la Ecolocalización bajo el agua y en tierra (metros); el Pulso (a 9 m, desde el nivel base 5: 1 / 2 / 3 objetivos en 5 / 9 / 13; 2 usos en el 13). */
export const ALCANCE_OLFATO = 18;
export const ECO_AGUA = 18;
export const ECO_TIERRA = 9;
export const ALCANCE_PULSO = 9;
export const NIVEL_PULSO = 5;
export const NIVELES_PULSO = [5, 9, 13] as const;
export const objetivosPulso = (nivel: number): number => NIVELES_PULSO.filter((n) => nivel >= nvl(n)).length;
/** Usos del Pulso por descanso corto. La propuesta era 2 desde el nivel base 13; MEDIDO (BALANCE §23): con 2 usos la Orca daba +13,2 de neto contra un Ogro (+36 contra tres) frente a +7,5 con uno, así que se ATENUÓ a 1 uso. Subir `USOS_PULSO_NVL13` a 2 lo devuelve. */
export const USOS_PULSO_NVL13 = 1;
export const usosPulso = (nivel: number): number => (nivel >= nvl(13) ? USOS_PULSO_NVL13 : 1);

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
    combate: `Mordisco: acción adicional, una vez por asalto (no cuenta como ataque de la acción de Atacar): ataque natural ${DANO_MORDISCO} perforante, sin sumar FUE (se usa con atacar {arma: «Mordisco»}).`,
    utilidad: `Olfato de sangre: ventaja para rastrear o notar a alguien herido, sangrando o con un estado alterado (hambre, sed, agotamiento, enfermedad, veneno…) a menos de 18 m, bajo el agua y en tierra. Con el nivel (${nvl(5)}, ${nvl(9)} y ${nvl(13)}) gana +1,5 m de velocidad en tierra y a nado, y +1 DES en los niveles ${nvl(5)} y ${nvl(13)}.`,
    auto: [`Mordisco (atacar con arma «Mordisco»: ${DANO_MORDISCO} perforante sin sumar FUE; es su acción adicional, una vez por asalto, y no cuenta como ataque de la acción de Atacar; rechaza si ya gastó otra acción adicional)`, "Olfato de sangre (ventaja en Percepción o Supervivencia, bajo el agua y en tierra, si el motivo habla de sangre, herida, olor, olfato o rastro, o de alguien hambriento, sediento, exhausto, enfermo o envenenado; con «objetivo» la prueba lee también sus condiciones, heridas y PV)", `Velocidad +1,5 m (tierra y natación) en los niveles ${nvl(5)}, ${nvl(9)} y ${nvl(13)} (acumulable) y +1 DES en el ${nvl(5)} y el ${nvl(13)} (derivado al vuelo, con el tope de atributos; cuenta para ataque, salvaciones, iniciativa y CA)`],
    dm: ["Olfato de sangre: el alcance de 18 m y si el objetivo sangra o está alterado de verdad lo decide el DM (el motor solo da la ventaja por el motivo de la prueba o por el objetivo con ficha)"],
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
    combate: "Embestida: tras moverse al menos 6 m en línea recta hacia el objetivo (en agua o tierra; la carrera es todo su movimiento del asalto), su primer ataque cuerpo a cuerpo del asalto hace +1d6 de daño perforante. Una vez por asalto.",
    utilidad: "Nada 15 m por asalto (el Tritón base nada 12 m).",
    auto: ["Nada 15 m por asalto (velocidad de combate)", "Embestida (+1d6 al primer ataque cuerpo a cuerpo del asalto si el último movimiento sobre el plano fue de 6 m o más en línea recta hacia el objetivo; sin plano, atacar con rasgo «embestida»)"],
    dm: ["Embestida: sin plano, el DM decide si hubo carrera recta de 6 m. El dado extra es del tipo del arma (perforante si no empuña nada)"],
  },
  {
    id: "anguila", nombre: "Anguila",
    aspecto: "Piel lisa y brillante, como aceitada, y ojos pequeños y oscuros.",
    combate: "Descarga: una vez por descanso corto, un ataque cuerpo a cuerpo hace +1d6 eléctrico; el objetivo salva CON (CD 8 + competencia + CON) o queda ralentizado, y paralizado un turno si falla por 5 o más (o el golpe es crítico).",
    utilidad: "Resistencia al daño eléctrico (mitad).",
    auto: ["Resistencia al daño eléctrico (mitad; el aviso lo dice)", "Descarga (atacar {rasgo: «descarga»} en un cuerpo a cuerpo: +1d6 eléctrico y, con la salvación de CON, ralentizado o paralizado breve si falla por 5 o más; el motor gasta el uso, 1 por descanso corto)"],
    dm: [],
  },
  {
    id: "orca", nombre: "Orca",
    aspecto: "Piel negra y blanca, en manchas netas, y una sonrisa fácil; es de las gentes más sociables del agua.",
    combate: `Cazador de manada: ayudar a un aliado es una acción adicional suya (una vez por asalto) y ataca con +1 si un aliado ya está junto al objetivo. Desde el nivel ${nvl(NIVEL_PULSO)}, Pulso de ecolocalización: una vez por descanso corto, a un enemigo a ${ALCANCE_PULSO} m, salvación de CON (CD 8 + competencia + CON) o aturdido hasta el final de su siguiente turno (hasta 2 objetivos en el nivel ${nvl(9)} y hasta 3 en el ${nvl(13)}).`,
    utilidad: `Ecolocalización: percibe a ${ECO_AGUA} m bajo el agua y a ${ECO_TIERRA} m en tierra aunque esté a oscuras o en aguas turbias (ventaja en Percepción por oído, sonar, eco, ruido u oscuridad).`,
    auto: ["Cazador de manada (ayudar como acción adicional; +1 al ataque con un aliado a menos de 2,2 m del objetivo sobre el plano, o con rasgo «manada»)", `Ecolocalización (ventaja en Percepción, bajo el agua o en tierra, si el motivo habla de oído, sonar, eco, ruido u oscuridad; con «objetivo» y plano, solo si está a ${ECO_AGUA} m bajo el agua o ${ECO_TIERRA} m en tierra)`, `Pulso de ecolocalización (usar_recurso {recurso: «Pulso», objetivos}, desde el nivel ${nvl(NIVEL_PULSO)}: salvación de CON, aturdido breve; hasta 1 / 2 / 3 objetivos en los niveles ${nvl(5)} / ${nvl(9)} / ${nvl(13)}; el motor gasta el uso, 1 por descanso corto; los inmunes no lo sufren y nunca encadena dos turnos aturdido)`],
    dm: ["Ecolocalización: qué «ve» con el sonar (forma y movimiento, no color ni escritura) lo narra el DM; el radio (18 m bajo el agua, 9 m en tierra) lo comprueba el motor solo si la prueba lleva «objetivo» y hay plano", "Pulso: que el enemigo esté a 9 m y pueda oírlo lo decide el DM si no hay plano"],
  },
  {
    id: "pez_linterna", nombre: "Pez linterna",
    aspecto: "Abisal, de piel muy oscura, con un bulbo de luz fría en la frente que late cuando se emociona.",
    combate: "Destello: una vez por descanso corto, como reacción o acción, deslumbra a un enemigo a 9 m a la vista: cegado un turno si falla la salvación de CON (CD 8 + competencia + CON).",
    utilidad: "Visión en la oscuridad de 36 m (en lugar de 18) y luz propia de 3 m a voluntad. Ve a través de la oscuridad mágica (Oscuridad total, Noche cerrada, Absorber la luz, el Eclipse del Bakunawa): no le da desventaja ni le oculta nada; y tiene ventaja en las salvaciones contra la magia de oscuridad (Tinta negra, Cegar, Noche cerrada…).",
    auto: ["Destello (usar_recurso {recurso: «Destello», objetivo}: salvación de CON, cegado breve; el motor gasta el uso, 1 por descanso corto)", "Ojos de abismo: ventaja en las salvaciones contra magia de oscuridad (si el motivo de la salvación nombra un hechizo de oscuridad: Velo de penumbra, Tinta negra, Cegar, Oscuridad total, Absorber la luz, Noche cerrada, Noche absoluta, o el Eclipse del Bakunawa)", "Ojos de abismo: la condición de oscuridad mágica («bajo el eclipse», «oscuridad mágica», «oscuridad total», «absorber la luz», «noche absoluta») no se le aplica (aplicar_condicion lo rechaza)"],
    dm: ["Visión en la oscuridad de 36 m y luz propia de 3 m: los aplica el DM al describir la escena (si apaga el bulbo, no alumbra)", "Oscuridad mágica: la desventaja de ataques y pruebas de vista por Oscuridad total, Absorber la luz o el Eclipse del Bakunawa NO la sufre (el motor no la modela como condición: la aplica el DM; si aplicas la condición «bajo el eclipse» a un Pez linterna, el programa la rechaza)", "Destello: gasta su acción o su reacción; el DM comprueba que el enemigo lo ve y está a 9 m"],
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
/** +1 DES del Tiburón en los niveles 5 y 13 (con `nvl()`), derivado al vuelo (NO se guarda en la ficha): respeta el tope de atributos (20; 28 con el don físico). */
export function bonoDesTiburon(p: ConSub & { nivel: number; atributos: { des: number }; don?: string }): number {
  if (!esSubespecie(p, "tiburon")) return 0;
  const bono = NIVELES_DES_TIBURON.filter((n) => p.nivel >= nvl(n)).length;
  const tope = p.don === "fisico" ? 28 : 20;
  return Math.max(0, Math.min(bono, tope - p.atributos.des));
}
/** «Tritón de las Mareas (Tiburón)»; sin subespecie, la raza a secas. */
export const razaConSubespecie = (p: ConSub): string => { const s = subespecieDe(p); return s ? `${p.raza} (${s.nombre})` : p.raza; };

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
/** Palabras del motivo que declaran un estado alterado del objetivo (hambre, sed, agotamiento, enfermedad, veneno…): Olfato de sangre del Tiburón. */
const ALTERADO = /hambrient|famelic|con hambre|sedient|con sed|deshidrat|exhaust|agotad|enferm|envenen|pestilen|febril|malherid|debilitad|ensangrent/;
const ESCONDE_DE_ARRIBA = /agua|orilla|superficie|encima|arriba|bote|barca|barco|nave|muelle|fondo|aplan|cieno|lodo|arena/;
const OIDO = /oid|escuch|sonar|eco|ruido|sonido|oscur|turb|ciego a ciegas|a ciegas/;
/** Contexto opcional de una prueba con «objetivo»: si tiene un estado alterado (por su ficha) y a cuántos metros está (con plano). */
export interface ContextoPrueba { alterado?: boolean; metros?: number }
/** Hechizos de tema oscuridad y efectos de oscuridad mágica (Ojos de abismo del Pez linterna: ventaja en salvaciones). Sobre un texto sin tildes ni mayúsculas. Una prueba del catálogo (t-subespecies) comprueba que cubre todos los hechizos de tema «oscuridad». */
export const MAGIA_OSCURIDAD = /oscuridad|penumbra|tinta negra|\bcegar\b|noche cerrada|noche absoluta|absorber la luz|eclipse del bakunawa|bajo el eclipse|tinieblas/;
/** Condiciones de oscuridad mágica de ÁREA que el Pez linterna no sufre (la ceguera de un hechizo que falló por salvación no entra: esa se aplica). */
export const VE_EN_OSCURIDAD_MAGICA = /bajo el eclipse|oscuridad (magica|total)|absorber la luz|noche absoluta/;
export const ventajaContraOscuridad = (p: ConSub, contraSinTildes: string | undefined): boolean => esSubespecie(p, "pez_linterna") && !!contraSinTildes && MAGIA_OSCURIDAD.test(contraSinTildes);
/** Ventaja de la subespecie en una prueba de habilidad según su motivo (y si está en el agua). Devuelve el nombre del rasgo, o null. */
export function ventajaPrueba(p: ConSub, habilidad: string | undefined, motivoSinTildes: string, enAgua: boolean, ctx: ContextoPrueba = {}): string | null {
  const s = subespecieDe(p);
  if (!s || !habilidad) return null;
  if (s.id === "tiburon" && (habilidad === "percepcion" || habilidad === "supervivencia") && (SANGRE.test(motivoSinTildes) || ALTERADO.test(motivoSinTildes) || ctx.alterado) && !(ctx.metros !== undefined && ctx.metros > ALCANCE_OLFATO + 0.05)) return "Olfato de sangre";
  if (s.id === "raya" && habilidad === "sigilo" && enAgua && ESCONDE_DE_ARRIBA.test(motivoSinTildes)) return "Aplanarse";
  if (s.id === "orca" && habilidad === "percepcion" && OIDO.test(motivoSinTildes) && !(ctx.metros !== undefined && ctx.metros > (enAgua ? ECO_AGUA : ECO_TIERRA) + 0.05)) return "Ecolocalización";
  return null;
}
