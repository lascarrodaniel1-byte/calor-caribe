// La Mano Vacía: el gran golpe (docs/MANO.md). Un ataque mayor con cuenta atrás que el grupo puede descubrir y evitar.
// Solo con `reglas_mano` >= 3 (partidas nuevas). Lo lanza el DM cuando la historia lo pide o, si no, llega tras varios golpes pequeños.
// Los avisos devueltos los ven los jugadores; el resto es del DM. Es otra cosa que el Centenario: no lo adelanta ni lo sustituye.
import type { Partida } from "./estado.js";
import { tirar } from "./dados.js";
import { tierraDeRegion, type Tierra } from "./mapa.js";
import { nvl } from "./niveles.js";
import { anotarSuceso } from "./repaso.js";
import {
  R_CALIFATO, R_SKANDIA, diaMundo, lugarActual, nivelGrupo, reglasManoGrande, sumaFuerza, textoEfecto, tierraAqui,
  type EstadoMundo, type GranGolpe, type TipoGolpe,
} from "./mano_mundo_base.js";

const azar = (n: number) => (n < 2 ? 0 : tirar(`1d${n}`).total - 1); // un dado de una cara no existe

/** Golpes pequeños que tienen que cerrarse para que el siguiente sea grande. */
export const GOLPES_PARA_GRANDE = 3;
export const DIAS_ENTRE_GRANDES = 45;
const DIAS_AVISO: [number, number] = [12, 18];
/** Con menos de estos indicios, evitarlo cuesta algo. */
const INDICIOS_LIMPIO = 2;

interface Blanco { id: string; tierra: Tierra; region: string; lugar: string; blanco: string; plan: string; senales: [string, string]; debil: string; efectos: TipoGolpe[]; siPasa: string }
export const BLANCOS: readonly Blanco[] = [
  { id: "catedral", tierra: "Velmora", region: "Aldenmar", lugar: "Aldenmar", blanco: "la catedral de Aldenmar, llena en la misa de los difuntos", plan: "hundirla con el alto clero dentro para que nadie vuelva a mandar en nombre de un dios",
    senales: ["faltan los planos de la cripta y un cantero no aparece", "gente sencilla recibe notas sin firma: «ese día no vayas a misa»"], debil: "quien abrirá la cripta tiene a un hermano en el coro y no lo sabe", efectos: ["sacerdotes", "asesinatos"], siPasa: "la catedral cae; la Llama Gris responde con hogueras en cada barrio" },
  { id: "sal", tierra: "Velmora", region: "Aldenmar", lugar: "Puerto de Aldenmar", blanco: "los almacenes de sal del puerto, la reserva del invierno", plan: "dejar a la ciudad sin sal de rito y obligarla a enterrar sin dioses",
    senales: ["alguien compra a los vigilantes nocturnos, uno a uno", "un barco paga por atracar vacío junto a los almacenes"], debil: "los estibadores no saben para qué trabajan; si lo supieran, se plantarían", efectos: ["recurso", "sacerdotes"], siPasa: "la reserva se pierde; esa misma semana se levantan los primeros muertos del barrio bajo" },
  { id: "registros", tierra: "Velmora", region: "Aldenmar", lugar: "Aldenmar", blanco: "la Casa de Registros, el día en que se leen las sentencias", plan: "matar a los jueces ante todos y soltar a los condenados",
    senales: ["un carcelero gasta lo que no gana", "desaparecen hábitos de la lavandería de la Inquisición"], debil: "entre los condenados hay uno que no quiere salir así y hablaría", efectos: ["asesinatos"], siPasa: "mueren jueces y también gente que miraba; Aldenmar queda con toque de queda" },
  { id: "oasis", tierra: "Califato", region: R_CALIFATO, lugar: "El oasis del Califato", blanco: "las fuentes del oasis del que bebe la capital", plan: "dejarlas inservibles durante la gran procesión y que la ciudad vea que nadie la protege",
    senales: ["los poceros viejos han sido sustituidos en una luna", "aparecen cabras muertas junto a una acequia que nadie usa"], debil: "la que manda aquí tiene a sus nietos en la capital", efectos: ["recurso", "pueblo"], siPasa: "la capital raciona el agua, la gente huye al puerto y el Califa cierra las rutas" },
  { id: "flota", tierra: "Califato", region: R_CALIFATO, lugar: "Puerto de las Salinas", blanco: "la flota de la sal, amarrada antes de zarpar hacia Velmora", plan: "quemarla entera en una noche y dejar sin rito a medio mundo",
    senales: ["tripulaciones enteras cambian de barco sin explicación", "un capitán vende su nave a mitad de precio y se marcha"], debil: "necesitan que la aduana mire a otro lado: quien cobró por ello está muerto de miedo", efectos: ["caravana", "recurso"], siPasa: "arde la flota; la sal se paga a precio de oro en las tres tierras" },
  { id: "asamblea", tierra: "Skandia", region: R_SKANDIA, lugar: "Puerto de Skandia", blanco: "la asamblea de los jarls, todos bajo el mismo techo", plan: "acabar con quienes mandan jurando por Æsir y dejar las islas sin juramentos",
    senales: ["el carpintero que reparó la sala no ha vuelto a casa", "dos jarls enemigos reciben la misma invitación, escrita por la misma mano"], debil: "uno de los suyos es escudero de un jarl y ha empezado a dudar", efectos: ["asesinatos", "recurso"], siPasa: "mueren varios jarls; los herederos se culpan entre ellos y empiezan las venganzas" },
];

