// Artificiero: ingeniero de reliquias. Infusiones (objetos del grupo con efecto hasta el descanso largo), autómata de ceniza (compañero y armadura),
// artefactos con usos (usar_recurso), Reparar y competencias de oficio. Datos y reglas puras en artificiero_base.ts; reglas de jugador y del DM en docs/ARTIFICIERO.md.
import { bonoCobertura, coberturaFrente } from "./cobertura.js";
import { restarPV } from "./segador_base.js";
import type { Partida, Personaje } from "./estado.js";
import { estaPresente, atacar, localizar, retirarCaido, turnoDe, type Combatiente } from "./combate.js";
import { describir, tirar } from "./dados.js";
import { danarConTipo, perfilDePnj } from "./bestiario.js";
import { aplicarDano, notaDano, type FuenteDano, type TipoDano } from "./danos.js";
import { aplicarDanoAPersonaje } from "./rasgos.js";
import { danoEnSuelo, muerteInstantanea } from "./muerte.js";
import { estadoPorDano, salvar, type DefEstado } from "./estados.js";
import { distanciaPlano } from "./espacio.js";
import { reconocerArma } from "./armadura.js";
import { BASES } from "./equipo.js";
import { reglasClasesNuevas } from "./reglas_clases_base.js";
import { ALDESCANSAR, RECURSOS_CLASE, type DefRecurso } from "./recursos.js";
import { efectos } from "./condiciones.js";
import { mod, valor } from "./reglas.js";
import {
  absorberFusion, AJUSTE, automataEnPie, caAutomata, caFusion, CLASE_ARTIFICIERO, cdIngenio, competenciasExtra, cupoInfusionesDe, usoExtraDon, curaReparar, dadoAutomata, dadosGranada, errorCompetencias, ES_METALICO,
  esArtificiero, NIVEL_FUSION, NIVEL_ARMA_AUTOMATA, NOMBRE_GOLPE_ADICIONAL, puedeArmarAutomata, puedeFusionar, infusionesDe, NOMBRE_GOLPE_AUTOMATA, objetivosGranada, periciasArtificiero, planoDe, PLANOS, planosConocidos, planosMax, pvAutomata, R_ANCLA, R_GRANADA, R_PULSO, R_REPARAR, R_TORRETA,
  textoArtificiero, TIPOS_RESONANCIA, usosAncla, usosGranada, usosPulso, usosReparar, usosTorreta, type Infusion,
} from "./artificiero_base.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

function buscarPj(partida: Partida, quien: string): Personaje {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(quien) || (x.jugador && norm(x.jugador) === norm(quien)));
  if (!p) throw new Error(`No hay ningún personaje llamado «${quien}».`);
  return p;
}
function artificiero(partida: Partida, quien: string): Personaje {
  const p = buscarPj(partida, quien);
  if (!esArtificiero(p)) throw new Error(`${p.nombre} no es un Artificiero.`);
  return p;
}
/** Dado y tipo de daño de un arma del inventario, leídos de su ficha del catálogo (p. ej. «1d8 contundente»); sin ficha, el tipo que reconoce armadura.ts y sin dado. */
function datosArma(item: string): { dado: string; tipo: "contundente" | "cortante" | "perforante" } | undefined {
  const base = BASES.filter((b) => b.clase === "arma").sort((x, y) => y.nombre.length - x.nombre.length).find((b) => norm(item).includes(norm(b.nombre)));
  const m = base ? /(\d+d\d+)\s+(contundente|cortante|perforante)/.exec(base.detalle) : null;
  return m ? { dado: m[1], tipo: m[2] as "contundente" | "cortante" | "perforante" } : undefined;
}
const mediaDado = (d: string): number => { const m = /^(\d+)d(\d+)/.exec(d); return m ? Number(m[1]) * (Number(m[2]) + 1) / 2 : 0; };
const vivoC = (c: Combatiente): boolean => (c.tipo === "pj" ? c.p.pv > 0 && !c.p.condiciones.includes("muerto") : c.tipo === "criatura" ? c.j.pv > 0 : c.n.pv === undefined || c.n.pv > 0);
const sinPoder = (p: Personaje): string | null => (p.pv <= 0 || p.condiciones.includes("muerto") ? `${p.nombre} está a 0 PV o muerto` : efectos(p.condiciones).incapacitado ? `${p.nombre} está incapacitado` : null);

