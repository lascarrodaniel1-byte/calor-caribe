// La cobertura que el motor recuerda: quien se pone a cubierto (accion_combate cubrirse) la conserva entre ataques y asaltos hasta que se mueve
// (más de 1,5 m), lo apartan o sale de ella. Vale contra ataques a distancia y en las salvaciones de DES; a quien está pegado a él no lo para:
// ya la ha rodeado. Lo que el DM diga en un ataque concreto (cobertura) manda sobre lo recordado. Sin combate no hay nada que recordar.
import type { Partida } from "./estado.js";

export type TipoCobertura = "media" | "tres_cuartos" | "total";
export interface Cubierto {
  tipo: TipoCobertura;
  /** Tras qué: «el mástil». */
  tras?: string;
  /** Asalto en que se cubrió. */
  ronda: number;
}
export const NOMBRE_COBERTURA: Record<TipoCobertura, string> = { media: "media", tres_cuartos: "de tres cuartos", total: "total" };
/** Lo que suma a la CA y a las salvaciones de DES. (Contra un ataque, la total no suma: no se le puede apuntar.) */
export const bonoCobertura = (t?: string): number => (t === "media" ? 2 : t === "tres_cuartos" || t === "total" ? 5 : 0);
/** Moverse hasta aquí es acomodarse tras lo mismo. */
export const SALIR_DE_COBERTURA = 1.5;

const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const turno = (p: Partida, quien: string) => Object.entries(p.combate?.turnos ?? {}).find(([k]) => igual(k, quien))?.[1];
export const cubiertoDe = (p: Partida, quien: string): Cubierto | undefined => turno(p, quien)?.cubierto;
export function descubrir(p: Partida, quien: string): Cubierto | undefined {
  const t = turno(p, quien), era = t?.cubierto;
  if (t) delete t.cubierto;
  return era;
}
/** ¿Están pegados? Solo se sabe con los dos en el plano. */
function pegados(p: Partida, a: string, b: string): boolean {
  const pts = Object.entries(p.plano?.puntos ?? {}), de = (n: string) => pts.find(([k]) => igual(k, n))?.[1];
  const x = de(a), y = de(b);
  return !!x && !!y && Math.hypot(x.x - y.x, x.y - y.y) <= 2;
}
/** La cobertura recordada de `quien` frente a `contra` (si se sabe quién es). */
export function coberturaFrente(p: Partida, quien: string, contra?: string): TipoCobertura | undefined {
  const c = cubiertoDe(p, quien);
  return c && !(contra && pegados(p, quien, contra)) ? c.tipo : undefined;
}
/** Se movió `metros`: ¿sale de la cobertura? Devuelve la línea para la mesa, si la pierde. */
export function moverConCobertura(p: Partida, quien: string, metros: number): string {
  const c = cubiertoDe(p, quien);
  if (!c) return "";
  if (c.ronda === p.combate?.ronda) return ""; // el movimiento del mismo asalto es el que lo lleva hasta ella, se pida antes o después
  if (metros <= SALIR_DE_COBERTURA + 0.05) return "";
  descubrir(p, quien);
  return `🛡 ${quien} deja la cobertura${c.tras ? ` (${c.tras})` : ""}.`;
}
export const textoCubierto = (c: Cubierto): string => `a cubierto${c.tras ? ` tras ${c.tras}` : ""} (cobertura ${NOMBRE_COBERTURA[c.tipo]})`;

// ---------------------------------------------------------------- lo que escribe el jugador

/** Cosas tras las que uno se cubre, y cuánto tapan si el DM no dice otra cosa. La total solo la da el DM. */
const TAPA_MAS = "esquinas?|troneras?|saeteras?|aspilleras?|almenas?|ventanas?|puertas?|columnas?|pilar(?:es)?|muros?|pared(?:es)?|estatuas?";
const TAPA = `${TAPA_MAS}|mastil(?:es)?|bordas?|barril(?:es)?|tonel(?:es)?|cajas?|cajon(?:es)?|cofres?|fardos?|sacos?|mesas?|mostrador|barra|bancos?|muretes?|parapetos?|barricadas?|arbol(?:es)?|troncos?|rocas?|piedras?|carros?|carretas?|botes?|barcas?|timon|altar|escombros|tumbas?|lapidas?|postes?|pozo|setos?|escotillas?|camarote|mamparos?`;
const OBJETO = `((?:el|la|los|las|un|una|unos|unas|algun|alguna|mi|ese|esa|aquel|aquella) )?(?:[a-z]+ ){0,1}?(${TAPA})\\b`;
/** El texto llega sin tildes: se le devuelven para enseñarlo. */
const TILDES: Record<string, string> = { mastil: "mástil", cajon: "cajón", timon: "timón", arbol: "árbol", arboles: "árboles", mastiles: "mástiles" };
const TRAS = `(?:tras|(?:por )?detras de|detras del|al abrigo del?|al otro lado del?)`;
const NO = "(?<!\\bno )(?<!\\bno me )(?<!\\bsin )";
const VERBO = "(?:pong[oa]|poner(?:me|se)?|met(?:o|er|erme)|quedo|quedar(?:me)?|manten(?:go|er|erme)|sigo|seguir|voy|ir(?:me)?|corr(?:o|er)|muev[oa]|mover(?:me)?|salt(?:o|ar)|retroced(?:o|er)|retir(?:o|ar|arme)|lanz(?:o|arme)|tir(?:o|arme)|vuelvo|volver|coloc(?:o|ar|arme)|situ(?:o|ar|arme)|busc(?:o|ar))";
const REFUGIO = "(?:cubr(?:o|ir|irme|iendome)|resguard(?:o|ar|arme)|refugi(?:o|ar|arme)|parapet(?:o|ar|arme)|escond(?:o|er|erme)|ocult(?:o|ar|arme)|agach(?:o|ar|arme)|agazap(?:o|ar|arme)|proteg(?:er|erme)|protejo)";
const A_CUBIERTO = new RegExp(`${NO}\\b${VERBO}\\b[^.;\\n]{0,30}?\\b(?:a cubierto|(?:en|a|una|la)? ?cobertura)\\b|${NO}\\b(?:me parapeto|parapetarme)\\b`);
const DETRAS = new RegExp(`${NO}\\b(?:${VERBO}|${REFUGIO})\\b[^.;,\\n]{0,25}?\\b${TRAS} ${OBJETO}`);
/** «me pongo a cubierto detrás del mástil» → qué cobertura busca. `dicho` sin tildes ni mayúsculas. */
export function coberturaDicha(dicho: string): { tipo: TipoCobertura; tras?: string } | null {
  const d = DETRAS.exec(dicho), a = d ? null : A_CUBIERTO.exec(dicho);
  if (!d && !a) return null;
  // «a cubierto» y luego dice tras qué: «me pongo a cubierto tras la borda».
  const resto = a ? dicho.slice(a.index, a.index + a[0].length + 50) : "";
  const hallado = d ?? new RegExp(`\\b${TRAS} ${OBJETO}`).exec(resto), cosa = hallado?.[2];
  return { tipo: cosa && new RegExp(`^(?:${TAPA_MAS})$`).test(cosa) ? "tres_cuartos" : "media", ...(cosa ? { tras: (hallado![1] ?? "") + (TILDES[cosa] ?? cosa) } : {}) };
}
