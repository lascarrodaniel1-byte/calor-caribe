// Parte sin dependencias del Cantor de Pira (la usan la ficha, el formulario, el prompt y los recursos).
// Es la clase base Bardo de la campaña: juglar de las piras del rito de sal y fuego. Apoyo y oficio, no magia: sus cantos
// no cobran tributo (los hechizos prestados, de la fase de magia, sí). Detalle de cada rasgo en docs/BARDO.md.
import { nuevoDeLista, NUEVOS_CANTOR } from "./hechizos_base.js";
import type { Personaje } from "./estado.js";
import type { Escuela } from "./magia.js";
import { nvl } from "./niveles.js";
import { efectos } from "./condiciones.js";
import type { Partida } from "./estado.js";
import { describir, tirar } from "./dados.js";

export const CLASE_CANTOR = "Cantor de Pira";
export const esCantor = (p: { clase: string }): boolean => p.clase === CLASE_CANTOR;

/** Carisma: el Cantor llega a 22 (el resto de clases, a 20). */
export const TOPE_CAR_CANTOR = 22;
/** Instrumentos de oficio (entradas `herramienta` de tesoro.ts): solo narrativos. Empieza con uno y puede llevar hasta MAX_INSTRUMENTOS. */
export const INSTRUMENTOS = ["Flauta de hueso", "Zanfona", "Arpa de tripa", "Tambor de pellejo", "Cuerno de latón", "Laúd de oficio"] as const;
export const MAX_INSTRUMENTOS = 3;
/** Habilidades en las que el Cantor tiene Pericia (competencia doble): 2 al crear (a elegir entre sus competentes) y 2 más en el nivel 7 (base 5). */
export const PERICIAS_POSIBLES = ["persuasion", "engano", "interpretacion", "percepcion", "sigilo", "perspicacia", "historia"] as const;
export const NOMBRE_PERICIA: Record<string, string> = { persuasion: "Persuasión", engano: "Engaño", interpretacion: "Interpretación", percepcion: "Percepción", sigilo: "Sigilo", perspicacia: "Perspicacia", historia: "Historia" };
/** Pericias que cuenta: 2 al crear y 4 desde el nivel 7. */
export const maxPericias = (nivel: number): number => (nivel >= nvl(5) ? 4 : 2);
/** Las pericias del Cantor: las que eligió (hasta el máximo de su nivel) y, si faltan, las de serie: Persuasión y Engaño; con las 2 primeras ya elegidas, Percepción y Sigilo. */
export function periciasDe(p: { clase: string; nivel: number; pericias?: string[] }): string[] {
  if (!esCantor(p)) return [];
  const max = maxPericias(p.nivel);
  const lista = (p.pericias ?? []).filter((x, i, a) => (PERICIAS_POSIBLES as readonly string[]).includes(x) && a.indexOf(x) === i).slice(0, max);
  for (const d of lista.length >= 2 ? ["percepcion", "sigilo", "persuasion", "engano"] : ["persuasion", "engano", "percepcion", "sigilo"]) if (lista.length < max && !lista.includes(d)) lista.push(d);
  return lista;
}
/** Comprueba la lista de pericias que se quiere guardar (hasta el máximo del nivel, sin repetir, solo habilidades de oficio). Devuelve el motivo del rechazo o null. */
export function errorPericias(p: { clase: string; nivel: number }, pericias: string[]): string | null {
  if (!esCantor(p)) return "Solo el Cantor de Pira elige pericias (el Barbero-Cirujano ya lo es en Medicina).";
  if (pericias.some((x) => !(PERICIAS_POSIBLES as readonly string[]).includes(x))) return `Pericia solo en ${PERICIAS_POSIBLES.join(", ")}.`;
  if (new Set(pericias).size !== pericias.length) return "No repitas pericias.";
  if (pericias.length > maxPericias(p.nivel)) return `A nivel ${p.nivel} el Cantor tiene Pericia en ${maxPericias(p.nivel)} habilidades como mucho (4 desde el nivel ${nvl(5)}).`;
  return null;
}