const TITULO = "## GRAN GOLPE de la palma de ceniza (cuenta atrás)";
export const grandeActivo = (p: Partida, m: EstadoMundo): GranGolpe | undefined => (reglasManoGrande(p) ? m.grande : undefined);
const estarEn = (p: Partida, region: string): boolean => lugarActual(p)?.region === region;
const faltan = (p: Partida, g: GranGolpe): string => { const n = g.dia - diaMundo(p); return n > 1 ? `faltan ${n} días` : n === 1 ? "es MAÑANA" : "es HOY"; };

/** ¿Se puede organizar uno ahora? */
export const puedeGrande = (p: Partida, m: EstadoMundo): boolean =>
  reglasManoGrande(p) && !m.grande && nivelGrupo(p) >= nvl(3) && (m.ultimoGrande === undefined || diaMundo(p) >= m.ultimoGrande + DIAS_ENTRE_GRANDES);
/** ¿Toca que el siguiente golpe sea el grande? */
export const tocaGrande = (p: Partida, m: EstadoMundo): boolean =>
  (m.cerrados ?? 0) >= GOLPES_PARA_GRANDE && puedeGrande(p, m);

function poner(p: Partida, m: EstadoMundo, b: Omit<Blanco, "id"> & { id?: string }): GranGolpe {
  const { id, ...resto } = b;
  delete m.previsto; delete m.secuela; delete m.golpe;
  m.cerrados = 0;
  if (id) m.grandesVistos = [...(m.grandesVistos ?? []), id];
  return (m.grande = { ...resto, dia: diaMundo(p) + DIAS_AVISO[0] + azar(DIAS_AVISO[1] - DIAS_AVISO[0] + 1), indicios: 0 });
}
function sortear(p: Partida, m: EstadoMundo, tierra: Tierra, pedido = ""): Blanco {
  const l = BLANCOS.filter((b) => b.tierra === tierra);
  const pedidos = l.filter((b) => pedido && (b.id === pedido || b.lugar.toLowerCase().includes(pedido)));
  const base = pedidos.length ? pedidos : l;
  const nuevos = base.filter((b) => !m.grandesVistos?.includes(b.id));
  const lista = nuevos.length ? nuevos : base;
  return lista[azar(lista.length)]!;
}
/** Llega solo, tras varios golpes pequeños. */
export function lanzarGrande(p: Partida, m: EstadoMundo): void { poner(p, m, sortear(p, m, tierraAqui(p) ?? "Velmora")); }

