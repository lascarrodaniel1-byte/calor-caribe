// Subclases del Flagelante: la mecánica (docs/FLAGELANTE_SUBCLASES.md, BALANCE §47). Las cifras y los predicados puros están en subclases_flagelante_base.ts.
// Se engancha a lo que ya existe: los recursos con usos (usar_recurso, descansos), el ataque (curación de la Merced), el plano (alcance, empuje) y los estados por daño.
import type { Partida, Personaje } from "./estado.js";
import { danarConTipo, perfilDePnj } from "./bestiario.js";
import { condsDe, localizar, retirarCaido, turnoDe, type Combatiente, type DatosAtaque, type ResultadoAtaque } from "./combate.js";
import { describir, tirar } from "./dados.js";
import { aplicarDano, notaDano } from "./danos.js";
import { cortarHemorragia } from "./heridas.js";
import { reconocer } from "./condiciones.js";
import { actualizarPlano, distanciaPlano } from "./espacio.js";
import { estadoPorDano, salvar } from "./estados.js";
import { bonoManiobra } from "./maniobras.js";
import { levantarse } from "./muerte.js";
import { RECURSOS_DINAMICOS, type DefRecurso } from "./recursos.js";
import { competencia, mod, signo, valor } from "./reglas.js";
import { NOMBRES_SUBCLASE, blancosRafaga, buscarElemento, buscarSubclase, dadoAliento, dadoBalsamo, dadoIntercesion, dadoRafaga, elementoDragon, manoPiadosa, metrosRemolino, puedeElegirSubclase, rangoSub, subclaseDe, usosAliento, usosBalsamo, usosFinta, usosIntercesion, usosRafaga, usosRemolino, alcanceAstral } from "./subclases_flagelante_base.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const cdSub = (p: Personaje) => 8 + competencia(p) + mod(valor(p, "sab"));

export const R_BALSAMO = "Bálsamo de dolor", R_INTERCESION = "Intercesión", R_RAFAGA = "Ráfaga astral", R_ALIENTO = "Aliento ascendente", R_FINTA = "Finta ebria", R_REMOLINO = "Remolino de borracho";

// ------------------------------------------------------------------ elegir la subclase (modificar_personaje {subclase, elemento?})
/** Fija la subclase del Flagelante (una sola vez, nivel 3+, solo partidas nuevas). Devuelve la línea de cambios. */
export function elegirSubclase(p: Personaje, subclase: string, elemento?: string): string {
  if (p.clase !== "Flagelante") throw new Error(`${p.nombre} no es un Flagelante: solo ellos tienen subclase.`);
  if (!puedeElegirSubclase(p)) throw new Error(p.reglas_subclases ? `${p.nombre} aún no puede elegir subclase (a partir del nivel 3).` : `${p.nombre} es de una partida empezada antes de las subclases: no las tiene.`);
  const id = buscarSubclase(subclase);
  if (!id) throw new Error(`Subclase desconocida «${subclase}». Elige una: ${Object.values(NOMBRES_SUBCLASE).join(", ")}.`);
  if (p.subclase) throw new Error(`${p.nombre} ya eligió la subclase ${NOMBRES_SUBCLASE[buscarSubclase(p.subclase)!]}: no se cambia (solo con magia o un rito extraordinario que decida la historia).`);
  const el = id === "dragon" ? (buscarElemento(elemento) ?? (elemento ? undefined : "fuego")) : undefined;
  if (id === "dragon" && !el) throw new Error(`Elemento desconocido «${elemento}»: fuego, frío, eléctrico, ácido o veneno.`);
  p.subclase = id;
  if (el) p.subclase_elemento = el; else delete p.subclase_elemento;
  return `subclase ${NOMBRES_SUBCLASE[id]}${el ? ` (${el})` : ""}`;
}

