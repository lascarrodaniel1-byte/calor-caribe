// La fama atrae perseguidores (docs/FAMA.md, BALANCE §38). Con el interruptor `reglas_fama` (solo lo escribe `nuevaPartida`), el sorteo de encuentros
// (`sortearEncuentro`) tiene en cuenta la fama del PERSONAJE MÁS FAMOSO del grupo (puntos de `leyenda.ts`): sube el peso de los perseguidores, el tope de peligro, cuántos vienen
// y la probabilidad de un jefe fuera de su zona, y el texto dice al DM POR QUÉ vienen. Sin el campo, nada de esto existe: la partida se comporta exactamente como antes.
import type { Partida } from "./estado.js";
import { nivelDeFama, puntos } from "./leyenda.js";

export const VERSION_REGLAS_FAMA = 1;
export const reglasFamaNuevas = (x?: { reglas_fama?: number }): boolean => (x?.reglas_fama ?? 0) >= 1;

/** Los niveles de `nivelDeFama`, de menor a mayor (el índice es el nivel). */
export const NIVELES_FAMA = ["desconocido", "conocido por su región", "renombrado", "famoso en todo el reino", "legendaria"] as const;
/** Peso de las plantillas de persecución por nivel (máximo; cada plantilla recibe la parte que marca su afinidad con el tono). */
export const MULT_PERSECUCION = [1, 1.3, 1.7, 2.2, 3] as const;
/** Cuántos vienen (solo plantillas con más de uno): ×1,25 en renombrado, ×1,5 desde «famoso en todo el reino». */
export const MULT_CANTIDAD = [1, 1, 1.25, 1.5, 1.5] as const;
/** Se suma a la probabilidad (en %) de un jefe fuera de su zona. */
export const BONUS_JEFE_FAMA = [0, 0, 3, 6, 9] as const;
/** Desde este nivel el tope de peligro sube un punto (máx. 5). */
export const NIVEL_TOPE_FAMA = 2;
/** Infamia a partir de la cual se sugiere al DM abrir un cartel nuevo (equivale a «renombrado» solo por infamia). */
export const INFAMIA_CARTEL = 12;

export interface FamaGrupo {
  /** El personaje más famoso (el que manda). */
  nombre: string;
  indice: number;
  nivel: string;
  gloria: number;
  infamia: number;
  tono: "gloria" | "infamia" | "mixta";
}

/** Fama del grupo, o null si la partida no tiene el interruptor o nadie pasa de «desconocido». Manda el de más puntos; los muertos no cuentan. */
export function famaDelGrupo(partida: Partida): FamaGrupo | null {
  if (!reglasFamaNuevas(partida)) return null;
  let mejor: { n: string; total: number; p: (typeof partida.personajes)[string] } | null = null;
  for (const p of Object.values(partida.personajes)) {
    if (p.condiciones.includes("muerto")) continue;
    const total = puntos(p.leyenda).total;
    if (!mejor || total > mejor.total) mejor = { n: p.nombre, total, p };
  }
  if (!mejor) return null;
  const nivel = nivelDeFama(mejor.p);
  const indice = Math.max(0, (NIVELES_FAMA as readonly string[]).indexOf(nivel));
  if (indice < 1) return null;
  const q = puntos(mejor.p.leyenda);
  const tono = q.infamia > 0 && q.gloria > 0 && Math.min(q.gloria, q.infamia) * 2 > Math.max(q.gloria, q.infamia) ? "mixta" : q.infamia > q.gloria ? "infamia" : "gloria";
  return { nombre: mejor.n, indice, nivel, gloria: q.gloria, infamia: q.infamia, tono };
}