// ---- Secretos mágicos (fase 3): unos pocos hechizos prestados de otras clases. Lista cerrada, sin daño y de círculo 2 como mucho; cobran el tributo normal (los trucos, nada).
/** Los 12 hechizos que el Cantor puede aprender (nombre, círculo y escuela; `t-bardo` comprueba que coinciden con el catálogo de magia.ts). Sin «Cerrar la carne» (la curación grande es de otros), sin daño, sombra ni necromancia. */
export const SECRETOS_CANTOR: readonly { nombre: string; circulo: number; escuela: Escuela }[] = [
  { nombre: "Aliento tibio", circulo: 0, escuela: "curacion" }, { nombre: "Resguardo", circulo: 0, escuela: "proteccion" }, { nombre: "Presentir", circulo: 0, escuela: "adivinacion" },
  { nombre: "Luz", circulo: 0, escuela: "elemental" }, { nombre: "Susurro", circulo: 0, escuela: "mente" },
  { nombre: "Piel de hierro", circulo: 1, escuela: "proteccion" }, { nombre: "Leer el rastro", circulo: 1, escuela: "adivinacion" }, { nombre: "Ojo de bruja", circulo: 1, escuela: "adivinacion" }, { nombre: "Encantar", circulo: 1, escuela: "mente" },
  { nombre: "Escudo de sal", circulo: 2, escuela: "proteccion" }, { nombre: "Ilusión mayor", circulo: 2, escuela: "mente" }, { nombre: "Hablar con los muertos", circulo: 2, escuela: "adivinacion" },
];
/** Secretos que puede saber: 2 desde el nivel 7, 4 desde el 11 y 6 desde el 15. */
export const secretosMax = (nivel: number): number => (nivel >= nvl(13) ? 6 : nivel >= nvl(9) ? 4 : nivel >= nvl(5) ? 2 : 0);
const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
/** Con `reglas_hechizos` (en el personaje), la lista gana unos pocos de los nuevos. */
export const secretoDe = (nombre: string, p?: { reglas_hechizos?: number }) => SECRETOS_CANTOR.find((x) => sinTildes(x.nombre) === sinTildes(nombre)) ?? nuevoDeLista(NUEVOS_CANTOR, nombre, p);
/** Secretos que ya sabe (los hechizos de su ficha que están en la lista). */
export const secretosSabidos = (p: Personaje): string[] => (p.magia?.hechizos ?? []).filter((h) => !!secretoDe(h, p));
/** ¿Puede aprender estos hechizos? Devuelve el motivo del rechazo o null. Solo la lista cerrada y hasta los que le da su nivel. */
export function errorSecretos(p: Personaje, nuevos: string[]): string | null {
  const fuera = nuevos.filter((n) => !secretoDe(n, p));
  if (fuera.length) return `${p.nombre} es Cantor de Pira: solo aprende de otras escuelas los Secretos mágicos de su lista (${SECRETOS_CANTOR.map((x) => x.nombre).join(", ")}); «${fuera.join(", ")}» no está.`;
  const tiene = new Set(secretosSabidos(p).map(sinTildes));
  const suma = new Set([...tiene, ...nuevos.map((n) => sinTildes(secretoDe(n, p)!.nombre))]);
  const max = secretosMax(p.nivel);
  if (suma.size > max) return `${p.nombre} (nivel ${p.nivel}) sabe ${max} Secreto${max === 1 ? "" : "s"} mágico${max === 1 ? "" : "s"} como mucho (2 desde el nivel ${nvl(5)}, 4 desde el ${nvl(9)} y 6 desde el ${nvl(13)}); ya sabe ${tiene.size}.`;
  return null;
}
/** A partir del nivel 7 el Cantor es adepto de sus Secretos (círculo 2 como mucho), con CAR como atributo mágico y las escuelas de los que sabe. Idempotente. */
export function ajustarMagiaCantor(p: Personaje): void {
  if (!esCantor(p) || p.nivel < nvl(5) || !p.magia) return;
  const m = p.magia;
  if (m.maestria === "profano" || m.maestria === "iniciado") m.maestria = "adepto";
  m.atributo = "car";
  m.escuelas = [...new Set(secretosSabidos(p).map((h) => secretoDe(h, p)!.escuela))];
}