// ------------------------------------------------------------------ recursos con usos
const base = (nombre: string, max: (p: Personaje) => number, recarga: "corto" | "largo", adicional: boolean, efecto: string): DefRecurso => ({ nombre, desde: 1, max, recarga, adicional, efecto: (p) => `${p.nombre} ${efecto}` });
const OBJ = (como: string) => `usa ${como}: di el objetivo con usar_recurso.`;
const DEFS: DefRecurso[] = [
  base(R_BALSAMO, usosBalsamo, "corto", true, OBJ("el Bálsamo de dolor (objetivo: un aliado a su alcance)")),
  base(R_INTERCESION, usosIntercesion, "largo", false, OBJ("la Intercesión (objetivo: un aliado a 9 m; reacción)")),
  base(R_RAFAGA, usosRafaga, "corto", true, OBJ("la Ráfaga astral (objetivos: enemigos a 9 m)")),
  base(R_ALIENTO, usosAliento, "corto", false, OBJ("el Aliento ascendente (objetivos: enemigos a 6 m)")),
  base(R_FINTA, usosFinta, "corto", true, OBJ("la Finta ebria (objetivo: un enemigo a su alcance)")),
  base(R_REMOLINO, usosRemolino, "corto", true, OBJ("el Remolino de borracho (objetivo: un enemigo a su alcance)")),
];
/** Los recursos de la subclase que tiene ahora (los que tienen usos > 0 a su rango). */
RECURSOS_DINAMICOS.push((p) => (subclaseDe(p) ? DEFS.filter((d) => d.max(p) > 0) : []));

// ------------------------------------------------------------------ auxiliares de combatientes
const enPie = (c: Combatiente): boolean => (c.tipo === "pj" ? c.p.pv > 0 && !c.p.condiciones.includes("muerto") : c.tipo === "criatura" ? c.j.pv > 0 : (c.n.pv ?? 1) > 0);
const pvDe = (c: Combatiente): { pv: number; max: number } | undefined => (c.tipo === "pj" ? { pv: c.p.pv, max: c.p.pv_max } : c.tipo === "pnj" && c.n.pv !== undefined ? { pv: c.n.pv, max: c.n.pv_max ?? c.n.pv } : undefined);
const esAliado = (c: Combatiente): boolean => c.tipo === "pj" || (c.tipo === "pnj" && !!c.n.aliado);

/** Aliados heridos (sin contar a quien cura), el más herido primero (fracción de PV). `soloEnPie`: sin los caídos. */
function aliadosHeridos(partida: Partida, yo: Personaje, alcance: number, soloEnPie: boolean): Combatiente[] {
  const todos: Combatiente[] = [...Object.values(partida.personajes).filter((x) => x !== yo).map((p) => ({ tipo: "pj" as const, nombre: p.nombre, p })), ...Object.values(partida.combate?.pnj ?? {}).filter((n) => n.aliado).map((n) => ({ tipo: "pnj" as const, nombre: n.nombre, n }))];
  return todos.filter((c) => {
    const v = pvDe(c);
    if (!v || v.pv >= v.max || (c.tipo === "pj" && c.p.condiciones.includes("muerto")) || (soloEnPie && !enPie(c))) return false;
    const d = distanciaPlano(partida, yo.nombre, c.nombre);
    return !d || d.metros <= alcance;
  }).sort((a, b) => pvDe(a)!.pv / pvDe(a)!.max - pvDe(b)!.pv / pvDe(b)!.max);
}
/** Cura a un aliado (jugador o PNJ): sube PV, lo levanta del suelo y cierra su hemorragia si `cierra`. */
function curarAliado(c: Combatiente, cantidad: number, cierra: boolean): string {
  const v = pvDe(c);
  if (!v) return `${c.nombre} no lleva PV (cúralo tú).`;
  const antes = v.pv, nuevo = Math.min(v.max, v.pv + cantidad);
  const l: string[] = [];
  if (c.tipo === "pj") { c.p.pv = nuevo; if (antes <= 0) { const x = levantarse(c.p); if (x) l.push(x); } if (cierra && cortarHemorragia(c.p)) l.push("Su hemorragia se cierra."); }
  else if (c.tipo === "pnj") c.n.pv = nuevo;
  return `${c.nombre} recupera ${nuevo - antes} PV (${nuevo}/${v.max}).${l.length ? " " + l.join(" ") : ""}`;
}
const CURABLES = new Set(["envenenado", "asustado", "cegado", "aturdido", "ensordecido", "hechizado", "paralizado", "ralentizado", "quemado", "corroido"]);
/** Quita una condición de las curables (la primera que tenga); devuelve su nombre o "". */
function quitarUnaCondicion(c: Combatiente): string {
  const l = condsDe(c);
  const i = l.findIndex((x) => CURABLES.has(reconocer(x)?.id ?? ""));
  return i >= 0 ? l.splice(i, 1)[0] : "";
}
function cerca(partida: Partida, yo: Personaje, otro: string, metros: number, que: string): void {
  const d = distanciaPlano(partida, yo.nombre, otro);
  if (d && d.metros > metros + 0.05) throw new Error(`${otro} está a ${Math.round(d.metros * 10) / 10} m de ${yo.nombre}: ${que} llega a ${metros} m.`);
}
function exigirObjetivo(objetivo: string | undefined, rasgo: string): string {
  if (!objetivo) throw new Error(`${rasgo}: di el objetivo (objetivo: nombre).`);
  return objetivo;
}