const tierraPedida = (t: string): Tierra | undefined => (/califato|zhal|oasis|salinas/i.test(t) ? "Califato" : /skandia|jarl|islas/i.test(t) ? "Skandia" : /velmora|aldenmar|marca|ci[eé]nagas|velo rojo|karak|vahl/i.test(t) ? "Velmora" : undefined);
/** El DM lo organiza: `objetivo` = dónde (o el id de un blanco); `como` = plan propio, si no quiere uno del catálogo. */
export function organizarGrande(p: Partida, m: EstadoMundo, objetivo: string | undefined, como: string | undefined): string {
  if (m.grande) throw new Error(`Ya hay un gran golpe en marcha (${m.grande.lugar}, día ${m.grande.dia}): uno a la vez.`);
  if (nivelGrupo(p) < nvl(3)) throw new Error("El grupo aún es débil para esto (desde nivel 5): usa los golpes normales.");
  if (m.ultimoGrande !== undefined && diaMundo(p) < m.ultimoGrande + DIAS_ENTRE_GRANDES) throw new Error(`El último fue hace poco: la palma no puede con otro hasta el día ${m.ultimoGrande + DIAS_ENTRE_GRANDES}.`);
  const o = (objetivo ?? "").trim(), k = o.toLowerCase();
  const aqui = lugarActual(p), plan = (como ?? "").trim();
  const previo = m.golpe;
  const tierra = BLANCOS.find((b) => b.id === k)?.tierra ?? tierraPedida(o) ?? tierraAqui(p) ?? "Velmora";
  let b: Omit<Blanco, "id"> & { id?: string };
  if (plan.length >= 12) {
    const conocido = Object.values(p.mapa.lugares).find((l) => l.nombre.toLowerCase() === k);
    const region = conocido?.region ?? (tierra === "Califato" ? R_CALIFATO : tierra === "Skandia" ? R_SKANDIA : aqui && tierraDeRegion(aqui.region) === "Velmora" && !/aldenmar/i.test(o) ? aqui.region : "Aldenmar");
    b = { tierra, region, lugar: o || aqui?.nombre || "Aldenmar", blanco: plan, plan: "que todos vean que ningún dios ni quien manda en su nombre puede protegerlos", senales: ["alguien compra silencio y material sin decir para qué", "gente avisada por notas sin firma se va de la ciudad"], debil: "uno de los suyos tiene a alguien querido entre quienes van a morir", efectos: ["asesinatos", "recurso"], siPasa: "ocurre lo que preparaban y la zona queda tomada por el miedo" };
  } else b = sortear(p, m, tierra, k);
  const g = poner(p, m, b);
  return `Gran golpe en marcha: ${g.blanco} (${g.lugar}), el día ${g.dia}.${previo ? ` Lo de ${previo.lugar} era parte de los preparativos.` : ""}\n${ficha(p, g)}`;
}

const piezas = (g: GranGolpe): [string, string, string] => [`el blanco: ${g.blanco} (${g.lugar})`, `la fecha: el día ${g.dia}`, `por dónde se rompe: ${g.debil}`];
/** El grupo averigua una pieza. */
export function indicioGrande(p: Partida, m: EstadoMundo, como: string | undefined): { texto: string; aviso: string } {
  const g = m.grande;
  if (!g) throw new Error("No hay ningún gran golpe en marcha.");
  if (!como || como.trim().length < 12) throw new Error("Di qué han hecho para averiguarlo (mano: {como: …}).");
  if (g.indicios >= 3) throw new Error("Ya lo saben todo: blanco, fecha y punto débil. Toca evitarlo.");
  const t = piezas(g)[g.indicios]!;
  g.indicios++;
  return { texto: `Indicio ${g.indicios}/3: ${t}.${g.indicios === 1 ? " Fija ya la misión con trama {objetivo}." : ""}`, aviso: `🖐️ Indicio ${g.indicios}/3 del gran golpe — ${t}.` };
}

