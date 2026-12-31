// Cubrir a otro con el escudo (accion_combate proteger): quien lleva un escudo en la mano y está junto a un compañero estorba, con su reacción,
// un ataque contra él: ese golpe va con desventaja. Es la misma regla que ya usan los enemigos con «Protección». Vale hasta su próximo turno,
// una vez por asalto (la reacción), y no se gasta si el golpe ya iba con desventaja.
import type { Partida, Personaje } from "./estado.js";

export interface Protege { a: string; ronda: number }
export const ES_ESCUDO = /escudo|rodela|adarga|broquel/i;
/** Hasta aquí alcanza a cruzar el escudo (1,5 m y un margen por el redondeo del plano). */
export const AL_LADO = 2;
const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** ¿Lleva un escudo en la mano? Sin manos apuntadas (ficha antigua), basta con que lo lleve encima. */
export const escudoEnMano = (p: Pick<Personaje, "manos" | "inventario">): boolean =>
  p.manos ? !p.manos.dosManos && [p.manos.principal, p.manos.secundaria].some((x) => ES_ESCUDO.test(x ?? "")) : p.inventario.some((x) => ES_ESCUDO.test(x));

/** Metros entre dos puntos del plano, o null si falta alguno. */
export function metrosEntre(p: Partida, a: string, b: string): number | null {
  const pts = Object.entries(p.plano?.puntos ?? {}), de = (n: string) => pts.find(([k]) => igual(k, n))?.[1];
  const x = de(a), y = de(b);
  return x && y ? Math.round(Math.hypot(x.x - y.x, x.y - y.y) * 10) / 10 : null;
}
/** Quienes cubren ahora a `quien` y conservan la reacción. */
export function protectoresDe(p: Partida, quien: string): string[] {
  const c = p.combate;
  return Object.entries(c?.turnos ?? {}).filter(([k, t]) => t.protege && igual(t.protege.a, quien) && !igual(k, quien) && !t.reaccion && c!.ronda - t.protege.ronda <= 1).map(([k]) => k);
}

// ---------------------------------------------------------------- lo que escribe el jugador

const NO = "(?<!\\bno )(?<!\\bsin )";
const V = "(?:cubr(?:o|ir|iendo)|proteg(?:er|iendo)|protejo|defiendo|defender|resguard(?:o|ar))";
const seguro = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** ¿Dice que cubre a otro? `dicho` sin tildes ni mayúsculas; `otros`: cada compañero con las formas de llamarlo. Devuelve su nombre. */
export function proteccionDicha(dicho: string, otros: { nombre: string; formas: string[] }[]): string | null {
  for (const o of [...otros, ...(otros.length === 1 ? [{ nombre: otros[0]!.nombre, formas: ["companer[oa]", "amig[oa]", "aliad[oa]"] }] : [])]) {
    const comun = o.formas[0] === "companer[oa]";
    const n = `(?:${(comun ? o.formas : o.formas.map(seguro)).join("|")})\\b`, quien = `(?:mi |el |la )?${n}`;
    const directo = new RegExp(`${NO}\\b${V}(?:l[eoa])?(?: (?:la espalda|el flanco|el costado|el cuerpo|con (?:el|mi) (?:escudo|cuerpo)|siempre|tambien))* (?:a|al|de|del) ${quien}`);
    const delante = new RegExp(`${NO}\\b(?:(?:me )?(?:interpongo|interponer(?:me)?)\\b[^.;\\n]{0,40}\\b${n}|(?:escudo|cubr\\w+)\\b[^.;\\n]{0,40}\\bdelante de ${quien}|delante de ${quien}[^.;\\n]{0,30}\\bescudo)`);
    const siAtacan = new RegExp(`\\bsi [^.;\\n]{0,40}\\b${n}[^.;\\n]{0,40}(?:\\b(?:l[oae]) (?:cubro|protejo|defiendo|resguardo)\\b|\\b(?:cubrir|proteger|defender|resguardar)l[oae]\\b)`);
    if (directo.test(dicho) || delante.test(dicho) || siAtacan.test(dicho)) return o.nombre;
  }
  return null;
}
