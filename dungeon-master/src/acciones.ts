// Acciones de combate (esquivar, correr, retirarse, ayudar, preparar…), reacciones y ataques de oportunidad de las
// reglas básicas de D&D 5e. El programa lleva quién ha usado su reacción este asalto, quién esquiva o se retiró y quién
// ayuda a quién, y avisa cuando un movimiento sobre el plano provoca un ataque de oportunidad.
import { AL_LADO, escudoEnMano, metrosEntre } from "./proteger.js";
import { bonoCobertura, descubrir, textoCubierto, type TipoCobertura } from "./cobertura.js";
import { alcanceAstral, sinProvocar } from "./subclases_flagelante_base.js";
import { propiedades } from "./manos.js";
import { arteDeCombatiente, maestriaDe } from "./estilos_base.js";
import { tiene } from "./dotes_base.js";
import type { Partida } from "./estado.js";
import { esDegollador } from "./degollador_base.js";
import { nvl } from "./niveles.js";
import { condsDe, igual, localizar, puedeActuar, turnoDe, type Combatiente, type DatosAtaque } from "./combate.js";
import { reconocer } from "./condiciones.js";
import { olvidarEstado } from "./estados_base.js";
import { esSubespecie } from "./subespecies.js";

export const ACCIONES = ["esquivar", "correr", "retirarse", "ayudar", "preparar", "esconderse", "usar_objeto", "apagarse", "cubrirse", "proteger", "otra"] as const;
export type AccionCombate = (typeof ACCIONES)[number];

const ALCANCE = 2; // metros: el cuerpo a cuerpo normal llega a 1,5 m
const HOLGURA = ALCANCE - 1.5; // la misma tolerancia para los alcances largos

/** Armas que llegan a 3 m (las de propiedad «alcance», la guadaña del Segador incluida). La lanza corriente no está. */
const ARMA_LARGA = /alabarda|guada|pica|jabalina larga|l[aá]tigo|urumi|cadenas/i;

/**
 * Hasta dónde llega cuerpo a cuerpo un combatiente, en metros y con la holgura de la mesa. Sin `arma` mira lo que un personaje
 * lleva en las manos (solo armas a distancia: el alcance normal). Cuentan los brazos astrales y el «alcance N m» de una ficha.
 */
export function alcanceCuerpo(partida: Partida, nombre: string, arma?: string): number {
  let c: Combatiente;
  try { c = localizar(partida, nombre); } catch { return ALCANCE; }
  let armas = arma ? [arma] : [];
  let metros = 1.5;
  if (c.tipo === "pj") {
    if (!arma) armas = [c.p.manos?.principal, c.p.manos?.secundaria].filter((x): x is string => !!x);
    if (!arma && armas.length && armas.every((x) => propiedades(x)?.municion)) return ALCANCE;
    metros = Math.max(metros, alcanceAstral(c.p));
  } else if (c.tipo === "criatura") {
    for (const a of c.j.definicion.ataques) {
      const m = /alcance (\d+(?:[.,]\d+)?) ?m\b/i.exec(a);
      if (m) metros = Math.max(metros, Number(m[1].replace(",", ".")));
    }
  }
  if (armas.some((x) => ARMA_LARGA.test(x) || propiedades(x)?.alcance)) metros = Math.max(metros, 3);
  return metros + HOLGURA;
}

function exigirCombate(partida: Partida) {
  if (!partida.combate) throw new Error("No hay ningún combate en curso: empieza con iniciativa.");
}

export interface DatosAccionCombate {
  quien: string;
  accion: AccionCombate;
  /** ayudar: a quién; preparar: no se usa. */
  objetivo?: string;
  /** ayudar: contra quién (opcional); preparar: no se usa. */
  contra?: string;
  /** preparar: «cuando…»; otras: descripción. */
  disparador?: string;
  detalle?: string;
  cobertura?: TipoCobertura | "ninguna";
}