// ---- Capa social (fase 3): actitud de un PNJ en cinco peldaños, arengas y hazañas. Sin herramientas nuevas: Canto (opcion actitud o arenga) tira la prueba con la Pericia del Cantor y deja la actitud escrita en el PNJ.
export const PELDANOS = ["hostil", "receloso", "neutral", "amistoso", "devoto"] as const;
/** Peldaño (0 hostil … 4 devoto) que dice un texto libre de actitud; sin palabra reconocible, neutral. */
export function peldanoDe(actitud: string | undefined): number {
  const a = sinTildes(actitud ?? "");
  if (/devot|leal|entregad|adora|fervient/.test(a)) return 4;
  if (/hostil|enemig|agresiv|odia|furios|colerico/.test(a)) return 0;
  if (/recel|desconf|suspica|reticen|frio|esquiv|cauto/.test(a)) return 1;
  if (/amist|amigable|favorable|cordial|simpatic|afable|ayuda/.test(a)) return 3;
  return 2;
}
/** CD para subir un peldaño desde el actual: hostil 18, receloso 15, neutral 13, amistoso 16 (hacerlo devoto cuesta). La arenga ante un gentío suma 2. */
export const CD_ACTITUD = [18, 15, 13, 16] as const;
/** Una arenga que sale por 5 o más permite anotar UNA hazaña por arco (magnitud 1 o 2, gloria). */
export const MARGEN_HAZANA = 5;

export const NOMBRE_INSPIRACION = "Inspiración";
export const NOMBRE_CANTO = "Canto";
/** Dado de la Inspiración bárdica: d6 (nivel 1), d8 (7), d10 (11) y d12 (15). */
export const caras = (nivel: number): number => (nivel >= nvl(13) ? 12 : nivel >= nvl(9) ? 10 : nivel >= nvl(5) ? 8 : 6);
/** Usos de Inspiración por descanso largo: el mayor de 2 y el mod. de CAR, más uno en los niveles 7, 11 y 15. */
export const usosInspiracion = (nivel: number, modCar: number): number => Math.max(2, modCar) + (nivel >= nvl(5) ? 1 : 0) + (nivel >= nvl(9) ? 1 : 0) + (nivel >= nvl(13) ? 1 : 0);
/** Usos de Canto por descanso corto: 2, 3 desde el nivel 4 y 4 desde el 11. */
export const usosCanto = (nivel: number): number => (nivel >= nvl(9) ? 4 : nivel >= nvl(2) ? 3 : 2);
/** Alcance del Cantor (voz) en metros: 18, y 36 desde el nivel 11. */
export const alcanceVoz = (nivel: number): number => (nivel >= nvl(9) ? 36 : 18);

/** Dado de Inspiración que lleva un aliado, concedido por un Cantor. */
export interface Inspiracion { dado: string; por: string }

export const NOMBRE_CONTRACANTO = "contracanto";
export const NOMBRE_DISONANCIA = "disonancia";
/** Alcance de la Disonancia (m), como el Pulso: un estallido de voz cerca. */
export const ALCANCE_DISONANCIA = 9;
/** Contracanto y Disonancia llegan en el nivel 4 (nvl(2)). */
export const nivelCantos = (): number => nvl(2);
/** Aliados que alcanza el Contracanto: 1, 2 desde el nivel 7 y 3 desde el 9. */
export const objetivosContracanto = (nivel: number): number => (nivel >= nvl(7) ? 3 : nivel >= nvl(5) ? 2 : 1);
/** Enemigos que alcanza la Disonancia: 1, y 2 desde el nivel 7. */
export const objetivosDisonancia = (nivel: number): number => (nivel >= nvl(5) ? 2 : 1);