/** Qué le atrae a cada plantilla de persecución: 1 = su tono principal, menos = lo que sube con el otro. */
export const AFINIDAD_FAMA: Record<string, { gloria: number; infamia: number }> = {
  cazarrecompensas: { gloria: 0.3, infamia: 1 },
  inquisicion: { gloria: 0.2, infamia: 1 },
  cazadores_brujas_califato: { gloria: 0.2, infamia: 1 },
  bandoleros: { gloria: 1, infamia: 0.5 },
  desertores: { gloria: 0.8, infamia: 0.5 },
  saqueadores: { gloria: 1, infamia: 0.5 },
  bandidos_dunas: { gloria: 1, infamia: 0.5 },
  emboscada_ruta_sal: { gloria: 1, infamia: 0.5 },
};

/** Multiplicador del peso de una plantilla por la fama (1 si no es de persecución o no hay fama). Con gloria e infamia, suma ambas en proporción a sus puntos. */
export function pesoPorFama(id: string, fama: FamaGrupo | null): number {
  const a = AFINIDAD_FAMA[id];
  if (!fama || !a) return 1;
  const total = fama.gloria + fama.infamia;
  if (total <= 0) return 1;
  return 1 + (MULT_PERSECUCION[fama.indice] - 1) * ((fama.gloria * a.gloria + fama.infamia * a.infamia) / total);
}

export const cantidadPorFama = (fama: FamaGrupo | null): number => (fama ? MULT_CANTIDAD[fama.indice] : 1);
export const bonusJefePorFama = (fama: FamaGrupo | null): number => (fama ? BONUS_JEFE_FAMA[fama.indice] : 0);
/** Tope de peligro con la fama: +1 desde «renombrado», sin pasar de 5 (si el tope ya es 5, no cambia). */
export const topeConFama = (tope: number, fama: FamaGrupo | null): number => (fama && fama.indice >= NIVEL_TOPE_FAMA ? Math.min(5, tope + 1) : tope);

const sugerirCartel = (f: FamaGrupo) => f.infamia >= INFAMIA_CARTEL
  ? ` Con tanta infamia, si encaja puedes abrir un cartel nuevo contra ${f.nombre} (herramienta buscados {accion: cartel}); decides tú.` : "";
const motivoDe = (f: FamaGrupo) => f.tono === "infamia" ? "van tras alguien buscado: cartel, recompensa o sentencia"
  : f.tono === "gloria" ? "quieren medirse con un nombre de leyenda o cobrar su fama a base de robarle lo que ese nombre vale"
    : "unos van tras un buscado y otros quieren medirse con un nombre famoso";

/** Línea para el DM de un encuentro de persecución: por qué vienen (sin cifras para los jugadores). null si no hay fama o la plantilla no es de persecución. */
export function porQueVienen(id: string, fama: FamaGrupo | null): string | null {
  if (!fama || !AFINIDAD_FAMA[id]) return null;
  return `Por qué vienen (nota interna del DM, no la leas ni muestres cifras): te buscan por la fama de ${fama.nombre}, ${fama.nivel} (gloria ${fama.gloria}, infamia ${fama.infamia}); ${motivoDe(fama)}. Téjelo en la historia con un cartel, un rumor, una frase de ellos.${sugerirCartel(fama)}`;
}

/** Línea para el DM de un jefe fuera de su zona o su emisario con la fama. null si no hay fama alta. */
export function porQueJefe(fama: FamaGrupo | null, regente: boolean, enPersona: boolean): string | null {
  if (!fama || fama.indice < NIVEL_TOPE_FAMA) return null;
  const grupo = fama.indice >= 4 && regente && !enPersona ? " Tanta fama es una amenaza para un regente: puede mandar a sus servidores EN GRUPO (varios a la vez)." : "";
  return `La fama de ${fama.nombre} (${fama.nivel}; gloria ${fama.gloria}, infamia ${fama.infamia}) ha llegado hasta aquí: ${fama.tono === "infamia" ? "lo ven como un buscado o un peligro" : fama.tono === "gloria" ? "lo ven como una amenaza o un trofeo" : "lo ven como un peligro y un trofeo"}. Que sea el motivo (nota interna del DM; sin cifras a los jugadores).${grupo}${sugerirCartel(fama)}`;
}
