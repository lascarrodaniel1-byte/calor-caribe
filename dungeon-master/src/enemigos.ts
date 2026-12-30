// Enemigos y aliados con raza y clase: el motor arma la ficha, aplica lo pasivo en `atacar` y resuelve lo activo con `usar_recurso` (docs/ENEMIGOS.md).
import { bonoCobertura, coberturaFrente } from "./cobertura.js";
import { silenciado } from "./hechizos_base.js";
import type { Partida, Personaje } from "./estado.js";
import { marcadoConRunas, type PnjCombate } from "./combate.js";
import { BONO_MARCA, marcaA } from "./marca_caza_base.js";
import { describir, tirar } from "./dados.js";
import { salvacion, mod, signo } from "./reglas.js";
import { agregarCondicion, efectos } from "./condiciones.js";
import { buscarHechizo } from "./magia.js";
import { ASALTOS_FURIA } from "./furia.js";
import { nivelDolor } from "./flagelante_base.js";
import { furtivoDados } from "./degollador_base.js";
import { dadosGranada } from "./artificiero_base.js";
import { nvl } from "./niveles.js";
import { objetivosDisonancia } from "./bardo_base.js";
import { nivelMedioGrupo, statsConDureza } from "./dureza_base.js";
import { selloDe, absorberTemporales } from "./segador_base.js";
import { aplicarDanoAPersonaje } from "./rasgos.js";
import { muerteInstantanea, danoEnSuelo } from "./muerte.js";
import { caEfectiva } from "./manos.js";
import { AJUSTE_RANGO, HABILIDADES, MAX_CON_CLASE, MAX_RIVALES, OFICIOS, RASGO_RAZA, matonBase, reglasEnemigos, type Rango } from "./enemigos_base.js";

export interface FichaEnemigo {
  clase?: string;
  raza: string;
  rango: Rango;
  nivel: number;
  atr: Record<"fue" | "des" | "con" | "int" | "sab" | "car", number>;
  arma: string;
  tipo_dano: "cortante" | "perforante" | "contundente";
  dano: string;
  distancia?: boolean;
  habilidades: string[];
  /** Usos que quedan de cada habilidad activa. */
  usos: Record<string, number>;
  /** Lo que se ve a simple vista (para narrarlo). */
  senal: string;
  /** Último asalto con furia. */
  furia?: number;
  /** A quién ya levantó o curó de la caída (uno por cabeza). */
  levantados?: string[];
  /** Pasivas que ya se han dejado ver en este combate. */
  visto?: string[];
  /** Condiciones que puso y cuándo se acaban. */
  puestas?: { a: string; condicion: string; hasta: number }[];
}

/** Lo que el DM pasa en `iniciativa.pnj` (con `reglas_enemigos`, ataque y CA pueden faltar si hay clase o rango). */
export type PnjPedido = Omit<PnjCombate, "bono_ataque" | "ca" | "ficha"> & { bono_ataque?: number; ca?: number; clase?: string; raza?: string; rango?: Rango; nivel?: number };

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const entre = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const buscarClave = <T>(tabla: Record<string, T>, x: string): string | undefined =>
  Object.keys(tabla).find((k) => norm(k) === norm(x)) ?? Object.keys(tabla).find((k) => norm(k).startsWith(norm(x)) || norm(k).split(" ")[0] === norm(x).split(" ")[0]);