// ------------------------------------------------------------------ Merced
/** Después de un golpe cuerpo a cuerpo que hiere: Mano piadosa cura al aliado más herido (una vez por asalto). */
export function golpePiadoso(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): string {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  const m = p && manoPiadosa(p);
  if (!p || !m || e.a_distancia || p.pv <= 0 || !partida.combate || !((r.dano ?? 0) > 0) || !["impacto", "critico", "roce"].includes(r.resultado ?? "")) return "";
  const t = turnoDe(partida, p.nombre);
  if (t.piedad) return "";
  const heridos = aliadosHeridos(partida, p, 9, true).slice(0, m.aliados);
  if (!heridos.length) return "";
  t.piedad = true;
  const lineas = heridos.map((c, i) => {
    const d = tirar(m.dado), cura = Math.max(1, Math.floor((d.total + (m.sab ? mod(valor(p, "sab")) : 0)) / (i ? 2 : 1)));
    return `${curarAliado(c, cura, false)} (${m.dado}${m.sab ? "+SAB" : ""}${i ? ", la mitad" : ""} ${describir(d)})`;
  });
  return `🕊 Mano piadosa (Merced): el golpe de ${p.nombre} reparte piedad. ${lineas.join(" ")}`;
}

function balsamo(partida: Partida, p: Personaje, objetivo: string | undefined): string {
  const c = localizar(partida, exigirObjetivo(objetivo, R_BALSAMO));
  if (!esAliado(c) || c.nombre === p.nombre) throw new Error(`${R_BALSAMO}: tiene que ser otro aliado.`);
  cerca(partida, p, c.nombre, 2, "su mano");
  const d = tirar(dadoBalsamo(p)), cura = d.total + Math.max(0, mod(valor(p, "sab")));
  const q = rangoSub(p) >= 4 ? 2 : 1;
  const quitadas = Array.from({ length: q }, () => quitarUnaCondicion(c)).filter(Boolean);
  return `🕊 ${R_BALSAMO}: ${p.nombre} toma el dolor de ${c.nombre} (${dadoBalsamo(p)}+SAB ${describir(d)}). ${curarAliado(c, cura, true)}${quitadas.length ? ` Se le quita: ${quitadas.join(", ")}.` : ""} Acción adicional.`;
}
function intercesion(partida: Partida, p: Personaje, objetivo: string | undefined): string {
  const c = localizar(partida, exigirObjetivo(objetivo, R_INTERCESION));
  if (!esAliado(c) || c.nombre === p.nombre) throw new Error(`${R_INTERCESION}: tiene que ser otro aliado.`);
  cerca(partida, p, c.nombre, 9, "la Intercesión");
  if (c.tipo === "pj" && c.p.condiciones.includes("muerto")) throw new Error(`${c.nombre} ha muerto: la piedad llega tarde.`);
  const t = turnoDe(partida, p.nombre);
  if (partida.combate && t.reaccion) throw new Error(`${p.nombre} ya usó su reacción este asalto.`);
  const d = tirar(dadoIntercesion(p)), cura = d.total + Math.max(0, mod(valor(p, "sab")));
  if (partida.combate) t.reaccion = true;
  return `🕊 ${R_INTERCESION}: ${p.nombre} se interpone entre ${c.nombre} y la muerte (${dadoIntercesion(p)}+SAB ${describir(d)}). ${curarAliado(c, cura, true)} Gasta su reacción.`;
}