// ------------------------------------------------------------------ recursos con usos (usar_recurso)
const DEFS: DefRecurso[] = [
  { nombre: R_GRANADA, desde: 1, max: (p) => usosGranada(p.nivel) + usoExtraDon(p), recarga: "corto", efecto: (p) => `${p.nombre} prepara una granada. Di a quiénes alcanza: usar_recurso {recurso: «${R_GRANADA}», objetivos: [hasta ${objetivosGranada}]}.` },
  { nombre: R_ANCLA, desde: 1, max: (p) => usosAncla(p.nivel) + usoExtraDon(p), recarga: "corto", efecto: (p) => `${p.nombre} lanza el ancla. Di a qué objetivo metálico: usar_recurso {recurso: «${R_ANCLA}», objetivo}.` },
  { nombre: R_PULSO, desde: 1, max: (p) => usosPulso(p.nivel) + usoExtraDon(p), recarga: "corto", efecto: (p) => `${p.nombre} descarga el pulso. Di a quiénes (no vivos o metálicos a 9 m): usar_recurso {recurso: «${R_PULSO}», objetivos}.` },
  { nombre: R_TORRETA, desde: 1, max: (p) => usosTorreta(p.nivel) + usoExtraDon(p), recarga: "largo", efecto: (p) => `${p.nombre} despliega la torreta. Di su blanco: usar_recurso {recurso: «${R_TORRETA}», objetivo}.` },
  { nombre: R_REPARAR, desde: 1, max: (p) => usosReparar(p.nivel), recarga: "corto", efecto: (p) => `${p.nombre} repara. Di qué (objetivo; por defecto, su autómata).` },
];
RECURSOS_CLASE[CLASE_ARTIFICIERO] = DEFS;

// Un descanso largo apaga las infusiones (en quien las lleva) y recoge la torreta.
ALDESCANSAR.push((p, tipo) => { if (tipo === "largo") { delete p.infusiones; delete p.torreta; } });

/** Daño a cualquier combatiente (PJ, criatura o PNJ), con resistencias, y la fusión del Artificiero si la lleva. Devuelve el daño final y las líneas. */
export function danarA(partida: Partida, c: Combatiente, total: number, tipo: TipoDano, o: { mitad?: boolean; magico?: boolean } = {}): { final: number; lineas: string[] } {
  const fuente: FuenteDano = { magico: !!o.magico };
  const lineas: string[] = [];
  if (c.tipo === "pj") {
    const q = c.p, suelo = q.pv <= 0, antes = q.pv;
    const res = aplicarDanoAPersonaje(q, total, tipo, { mitadSalvacion: !!o.mitad, fuente });
    if (res.detalle.length) lineas.push(notaDano(res.detalle).trim());
    const abs = absorberFusion(q, res.final);
    if (abs.texto) lineas.push(abs.texto);
    const { resto, texto } = restarPV(q, abs.resto);
    if (texto) lineas.push(texto);
    if (suelo && resto > 0) { const x = danoEnSuelo(q, resto, false); if (x) lineas.push(x); } else { const mi = muerteInstantanea(q, antes, resto); if (mi) lineas.push(mi); }
    lineas.push(`${q.nombre}: −${resto} PV → ${q.pv}/${q.pv_max}.${q.pv === 0 ? " ¡Cae a 0 PV!" : ""}`);
    return { final: res.final, lineas };
  }
  if (c.tipo === "criatura") {
    const dt = danarConTipo(c.j, o.mitad ? Math.floor(total / 2) : total, tipo, fuente, partida.combate?.ronda ?? 0);
    lineas.push(dt.texto);
    if (c.j.pv <= 0) { const dev = retirarCaido(partida, c.j); if (dev.length) lineas.push(`Al morir, lo robado vuelve a sus dueños: ${dev.join(" ")}`); }
    return { final: dt.final, lineas };
  }
  const res = aplicarDano({ objetivo: perfilDePnj(c.n), cantidad: total, tipo, mitadSalvacion: !!o.mitad, fuente });
  if (c.n.pv !== undefined) { c.n.pv = Math.max(0, c.n.pv - res.final); lineas.push(`${c.nombre}: −${res.final} PV → ${c.n.pv}/${c.n.pv_max ?? "?"}${c.n.pv === 0 ? " — CAE." : ""}`); }
  else lineas.push(`${c.nombre} recibe ${res.final} de daño (lleva tú sus PV).`);
  return { final: res.final, lineas };
}

/** ¿Es metálico o no vivo? Por el texto de su ficha, su equipo o la palabra del DM (`opcion: metalico`). */
function esMetalico(c: Combatiente, opcion?: string): boolean {
  if (norm(opcion ?? "").includes("metalico")) return true;
  const texto = c.tipo === "criatura" ? `${c.j.definicion.nombre} ${c.j.definicion.descripcion} ${c.j.definicion.ataques.join(" ")}` : c.tipo === "pnj" ? `${c.n.nombre} ${c.n.criatura ?? ""}` : `${c.p.armadura?.join(" ") ?? ""} ${c.p.inventario.join(" ")}`;
  return ES_METALICO.test(texto);
}
function dentro(partida: Partida, p: Personaje, c: Combatiente, metros: number, que: string): void {
  const d = distanciaPlano(partida, p.nombre, c.nombre);
  if (d && d.metros > metros + 0.05) throw new Error(`${c.nombre} está a ${Math.round(d.metros * 10) / 10} m de ${p.nombre}: ${que} llega a ${String(metros).replace(".", ",")} m.`);
}
function lista(objetivo?: string, objetivos?: string[]): string[] { return [...new Set([...(objetivos ?? []), ...(objetivo ? [objetivo] : [])].map((x) => x.trim()).filter(Boolean))]; }