/** Ponerse a cubierto es parte del movimiento: no gasta acción ni borra lo que ya hizo este turno (esquivar, retirarse, preparar). */
function cubrirse(partida: Partida, c: Combatiente, d: DatosAccionCombate): string {
  if (d.cobertura === "ninguna") return descubrir(partida, c.nombre) ? `${c.nombre} deja la cobertura.` : `${c.nombre} no estaba a cubierto.`;
  const t = turnoDe(partida, c.nombre), tipo = d.cobertura ?? "media", tras = d.detalle?.trim().replace(/^(?:tras|detr[aá]s de)\s+/i, "").slice(0, 60);
  t.cubierto = { tipo, ...(tras ? { tras } : {}), ronda: partida.combate!.ronda };
  return `${c.nombre} se pone ${textoCubierto(t.cubierto)}: ${tipo === "total" ? "a distancia no se le puede apuntar (al atacar se asoma y baja a tres cuartos)" : `+${bonoCobertura(tipo)} a la CA contra ataques a distancia y en salvaciones de DES`}. No gasta acción y dura hasta que se mueva; a quien esté pegado a él no lo para.`;
}

/** Cubrir a otro con el escudo: no gasta acción; gastará su reacción cuando ataquen a quien protege. */
function proteger(partida: Partida, c: Combatiente, d: DatosAccionCombate): string {
  if (!d.objetivo) throw new Error("proteger: di a quién cubre (objetivo).");
  const o = localizar(partida, d.objetivo);
  if (igual(o.nombre, c.nombre)) throw new Error("proteger es para cubrir a otro; para sí mismo, esquivar o cubrirse.");
  if (c.tipo === "pj" && !escudoEnMano(c.p)) throw new Error(`${c.nombre} no lleva un escudo en la mano: no puede cubrir a ${o.nombre} (empunar, antes).`);
  const t = turnoDe(partida, c.nombre), lejos = metrosEntre(partida, c.nombre, o.nombre);
  t.protege = { a: o.nombre, ronda: partida.combate!.ronda };
  return `${c.nombre} cubre a ${o.nombre} con su escudo hasta su próximo turno: el primer ataque contra ${o.nombre} irá con desventaja y gastará la reacción de ${c.nombre}${t.reaccion ? " (este asalto ya la ha gastado: valdrá desde el siguiente)" : ""}. No gasta acción.${lejos !== null && lejos > AL_LADO ? ` OJO: está a ${String(lejos).replace(".", ",")} m; solo sirve si está a su lado (1,5 m).` : ""}`;
}