/** Convierte lo que pide el DM en PNJ con ficha. Sin clase, rango ni raza, el PNJ queda como siempre (y necesita ataque y CA). */
export function armarPnj(partida: Partida, pedidos: PnjPedido[], sumar: boolean): { pnj: PnjCombate[]; notas: string[] } {
  const on = reglasEnemigos(partida);
  const notas: string[] = [];
  const previos = sumar ? Object.values(partida.combate?.pnj ?? {}).filter((n) => !n.aliado && n.ficha?.clase) : [];
  let conClase = previos.length, rivales = previos.filter((n) => n.ficha!.rango === "rival").length;
  const grupo = nivelMedioGrupo(partida);
  // El DM suele poner clase a la «tropa» de un grupo organizado: con 3 o más enemigos, hasta que haya dos con oficio, esa clase cuenta.
  const enemigos = pedidos.filter((x) => !x.aliado);
  let faltan = on && !sumar && enemigos.length >= 3 ? 2 - enemigos.filter((x) => x.clase && x.rango !== "tropa").length : 0;
  const pnj = pedidos.map((pedido): PnjCombate => {
    const { clase, raza, rango: rango0, nivel: nivel0, ...n } = pedido;
    if (!on || !(clase || rango0 || raza)) {
      if (n.bono_ataque === undefined || n.ca === undefined) throw new Error(`${n.nombre}: faltan bono_ataque y ca.`);
      return n as PnjCombate;
    }
    const raz = raza ? buscarClave(RASGO_RAZA, raza) : n.temple && RASGO_RAZA[n.temple] ? n.temple : "Humano del Faro";
    if (!raz) throw new Error(`Raza «${raza}» desconocida. Razas: ${Object.keys(RASGO_RAZA).join(", ")}.`);
    let cl = clase ? buscarClave(OFICIOS, clase) : undefined;
    if (clase && !cl) throw new Error(`Clase «${clase}» desconocida. Clases: ${Object.keys(OFICIOS).join(", ")}.`);
    let rango: Rango = rango0 ?? (cl ? "profesional" : "tropa");
    if (rango !== "tropa" && !cl) throw new Error(`${n.nombre}: un ${rango} necesita clase.`);
    if (rango === "tropa" && cl && !n.aliado && faltan > 0) { rango = "profesional"; faltan--; notas.push(`${n.nombre}: con clase va de profesional (grupo organizado).`); }
    if (rango === "tropa") cl = undefined;
    if (cl && !n.aliado) {
      if (rango === "rival" && rivales >= MAX_RIVALES) { rango = "profesional"; notas.push(`${n.nombre}: solo un rival por combate; queda de profesional.`); }
      if (conClase >= MAX_CON_CLASE + (rango === "rival" || rivales ? 1 : 0)) { rango = "tropa"; cl = undefined; notas.push(`${n.nombre}: ya hay bastantes con oficio; queda de tropa.`); }
      else { conClase++; if (rango === "rival") rivales++; }
    }
    const o = cl ? OFICIOS[cl] : undefined;
    const nivel = entre(nivel0 ?? grupo + (rango === "rival" ? 1 : rango === "tropa" ? -1 : 0), Math.max(1, grupo - 3), Math.min(20, grupo + 3));
    const aj = AJUSTE_RANGO[rango], mat = matonBase(nivel);
    const linea = statsConDureza({ reglas_dureza: partida.reglas_dureza, personajes: { x: { nivel } } }, mat.texto, mat.peligro);
    const cifra = (re: RegExp) => Number(re.exec(linea)![1]);
    const dano = /daño (\d+d\d+(?:\+\d+)?)/.exec(linea)?.[1] ?? ["1d6+1", "1d8+2", "2d6+3", "2d8+4"][mat.peligro - 1];
    const pvBase = Math.round(cifra(/(\d+) PV/) * (o?.pv ?? 1) * aj.pv), atq = cifra(/ataque \+(\d+)/) + aj.atq + (o?.atq ?? 0), ca = cifra(/CA (\d+)/) + aj.ca + (o?.ca ?? 0);
    const alto = (rango === "rival" ? 17 : rango === "profesional" ? 15 : 12) + Math.floor(nivel / 8);
    const atr = { fue: 11, des: 12, con: rango === "tropa" ? 11 : 14, int: 10, sab: 10, car: 10 };
    atr[o?.principal ?? "fue"] = alto;
    const habilidades = o && rango !== "tropa" ? [...o.pro, ...(rango === "rival" ? o.rival : [])] : [];
    const usos: Record<string, number> = {};
    for (const h of habilidades) { const u = HABILIDADES[h].usos; if (u) usos[h] = u[rango === "rival" ? 1 : 0]; }
    const rz = RASGO_RAZA[raz];
    const ficha: FichaEnemigo = {
      ...(cl ? { clase: cl } : {}), raza: raz, rango, nivel, atr,
      arma: o?.arma ?? "garrote", tipo_dano: o?.tipo ?? "contundente", dano, ...(o?.distancia ? { distancia: true } : {}),
      habilidades, usos,
      senal: [o?.senal ?? "ropa de faena y un arma corriente", rz.senal].filter(Boolean).join("; "),
    };
    return {
      ...n,
      bono_ataque: entre(n.bono_ataque ?? atq, 0, atq + 4),
      ca: entre(n.ca ?? ca, 8, ca + 4),
      pv: entre(n.pv ?? pvBase, 1, Math.round(pvBase * 2)),
      ataques_por_asalto: entre(n.ataques_por_asalto ?? (nivel >= nvl(2) ? aj.ataques : 1), 1, rango === "tropa" ? 1 : 2),
      des: n.des ?? atr.des, sab: n.sab ?? atr.sab,
      temple: raz,
      ...(rango === "rival" && !n.veterania ? { veterania: "veterano" as const } : {}),
      ...(rz.resiste ? { resiste: [...(n.resiste ?? []), rz.resiste] } : {}),
      ficha,
    };
  });
  const suyos = [...previos, ...pnj.filter((n) => !n.aliado)];
  if (on && !sumar && suyos.length >= 3 && suyos.some((n) => n.ficha) && suyos.filter((n) => n.ficha?.clase).length < 2) notas.push("Si es gente organizada (Compañía, Inquisición, clan, corte), lleva 2-3 con clase.");
  return { pnj, notas };
}