/** Dado de la Canción de descanso: d6 desde el nivel 4, d8 desde el 11 y d10 desde el 15 (un escalón por debajo de la Inspiración); cada dado suma el mod. de CAR del Cantor (mínimo +0). */
export const dadoCancion = (nivel: number): number | null => (nivel >= nvl(13) ? 10 : nivel >= nvl(9) ? 8 : nivel >= nvl(2) ? 6 : null);
/** Veces que una persona se beneficia de la Canción de descanso entre dos descansos largos. */
export const MAX_CANCIONES = 2;

/** La partida en curso (la fija `ejecutar`): la Inspiración automática necesita saber si hay combate para contar sus topes. */
let partidaActiva: Partida | null = null;
export function fijarPartidaActiva(p: Partida): void { partidaActiva = p; }

export const MAX_INSPIRACIONES_COMBATE = 2;

/**
 * Inspiración bárdica aplicada sola: si `p` lleva el dado de un Cantor y su tirada FALLA por un margen que el dado puede cubrir
 * (`falta` = lo que le falta para acertar o salvar; nunca con 1 natural), lo tira, lo gasta y dice si basta. Topes: una por
 * asalto y dos por combate (entre todo el grupo); si no cabe o el margen es mayor que el dado, no se gasta. Nunca en salvaciones de muerte
 * (no pasan por aquí). Devuelve `null` si no aplica.
 */
export function inspiracionAlFallar(p: Personaje, falta: number): { exito: boolean; texto: string } | null {
  const i = p.inspiracion;
  if (!i || falta <= 0) return null;
  const c = partidaActiva?.combate;
  const max = Number(i.dado.slice(1));
  if (falta > max) return null;
  if (c) {
    const u = c.inspiracion;
    if (u && (u.usos >= MAX_INSPIRACIONES_COMBATE || u.ronda === c.ronda)) return null;
  }
  delete p.inspiracion;
  if (c) c.inspiracion = { ronda: c.ronda, usos: (c.inspiracion?.usos ?? 0) + 1 };
  const t = tirar(`1${i.dado}`);
  const exito = t.total >= falta;
  return { exito, texto: `🎶 Inspiración de ${i.por} (${i.dado}): ${describir(t)} ${exito ? "→ lo salva" : "→ no basta"}` };
}

/** Asaltos máximos de un Himno de pira. */
export const ASALTOS_HIMNO = 10;
/** Himno de pira en un aliado: quién canta y hasta qué asalto vale. */
export interface Himno { por: string; hasta: number }

/** ¿Está sin voz? (la condición «sin voz» de la magia o la secuela «mudo») */
export const sinVoz = (p: Personaje): boolean => p.condiciones.some((c) => /^sin voz/i.test(c)) || (p.secuelas ?? []).some((c) => /^mudo/i.test(c));

/** Quita los Himnos que ya no valen: pasaron sus asaltos, no hay combate o el cantor cayó, quedó incapacitado o sin voz. */
export function revisarHimnos(partida: Partida): void {
  const ronda = partida.combate?.ronda;
  for (const a of Object.values(partida.personajes)) {
    if (!a.himno) continue;
    const c = Object.values(partida.personajes).find((x) => x.nombre === a.himno!.por);
    if (ronda === undefined || ronda > a.himno.hasta || !c || c.pv <= 0 || c.condiciones.includes("muerto") || efectos(c.condiciones).incapacitado || sinVoz(c)) delete a.himno;
  }
}