// ------------------------------------------------------------------ daño en área con salvación (Ráfaga astral, Aliento ascendente)
function areaConSalvacion(partida: Partida, p: Personaje, d: { nombre: string; emoji: string; objetivos?: string[]; maxBlancos: number; alcance: number; atributo: "con" | "des"; dado: string; tipo: "fuerza" | ReturnType<typeof elementoDragon>; estado: boolean }): string {
  const nombres = [...new Set((d.objetivos ?? []).map((x) => x.trim()).filter(Boolean))];
  if (!nombres.length) throw new Error(`${d.nombre}: di a quiénes alcanza (objetivos: [nombres], hasta ${d.maxBlancos}).`);
  if (nombres.length > d.maxBlancos) throw new Error(`${d.nombre} alcanza como mucho a ${d.maxBlancos} blanco(s).`);
  const yo = localizar(partida, p.nombre);
  const blancos = nombres.map((n) => {
    const c = localizar(partida, n);
    if (c.tipo === "pj" || esAliado(c)) throw new Error(`${d.nombre}: ${c.nombre} es un aliado; elige a los enemigos.`);
    if (!enPie(c)) throw new Error(`${c.nombre} ya no está en pie.`);
    cerca(partida, p, c.nombre, d.alcance, d.nombre);
    return c;
  });
  const cd = cdSub(p), t = tirar(d.dado);
  const log = [`${d.emoji} ${d.nombre} de ${p.nombre} (salvación de ${d.atributo.toUpperCase()}, CD ${cd}): ${describir(t)} de ${d.tipo}${d.tipo === "fuerza" ? "" : " mágico"}.`];
  for (const c of blancos) {
    const s = salvar(c, d.atributo, cd, { contra: d.nombre.toLowerCase() });
    const falla = !s.exito, bruto = falla ? t.total : Math.floor(t.total / 2);
    log.push(`· ${c.nombre}: ${s.texto}${falla ? "" : " (mitad)"}`);
    let final = 0;
    if (c.tipo === "criatura") {
      const dt = danarConTipo(c.j, bruto, d.tipo, { magico: true }, partida.combate?.ronda ?? 0);
      final = dt.final; log.push(`  ${dt.texto}`);
      if (c.j.pv <= 0) { const dev = retirarCaido(partida, c.j); if (dev.length) log.push(`  Al morir, lo robado vuelve a sus dueños: ${dev.join(" ")}`); }
    } else if (c.tipo === "pnj") {
      const res = aplicarDano({ objetivo: perfilDePnj(c.n), cantidad: bruto, tipo: d.tipo, fuente: { magico: true } });
      final = res.final;
      if (c.n.pv !== undefined) { c.n.pv = Math.max(0, c.n.pv - final); log.push(`  ${c.nombre}: −${final} PV → ${c.n.pv}/${c.n.pv_max ?? "?"}${c.n.pv === 0 ? " — CAE." : ""}${notaDano(res.detalle)}`); }
      else log.push(`  ${c.nombre} recibe ${final} de daño (lleva tú sus PV).`);
    }
    if (d.estado && falla && final > 0 && enPie(c) && !(c.tipo === "criatura" && c.j.definicion.sinEstados)) for (const l of estadoPorDano({ partida, objetivo: c, atacante: yo, tipo: d.tipo as never, final, cd }).lineas) log.push(`  ${l.split("\n").join("\n  ")}`);
  }
  return log.join("\n");
}