/** Lo que ve el DM al empezar (nunca los jugadores): una línea por enemigo con oficio. */
export function presentacion(pnj: PnjCombate[], notas: string[]): string {
  const l = pnj.filter((n) => n.ficha).map((n) => `- ${n.nombre}: ${n.ficha!.senal} (${n.ficha!.clase ?? "tropa"}, ${n.ficha!.raza}; ${n.ficha!.arma} ${n.ficha!.dano})${Object.keys(n.ficha!.usos).filter((h) => h !== "furia").map((h) => ` · ${h === "castigo" ? "atacar {castigo: true}" : `usar_recurso «${HABILIDADES[h].nombre}»`}`).join("")}`);
  return l.length ? `\nSOLO PARA TI (narra lo que se ve, sin decir clase, nivel ni habilidades):\n${l.join("\n")}${notas.length ? `\n${notas.join("\n")}` : ""}\nLo pasivo se aplica solo; lo activo: usar_recurso {quien, recurso, objetivo}. Cuando atacan ELLOS puedes omitir arma y dano (los PJ, siempre con dano).` : "";
}

/** La gente no remata a quien acaba de caer: sus compañeros tienen lo que queda del asalto para socorrerlo. Desde el asalto siguiente, el DM decide. */
export function exigirRemate(partida: Partida, quien: string, p: Personaje): void {
  if (!partida.combate || p.pv > 0 || partida.combate.en_suelo?.includes(p.nombre)) return;
  throw new Error(`${p.nombre} acaba de caer: ${quien} no lo remata en este mismo asalto; que ataque a quien siga en pie, exija la rendición o se mueva. Desde el próximo asalto podría, pero solo con un motivo (odio, orden de matar) y anunciándolo antes en la narración.`);
}

const SE_VE: Record<string, string> = {
  furia: "aúlla, el pelo se le vuelve ceniza y los golpes parecen no pesarle",
  formacion: "cierra el hombro con su compañero y pelean como uno solo",
  proteger: "se cruza y para con su cuerpo lo que iba a por los suyos",
  dolor: "sangra y cada herida parece darle más fuerza",
  furtivo: "asoma por el lado ciego y busca las junturas",
  rastro: "no aparta los ojos de quien ha hecho magia y va derecho a por él",
  siega: "busca con el filo las heridas ya abiertas",
};
/** La primera vez en el combate que actúa una pasiva: una frase de lo que se VE (sin clase ni regla) para que el DM la narre. */
export function seVe(n: PnjCombate, h: string): string {
  const f = n.ficha;
  if (!f || f.visto?.includes(h)) return "";
  (f.visto ??= []).push(h);
  return `👁 Nárralo: ${n.nombre} ${SE_VE[h]}.`;
}

const enPie = (n: PnjCombate) => (n.pv === undefined || n.pv > 0) && !efectos(n.condiciones ?? []).incapacitado;
const bando = (partida: Partida, n: PnjCombate) => Object.values(partida.combate?.pnj ?? {}).filter((x) => !x.invocado && !!x.aliado === !!n.aliado);
const companeros = (partida: Partida, n: PnjCombate) => bando(partida, n).filter((x) => x.nombre !== n.nombre && enPie(x));
/** ¿Puede usarla? Ni sellada por un Segador ni fuera de su ficha. */
export const tieneHab = (n: PnjCombate | undefined, h: string): boolean => !!n?.ficha?.habilidades.includes(h) && !selloDe(n.sellos, HABILIDADES[h].nombre);
const enFuria = (partida: Partida, n: PnjCombate) => (n.ficha?.furia ?? 0) >= (partida.combate?.ronda ?? Infinity);
const deDia = (partida: Partida) => { const h = Math.floor(((partida.reloj?.segundos ?? 0) % 86400) / 3600); return h >= 7 && h < 19; };