/** Líneas de la ficha del Cantor y del aliado que lleva su Inspiración. */
export function textoCantor(p: Personaje): string {
  const insp = p.inspiracion ? `  🎶 Lleva la Inspiración de ${p.inspiracion.por}: ${p.inspiracion.dado} para una tirada de ataque, salvación o prueba que falle por poco (hasta el próximo descanso)` : "";
  const him = p.himno ? `  🔥 Bajo el Himno de pira de ${p.himno.por} (hasta el asalto ${p.himno.hasta}): una presión de miedo menos y ventaja contra el miedo` : "";
  if (!esCantor(p)) return [insp, him].filter(Boolean).join("\n");
  const inst = p.inventario.filter((x) => (INSTRUMENTOS as readonly string[]).some((i) => x.toLowerCase().startsWith(i.toLowerCase())));
  return [`  🎵 Cantor de Pira · Inspiración d${caras(p.nivel)} · Pericia: ${periciasDe(p).map((x) => NOMBRE_PERICIA[x]).join(", ")} · Aprendiz de mucho${inst.length ? ` · instrumento: ${inst.join(", ")}` : " · sin instrumento"}${secretosMax(p.nivel) ? ` · Secretos: ${secretosSabidos(p).join(", ") || "ninguno aún"} (${secretosSabidos(p).length}/${secretosMax(p.nivel)})` : ""}`, insp].filter(Boolean).join("\n");
}

export const REGLAS_CANTOR_STUB = `## Cantor de Pira (juglar de las piras; CAR)
- Rasgos y reglas: consultar_reglas {tema: "clase", nombre: "Cantor de Pira"}.`;

