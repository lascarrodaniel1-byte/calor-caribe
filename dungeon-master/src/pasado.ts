// Lo que ya pasó deja de contar: las condiciones de texto libre («oídos zumbando») caducan solas y las heridas de lectura se cierran
// con un descanso largo. Pasó en una partida real: un zumbido de oídos seguía «activo» en cada asalto doce horas y un descanso después,
// y el DM narraba la cojera y el vendaje de un mordisco ya curado. Vale en todas las partidas: es una corrección.
import { reconocer } from "./condiciones.js";
import type { Partida, Personaje } from "./estado.js";

/** Lo que dura una molestia de texto libre, en segundos de reloj. */
export const DURA_LIBRE = 3600;
/** Días que se recuerda (como curada) una herida cerrada, para que el DM no la siga narrando abierta. */
const DIAS_CURADA = 3, MAX_CURADAS = 4;

/** Lo que no se va solo: maldiciones, pactos, enfermedades, mutilaciones, huesos rotos y lo que ya dice hasta cuándo dura. */
const DURADERO = /maldi|embruj|posei|pose[ií]d|marca|pacto|jurament|amputa|mutil|perd(?:i[oó]|id[oa])|tuert|manc[oa]\b|sin (?:un|una|el|la) (?:ojo|mano|brazo|pierna|dedo|oreja)|cicatri|enferm|infec|gangren|fiebre|plaga|peste|corrup|embaraz|fractur|\brot[oa]s?\b|quebrad|permanente|\bhasta\b|\bdurante\b|mientras|\bmuert[oa]\b/i;
/** Molestias que ya estaban apuntadas antes de llevar la cuenta: se dan por pasadas. */
const MOLESTIA = /zumb|pitid|tinnitus|estampido|deslumbrad|\btos\b|tosiendo|mare(?:o|ad)|sin aliento|empapad|dolorid|magullad/i;

/** Heridas que un descanso no cierra. Aparte de lo anterior: «colmillos hasta el hueso» no es un plazo. */
const HERIDA_LARGA = /amputa|mutil|perdi[oó]\b|tuert|manc[oa]\b|infec|gangren|fractur|\brot[oa]s?\b|quebrad|maldi|permanente/i;

const pasajera = (texto: string): boolean => !reconocer(texto) && !DURADERO.test(texto);

/** El DM acaba de poner una condición de texto libre: empieza a contar su hora. */
export function anotarLibre(partida: Partida, p: Personaje, texto: string): void {
  if (!pasajera(texto) || !p.condiciones.includes(texto)) return;
  (p.libres ??= {})[texto] = partida.reloj?.segundos ?? 0;
}

function quitarLibres(p: Personaje, vencida: (desde: number | undefined, texto: string) => boolean): string[] {
  const fuera = p.condiciones.filter((c) => (p.libres?.[c] !== undefined || (MOLESTIA.test(c) && pasajera(c))) && vencida(p.libres?.[c], c));
  if (fuera.length) p.condiciones = p.condiciones.filter((c) => !fuera.includes(c));
  if (p.libres) {
    for (const k of Object.keys(p.libres)) if (!p.condiciones.includes(k)) delete p.libres[k];
    if (!Object.keys(p.libres).length) delete p.libres;
  }
  return fuera.map((c) => `⏱ ${p.nombre}: se le pasa «${c}».`);
}

/** Tras cada acción del motor: se van las molestias que llevan más de una hora de reloj (o apuntadas de antes, sin fecha). */
export function caducarLibres(partida: Partida): string[] {
  const ahora = partida.reloj?.segundos;
  return Object.values(partida.personajes).flatMap((p) => quitarLibres(p, (desde) => desde === undefined || (ahora !== undefined && ahora - desde >= DURA_LIBRE)));
}

const DE_UN_RATO = new Set(["derribado", "aturdido", "incapacitado", "asustado", "cegado", "ensordecido", "hechizado", "envenenado"]);

/** Un descanso: se pasan las molestias; el largo quita además los estados de un rato y cierra las heridas de lectura (quien sangra, no). */
export function cerrarLoPasado(partida: Partida, p: Personaje, largo: boolean): string[] {
  const out = quitarLibres(p, () => true);
  if (!largo) return out;
  const fuera = p.condiciones.filter((c) => DE_UN_RATO.has(reconocer(c)?.id ?? "") && !DURADERO.test(c));
  if (fuera.length) { p.condiciones = p.condiciones.filter((c) => !fuera.includes(c)); out.push(`⏱ ${p.nombre} ya no está ${fuera.join(", ")}.`); }
  const hoy = Math.floor((partida.reloj?.segundos ?? 0) / 86400);
  const curadas = (p.curadas ?? []).filter((c) => hoy - c.dia < DIAS_CURADA);
  if (!p.condiciones.some((c) => /^hemorragia/i.test(c))) {
    const cierran = p.heridas.filter((h) => !HERIDA_LARGA.test(h.texto));
    if (cierran.length) {
      p.heridas = p.heridas.filter((h) => !cierran.includes(h));
      curadas.push(...cierran.map((h) => ({ texto: h.texto, dia: hoy })));
      out.push(`🩹 ${p.nombre}: sus heridas se cierran con el descanso; ya no le duelen, no cojea por ellas ni lleva vendas.`);
    }
  }
  if (curadas.length) p.curadas = curadas.slice(-MAX_CURADAS); else delete p.curadas;
  return out;
}

/** Para la ficha del DM: lo que ya está curado y no debe narrarse como abierto. */
export const textoCuradas = (p: Personaje): string => (p.curadas?.length ? `Ya curado (sin dolor, cojera ni vendas; no lo narres aunque la memoria o los turnos recientes aún lo mencionen): ${p.curadas.map((c) => c.texto.slice(0, 60)).join("; ")}` : "");