/** Lo pasivo que cambia la tirada de un ataque. `protege` indica quién gastó la reacción. */
export function ajustesDeAtaque(partida: Partida, at: PnjCombate | undefined, ob: PnjCombate | undefined, obNombre: string, distancia: boolean): { bono: number; ca: number; ventaja: boolean; desventaja: boolean; motivos: string[]; vistos: string[]; reaccionDe?: string } {
  const r = { bono: 0, ca: 0, ventaja: false, desventaja: false, motivos: [] as string[], vistos: [] as string[], reaccionDe: undefined as string | undefined };
  if (at?.ficha) {
    if (tieneHab(at, "formacion") && companeros(partida, at).length) { r.bono += 1; r.motivos.push("formación +1"); r.vistos.push(seVe(at, "formacion")); }
    if (bando(partida, at).some((x) => x.nombre !== at.nombre && enPie(x) && tieneHab(x, "himno"))) { r.bono += 1; r.motivos.push("himno +1"); }
    if (!distancia && tieneHab(at, "temerario") && enFuria(partida, at)) { r.ventaja = true; r.motivos.push("ventaja: ataque temerario"); }
    if (at.ficha.raza === "Nacido Pálido" && deDia(partida)) { r.bono -= 1; r.motivos.push("luz del día −1"); }
    if (tieneHab(at, "rastro") && partida.combate?.lanzaron?.some((x) => norm(x) === norm(obNombre))) { r.ventaja = true; r.motivos.push("ventaja: rastro de su magia"); r.vistos.push(seVe(at, "rastro")); }
  }
  if (ob?.ficha) {
    if (tieneHab(ob, "temerario") && enFuria(partida, ob)) { r.ventaja = true; r.motivos.push("ventaja: atacó con temeridad"); }
    if (tieneHab(ob, "formacion") && companeros(partida, ob).length) { r.ca += 1; r.motivos.push("formación: +1 CA"); r.vistos.push(seVe(ob, "formacion")); }
  }
  if (ob) {
    const guardian = companeros(partida, ob).find((x) => tieneHab(x, "proteger") && !partida.combate?.turnos?.[x.nombre]?.reaccion);
    if (guardian) { r.desventaja = true; r.reaccionDe = guardian.nombre; r.motivos.push(`desventaja: ${guardian.nombre} lo cubre`); r.vistos.push(seVe(guardian, "proteger")); }
  }
  return r;
}
export const criticoEnemigo = (n: PnjCombate, objetivoBajoMitad: boolean): number => (tieneHab(n, "critico") || (objetivoBajoMitad && tieneHab(n, "siega")) ? 19 : 20);

/** El berserker entra en furia solo al atacar (su acción adicional), sin que el DM tenga que acordarse. Devuelve la línea o "". */
export function furiaAlAtacar(partida: Partida, n: PnjCombate): string {
  const c = partida.combate, f = n.ficha;
  if (!c || !f || !tieneHab(n, "furia") || !f.usos.furia || enFuria(partida, n) || !enPie(n)) return "";
  if (c.turnos?.[n.nombre]?.adicional || (c.ronda === 1 && !n.aliado && c.gasto && c.gasto !== n.nombre)) return "";
  const visto = usarHabilidadPnj(partida, n, { recurso: "Furia" }).texto.split("\n").filter((l) => l.startsWith("👁"));
  return [`🔥 ${n.nombre} entra en furia.`, ...visto].join("\n");
}