// ------------------------------------------------------------------ Maestro borracho
/** Prueba enfrentada de Acrobacias del Flagelante contra Atletismo o Acrobacias del enemigo (el mejor de los dos). */
function enfrentada(partida: Partida, p: Personaje, c: Combatiente, rasgo: string): { gana: boolean; texto: string } {
  const yo = localizar(partida, p.nombre);
  const a = bonoManiobra(yo, "acrobacias"), atl = bonoManiobra(c, "atletismo"), acr = bonoManiobra(c, "acrobacias");
  const def = atl.bono >= acr.bono ? { ...atl, hab: "Atletismo" } : { ...acr, hab: "Acrobacias" };
  const ta = tirar(`1d20${signo(a.bono)}`), td = tirar(`1d20${signo(def.bono)}`);
  return { gana: ta.total > td.total, texto: `${rasgo}: ${p.nombre} tambalea (Acrobacias ${describir(ta)}) contra ${def.hab} de ${c.nombre} ${describir(td)}` };
}
function finta(partida: Partida, p: Personaje, objetivo: string | undefined, remolino: boolean): string {
  const rasgo = remolino ? R_REMOLINO : R_FINTA;
  const c = localizar(partida, exigirObjetivo(objetivo, rasgo));
  if (esAliado(c) || !enPie(c)) throw new Error(`${rasgo}: tiene que ser un enemigo en pie.`);
  cerca(partida, p, c.nombre, 2, "su alcance");
  const r = enfrentada(partida, p, c, rasgo);
  if (!r.gana) return `🍶 ${r.texto} → FALLA: ${c.nombre} no se deja engañar. Acción adicional.`;
  const l = [`🍶 ${r.texto} → ¡funciona! Su siguiente ataque contra ${c.nombre} tiene ventaja.`];
  if (partida.combate) turnoDe(partida, p.nombre).ayuda = { por: p.nombre, contra: c.nombre };
  if (remolino) {
    const grande = c.tipo === "criatura" && c.j.definicion.peligro >= 4;
    const m = metrosRemolino(p);
    if (grande) l.push(`${c.nombre} es demasiado pesado para moverlo: solo pierde el equilibrio.`);
    else if (partida.plano && distanciaPlano(partida, p.nombre, c.nombre)) l.push(actualizarPlano(partida, { mover: [{ nombre: c.nombre, de: p.nombre, metros: m }] }).split("\n")[0]);
    else l.push(`${p.nombre} lo desplaza ${m} m lejos de sí (muévelo en el plano).`);
  }
  return `${l.join("\n")} Acción adicional.`;
}

// ------------------------------------------------------------------ gancho de usar_recurso
/** Resuelve los rasgos de subclase que necesitan objetivo; undefined si el recurso no es de subclase. */
export function rasgoConObjetivoSubclase(partida: Partida, p: Personaje, recurso: string, objetivo: string | undefined, objetivos: string[] | undefined): string | undefined {
  const lista = objetivos ?? (objetivo ? [objetivo] : undefined);
  switch (recurso) {
    case R_BALSAMO: return balsamo(partida, p, objetivo);
    case R_INTERCESION: return intercesion(partida, p, objetivo);
    case R_FINTA: return finta(partida, p, objetivo, false);
    case R_REMOLINO: return finta(partida, p, objetivo, true);
    case R_RAFAGA: return areaConSalvacion(partida, p, { nombre: R_RAFAGA, emoji: "🌀", objetivos: lista, maxBlancos: blancosRafaga(p), alcance: 9, atributo: "con", dado: dadoRafaga(p), tipo: "fuerza", estado: false });
    case R_ALIENTO: return areaConSalvacion(partida, p, { nombre: R_ALIENTO, emoji: "🐉", objetivos: lista, maxBlancos: 3, alcance: 6, atributo: "des", dado: dadoAliento(p), tipo: elementoDragon(p), estado: true });
    default: return undefined;
  }
}

/** Alcance cuerpo a cuerpo extra del Yo astral (m) para quien ataca; 0 si no lo es. */
export function alcanceExtra(partida: Partida, atacante: string): number {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(atacante));
  return p ? alcanceAstral(p) : 0;
}
