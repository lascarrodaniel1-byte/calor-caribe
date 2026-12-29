// Marca del cazador (partidas nuevas): marcar, pasar la marca cuando el marcado cae, y su efecto con las runas. Las cifras y los textos, en marca_caza_base.ts.
import { localizar } from "./combate.js";
import { distanciaPlano } from "./espacio.js";
import type { Partida, Personaje } from "./estado.js";
import { ASALTOS_MARCA, AYUDA_MARCA, BONO_MARCA, eligeTactica, MARCA, TACTICA, TACTICAS, usosMarca, type Tactica } from "./marca_caza_base.js";
import { RECURSOS_DINAMICOS } from "./recursos.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const MINUTO = 60;

RECURSOS_DINAMICOS.push((p) => [
  ...(usosMarca(p) ? [{ nombre: MARCA, desde: 1, max: usosMarca, recarga: "corto" as const, adicional: true, efecto: () => AYUDA_MARCA }] : []),
  ...(eligeTactica(p) ? [{ nombre: TACTICA, desde: 1, max: () => 1, recarga: "largo" as const, efecto: () => `Elige una, para siempre: ${Object.values(TACTICAS).map((x) => `${x.nombre} (${x.texto})`).join("; ")}.` }] : []),
]);

/** Enemigos en pie: criaturas en escena y PNJ del combate que no van con el grupo. */
function rivales(partida: Partida): string[] {
  return [
    ...Object.values(partida.jefes).filter((j) => j.pv > 0).map((j) => j.nombre),
    ...Object.values(partida.combate?.pnj ?? {}).filter((n) => !n.aliado && !n.invocado && (n.pv ?? 1) > 0).map((n) => n.nombre),
  ];
}

/** Gancho de usar_recurso. */
export function rasgoDeCazador(partida: Partida, p: Personaje, recurso: string, objetivo?: string, opcion?: string): string | undefined {
  if (recurso === TACTICA) {
    const o = norm(opcion ?? "");
    const id = (Object.keys(TACTICAS) as Tactica[]).find((k) => o && (o.includes(k) || norm(TACTICAS[k].nombre).includes(o)));
    if (!id) throw new Error(`Di cuál elige (opcion): ${(Object.keys(TACTICAS) as Tactica[]).map((k) => `${k} (${TACTICAS[k].nombre}: ${TACTICAS[k].texto})`).join("; ")}.`);
    p.tactica = id;
    return `${p.nombre} adopta su ${TACTICA}: ${TACTICAS[id].nombre} (${TACTICAS[id].texto}). Es para siempre.`;
  }
  if (recurso !== MARCA) return undefined;
  if (!objetivo) throw new Error(`Di a quién marca: usar_recurso {recurso: «${MARCA}», objetivo}.`);
  const nombre = localizar(partida, objetivo).nombre;
  if (!rivales(partida).some((x) => norm(x) === norm(nombre))) throw new Error(`${nombre} no es un enemigo en pie: la marca es para una presa.`);
  if (p.marca_caza && norm(p.marca_caza.objetivo) === norm(nombre)) throw new Error(`${nombre} ya está marcado.`);
  p.marca_caza = { objetivo: nombre, ...inicio(partida) };
  return `🎯 ${p.nombre} marca a ${nombre}: +${BONO_MARCA} a la CA y a las salvaciones contra él durante 1 minuto. Si cae, la marca pasa al siguiente.`;
}
const inicio = (partida: Partida) => (partida.combate ? { ronda: partida.combate.ronda } : { reloj: partida.reloj?.segundos ?? 0 });

/** Tras cada acción: la marca caduca, o pasa al enemigo en pie más cercano si el marcado ha caído. */
export function revisarMarcas(partida: Partida): string[] {
  const out: string[] = [], c = partida.combate;
  for (const p of Object.values(partida.personajes)) {
    const m = p.marca_caza;
    if (!m) continue;
    if (p.condiciones.includes("muerto")) { delete p.marca_caza; continue; }
    if (c && m.ronda === undefined) { m.ronda = c.ronda; delete m.reloj; } // marcó antes de la pelea: el minuto corre desde que empieza
    const vencida = c ? c.ronda - m.ronda! >= ASALTOS_MARCA : m.ronda !== undefined || (partida.reloj?.segundos ?? 0) - (m.reloj ?? 0) > MINUTO;
    if (vencida) { delete p.marca_caza; out.push(`🎯 La marca de ${p.nombre} se apaga.`); continue; }
    const vivos = rivales(partida);
    if (m.objetivo && vivos.some((x) => norm(x) === norm(m.objetivo))) continue;
    if (!c) { delete p.marca_caza; continue; }
    const antes = m.objetivo;
    const metros = (x: string) => distanciaPlano(partida, p.nombre, x)?.metros ?? Infinity;
    const cerca = vivos.map((n) => ({ n, d: metros(n) })).sort((a, b) => (a.d === b.d ? 0 : a.d - b.d))[0];
    m.objetivo = cerca?.n ?? "";
    if (cerca) out.push(`🎯 ${antes ? `${antes} ya no está en pie: la` : "La"} marca de ${p.nombre} pasa a ${cerca.n}.`);
  }
  return out;
}