/** Dados y daño fijo que suma al golpe. `unaVez` marca que ya gastó el extra del asalto. */
export function extrasDeDano(partida: Partida, n: PnjCombate, ctx: { distancia: boolean; modo: string; objetivoHerido: boolean; objetivoBajoMitad: boolean; objetivoSolo: boolean; yaUsado: boolean }): { dano: string; lineas: string[]; unaVez: boolean } {
  let dano = "", unaVez = false;
  const lineas: string[] = [];
  if (!ctx.distancia && enFuria(partida, n)) { dano += "+2"; lineas.push("🔥 Furia: +2."); }
  if (tieneHab(n, "dolor") && n.pv !== undefined && n.pv_max) { const d = nivelDolor({ pv: n.pv, pv_max: n.pv_max } as Personaje); if (d) { dano += `+${d}`; lineas.push(`🩸 Su dolor lo empuja: +${d}.`, seVe(n, "dolor")); } }
  const extra = (h: string, dados: string, texto: string) => { if (!ctx.yaUsado && !unaVez && tieneHab(n, h)) { dano += `+${dados}`; lineas.push(`🎯 ${texto}: +${dados}.`, h === "furtivo" ? seVe(n, "furtivo") : ""); unaVez = true; } };
  if (ctx.modo === "ventaja" || (ctx.objetivoSolo && ctx.modo !== "desventaja")) extra("furtivo", `${furtivoDados(n.ficha!.nivel)}d6`, "Ataque furtivo");
  if (ctx.objetivoHerido) extra("presa", "1d8", "Presa marcada");
  if (ctx.objetivoBajoMitad) extra("remate", "1d8", "Remate");
  extra("bisturi", `${1 + Math.min(2, Math.floor(n.ficha!.nivel / 6))}d6`, "Anatomía");
  return { dano, lineas: lineas.filter(Boolean), unaVez };
}

/** Lo que aguanta un enemigo con oficio: la furia y la esquiva. */
export function defensaEnemigo(partida: Partida, n: PnjCombate, dano: number, fisico: boolean, reaccionLibre: boolean): { dano: number; lineas: string[]; gastaReaccion: boolean } {
  const lineas: string[] = [];
  let gasta = false;
  if (dano > 0 && fisico && enFuria(partida, n)) { dano = Math.floor(dano / 2); lineas.push("🔥 En furia: medio daño físico."); }
  if (dano > 0 && reaccionLibre && tieneHab(n, "esquiva") && enPie(n)) { dano = Math.floor(dano / 2); gasta = true; lineas.push("🗡 Esquiva asombrosa: medio daño."); }
  return { dano, lineas, gastaReaccion: gasta };
}

/** Nada mata a un PJ a PV llenos de un golpe: se recorta por debajo de la muerte instantánea. */
export const toparGolpe = (p: Personaje, dano: number): number => (p.pv >= p.pv_max ? Math.min(dano, 2 * p.pv_max - 1) : dano);

function herir(p: Personaje, cantidad: number, tipo?: string): string {
  const res = aplicarDanoAPersonaje(p, toparGolpe(p, cantidad), tipo as never);
  const temp = absorberTemporales(p, res.final);
  const dano = temp.resto, antes = p.pv;
  p.pv = Math.max(0, p.pv - dano);
  const extra = antes <= 0 && dano > 0 ? danoEnSuelo(p, dano, false) : muerteInstantanea(p, antes, dano);
  return `${p.nombre}: −${dano} PV → ${p.pv}/${p.pv_max}${res.detalle.length ? ` (${res.detalle.join("; ")})` : ""}${temp.texto ? ` ${temp.texto}` : ""}${extra ? ` ${extra}` : ""}`;
}

const competencia = (nivel: number) => 2 + Math.floor((nivel - 1) / 4);
/** Dados de un conjuro de la lista real, lanzado en alto como lo haría su gente: un círculo más (+2 dados) cada cuatro niveles. */
const dadosDe = (hechizo: string, nivel: number) => buscarHechizo(hechizo)!.dados!.replace(/^\d+/, (x) => String(Number(x) + 2 * Math.min(3, Math.floor((nivel - 1) / 4))));
const CONJURO: Record<string, string> = { saeta: "Saeta de fuego", rayo: "Rayo", marchitar: "Marchitar", latigo: "Látigo de agua", piedra: "Lanza de piedra" };
const SALVA: Record<string, "des" | "con"> = { rayo: "des", marchitar: "con", piedra: "des", bomba: "des" };
const VISTO: Record<string, string> = {
  saeta: "una llama sale disparada", rayo: "un rayo salta", marchitar: "algo seco y frío se agarra", latigo: "un látigo de agua restalla", piedra: "una lanza de piedra brota",
  bomba: "un frasco estalla", aliento: "aprieta los dientes y se rehace", furia: "el pelo se le vuelve ceniza y ruge", curarse: "sus heridas se cierran solas",
  imposicion: "pone la mano sobre un compañero", cura: "se arrodilla junto a un compañero con la aguja", savia: "brotes verdes cierran una herida", reparar: "remienda a un compañero a toda prisa",
  papeles: "lanza un papel de runas al aire", disonancia: "arranca un sonido que hiela la sangre",
};