/** Gancho de usar_recurso para los artefactos y Reparar (lanza un Error, y por tanto no gasta el uso, si algo no vale). */
export function rasgoConObjetivoArtificiero(partida: Partida, p: Personaje, recurso: string, objetivo: string | undefined, opcion: string | undefined, objetivos: string[] | undefined): string | undefined {
  if (!esArtificiero(p)) return undefined;
  if (recurso === R_REPARAR) return reparar(partida, p, objetivo);
  if (recurso === R_GRANADA) return granada(partida, p, lista(objetivo, objetivos));
  if (recurso === R_ANCLA) return ancla(partida, p, objetivo, opcion);
  if (recurso === R_PULSO) return pulso(partida, p, lista(objetivo, objetivos), opcion);
  if (recurso === R_TORRETA) return torreta(partida, p, objetivo);
  return undefined;
}

function reparar(partida: Partida, p: Personaje, objetivo: string | undefined): string {
  const t = tirar(AJUSTE.repararDado);
  const cura = curaReparar(p, t.total);
  const a = p.automata;
  const esAutomata = !objetivo || (!!a && norm(objetivo) === norm(a.nombre));
  if (esAutomata) {
    if (!a) throw new Error(`${p.nombre} aún no tiene autómata (artificiero {accion: automata_crear}). Si quiere reparar otra cosa, di el objetivo.`);
    const max = pvAutomata(p.nivel);
    if (a.pv >= max && !a.inutil) throw new Error(`${a.nombre} no está dañado (${a.pv}/${max}): no se gasta el uso.`);
    const antes = a.pv;
    a.pv = Math.min(max, a.pv + cura);
    const repuesto = a.inutil ? " Vuelve a funcionar." : "";
    delete a.inutil;
    return `🔧 ${p.nombre} repara a ${a.nombre}: ${AJUSTE.repararDado} [${t.total}] + INT → +${a.pv - antes} PV (${a.pv}/${max}).${repuesto}`;
  }
  const pieza = /\(dañado\)\s*$/i.test(objetivo!);
  if (pieza) {
    for (const q of Object.values(partida.personajes)) {
      const i = q.inventario.findIndex((x) => norm(x) === norm(objetivo!));
      if (i >= 0) { const nuevo = q.inventario[i].replace(/\s*\(dañado\)\s*$/i, ""); q.inventario[i] = nuevo; return `🔧 ${p.nombre} repara «${nuevo}» (${q.nombre}): ya no está dañado.`; }
    }
    throw new Error(`Nadie lleva «${objetivo}» en el inventario: pasa el nombre completo de la pieza dañada, p. ej. «Espada larga (dañado)».`);
  }
  const c = localizar(partida, objetivo!);
  if (c.tipo === "pj") throw new Error(`${c.nombre} es una persona, no un ingenio: Reparar solo cura a su autómata, a constructos y a piezas de equipo (para una persona, Medicina o magia).`);
  if (!esMetalico(c) && !/constructo|aut[oó]mata|golem|gólem|mec[aá]nic/i.test(c.tipo === "criatura" ? `${c.j.definicion.nombre} ${c.j.definicion.descripcion}` : c.nombre)) throw new Error(`${c.nombre} no parece un constructo: Reparar solo cura a constructos y autómatas (el DM puede afirmarlo con otra ficha).`);
  if (c.tipo === "criatura") { const antes = c.j.pv; c.j.pv = Math.min(c.j.pv_max, c.j.pv + cura); return `🔧 ${p.nombre} repara a ${c.nombre}: ${AJUSTE.repararDado} [${t.total}] + INT → +${c.j.pv - antes} PV (${c.j.pv}/${c.j.pv_max}).`; }
  if (c.n.pv === undefined) throw new Error(`${c.nombre} no tiene PV registrados: lleva tú su reparación.`);
  const antes = c.n.pv; c.n.pv = Math.min(c.n.pv_max ?? c.n.pv + cura, c.n.pv + cura);
  return `🔧 ${p.nombre} repara a ${c.nombre}: ${AJUSTE.repararDado} [${t.total}] + INT → +${c.n.pv - antes} PV (${c.n.pv}/${c.n.pv_max ?? "?"}).`;
}