function cerrarGrande(p: Partida, m: EstadoMundo): GranGolpe {
  const g = m.grande!;
  delete m.grande;
  m.ultimoGrande = diaMundo(p);
  m.proximo = diaMundo(p) + 14 + azar(8);
  return g;
}
/** Evitado: quita fuerza a la Mano, paga la autoridad y hay represalia. */
export function evitarGrande(p: Partida, m: EstadoMundo, forma: string): { texto: string; aviso: string } {
  const g = m.grande!;
  if (!g.indicios && diaMundo(p) < g.dia) throw new Error("Aún no saben qué se prepara: antes hace falta algún indicio (opcion «indicio») o estar allí el día.");
  cerrarGrande(p, m);
  sumaFuerza(m, -2);
  m.represalia = diaMundo(p) + 30;
  anotarSuceso(p, `El grupo evitó el gran golpe de la palma de ceniza en ${g.lugar}`);
  const pago = 100 * nivelGrupo(p);
  const paga = g.tierra === "Califato" ? "el Califa" : g.tierra === "Skandia" ? "los jarls" : "el Consejo de Ceniza";
  return {
    texto: `Evitado (${forma}). ${g.indicios >= INDICIOS_LIMPIO ? "Lo sabían a tiempo: puede salir limpio." : "Llegaron casi a ciegas: algo se pierde igualmente (un inocente, parte del lugar o quien lo dirigía escapa). Cuéntalo."} ${paga[0]!.toUpperCase()}${paga.slice(1)} paga ${pago} po (modificar_personaje {oro_cambio}, a repartir) y debe un favor, si se entera de quién fue. La palma irá a por ellos.`,
    aviso: `🖐️ ${g.lugar}: el gran golpe de la palma de ceniza queda evitado.`,
  };
}
/** El paso del día. El día señalado se juega; si pasa sin que nadie lo evite, ocurre. */
export function avanzarGrande(p: Partida, m: EstadoMundo): string[] {
  const g = m.grande!;
  if (diaMundo(p) <= g.dia) return [];
  cerrarGrande(p, m);
  sumaFuerza(m, 2);
  m.secuelaGrande = { efectos: g.efectos, tierra: g.tierra, region: g.region, lugar: g.lugar, hasta: diaMundo(p) + 40, texto: g.siPasa };
  anotarSuceso(p, `Gran golpe de la palma de ceniza en ${g.lugar}: ${g.siPasa}`);
  return [`🔥 ${g.lugar}: nadie lo evitó. ${g.siPasa[0]!.toUpperCase()}${g.siPasa.slice(1)}.`];
}

const saben = (g: GranGolpe): string => (g.indicios ? `Los jugadores saben ${piezas(g).slice(0, g.indicios).join("; ")}` : "Los jugadores NO saben nada aún: no lo digas, que lo descubran");
function ficha(p: Partida, g: GranGolpe): string {
  const senal = g.senales[g.dia - diaMundo(p) > 7 ? 0 : 1];
  return `${g.lugar} (${g.region}), día ${g.dia}, ${faltan(p, g)}. Blanco: ${g.blanco}. Quieren ${g.plan}. ${saben(g)}.
Que se note ahora: ${senal}. Punto débil: ${g.debil}. Si nadie lo evita: ${g.siPasa}.
La misión es evitarlo, por escenas (investigar, avisar a quien no quiere creerles, infiltrarse, el día señalado). Cada cosa que averigüen: usar_recurso {recurso: "Mano Vacía", opcion: "indicio", mano: {como}}. Al conseguirlo: opcion "frenar", objetivo "fuerza|negociar|infiltrar|rescatar", mano {como}.`;
}
export const textoGrande = (p: Partida, g: GranGolpe): string => `GRAN GOLPE. ${ficha(p, g)}`;

/** Lo que ve el DM en el estado: entero en su tierra; una línea lejos o si hay otro bloque largo. */
export function lineasGrande(p: Partida, m: EstadoMundo, corto: boolean): string {
  const g = grandeActivo(p, m);
  if (!g) {
    const s = m.secuelaGrande;
    return s && diaMundo(p) < s.hasta && tierraAqui(p) === s.tierra ? `## Tras el gran golpe en ${s.lugar}\nTodos hablan de ello: ${s.texto}. ${estarEn(p, s.region) ? `Aquí, ${s.efectos.map(textoEfecto).join("; ")}.` : ""}`.trim() : "";
  }
  if (p.combate) return "";
  if (corto || (tierraAqui(p) !== g.tierra && !g.indicios)) return `${TITULO}\n${g.lugar}, día ${g.dia} (${faltan(p, g)}): ${g.blanco}. ${saben(g)}. Detalle: usar_recurso «Mano Vacía» opcion golpe.`;
  const hoy = diaMundo(p) >= g.dia ? `\n${estarEn(p, g.region) ? "ES HOY y el grupo está aquí: que ocurra en escena, con tiempo para actuar." : "ES HOY y el grupo está lejos: si acaba el día sin frenarlo, ocurre."}` : "";
  return `${TITULO}\n${ficha(p, g)}${hoy}`;
}