/** ¿Es `quien` un PNJ con ficha de este combate? (lo usa `usar_recurso`). */
export function pnjConFicha(partida: Partida, quien: string): PnjCombate | undefined {
  if (Object.values(partida.personajes).some((p) => norm(p.nombre) === norm(quien))) return undefined;
  return Object.values(partida.combate?.pnj ?? {}).find((n) => !!n.ficha && norm(n.nombre) === norm(quien));
}

/** Habilidad activa de un PNJ: comprueba usos y economía de acciones, tira y aplica. Devuelve el texto para el DM y el aviso visible. */
export function usarHabilidadPnj(partida: Partida, n: PnjCombate, d: { recurso: string; objetivo?: string; objetivos?: string[] }): { texto: string; aviso: string } {
  const c = partida.combate!, f = n.ficha!;
  const activas = Object.keys(f.usos);
  const id = activas.find((h) => norm(h) === norm(d.recurso) || norm(HABILIDADES[h].nombre) === norm(d.recurso)) ?? activas.find((h) => norm(HABILIDADES[h].nombre).includes(norm(d.recurso)));
  if (!id || id === "castigo") throw new Error(`${n.nombre} no tiene «${d.recurso}»${id ? " como acción (va en atacar {castigo: true})" : ""}. Puede usar: ${activas.map((h) => `${HABILIDADES[h].nombre} ${f.usos[h]}`).join(", ") || "nada (solo atacar)"}.`);
  const h = HABILIDADES[id];
  if (!enPie(n)) throw new Error(`${n.nombre} ha caído o está incapacitado: no puede usar ${h.nombre}.`);
  if (c.ronda === 1 && c.sorprendidos?.some((x) => norm(x) === norm(n.nombre))) throw new Error(`${n.nombre} está sorprendido: no actúa en el primer asalto.`);
  if (selloDe(n.sellos, h.nombre)) throw new Error(`${n.nombre} tiene sellada su ${h.nombre}: no puede usarla.`);
  if (f.usos[id] <= 0) throw new Error(`${n.nombre} ya gastó ${h.nombre}.`);
  if (CONJURO[id] && silenciado(partida, n.nombre)) throw new Error(`${n.nombre} está dentro de un Silencio sagrado: no puede lanzar.`);
  if (CONJURO[id] && n.condiciones?.some((x) => /^sin voz/i.test(x))) throw new Error(`${n.nombre} no tiene voz: no puede lanzar.`);
  if (c.ronda === 1 && !n.aliado && c.gasto && c.gasto !== n.nombre) throw new Error(`En el primer asalto solo uno de los suyos gasta recursos (ya lo hizo ${c.gasto}): ${n.nombre} ataca o se mueve.`);
  const t = ((c.turnos ??= {})[n.nombre] ??= {});
  if (h.adicional) { if (t.adicional) throw new Error(`${n.nombre} ya usó su acción adicional este asalto.`); }
  else if ((t.ataques ?? 0) > 0) throw new Error(`${n.nombre} ya usó su acción este asalto.`);

  const pjs = Object.values(partida.personajes).filter((p) => p.pv > 0 && !p.condiciones.includes("muerto"));
  const pj = (nombre?: string) => {
    const p = pjs.find((x) => norm(x.nombre) === norm(nombre ?? ""));
    if (!p) throw new Error(`${h.nombre} necesita objetivo: ${pjs.map((x) => x.nombre).join(", ")}.`);
    return p;
  };
  const suyo = (nombre?: string): PnjCombate => {
    const l = bando(partida, n);
    const x = nombre ? l.find((y) => norm(y.nombre) === norm(nombre)) : l.filter((y) => y.pv !== undefined && y.pv < (y.pv_max ?? 0)).sort((a, b) => a.pv! - b.pv!)[0];
    if (!x || x.pv === undefined) throw new Error(`${h.nombre} necesita como objetivo a uno de los suyos: ${l.map((y) => y.nombre).join(", ")}.`);
    return x;
  };
  const cd = 8 + competencia(f.nivel) + mod(f.atr[OFICIOS[f.clase!].principal]);
  const lineas: string[] = [];
  let visto = VISTO[id] ?? "hace algo";
  const curar = (x: PnjCombate, dados: string, mas: number, levanta: boolean) => {
    if (x.pv! >= (x.pv_max ?? x.pv!)) throw new Error(`${x.nombre} no tiene heridas.`);
    if (x.pv! <= 0) {
      if (!levanta) throw new Error(`${x.nombre} está caído: ${h.nombre} no lo levanta.`);
      if (f.levantados?.includes(x.nombre)) throw new Error(`${x.nombre} ya fue levantado una vez: no aguanta otra.`);
      (f.levantados ??= []).push(x.nombre);
    }
    const r = tirar(dados), antes = x.pv!;
    x.pv = Math.min(x.pv_max ?? x.pv!, antes + Math.max(1, r.total + mas));
    lineas.push(`${x.nombre}: ${describir(r)}${mas ? ` ${signo(mas)}` : ""} → ${antes} → ${x.pv}/${x.pv_max} PV.${antes <= 0 ? " Vuelve a estar en pie en su turno de siempre." : ""}`);
  };
  const ponerCondicion = (p: Personaje, condicion: string) => {
    const s = salvacion(p, "sab", cd, { de: n.nombre, contra: condicion });
    lineas.push(`${p.nombre}: ${s.texto}.`);
    if (!s.exito && agregarCondicion(p.condiciones, condicion)) {
      (f.puestas ??= []).push({ a: p.nombre, condicion, hasta: c.ronda + 1 });
      lineas.push(`${p.nombre} queda ${condicion} hasta el final del asalto ${c.ronda + 1}.`);
      visto += ` y ${p.nombre} queda ${condicion}`;
    }
  };

  switch (id) {
    case "aliento": curar(n, "1d10", f.nivel, false); break;
    case "curarse": curar(n, "2d8", mod(f.atr.sab), false); break;
    case "furia": f.furia = c.ronda + ASALTOS_FURIA - 1; lineas.push(`${n.nombre} entra en furia.`, seVe(n, "furia")); break;
    case "imposicion": { const x = suyo(d.objetivo); curar(x, "1d4", 3 * f.nivel, false); break; }
    case "cura": curar(suyo(d.objetivo), "1d8", mod(f.atr.int) + Math.floor(f.nivel / 2), true); break;
    case "reparar": curar(suyo(d.objetivo), "1d8", mod(f.atr.int) + Math.floor(f.nivel / 2), false); break;
    case "savia": curar(suyo(d.objetivo), "2d8", mod(f.atr.sab), false); break;
    case "papeles": { const p = pj(d.objetivo); ponerCondicion(p, "sin voz (runas)"); break; }
    case "disonancia": { // como la del jugador: acción adicional y, a niveles altos, dos a la vez
      const blancos = [...new Set((d.objetivos?.length ? d.objetivos : [d.objetivo]).map((x) => pj(x)))].slice(0, objetivosDisonancia(f.nivel));
      for (const p of blancos) ponerCondicion(p, "asustado");
      break;
    }
    case "saeta": case "latigo": {
      const p = pj(d.objetivo), atq = competencia(f.nivel) + mod(f.atr[OFICIOS[f.clase!].principal]) + 1;
      const r = tirar(`1d20${signo(atq)}`, marcadoConRunas(partida, { tipo: "pnj", nombre: n.nombre, n }) ? "desventaja" : "normal"), ca = caEfectiva(p) + (marcaA(p, n.nombre) ? BONO_MARCA : 0);
      lineas.push(`Ataque de conjuro: ${describir(r)} contra CA ${ca}.`);
      if (r.total >= ca) lineas.push(herir(p, tirar(dadosDe(CONJURO[id], f.nivel)).total, buscarHechizo(CONJURO[id])!.tipo_dano));
      else lineas.push("Falla.");
      visto += ` hacia ${p.nombre}`;
      break;
    }
    case "rayo": case "marchitar": case "piedra": case "bomba": {
      // La bomba alcanza hasta 3; el Rayo es una línea: hasta 2 desde el nivel 5.
      const blancos = [...new Set((d.objetivos?.length ? d.objetivos : [d.objetivo]).map((x) => pj(x)))].slice(0, id === "bomba" ? 3 : id === "rayo" && f.nivel >= nvl(3) ? 2 : 1);
      const r = tirar(id === "bomba" ? `${dadosGranada(f.nivel)}d6` : dadosDe(CONJURO[id], f.nivel));
      lineas.push(`Daño: ${describir(r)}. Salvación de ${SALVA[id].toUpperCase()} CD ${cd}.`);
      for (const p of blancos) {
        const s = salvacion(p, SALVA[id], cd, { extra: SALVA[id] === "des" ? bonoCobertura(coberturaFrente(partida, p.nombre, n.nombre)) : 0, de: n.nombre, ventaja: SALVA[id] === "des" && Object.entries(c.turnos ?? {}).some(([k, x]) => x.esquiva && norm(k) === norm(p.nombre)) });
        lineas.push(`${p.nombre}: ${s.texto}. ${herir(p, s.exito ? Math.floor(r.total / 2) : r.total, id === "bomba" ? "fuego" : buscarHechizo(CONJURO[id])!.tipo_dano)}`);
      }
      visto += ` sobre ${blancos.map((p) => p.nombre).join(" y ")}`;
      break;
    }
  }
  f.usos[id] -= 1;
  if (h.adicional) t.adicional = h.nombre;
  else t.ataques = n.ataques_por_asalto ?? 1;
  if (c.ronda === 1 && !n.aliado) c.gasto = n.nombre;
  const resumen = lineas.filter((l) => /−\d+ PV/.test(l)).map((l) => l.match(/[^.:]+: −\d+ PV → \d+\/\d+/)?.[0].trim()).filter(Boolean).join("; ");
  return { texto: `${n.nombre} usa ${h.nombre} (le quedan ${f.usos[id]}).\n${lineas.filter(Boolean).join("\n")}`, aviso: `✨ ${n.nombre}: ${visto}${resumen ? ` (${resumen})` : ""}.` };
}
/** Al cambiar de asalto (o al acabar el combate, con `todo`) se quitan las condiciones que pusieron. */
export function retirarPuestas(partida: Partida, todo = false): string[] {
  const out: string[] = [];
  for (const n of Object.values(partida.combate?.pnj ?? {})) {
    const f = n.ficha;
    if (!f?.puestas) continue;
    f.puestas = f.puestas.filter((x) => {
      if (!todo && partida.combate!.ronda <= x.hasta && (n.pv ?? 1) > 0) return true;
      const p = Object.values(partida.personajes).find((y) => y.nombre === x.a);
      const i = p?.condiciones.indexOf(x.condicion) ?? -1;
      if (i >= 0) { p!.condiciones.splice(i, 1); out.push(`${x.a} deja de estar ${x.condicion}.`); }
      return false;
    });
  }
  return out;
}