function granada(partida: Partida, p: Personaje, nombres: string[]): string {
  if (!nombres.length) throw new Error(`${R_GRANADA}: di a quiénes alcanza (objetivos: hasta ${objetivosGranada}, en un radio de 3 m).`);
  if (nombres.length > objetivosGranada) throw new Error(`${R_GRANADA}: alcanza a ${objetivosGranada} objetivos como mucho.`);
  const blancos = nombres.map((n) => localizar(partida, n));
  for (const c of blancos) { if (!vivoC(c)) throw new Error(`${c.nombre} ya no está en pie.`); dentro(partida, p, c, 18, "el brazo de lanzar"); }
  const cd = cdIngenio(p), dados = dadosGranada(p.nivel, p);
  const t = tirar(`${dados}d6`);
  const log = [`💥 ${R_GRANADA} de ${p.nombre}: ${dados}d6 de fuego, salvación de DES (CD ${cd}): ${describir(t)}.`];
  for (const c of blancos) {
    const esquiva = !!partida.combate && !!turnoDe(partida, c.nombre).esquiva;
    const s = salvar(c, "des", cd, { motivo: esquiva ? "esquiva" : undefined, contra: "granada de ceniza", extra: bonoCobertura(coberturaFrente(partida, c.nombre, p.nombre)) });
    log.push(`· ${c.nombre}: ${s.texto}${s.exito ? " (mitad de daño)" : ""}`);
    const r = danarA(partida, c, t.total, "fuego", { mitad: s.exito, magico: false });
    for (const l of r.lineas) log.push(`  ${l.split("\n").join("\n  ")}`);
    if (!s.exito && r.final > 0 && vivoC(c) && !(c.tipo === "criatura" && c.j.definicion.sinEstados)) {
      const e = estadoPorDano({ partida, objetivo: c, atacante: { tipo: "pj", nombre: p.nombre, p }, tipo: "fuego", final: r.final, cd });
      for (const l of e.lineas) log.push(`  ${l.split("\n").join("\n  ")}`);
    }
  }
  return log.join("\n");
}

const ESTADO_ANCLA: DefEstado = { emoji: "🧲", salva: "fue", normal: [{ condicion: "retenido", duracion: 2 }] };
const ESTADO_PULSO: DefEstado = { emoji: "⚡", salva: "con", normal: [{ condicion: "aturdido", duracion: "breve" }] };

function ancla(partida: Partida, p: Personaje, objetivo: string | undefined, opcion: string | undefined): string {
  if (!objetivo) throw new Error(`${R_ANCLA}: di a qué objetivo metálico engancha (objetivo).`);
  const c = localizar(partida, objetivo);
  if (c.nombre === p.nombre) throw new Error(`${p.nombre} no puede anclarse a sí mismo.`);
  if (!vivoC(c)) throw new Error(`${c.nombre} ya no está en pie.`);
  if (!esMetalico(c, opcion)) throw new Error(`${c.nombre} no es metálico (el ancla solo agarra hierro, acero, armaduras, constructos…). Si el DM decide que sí, usa opcion: metalico; el uso no se ha gastado.`);
  dentro(partida, p, c, 18, "el ancla magnética");
  const cd = cdIngenio(p);
  const e = estadoPorDano({ partida, objetivo: c, atacante: { tipo: "pj", nombre: p.nombre, p }, tipo: "eléctrico", final: 0, cd, efecto: `el ancla magnética de ${p.nombre}`, etiqueta: "anclado", def: ESTADO_ANCLA });
  return `🧲 ${R_ANCLA} de ${p.nombre} sobre ${c.nombre} (FUE, CD ${cd}): si falla, queda retenido 2 asaltos y ${p.nombre} lo jala hasta 4,5 m hacia sí (muévelo con plano).\n${e.lineas.join("\n") || `${c.nombre} no sufre efecto.`}`;
}

function pulso(partida: Partida, p: Personaje, nombres: string[], opcion: string | undefined): string {
  if (!nombres.length) throw new Error(`${R_PULSO}: di a quiénes alcanza (objetivos: hasta 2 no vivos o metálicos a 9 m).`);
  if (nombres.length > 2) throw new Error(`${R_PULSO}: alcanza a 2 objetivos como mucho.`);
  const blancos = nombres.map((n) => localizar(partida, n));
  for (const c of blancos) {
    if (!vivoC(c)) throw new Error(`${c.nombre} ya no está en pie.`);
    if (!esMetalico(c, opcion)) throw new Error(`${c.nombre} no es un no vivo ni va de metal: el pulso no le hace nada (con opcion: metalico, si el DM lo decide). El uso no se ha gastado.`);
    dentro(partida, p, c, 9, "el pulso eléctrico");
  }
  const cd = cdIngenio(p);
  const log = [`⚡ ${R_PULSO} de ${p.nombre} (CON, CD ${cd}):`];
  for (const c of blancos) {
    const e = estadoPorDano({ partida, objetivo: c, atacante: { tipo: "pj", nombre: p.nombre, p }, tipo: "eléctrico", final: 0, cd, efecto: `el pulso eléctrico de ${p.nombre}`, etiqueta: "aturdido", def: ESTADO_PULSO });
    log.push(e.lineas.join("\n") || `· ${c.nombre} no sufre efecto.`);
  }
  return log.join("\n");
}