export function accionCombate(partida: Partida, d: DatosAccionCombate): string {
  exigirCombate(partida);
  const c = localizar(partida, d.quien);
  const motivo = puedeActuar(c);
  if (motivo) throw new Error(motivo + ".");
  if (partida.combate?.ronda === 1 && partida.combate.sorprendidos?.some((x) => igual(x, c.nombre))) throw new Error(`${c.nombre} está sorprendido: no puede actuar ni reaccionar en el primer asalto.`);
  if (d.accion === "cubrirse") return cubrirse(partida, c, d);
  if (d.accion === "proteger") return proteger(partida, c, d);
  const t = turnoDe(partida, c.nombre);
  // Empieza su turno: lo que hizo en el turno anterior caduca.
  if (t.adicional !== "esquivar") t.esquiva = false; // la esquiva del Degollador (acción adicional) no se pierde por otra acción
  // Acción astuta (Degollador, nivel real 4): correr, retirarse o esconderse con la acción adicional, sin gastar la acción ni perderlo al atacar.
  const astuta = c.tipo === "pj" && esDegollador(c.p) && c.p.nivel >= nvl(2) && !t.adicional && ["correr", "retirarse", "esconderse"].includes(d.accion);
  if (astuta) t.adicional = d.accion;
  const como = astuta ? " Acción astuta: es su acción adicional, aún tiene su acción." : "";
  if (t.adicional !== "retirarse") t.retirada = false;
  if (t.adicional !== "correr") t.corrio = false;
  t.pasoElusivo = false;
  if (d.accion !== "preparar") delete t.preparada;
  if (t.protege && t.protege.ronda !== partida.combate?.ronda) delete t.protege;
  switch (d.accion) {
    case "esquivar": {
      t.esquiva = true;
      // Degollador: esquivar le resulta fácil; lo hace como acción adicional si aún la tiene libre.
      if (c.tipo === "pj" && esDegollador(c.p) && !t.adicional) {
        t.adicional = "esquivar";
        return `${c.nombre} esquiva con la soltura de su oficio, como acción adicional (puede además atacar con su acción): hasta su próximo turno los ataques contra él tienen desventaja (si ve al atacante) y tiene ventaja en las salvaciones de DES.`;
      }
      return `${c.nombre} esquiva: hasta su próximo turno los ataques contra él tienen desventaja (si ve al atacante) y tiene ventaja en las salvaciones de DES. Pierde el efecto si queda incapacitado.`;
    }
    case "correr":
      t.corrio = true;
      t.corrioRonda = partida.combate?.ronda;
      return `${c.nombre} corre: mueve el doble de su velocidad este turno (suele ser 18 m en vez de 9) ${astuta ? "" : "y no ataca con esta acción"}. Muévelo con plano (el programa recorta el movimiento a su velocidad: 9 m por asalto, el doble si corre, la mitad en el agua o agotado, 0 si está agarrado o sometido).${como}`;
    case "retirarse":
      t.retirada = true;
      return `${c.nombre} se retira: su movimiento este turno no provoca ataques de oportunidad.${como}`;
    case "ayudar": {
      if (!d.objetivo) throw new Error("ayudar: di a quién ayuda (objetivo) y, si es un ataque, contra quién (contra).");
      const a = localizar(partida, d.objetivo);
      const ta = turnoDe(partida, a.nombre);
      ta.ayuda = { por: c.nombre, ...(d.contra ? { contra: d.contra } : {}) };
      // Cazador de manada (Orca): ayudar a un aliado es una acción adicional suya (una vez por asalto), así que aún puede atacar con su acción.
      const manada = c.tipo === "pj" && esSubespecie(c.p, "orca") && !t.adicional;
      if (manada) t.adicional = "ayudar";
      return `${manada ? "🐋 Cazador de manada (Orca): ayudar es su acción adicional, aún tiene su acción. " : ""}${c.nombre} ayuda a ${a.nombre}${d.contra ? ` contra ${d.contra}` : ""}: su próximo ataque (o prueba que ${c.nombre} pueda ayudar) tiene ventaja. Se gasta en cuanto lo usa.`;
    }
    case "preparar": {
      if (!d.disparador || !d.detalle) throw new Error("preparar: di el disparador («cuando el bandido abra la puerta») y qué hará (detalle).");
      if (t.reaccion) throw new Error(`${c.nombre} ya usó su reacción este asalto: no puede preparar una acción.`);
      t.preparada = { disparador: d.disparador, accion: d.detalle };
      return `${c.nombre} prepara: «${d.detalle}» cuando ${d.disparador}. Cuando ocurra, usa reaccion {tipo: "preparada"} (gasta su reacción). Si no ocurre antes de su próximo turno, se pierde.`;
    }
    case "esconderse":
      return `${c.nombre} intenta esconderse: llama a prueba (Sigilo) contra la Percepción pasiva o la prueba de quien busca. No se esconde de quien lo está viendo, y atacar desde el escondite lo revela.${como}`;
    case "apagarse": {
      const lista = condsDe(c);
      const arde = lista.filter((x) => reconocer(x)?.id === "quemado" && !/por la sal/i.test(x));
      if (!arde.length) return `${c.nombre} no está quemado: no hay nada que apagar.`;
      lista.splice(0, lista.length, ...lista.filter((x) => !arde.includes(x)));
      olvidarEstado(partida, c.nombre, "quemado");
      return `${c.nombre} se apaga (se tira al suelo, se cubre o se echa agua; es su acción): ya no sufre el fuego al empezar cada asalto.`;
    }
    case "usar_objeto":
      return `${c.nombre} usa un objeto como su acción${d.detalle ? `: ${d.detalle}` : ""}. Resuélvelo con la herramienta que corresponda (usar_vial, modificar_personaje…).`;
    default:
      return `${c.nombre}: ${d.detalle ?? "otra acción"}. Resuélvela con la herramienta que corresponda.`;
  }
}