const R_PERICIA = `- Pericia (competencia doble): en 2 habilidades al crear, a elegir entre Persuasión, Engaño, Interpretación, Percepción, Sigilo, Perspicacia e Historia (por defecto Persuasión y Engaño), y en 2 más desde el nivel 7 (por defecto Percepción y Sigilo). Solo pruebas de habilidad, no ataques ni salvaciones. Aprendiz de mucho: en las pruebas de habilidad sin competencia suma la mitad de la competencia (redondeando abajo; no se suma a la Pericia; no cuenta para la iniciativa). Ficha: guardar_personaje {pericias}; modificar_personaje {pericias} al llegar al 7.`;
const R_INSPIRACION = `- Inspiración (usar_recurso {recurso: «Inspiración», objetivo}; acción adicional; max(2, mod CAR) usos por descanso largo, +1 en los niveles 7, 11 y 15): da a UN aliado que oye (a 18 m, 36 desde el 11; no a sí mismo) un dado d6 (d8 desde el 7, d10 desde el 11, d12 desde el 15). Uno por aliado: no se reasigna hasta gastarse o caducar (con un descanso). Es un solo dado para una tirada de ataque, salvación o prueba que el aliado FALLE por un margen no mayor que el máximo del dado: se suma y se gasta aunque no baste; si el margen es mayor, se conserva. Nunca a salvaciones de muerte, ni al daño ni a la CA. El motor lo aplica solo (no lo sumes tú): una Inspiración por asalto y dos por combate entre todo el grupo. A un PNJ, suma el dado a su siguiente tirada (no lleva ficha de dado). Una sola acción adicional por asalto: inspirar, cantar o la segunda arma.`;
const R_CANTO = `- Canto (usar_recurso {recurso: «Canto», opcion}; acción adicional; 2 usos por descanso corto, 3 desde el nivel 4, 4 desde el 11). Himno de pira (opcion himno, solo en combate): hasta el fin del combate (máx. 10 asaltos), los aliados que oyen (18 m, 36 desde el 11) tienen una presión de miedo menos en sus nervios y ventaja en las salvaciones contra el miedo; no se suma a sereno ni confiado (vale el mayor), no afecta a quien no teme (sin terror) ni quita «golpea después» o «malherido». Dos Cantores no acumulan: vale el de mayor nivel. Contracanto (opcion contracanto, desde el nivel 4; objetivos: aliados que oyen, 1, 2 desde el 7 y 3 desde el 9): quita asustado y hechizado por voz (y, si están bajo el canto de la Falsa hidra, les da su salvación con ventaja para romperlo); no vale si nadie lo sufre. Canción de descanso (automática en descanso {tipo: corto} si un Cantor del grupo, vivo, consciente, con voz y de nivel 4 o más, descansa con ellos: no la pides): cada aliado que oye recupera UN dado (d6; d8 desde el 11, d10 desde el 15) más el mod. de CAR del Cantor (mín. +0), sin pasar de la mitad de sus PV máximos efectivos; una vez por aliado y descanso corto y como mucho dos entre descansos largos; no cierra heridas ni hemorragias, no levanta a nadie a 0 PV, no es magia (sin Ceniza; cura también al Nacido Pálido y al Varg) y no sustituye a pasar_tiempo, a las Hermanas de la Sutura ni al Barbero; el propio Cantor no se cura con ella. Disonancia (opcion disonancia, desde el 4; objetivos: enemigos a 9 m, 1 y 2 desde el 7): salvación de SAB contra 8 + competencia + CAR o asustado hasta el final de su siguiente turno; no encadena, respeta las inmunidades y no afecta a quien no oye. Se apaga si el cantor cae, queda incapacitado o sin voz. Oído entrenado: ventaja en las salvaciones contra voces, cantos, lamentos, aullidos y gritos.`;
const R_SECRETOS = `- Secretos mágicos (desde el nivel 7: 2, 4 desde el 11 y 6 desde el 15): hechizos tomados de otras clases, solo de esta lista cerrada (sin daño, círculo 2 como mucho): ${SECRETOS_CANTOR.map((x) => `${x.nombre} (${x.circulo === 0 ? "truco" : "círculo " + x.circulo})`).join(", ")}. El jugador los elige al subir (modificar_personaje {agregar_hechizos}; el motor rechaza otros y los que pasan de su cupo); es adepto de ellos (círculo 2 como mucho), lanza con CAR y paga el tributo de la escuela (los trucos, nada). No inventa hechizos ni lanza lo que no ha aprendido; no tiene Cerrar la carne ni curación mayor que Aliento tibio.`;
const R_SOCIAL = `- Voz que mueve a la gente (usar_recurso {recurso: «Canto», opcion: «actitud» o «arenga», objetivo: el PNJ registrado}; cuesta un Canto; fuera de combate): la actitud de un PNJ tiene cinco peldaños (hostil, receloso, neutral, amistoso, devoto; el texto de su actitud los nombra). El motor tira la prueba del Cantor, con su Pericia: actitud es Persuasión (convencer a uno); arenga es Interpretación ante un gentío (el PNJ que lo representa; CD +2). CD para subir un peldaño: hostil 18, receloso 15, neutral 13, amistoso 16. Si sale, sube UN peldaño; si falla por 5 o más, baja uno; si no, sigue igual. Una vez por PNJ y día, y no se sube de devoto. El peldaño se escribe en pnj {actitud}: el DM interpreta al PNJ desde ahí (sin quitarle su quiere: un devoto no hace lo que va contra lo que le importa). Una arenga a un PNJ aliado del combate (aliado: true) que sale da un solo dado de Inspiración al grupo que representa para su primera tirada. Una arenga que sale por 5 o más ofrece una hazaña por el canto (hazana, magnitud 1 o 2, gloria; una por arco): reputación, sin puntos de Leyenda automáticos.`;
const R_BASE = `## Cantor de Pira (juglar de las piras del rito de sal y fuego; CAR y DES)
- Oficio, no magia: sus cantos no cobran tributo ni dejan Ceniza ni cuentan como hechizo. Cuero y armas muy ligeras (daga, espada corta, sable de abordaje, kunai, honda), sin escudo (la mano libre es del instrumento). Sin Ataque adicional. +1 CAR de clase al crear (CAR hasta 22). Draconiano de Hollín: no puede ser Cantor (no aprende magia arcana).
- Instrumento: uno al empezar y hasta 3 (narrativos, en el inventario; el formulario lo pasa). Cantar exige voz: no sirve incapacitado, a 0 PV ni sin voz; quien tiene los oídos tapados o está ensordecido no oye al cantor.`;

export const REGLAS_CANTOR = [R_BASE, R_INSPIRACION, R_CANTO, R_SOCIAL, R_SECRETOS, R_PERICIA].join("\n");