function torreta(partida: Partida, p: Personaje, objetivo: string | undefined): string {
  if (!partida.combate) throw new Error(`${R_TORRETA}: se despliega en combate (fuera de él no hay a quién disparar).`);
  if (!objetivo) throw new Error(`${R_TORRETA}: di su blanco (objetivo).`);
  if (p.torreta) throw new Error(`${p.nombre} ya tiene una torreta desplegada (${p.torreta.asaltos} asalto(s) más).`);
  const c = localizar(partida, objetivo);
  if (c.tipo === "pj") throw new Error(`${c.nombre} es un aliado: elige un enemigo.`);
  if (!vivoC(c)) throw new Error(`${c.nombre} ya no está en pie.`);
  dentro(partida, p, c, 36, "la torreta");
  p.torreta = { asaltos: AJUSTE.torretaAsaltos, objetivo: c.nombre };
  return `🗼 ${p.nombre} planta la torreta de campaña: ${AJUSTE.torretaDado} perforante automático contra ${c.nombre} al inicio de cada asalto durante ${AJUSTE.torretaAsaltos} asaltos (siguiente_asalto lo aplica solo).`;
}

/** siguiente_asalto: cada torreta desplegada dispara a su blanco; sin blanco en pie, se recoge. */
export function pasarAsaltoTorreta(partida: Partida): string[] {
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) {
    const t = p.torreta;
    if (!t) continue;
    let c: Combatiente | undefined;
    try { c = localizar(partida, t.objetivo, true); } catch { c = undefined; }
    if (!c || !vivoC(c) || p.pv <= 0) { delete p.torreta; out.push(`🗼 La torreta de ${p.nombre} se queda sin blanco y se recoge.`); continue; }
    const d = tirar(AJUSTE.torretaDado);
    const r = danarA(partida, c, d.total, "perforante", { magico: false });
    out.push(`🗼 Torreta de ${p.nombre} → ${c.nombre}: ${AJUSTE.torretaDado} [${d.total}] perforante.\n  ${r.lineas.join("\n  ")}`);
    t.asaltos -= 1;
    if (t.asaltos <= 0) { delete p.torreta; out.push(`🗼 La torreta de ${p.nombre} se queda sin cargas.`); }
  }
  return out;
}

// ------------------------------------------------------------------ la herramienta `artificiero`
export interface DatosArtificiero {
  quien: string;
  accion: "ver" | "infundir" | "quitar" | "planos" | "competencias" | "automata_crear" | "automata_atacar" | "automata_arma" | "automata_desarmar" | "fusionar" | "separar";
  plano?: string; objeto?: string; portador?: string; tipo?: string;
  planos?: string[]; competencias?: string[]; pericias?: string[];
  nombre?: string; objetivo?: string;
}

const ES_DEFENSA = /escudo|rodela|adarga|armadura|cuero|escamas|coraza|cota|placas|gambes|brigantina|loriga|pieles|yelmo|almófar|almofar|hábito|habito|vendajes|cilicio/i;
const ES_CALZADO = /botas|calzas|sandalias|zapatos|grebas|sandalia/i;
const ES_CABEZA = /yelmo|casco|capucha|gorro|lente|anteojos|monóculo|monoculo|gafas|visera|almófar|almofar/i;
function encaja(sobre: string, item: string): boolean {
  if (sobre === "arma") return !!reconocerArma(item) && !/escudo|rodela|adarga/i.test(item);
  if (sobre === "defensa") return ES_DEFENSA.test(item);
  if (sobre === "calzado") return ES_CALZADO.test(item);
  return ES_CABEZA.test(item);
}
const activasDe = (partida: Partida, p: Personaje): { portador: Personaje; i: Infusion }[] =>
  Object.values(partida.personajes).flatMap((q) => infusionesDe(q).filter((i) => i.por === p.nombre).map((i) => ({ portador: q, i })));