/** Línea de estado para el DM (≤ 110 caracteres): qué le queda y a quién le conviene ir. */
export function lineaEnemigo(partida: Partida, n: PnjCombate): string {
  const f = n.ficha;
  if (!f?.clase) return "";
  const pjs = Object.values(partida.personajes).filter((p) => p.pv > 0);
  const fr = (p: Personaje) => p.pv / p.pv_max;
  const debil = [...pjs].sort((a, b) => fr(a) - fr(b) || a.pv - b.pv)[0];
  const lanzador = pjs.find((p) => partida.combate?.lanzaron?.includes(p.nombre)) ?? pjs.find((p) => p.magia && p.magia.maestria !== "profano");
  const caido = bando(partida, n).find((x) => (x.pv ?? 1) <= 0 && !f.levantados?.includes(x.nombre));
  let a = debil?.nombre;
  if (tieneHab(n, "cura") && caido && f.usos.cura) a = `levantar a ${caido.nombre}`;
  else if ((tieneHab(n, "rastro") || tieneHab(n, "papeles")) && lanzador) a = lanzador.nombre;
  const usa = Object.entries(f.usos).filter(([, v]) => v > 0).map(([h, v]) => `${HABILIDADES[h].nombre} ${v}`).join(", ");
  const s = `↳ ${n.nombre}: ${f.clase}${f.rango === "rival" ? " (rival)" : ""}${enFuria(partida, n) ? " EN FURIA" : ""}${usa ? ` · usar_recurso: ${usa}` : ""}${a && !n.aliado ? ` · va a por: ${a}` : ""}`;
  return s.length > 108 ? `${s.slice(0, 107)}…` : s;
}