export interface DatosReaccion {
  quien: string;
  tipo: "ataque_oportunidad" | "preparada" | "centinela" | "otra";
  objetivo?: string;
  arma?: string;
  dano?: string;
  detalle?: string;
}

export type AtacarFn = (d: DatosAtaque) => { texto: string; aviso: string };

export function reaccion(partida: Partida, d: DatosReaccion, atacarFn: AtacarFn): { texto: string; aviso: string } {
  exigirCombate(partida);
  const c = localizar(partida, d.quien);
  const motivo = puedeActuar(c);
  if (motivo) throw new Error(motivo + ".");
  if (partida.combate?.ronda === 1 && partida.combate.sorprendidos?.some((x) => igual(x, c.nombre))) throw new Error(`${c.nombre} está sorprendido: no puede actuar ni reaccionar en el primer asalto.`);
  const t = turnoDe(partida, c.nombre);
  if (t.reaccion) throw new Error(`${c.nombre} ya usó su reacción este asalto (solo tiene una por asalto; la recupera en el siguiente_asalto).`);
  if (d.tipo === "preparada" && !t.preparada) throw new Error(`${c.nombre} no tiene ninguna acción preparada: usa accion_combate {accion: "preparar"} en su turno.`);
  let cabecera: string;
  let ataque: { texto: string; aviso: string } | null = null;
  if (d.tipo === "ataque_oportunidad") {
    if (!d.objetivo) throw new Error("ataque_oportunidad: di contra quién (objetivo), el que sale de su alcance.");
    const o = localizar(partida, d.objetivo);
    if (turnoDe(partida, o.nombre).retirada) throw new Error(`${o.nombre} se retiró este turno: su movimiento no provoca ataques de oportunidad.`);
    if (d.dano) ataque = atacarFn({ atacante: c.nombre, objetivo: d.objetivo, arma: d.arma, dano: d.dano, reaccion: true });
    cabecera = `⚔ Ataque de oportunidad de ${c.nombre} contra ${d.objetivo}. Reacción gastada.${c.tipo === "pj" && tiene(c.p, "centinela") ? " Centinela: si impacta, " + d.objetivo + " queda con velocidad 0 hasta el final de su turno." : ""}`;
  } else if (d.tipo === "centinela") {
    if (c.tipo !== "pj" || !tiene(c.p, "centinela")) throw new Error(`${c.nombre} no tiene la dote Centinela.`);
    if (!d.objetivo) throw new Error("centinela: di contra quién (objetivo), el que ha atacado a un aliado cercano.");
    localizar(partida, d.objetivo);
    if (d.dano) ataque = atacarFn({ atacante: c.nombre, objetivo: d.objetivo, arma: d.arma, dano: d.dano, reaccion: true });
    cabecera = `🛡 ${c.nombre} (Centinela) contraataca a ${d.objetivo} por haber atacado a un aliado. Reacción gastada.`;
  } else if (d.tipo === "preparada") {
    if (d.objetivo && d.dano) ataque = atacarFn({ atacante: c.nombre, objetivo: d.objetivo, arma: d.arma, dano: d.dano, reaccion: true });
    cabecera = `${c.nombre} ejecuta su acción preparada (${t.preparada!.accion}, al ocurrir «${t.preparada!.disparador}»). Reacción gastada.`;
  } else cabecera = `${c.nombre} usa su reacción${d.detalle ? `: ${d.detalle}` : ""}. Gastada hasta el siguiente asalto.`;
  // Solo si todo salió bien se gasta la reacción (y la acción preparada).
  t.reaccion = true;
  if (d.tipo === "preparada") delete t.preparada;
  const resto = ataque ? `\n${ataque.texto}` : d.tipo === "ataque_oportunidad" ? "\n(Resuélvelo con atacar {reaccion: true}: un solo ataque cuerpo a cuerpo contra quien sale de su alcance.)" : "";
  return { texto: cabecera + resto, aviso: ataque ? `${cabecera}\n${ataque.aviso}` : cabecera };
}