export function accionArtificiero(partida: Partida, d: DatosArtificiero): string {
  const p = artificiero(partida, d.quien);
  switch (d.accion) {
    case "ver": return textoArtificiero(p).trim() + `\nPlanos disponibles: ${PLANOS.map((x) => `${x.nombre} (${x.sobre}: ${x.efecto})`).join("; ")}.`;
    case "planos": {
      if (!d.planos?.length) throw new Error(`Di los planos que conoce (planos: [...], hasta ${planosMax(p.nivel)}): ${PLANOS.map((x) => x.id).join(", ")}.`);
      const ids = d.planos.map((x) => planoDe(x)?.id);
      if (ids.some((x) => !x)) throw new Error(`Plano desconocido en ${d.planos.join(", ")}. Planos: ${PLANOS.map((x) => `${x.id} (${x.nombre})`).join(", ")}.`);
      if (new Set(ids).size !== ids.length) throw new Error("No repitas planos.");
      if (ids.length > planosMax(p.nivel)) throw new Error(`A nivel ${p.nivel} conoce ${planosMax(p.nivel)} planos como mucho.`);
      p.planos = ids as string[];
      return `${p.nombre} conoce ahora: ${planosConocidos(p).map((x) => planoDe(x)!.nombre).join(", ")}.`;
    }
    case "competencias": {
      const mal = errorCompetencias(p, d.competencias, d.pericias);
      if (mal) throw new Error(`${p.nombre}: ${mal}`);
      if (d.competencias) p.competencias_art = [...d.competencias];
      if (d.pericias) p.pericias_art = [...d.pericias];
      return `${p.nombre}: competencias de oficio ${competenciasExtra(p).join(", ")} (además de las fijas)${periciasArtificiero(p).length ? `; pericia en ${periciasArtificiero(p).join(", ")}` : ""}.`;
    }
    case "infundir": {
      const no = sinPoder(p); if (no) throw new Error(`${no}: no puede infundir.`);
      if (partida.combate) throw new Error("Infundir lleva una hora de trabajo: se hace fuera de combate (en un descanso corto, por ejemplo).");
      if (!d.plano) throw new Error(`Di el plano (plano): ${planosConocidos(p).map((x) => planoDe(x)!.nombre).join(", ")}.`);
      const def = planoDe(d.plano);
      if (!def) throw new Error(`«${d.plano}» no es un plano. Planos: ${PLANOS.map((x) => `${x.id} (${x.nombre})`).join(", ")}.`);
      if (!planosConocidos(p).includes(def.id)) throw new Error(`${p.nombre} no conoce el plano ${def.nombre}; conoce: ${planosConocidos(p).map((x) => planoDe(x)!.nombre).join(", ")} (artificiero {accion: planos} los cambia).`);
      if (!d.objeto) throw new Error("Di el objeto (objeto): una pieza del inventario de quien la lleva.");
      const por = buscarPj(partida, d.portador ?? p.nombre);
      if (por.condiciones.includes("muerto")) throw new Error(`${por.nombre} está muerto.`);
      const item = por.inventario.find((x) => norm(x) === norm(d.objeto!)) ?? por.inventario.find((x) => norm(x).includes(norm(d.objeto!)));
      if (!item) throw new Error(`${por.nombre} no lleva «${d.objeto}» en el inventario.`);
      if (!encaja(def.sobre, item)) throw new Error(`${def.nombre} va sobre ${def.sobre === "arma" ? "un arma" : def.sobre === "defensa" ? "una armadura o un escudo" : def.sobre === "calzado" ? "unas botas o calzas" : "un yelmo, casco o lente"}: «${item}» no lo es.`);
      let tipo: string | undefined;
      if (def.id === "coraza_resonancia") {
        tipo = TIPOS_RESONANCIA.find((x) => norm(x) === norm(d.tipo ?? "") || (norm(x) === "electrico" && /rayo/.test(norm(d.tipo ?? ""))));
        if (!tipo) throw new Error(`Coraza de resonancia: elige el tipo de daño (tipo): ${TIPOS_RESONANCIA.join(", ")}.`);
      }
      const activas = activasDe(partida, p);
      if (activas.some((a) => a.portador === por && norm(a.i.objeto) === norm(item))) throw new Error(`«${item}» ya lleva una infusión: quítala antes (accion: quitar).`);
      if (activas.length >= cupoInfusionesDe(p)) throw new Error(`${p.nombre} ya sostiene ${activas.length} infusiones (cupo ${cupoInfusionesDe(p)} a nivel ${p.nivel}): ${activas.map((a) => `${planoDe(a.i.plano)!.nombre} en ${a.i.objeto}`).join(", ")}. Quita una (accion: quitar) antes de infundir otra.`);
      (por.infusiones ??= []).push({ plano: def.id, objeto: item, por: p.nombre, ...(tipo ? { tipo } : {}), mas: p.nivel });
      if (partida.reloj) partida.reloj.segundos += 3600;
      return `⚙ ${p.nombre} infunde ${def.nombre} en «${item}» (${por.nombre}): ${def.efecto}${tipo ? ` (${tipo})` : ""}. Dura hasta el próximo descanso largo. Lleva 1 hora de reloj. Infusiones activas: ${activas.length + 1}/${cupoInfusionesDe(p)}.`;
    }
    case "quitar": {
      const activas = activasDe(partida, p);
      const a = activas.find((x) => (!d.objeto || norm(x.i.objeto).includes(norm(d.objeto))) && (!d.plano || x.i.plano === planoDe(d.plano)?.id) && (!d.portador || x.portador.nombre === buscarPj(partida, d.portador).nombre));
      if (!a) throw new Error(`${p.nombre} no sostiene esa infusión. Activas: ${activas.map((x) => `${planoDe(x.i.plano)!.nombre} en ${x.i.objeto} (${x.portador.nombre})`).join(", ") || "ninguna"}.`);
      a.portador.infusiones = (a.portador.infusiones ?? []).filter((x) => x !== a.i);
      if (!a.portador.infusiones.length) delete a.portador.infusiones;
      return `⚙ ${p.nombre} retira ${planoDe(a.i.plano)!.nombre} de «${a.i.objeto}» (${a.portador.nombre}). Infusiones activas: ${activas.length - 1}/${cupoInfusionesDe(p)}.`;
    }
    case "automata_crear": {
      if (p.automata) throw new Error(`${p.nombre} ya tiene a ${p.automata.nombre}.`);
      const nombre = d.nombre?.trim() || "Autómata de ceniza";
      p.automata = { nombre, pv: pvAutomata(p.nivel) };
      return `🤖 ${p.nombre} activa a ${nombre}, su autómata de ceniza (${pvAutomata(p.nivel)} PV, CA ${caAutomata(p.nivel)}, ${NOMBRE_GOLPE_AUTOMATA} ${dadoAutomata(p.nivel)} + INT). Actúa con la acción adicional de ${p.nombre}; Reparar lo cura; puede fusionarse con él como armadura.`;
    }
    case "automata_atacar": {
      const a = p.automata;
      if (!a) throw new Error(`${p.nombre} no tiene autómata (artificiero {accion: automata_crear}).`);
      if (!automataEnPie(p)) throw new Error(`${a.nombre} está inutilizado: repáralo (usar_recurso Reparar).`);
      if (a.fusionado) throw new Error(`${a.nombre} está fusionado con ${p.nombre} y no actúa por su cuenta: sepáralo primero (accion: separar).`);
      const no = sinPoder(p); if (no) throw new Error(`${no}: su autómata no recibe órdenes.`);
      if (!d.objetivo) throw new Error("Di el objetivo (objetivo). El autómata debe estar junto a él: muévelo con plano si hace falta.");
      const m = mod(valor(p, "int"));
      const arma = a.arma ? datosArma(a.arma) : undefined;
      const dado = arma && mediaDado(arma.dado) > mediaDado(dadoAutomata(p.nivel)) ? arma.dado : dadoAutomata(p.nivel); // con arma, el mayor de su dado y el del pistón
      const tipoGolpe: "contundente" | "cortante" | "perforante" = arma && dado === arma.dado ? arma.tipo : "contundente";
      const r = atacar(partida, { atacante: p.nombre, objetivo: d.objetivo, arma: `${a.nombre}: ${a.arma ?? NOMBRE_GOLPE_AUTOMATA}`, atributo: "int", dano: `${dado}${m >= 0 ? "+" : ""}${m}`, tipo_dano: tipoGolpe, adicional_racial: `Autómata de ceniza (${a.nombre})`, sin_contar: true });
      let extra = "";
      if (a.arma && puedeArmarAutomata(p)) { // golpe adicional del arma: un segundo golpe del mismo dado, sin INT (si el blanco ya cayó, no hay más)
        const ob = estaPresente(partida, d.objetivo) ? localizar(partida, d.objetivo) : null, pv = ob && (ob.tipo === "pj" ? ob.p.pv : ob.tipo === "criatura" ? ob.j.pv : ob.n.pv);
        if (!ob || (pv != null && pv <= 0)) extra = `\n⚔ ${NOMBRE_GOLPE_ADICIONAL}: el blanco ya no está en pie.`;
        else { const r2 = atacar(partida, { atacante: p.nombre, objetivo: d.objetivo, arma: `${a.nombre}: ${NOMBRE_GOLPE_ADICIONAL} (${a.arma})`, atributo: "int", dano: arma?.dado ?? dado, tipo_dano: arma?.tipo ?? "contundente", sin_contar: true }); extra = `\n⚔ ${NOMBRE_GOLPE_ADICIONAL} del arma:\n${r2.texto}`; }
      }
      return `🤖 ${a.nombre} golpea por orden de ${p.nombre} (acción adicional; ataque con competencia + INT):\n${r.texto}${extra}`;
    }
    case "automata_arma": {
      const a = p.automata;
      if (!a) throw new Error(`${p.nombre} no tiene autómata (artificiero {accion: automata_crear}).`);
      if (!reglasClasesNuevas(p)) throw new Error("Armar al autómata es de las partidas nuevas: esta partida no usa esa regla.");
      if (!puedeArmarAutomata(p)) throw new Error(`Armar al autómata llega en el nivel ${NIVEL_ARMA_AUTOMATA} (${p.nombre} es de nivel ${p.nivel}).`);
      if (partida.combate) throw new Error("Equipar un arma al autómata lleva un rato: se hace fuera de combate.");
      if (a.arma) throw new Error(`${a.nombre} ya lleva ${a.arma}: quítasela antes (accion: automata_desarmar).`);
      if (!d.objeto) throw new Error("Di el arma (objeto): una pieza del inventario del Artificiero.");
      const i = p.inventario.findIndex((x) => norm(x) === norm(d.objeto!)) >= 0 ? p.inventario.findIndex((x) => norm(x) === norm(d.objeto!)) : p.inventario.findIndex((x) => norm(x).includes(norm(d.objeto!)));
      if (i < 0) throw new Error(`${p.nombre} no lleva «${d.objeto}» en el inventario.`);
      const item = p.inventario[i];
      if (!reconocerArma(item) || /escudo|rodela|adarga|ballesta|arco|virote|flecha/i.test(item)) throw new Error(`«${item}» no es un arma de cuerpo a cuerpo que el autómata pueda empuñar.`);
      p.inventario.splice(i, 1); a.arma = item;
      const da = datosArma(item);
      return `🤖 ${a.nombre} empuña ${item} (sale del inventario de ${p.nombre}). Golpea con ${da && mediaDado(da.dado) > mediaDado(dadoAutomata(p.nivel)) ? da.dado : dadoAutomata(p.nivel)} + INT y, con cada orden, hace además un ${NOMBRE_GOLPE_ADICIONAL} con ${da?.dado ?? "su dado"} (sin INT). Si cae, el arma sigue en sus manos hasta que lo repares; ${p.nombre} la recupera con automata_desarmar.`;
    }
    case "automata_desarmar": {
      const a = p.automata;
      if (!a?.arma) throw new Error(`${p.nombre} no tiene a su autómata armado.`);
      p.inventario.push(a.arma); const arma = a.arma; delete a.arma;
      return `🤖 ${a.nombre} entrega ${arma}: vuelve al inventario de ${p.nombre}.`;
    }
    case "fusionar": {
      if (!puedeFusionar(p)) throw new Error(`La fusión llega en el nivel ${NIVEL_FUSION} (${p.nombre} es de nivel ${p.nivel}): hasta entonces el autómata ataca o espera a su lado.`);
      const a = p.automata;
      if (!a) throw new Error(`${p.nombre} no tiene autómata (artificiero {accion: automata_crear}).`);
      if (!automataEnPie(p)) throw new Error(`${a.nombre} está inutilizado: Reparar primero.`);
      if (a.fusionado) throw new Error(`${p.nombre} ya está fusionado con ${a.nombre}.`);
      const no = sinPoder(p); if (no) throw new Error(`${no}.`);
      gastarAdicional(partida, p, "Fusionar");
      a.fusionado = true;
      return `⚙ ${p.nombre} se funde con ${a.nombre} y lo lleva puesto como armadura (el autómata debe estar a su lado: lo confirma el DM): CA ${caFusion(p)} (cuenta como armadura media; no cuenta otra armadura de cuerpo, sí el escudo). El daño que reciba va primero a los PV del autómata (${a.pv}/${pvAutomata(p.nivel)}). Fusionado, ${a.nombre} no actúa por su cuenta.`;
    }
    case "separar": {
      const a = p.automata;
      if (!a?.fusionado) throw new Error(`${p.nombre} no está fusionado.`);
      gastarAdicional(partida, p, "Separar");
      a.fusionado = false;
      return `⚙ ${p.nombre} se separa de ${a.nombre} (${a.pv}/${pvAutomata(p.nivel)} PV). Recupera su armadura de siempre y el autómata vuelve a actuar por su cuenta.`;
    }
  }
}

function gastarAdicional(partida: Partida, p: Personaje, que: string): void {
  if (!partida.combate) return;
  const t = turnoDe(partida, p.nombre);
  if (t.adicional) throw new Error(`${p.nombre} ya usó su acción adicional este asalto (${t.adicional}): ${que} es una acción adicional.`);
  t.adicional = que;
}