/** Posiciones en el plano de los combatientes, para detectar quién sale del alcance de quién. */
export function instantanea(partida: Partida): Record<string, { x: number; y: number }> {
  const out: Record<string, { x: number; y: number }> = {};
  for (const [k, p] of Object.entries(partida.plano?.puntos ?? {})) out[k] = { x: p.x, y: p.y };
  return out;
}

const bando = (c: Combatiente) => (c.tipo === "pj" || (c.tipo === "pnj" && c.n.aliado) ? "jugadores" : "enemigos");

/** Tras mover en el plano durante un combate: ¿quién provoca un ataque de oportunidad y a quién? */
export function provocados(partida: Partida, antes: Record<string, { x: number; y: number }>): string[] {
  if (!partida.combate || !partida.plano) return [];
  const despues = partida.plano.puntos;
  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
  const nombres = Object.keys(despues).filter((k) => antes[k]);
  const combatientes: Combatiente[] = [];
  for (const k of nombres) {
    try { combatientes.push(localizar(partida, k)); } catch { /* una cosa del plano, no un combatiente */ }
  }
  const avisos: string[] = [];
  for (const m of combatientes) {
    const pa = antes[m.nombre] ?? antes[Object.keys(antes).find((x) => igual(x, m.nombre)) ?? ""];
    const pd = despues[m.nombre] ?? despues[Object.keys(despues).find((x) => igual(x, m.nombre)) ?? ""];
    if (!pa || !pd || (pa.x === pd.x && pa.y === pd.y)) continue;
    if (turnoDe(partida, m.nombre).retirada) continue;
    if (arteDeCombatiente(m, "danza") && maestriaDe(m) === 3) continue; // Danza marchita, Cien pasos: se mueve sin provocar
    if (m.tipo === "pj" && sinProvocar(m.p)) continue; // Maestro borracho (Flagelante), Paso tambaleante: se mueve sin provocar
    for (const o of combatientes) {
      if (o === m || bando(o) === bando(m)) continue;
      const oa = antes[o.nombre] ?? antes[Object.keys(antes).find((x) => igual(x, o.nombre)) ?? ""];
      const od = despues[o.nombre] ?? despues[Object.keys(despues).find((x) => igual(x, o.nombre)) ?? ""];
      if (!oa || !od) continue;
      const alcance = alcanceCuerpo(partida, o.nombre);
      if (dist(pa, oa) <= alcance && dist(pd, od) > alcance) {
        if (puedeActuar(o) !== null || turnoDe(partida, o.nombre).reaccion) continue;
        avisos.push(`⚔ ${m.nombre} sale del alcance de ${o.nombre} sin retirarse: ${o.nombre} puede hacerle un ataque de oportunidad (reaccion {quien: «${o.nombre}», tipo: ataque_oportunidad, objetivo: «${m.nombre}»}).`);
      }
    }
  }
  return avisos;
}

export const REGLAS_ACCIONES = `## Acciones, reacciones y ataques de oportunidad (combate)
- En su turno cada combatiente mueve, hace UNA acción, y puede hacer una acción adicional si algún rasgo se la da. Además tiene UNA reacción por asalto. Las acciones sin ataque —esquivar, correr, retirarse, ayudar, preparar, esconderse, usar un objeto— van con accion_combate (el programa recuerda quién esquiva, quién se retiró y a quién ayuda).
- Esquivar: ataques contra él con desventaja hasta su próximo turno. Retirarse: su movimiento no provoca ataques de oportunidad. Ayudar: el aliado ataca con ventaja. Preparar: dice el disparador y la acción; al ocurrir se ejecuta con reaccion {tipo: preparada}.
- Ataque de oportunidad: quien sale del alcance de un enemigo (más de 1,5 m) sin haberse retirado le da a ese enemigo un ataque cuerpo a cuerpo como reacción. Al mover en el plano durante un combate, el programa te avisa de quién lo provoca; úsalo con reaccion {tipo: ataque_oportunidad}, o decide que el enemigo no puede/quiere. Una reacción por asalto: no se repite hasta siguiente_asalto.
- Quien está incapacitado (aturdido, paralizado, inconsciente…) no tiene acciones ni reacciones.`;
