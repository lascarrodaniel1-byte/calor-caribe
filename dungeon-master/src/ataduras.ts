// Ataduras y secuelas (docs/TRAMAS.md «Ataduras y secuelas»): cada arco dice por qué le toca a ESTE personaje, y lo cobrado deja huella.
// INTERRUPTOR POR PARTIDA `reglas_ataduras` (solo `nuevaPartida()` lo escribe): sin él, nada de esto existe (ni validaciones, ni líneas, ni campos en las firmas).
// Todo es INTERNO del DM: nunca sale en la página, en los avisos de la mesa ni en la narración. Del motor solo importa trasfondo.ts (puro) y TIPOS.
import type { Partida, Personaje } from "./estado.js";
import type { Arco, DatosTrama, Trama } from "./narrativa.js";
import { anadirGanchos, type TipoGancho } from "./trasfondo.js";

export const VERSION_REGLAS_ATADURAS = 1;
export const reglasAtaduras = (x?: { reglas_ataduras?: number }): boolean => (x?.reglas_ataduras ?? 0) >= 1;

export const TIPOS_ATADURA = ["suyo", "culpa", "acusado", "deuda", "busca", "cuerpo", "paga"] as const;
type TipoAtadura = (typeof TIPOS_ATADURA)[number];
export const TIPOS_SECUELA = ["usado", "venganza", "paga", "fichado", "testigo", "trato", "contacto", "fama", "rencor"] as const;
type TipoSecuela = (typeof TIPOS_SECUELA)[number];
/** Consecuencias pequeñas: se anotan, pero no quedan «pendientes». */
const LEVES: readonly string[] = ["contacto", "fama", "rencor"];
export const MAX_PENDIENTES = 3;
const MAX_HISTORIA = 40;
const MAX_SECUELAS = 24;

/** `pierde`: qué SUYO pierde si se va (con `paga`: qué cobra y para qué). */
export interface Atadura { pj: string; tipo: TipoAtadura; pierde: string; gancho?: string; secuela?: string }
export type EntradaSecuela = string | { texto: string; tipo?: TipoSecuela; pj?: string };
/** Una consecuencia con dueño de un trabajo ya cobrado. `viva` = pendiente de usarse. */
export interface Secuela { id: string; pj: string; texto: string; tipo?: TipoSecuela; viva?: boolean; gancho?: string }
/** Historial de arcos abiertos para la mezcla, los turnos y las repeticiones (lista vacía = arco libre). */
export interface ArcoAtado { arco: string; ata: { pj: string; tipo: TipoAtadura }[]; lo_suyo?: "salvado" | "perdido" }

const limpia = (t: string) => t.replace(/\s+/g, " ").trim();
const plano = (t: string) => limpia(t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""));
const recorta = (x: string, n: number) => (x.length > n ? x.slice(0, n - 1).trimEnd() + "…" : x);
const lista = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(", ")} o ${x[x.length - 1]}` : x[0] ?? "");
const activos = (p: Partida): Personaje[] => Object.values(p.personajes).filter((x) => !x.condiciones.includes("muerto"));

function hallarPj(partida: Partida, quien: string | undefined): Personaje | undefined {
  const q = plano(quien ?? "");
  if (!q) return undefined;
  const todos = activos(partida);
  return todos.find((x) => plano(x.nombre) === q || plano(x.jugador ?? "") === q) ?? (q.length >= 3 ? todos.find((x) => plano(x.nombre).includes(q)) : undefined);
}

// ---------------------------------------------------------------- ¿es concreto y se apoya en algo suyo?

const VACIO = /^(algo|alguien|desconocid[oa]s?|nada|no se sabe|se desconoce|misterio|por determinar|sin definir|tbd|n\/?a|\?+|\.+)\W*$/i;
const corto = (x: string) => x.length < 12 || x.split(" ").length < 2 || VACIO.test(x);
/** Palabras que no sirven de apoyo: artículos, verbos comodín y lo que vale para cualquiera (gente, pueblo, mundo…). */
const COMUNES = new Set("gente persona inocente pueblo mundo reino imperio aldea ciudad region todo toda vida muerte morir muere morira pierde perder perdera sufrir sufrira para pero porque cuando donde como desde hasta entre sobre este esta esos esas algo nada mucho poco otro otra tiene puede sera sido estar quien cual mientras ahora antes despues nunca siempre tambien solo cada aqui alli ellos ella unas unos cosa gran buen mismo".split(" "));
const raiz = (w: string) => (w.length > 5 && w.endsWith("es") ? w.slice(0, -2) : w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w);
const palabras = (t: string) => plano(t).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4).map(raiz).filter((w) => !COMUNES.has(w));

/** Todo lo «suyo» que el motor conoce: trasfondo, ganchos, objetos, notas, PNJ conocidos, promesas y hechos jugados. */
function apoyos(partida: Partida, p?: Personaje): Set<string> {
  const t = partida.trama;
  const textos = [
    p?.trasfondo ?? "", ...(p?.ganchos ?? []).map((g) => g.texto), ...(p?.inventario ?? []), p?.notas ?? "",
    ...Object.keys(partida.pnjs ?? {}), ...(partida.notas_mundo ?? []), ...(t?.pistas ?? []), ...(t?.cerrados ?? []).map((c) => c.desenlace),
    ...(t?.secuelas ?? []).map((s) => s.texto),
  ];
  const out = new Set(palabras(textos.join(" ")));
  if (p) for (const w of palabras(p.nombre)) out.delete(w);
  return out;
}
const seApoya = (texto: string, hay: Set<string>) => palabras(texto).some((w) => hay.has(w));

const GENERICO = /\binocentes\b|\b(gente|personas)\b.{0,25}\b(muer|morir|sufr|desaparec|peligr)|\b(morira|moriran|mueren|sufrira|sufriran)\b.{0,20}\b(gente|personas|vidas|muchos|todos)\b|\b(el|todo el|su) (pueblo|mundo|reino|imperio)\b|\bla (humanidad|paz|gente)\b|\bel (equilibrio|bien)\b|\b(muchas|miles de|cientos de) (vidas|muertes|victimas)\b|\btodos (morir|moriran|sufrir|perder)/;
const PROPIO = /\bsus? (?!(pueblo|mundo|reino|imperio|gente)\b)[a-zñ]{3,}/;
const CUERPO = /\b(oro|monedas?|dinero|mano|brazo|pierna|ojo|vida|sangre|salud|cara|casa|arma|caballo|cuerpo|equipo)\b/;
const ACUSADO = /\b(nombre|libertad|licencia|cuello|horca|inocencia|preso|presa|celda|hoguera)\b/;
const PAGA = /\d|\b(oro|plata|monedas?|paga|pago|cobr\w*|salario|recompensa)\b/;

/** `pierde`: "" = vale; si no, por qué se rechaza. Los genéricos sin nada suyo se rechazan; lo que solo no se reconoce, se avisa. */
function revisarPierde(partida: Partida, p: Personaje, a: Atadura): { error?: string; aviso?: string } {
  const v = limpia(a.pierde ?? "");
  const ej = a.tipo === "paga" ? "«40 po con los que paga su deuda»" : "«su hermano Ivo acaba en la horca» o «pierde su licencia de cazador»";
  if (corto(v)) return { error: `«pierde» de ${p.nombre} es vago o muy corto: di en una frase qué SUYO pierde si se va (p. ej. ${ej})` };
  const t = plano(v);
  const apoyado = seApoya(v, apoyos(partida, p));
  if (GENERICO.test(t) && !apoyado && !PROPIO.test(t)) return { error: `«pierde» de ${p.nombre} es genérico («${recorta(v, 50)}»): eso le pasa a cualquiera. Di qué SUYO pierde si se va (p. ej. ${ej})` };
  const propio = apoyado || !!a.gancho || (a.tipo === "cuerpo" && CUERPO.test(t)) || (a.tipo === "acusado" && ACUSADO.test(t)) || (a.tipo === "paga" && PAGA.test(t));
  return propio ? {} : { aviso: `⚠ «pierde» de ${p.nombre} no se apoya en nada suyo que conste (gancho, PNJ, objeto, promesa, hecho jugado): ánclalo o pídele al jugador UN dato; no inventes pasado que contradiga lo suyo.` };
}

const ENIGMA = /\b(algo|una sombra|un misterio|misterios[oa]|una puerta|una llave|un nombre mas|una fuerza|se vera|quien sabe|consecuencias|problemas)\b/;
/** Una secuela es una consecuencia con nombre y dueño, no un enigma. */
function revisarSecuela(partida: Partida, texto: string): { error?: string; aviso?: string } {
  const v = limpia(texto);
  const ej = "«los dos hermanos del muerto preguntan por Bruna en la posada»";
  if (corto(v) || /\?\s*$/.test(v)) return { error: `la secuela es vaga, corta o una pregunta: di en una frase qué le queda y quién lo trae (p. ej. ${ej})` };
  const conNombre = /[a-záéíóúñ,;] [A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}/.test(v) || seApoya(v, apoyos(partida));
  if (ENIGMA.test(plano(v)) && !conNombre) return { error: `la secuela «${recorta(v, 50)}» es un enigma, no una consecuencia: quién hace qué y por qué le llega (p. ej. ${ej})` };
  return conNombre ? {} : { aviso: "⚠ La secuela no nombra a nadie ni nada conocido: ponle nombre a quien la trae." };
}

const entrada = (s: EntradaSecuela | undefined): { texto: string; tipo?: TipoSecuela; pj?: string } | undefined => (s === undefined ? undefined : typeof s === "string" ? { texto: s } : s);

// ---------------------------------------------------------------- historia, turnos y mezcla

const historia = (t: Trama | undefined): ArcoAtado[] => t?.ataduras ?? [];
const atadosDe = (t: Trama | undefined, pj: string) => historia(t).flatMap((h) => h.ata.filter((a) => a.pj === pj));
/** Los personajes vivos con menos arcos atados. */
function aQuienToca(partida: Partida): Personaje[] {
  const pjs = activos(partida);
  if (!pjs.length) return [];
  const n = pjs.map((p) => atadosDe(partida.trama, p.nombre).length);
  const min = Math.min(...n);
  return pjs.filter((_, i) => n[i] === min);
}
/** ¿Cabe un arco libre? Nunca el primero ni el segundo, ni con otro libre entre los dos anteriores (como mucho uno de cada tres). */
const cabeLibre = (t: Trama | undefined) => { const h = historia(t); return h.length >= 2 && h.slice(-2).every((x) => x.ata.length); };
const vivas = (t: Trama | undefined) => (t?.secuelas ?? []).filter((s) => s.viva);
const hallarSecuela = (t: Trama | undefined, ref: string | undefined, pj?: string) =>
  ref ? (t?.secuelas ?? []).find((s) => s.id === plano(ref)) ?? (t?.secuelas ?? []).find((s) => s.gancho === plano(ref) && s.pj === pj) : undefined;

export interface Revision { errores: string[]; avisos: string[] }

/** Revisa la apertura de un arco ANTES de tocar nada: todos los fallos juntos, para que no cueste varias rondas. */
export function revisarApertura(partida: Partida, d: DatosTrama): Revision {
  const errores: string[] = [], avisos: string[] = [];
  const pjs = activos(partida);
  const t = partida.trama;
  const quita = d.cerrar_secuela ? 1 : 0;
  if (vivas(t).length - quita > MAX_PENDIENTES) errores.push(`hay ${vivas(t).length} secuelas pendientes (tope ${MAX_PENDIENTES}): apóyate en una o descártala con cerrar_secuela (${vivas(t).map((s) => s.id).join(", ")})`);
  if (!pjs.length) return { errores, avisos };
  const ata = d.ata ?? [];
  const toca = aQuienToca(partida);
  const aQuien = lista(toca.map((p) => p.nombre));
  if (ata.length && d.libre) errores.push("o ata o libre, no las dos");
  if (!ata.length && !d.libre) errores.push(`declara si ATA (ata: [{pj, tipo: ${TIPOS_ATADURA.join("|")}, pierde}]; toca ${aQuien}) o libre: true`);
  if (d.libre && !ata.length) {
    if (!historia(t).length) errores.push(`el primer arco siempre ata (ata: [{pj, tipo, pierde}])`);
    else if (!cabeLibre(t)) errores.push(`ahora no cabe un arco libre (como mucho uno de cada tres): ata a ${aQuien}`);
    else if (d.objetivo !== undefined && plano(d.objetivo) !== plano(t?.objetivo ?? "")) errores.push("la trama principal (la que fija el objetivo) siempre ata: usa ata");
  }
  if (!ata.length) return { errores, avisos };
  const elegidos: Personaje[] = [];
  for (const a of ata) {
    const p = hallarPj(partida, a.pj);
    if (!p) { errores.push(`ata: no hay ningún personaje vivo «${a.pj}» (${pjs.map((x) => x.nombre).join(", ")})`); continue; }
    if (elegidos.includes(p)) continue;
    elegidos.push(p);
    const r = revisarPierde(partida, p, a);
    if (r.error) errores.push(r.error);
    if (r.aviso) avisos.push(r.aviso);
    const previos = atadosDe(t, p.nombre);
    const otros = TIPOS_ATADURA.filter((x) => x !== a.tipo && x !== previos[previos.length - 1]?.tipo && x !== "suyo");
    if (previos[previos.length - 1]?.tipo === a.tipo) errores.push(`${p.nombre} ya fue atado por «${a.tipo}» la última vez: usa otro (${otros.join(", ")})`);
    else if (a.tipo === "suyo" && previos.slice(-3).some((x) => x.tipo === "suyo")) errores.push(`${p.nombre} ya tuvo a alguien suyo en peligro hace poco (una de cada cuatro): usa ${otros.join(", ")}`);
  }
  if (ata.every((a) => a.tipo === "paga")) {
    const s = ata.find((a) => a.secuela)?.secuela ?? (d.cerrar_arco ?? d.cerrar_hilo ? undefined : entrada(d.secuela)?.texto);
    const r = s === undefined ? { error: "solo con paga es la atadura más débil: añade en su entrada secuela (qué le dejará el trabajo DESPUÉS de cobrar, saliendo de lo que haga en él)" } : revisarSecuela(partida, s);
    if (r.error) errores.push(r.error);
    if (r.aviso) avisos.push(r.aviso);
  }
  if (pjs.length > 1 && elegidos.length && !elegidos.some((p) => toca.includes(p))) {
    const saltados = toca.filter((p) => (t?.saltos?.[p.nombre] ?? 0) >= 2);
    if (saltados.length) errores.push(`a ${lista(saltados.map((p) => p.nombre))} ya se le saltó dos veces: este arco tiene que atarle`);
    else avisos.push(`⚠ Tocaba atar a ${aQuien} (lleva menos arcos atados): que sea el próximo.`);
  }
  return { errores, avisos };
}

/** Una vez abierto el arco: guarda ataduras e historia, cuenta saltos, gasta secuelas y suma los ganchos citados a `vincula`. */
export function anotarApertura(partida: Partida, arco: Arco, d: DatosTrama): { log: string[]; vincula: { pj: string; gancho: string }[] } {
  const t = partida.trama!;
  const vincula = [...(d.vincula ?? [])];
  const log: string[] = [];
  const pjs = activos(partida);
  if (!pjs.length) return { log, vincula };
  const pendientes = vivas(t);
  const toca = aQuienToca(partida);
  const ata: Atadura[] = [];
  let apoyada = false;
  for (const a of d.ata ?? []) {
    const p = hallarPj(partida, a.pj);
    if (!p || ata.some((x) => x.pj === p.nombre)) continue;
    const s = hallarSecuela(t, a.gancho, p.nombre);
    const gancho = s ? s.gancho && s.pj === p.nombre ? s.gancho : undefined : a.gancho;
    if (s?.viva) { delete s.viva; apoyada = true; }
    if (gancho && !vincula.some((v) => hallarPj(partida, v.pj) === p && plano(v.gancho) === plano(gancho))) vincula.push({ pj: p.nombre, gancho });
    ata.push({ pj: p.nombre, tipo: a.tipo, pierde: recorta(limpia(a.pierde), 200), ...(a.secuela ? { secuela: recorta(limpia(a.secuela), 200) } : {}) });
  }
  if (ata.length) {
    arco.ata = ata;
    const prevista = d.cerrar_arco ?? d.cerrar_hilo ? undefined : entrada(d.secuela)?.texto; // al cerrar y abrir a la vez, la secuela es la del arco que se cierra
    if (prevista && ata.every((a) => a.tipo === "paga")) ata[0].secuela ??= recorta(limpia(prevista), 200);
  } else arco.libre = true;
  if (pjs.length > 1 && ata.length) {
    const t2 = (t.saltos ??= {});
    if (!ata.some((a) => toca.some((p) => p.nombre === a.pj))) for (const p of toca) t2[p.nombre] = (t2[p.nombre] ?? 0) + 1;
    for (const a of ata) delete t2[a.pj];
  }
  t.ataduras = [...historia(t), { arco: arco.nombre, ata: ata.map((a) => ({ pj: a.pj, tipo: a.tipo })) }].slice(-MAX_HISTORIA);
  if (ata.length) {
    log.push(`⛓ (interno) Ata a ${ata.map((a) => `${a.pj} (${a.tipo})`).join(", ")}. En ESTA narración cada uno tiene que RECONOCERLO: dirígete a él por su nombre y enséñale el lazo (un nombre que conoce, un objeto suyo, un dedo que lo señala); si solo lo sabes tú, no ata. Nunca digas que le ata. Si lo ignoran, «pierde» se cumple por pasos.`);
    if (pendientes.length && !apoyada) log.push(`⚠ Quedaba una secuela pendiente (${pendientes.map((s) => `${s.id} ${s.pj}`).join(", ")}): el arco atado debería apoyarse en ella (ata[].gancho: "${pendientes[0].id}") salvo que tengas otra razón.`);
  } else log.push("⛓ (interno) Arco libre: si lo ignoran, se resuelve sin ellos y sin castigo.");
  return { log, vincula };
}

/** Revisa el cierre: un arco con `paga` exige la secuela real (con dueño). */
export function revisarCierre(partida: Partida, arco: Arco, d: DatosTrama): Revision {
  const errores: string[] = [], avisos: string[] = [];
  const paga = (arco.ata ?? []).filter((a) => a.tipo === "paga" && hallarPj(partida, a.pj));
  const s = entrada(d.secuela);
  if (!s) {
    if (paga.length) errores.push(`secuela {texto, tipo: ${TIPOS_SECUELA.join("|")}, pj} (qué le queda a ${lista(paga.map((a) => a.pj))} después de cobrar, según lo que hizo${arco.ata!.find((a) => a.secuela)?.secuela ? `; preveías: «${recorta(arco.ata!.find((a) => a.secuela)!.secuela!, 80)}»` : ""})`);
  } else {
    const r = revisarSecuela(partida, s.texto);
    if (r.error) errores.push(r.error);
    if (r.aviso) avisos.push(r.aviso);
    const ultimo = [...(partida.trama?.secuelas ?? [])].reverse().find((x) => x.tipo)?.tipo;
    if (s.tipo && s.tipo === ultimo) errores.push(`la última secuela ya fue «${s.tipo}»: que esta sea de otro tipo (${TIPOS_SECUELA.filter((x) => x !== s.tipo).join(", ")})`);
    if (s.pj && !hallarPj(partida, s.pj)) errores.push(`secuela: no hay ningún personaje vivo «${s.pj}»`);
  }
  if (arco.ata?.length && !d.lo_suyo) avisos.push(`⚠ Di si lo que ${arco.ata.length > 1 ? "se jugaban" : "se jugaba"} (${arco.ata.map((a) => `${a.pj}: ${recorta(a.pierde, 50)}`).join("; ")}) se salvó o se perdió (lo_suyo).`);
  return { errores, avisos };
}

/** Anota una secuela: pendiente si pesa, y además como gancho de su dueño si le cabe (con 6 ganchos vive solo en la lista: no se pierde). */
function guardarSecuela(partida: Partida, p: Personaje, texto: string, tipo: TipoSecuela | undefined, pesa: boolean): string[] {
  const t = partida.trama!;
  const n = Math.max(0, ...(t.secuelas ?? []).map((s) => Number(s.id.slice(1)) || 0)) + 1;
  const s: Secuela = { id: `s${n}`, pj: p.nombre, texto: recorta(limpia(texto), 180), ...(tipo ? { tipo } : {}), ...(pesa ? { viva: true } : {}) };
  if (partida.reglas_trasfondo) {
    const g: TipoGancho = tipo === "venganza" || tipo === "rencor" ? "enemigo" : tipo === "paga" ? "deuda" : tipo === "contacto" ? "persona" : "secreto";
    const antes = p.ganchos?.length ?? 0;
    anadirGanchos(p, [{ tipo: g, texto: `Secuela: ${s.texto}` }]);
    if ((p.ganchos?.length ?? 0) > antes) s.gancho = p.ganchos![p.ganchos!.length - 1].id;
  }
  t.secuelas = [...(t.secuelas ?? []), s];
  while (t.secuelas.length > MAX_SECUELAS) { const i = t.secuelas.findIndex((x) => !x.viva); t.secuelas.splice(i < 0 ? 0 : i, 1); }
  const log = [`↪ (interno) Secuela ${s.id} de ${p.nombre}${s.viva ? " (pendiente)" : " (leve)"}: ${s.texto}${s.gancho ? ` [gancho ${s.gancho}]` : ""}. Que llegue como hecho, no como enigma.`];
  if (vivas(t).length > MAX_PENDIENTES) log.push(`⚠ ${vivas(t).length} secuelas pendientes (tope ${MAX_PENDIENTES}): usa o descarta una (trama {cerrar_secuela: id}) antes de abrir otro arco.`);
  return log;
}

export function anotarCierre(partida: Partida, arco: Arco, d: DatosTrama): string[] {
  const t = partida.trama!;
  const log: string[] = [];
  const h = [...historia(t)].reverse().find((x) => x.arco === arco.nombre);
  if (h && arco.ata && d.lo_suyo) h.lo_suyo = d.lo_suyo;
  const s = entrada(d.secuela);
  if (s) {
    const atados = arco.ata ?? [];
    const p = hallarPj(partida, s.pj) ?? hallarPj(partida, (atados.find((a) => a.tipo === "paga") ?? atados[0])?.pj) ?? activos(partida)[0];
    if (p) log.push(...guardarSecuela(partida, p, s.texto, s.tipo, !LEVES.includes(s.tipo ?? "")));
  }
  return log;
}

/** `trama {cerrar_secuela}`: usada en escena o descartada. */
export function quitarSecuela(partida: Partida, ref: string): string {
  const s = hallarSecuela(partida.trama, ref);
  if (!s || !s.viva) throw new Error(`No hay ninguna secuela pendiente «${ref}». Pendientes: ${vivas(partida.trama).map((x) => `${x.id} ${x.pj}: ${recorta(x.texto, 50)}`).join(" | ") || "ninguna"}.`);
  delete s.viva;
  return `↪ (interno) Secuela ${s.id} de ${s.pj} cerrada.`;
}

/** `trama {secuela}` sin abrir ni cerrar arco: la de un encargo o contrato ya cobrado. */
export function secuelaSuelta(partida: Partida, entra: EntradaSecuela): string[] {
  const t = partida.trama!, s = entrada(entra)!;
  const c = t.cobro_abierto;
  const p = hallarPj(partida, s.pj) ?? hallarPj(partida, c?.pj) ?? (activos(partida).length === 1 ? activos(partida)[0] : undefined);
  if (!p) throw new Error(`Falta a quién le toca la secuela: secuela {pj, tipo, texto} (${activos(partida).map((x) => x.nombre).join(", ")}).`);
  const r = revisarSecuela(partida, s.texto);
  if (r.error) throw new Error(`No se anota: ${r.error}.`);
  const pesa = (c ? c.pesa : true) && !LEVES.includes(s.tipo ?? "");
  delete t.cobro_abierto;
  return [...guardarSecuela(partida, p, s.texto, s.tipo, pesa), ...(r.aviso ? [r.aviso] : [])];
}

/**
 * Se cobra un contrato del tablón o un encargo suelto: el pago NUNCA se bloquea. Uno de cada dos (cuenta fija, sin azar) deja
 * secuela con peso; el otro, una consecuencia leve. Devuelve la nota para el DM ("" sin el interruptor).
 */
export function alCobrar(partida: Partida, quien: string | undefined, dada?: EntradaSecuela): string {
  const t = partida.trama;
  if (!reglasAtaduras(partida) || !t || !activos(partida).length) return "";
  const n = (t.cobros = (t.cobros ?? 0) + 1);
  const pesa = n % 2 === 1;
  const p = hallarPj(partida, entrada(dada)?.pj) ?? hallarPj(partida, quien) ?? activos(partida)[(n - 1) % activos(partida).length];
  t.cobro_abierto = { pj: p.nombre, pesa };
  const pide = pesa
    ? `deja secuela CON PESO para ${p.nombre}, salida de lo que hizo (usado, venganza, paga, fichado, testigo, trato)`
    : `deja una consecuencia LEVE para ${p.nombre} (fama, contacto o rencor menor)`;
  if (dada === undefined) return `↪ (interno) Cobro: ${pide}. Anótala en una línea: trama {secuela: {pj, tipo, texto}}. No toda paga es una trampa.`;
  try {
    return secuelaSuelta(partida, dada).join("\n");
  } catch (err) {
    return `⚠ (interno) El pago está hecho; la secuela no se anotó (${(err as Error).message}) Cobro: ${pide}.`;
  }
}

// ---------------------------------------------------------------- estado del DM

/** Lo que la línea de un arco abierto añade en el estado. */
export function textoAtadura(a: Arco): string {
  if (a.libre) return " | Libre";
  if (!a.ata?.length) return "";
  const s = a.ata.find((x) => x.secuela)?.secuela;
  return ` | Ata: ${a.ata.map((x) => `${x.pj} (${x.tipo}) pierde «${recorta(x.pierde, 48)}»`).join("; ")}${s ? ` | Secuela prevista: ${recorta(s, 48)}` : ""}`;
}

/** ¿Está por abrirse un arco? (ninguno abierto, o alguno en su desenlace, y hay sitio). */
export const tocaAbrir = (partida: Partida): boolean => {
  const a = partida.trama?.arcos ?? [];
  return !a.length || (a.length < 3 && a.some((x) => x.fase === "desenlace"));
};

/** Hasta dos líneas para el estado del DM (bloque Trama): qué toca ahora y las secuelas pendientes. "" sin interruptor o sin personajes. */
export function lineasAtaduras(partida: Partida): string {
  if (!reglasAtaduras(partida)) return "";
  const pjs = activos(partida);
  if (!pjs.length) return "";
  const t = partida.trama;
  const toca = lista(aQuienToca(partida).map((p) => p.nombre));
  const que = `ata a ${toca}${cabeLibre(t) ? " (o libre: true)" : ""}`;
  const ignoran = (t?.arcos ?? []).some((a) => a.ata) ? " · ignorado: «pierde» llega por pasos." : "";
  let linea: string;
  if (tocaAbrir(partida)) {
    const sin = aQuienToca(partida).filter((p) => !p.trasfondo && !p.ganchos?.length).map((p) => p.nombre);
    linea = `⛓ Al abrir arco: ${que} · ata: [{pj, tipo: ${TIPOS_ATADURA.join("|")}, pierde: qué SUYO pierde si se va}]; solo paga: + secuela${sin.length ? ` · ${sin.join(", ")} sin trasfondo: ata con lo jugado o pide UN dato` : ""}${ignoran}`;
  } else linea = `⛓ Próximo arco: ${que}${ignoran}`;
  const s = vivas(t);
  return s.length ? `${linea}\n↪ Secuelas pendientes: ${s.map((x) => `${x.id} ${x.pj} «${recorta(x.texto, 42)}»`).join("; ")}` : linea;
}

/** A quién atar el próximo arco y con qué (ganchos de su trasfondo o, si no trae, lo jugado), en una línea para el repaso. "" sin interruptor o sin personajes. */
export function conQueAtar(partida: Partida): string {
  if (!reglasAtaduras(partida)) return "";
  const toca = aQuienToca(partida);
  if (!toca.length) return "";
  const suyos = toca.filter((p) => p.ganchos?.length).map((p) => `${p.nombre}: ${p.ganchos!.slice(0, 3).map((g) => `${g.id} (${g.tipo}) «${recorta(g.texto, 90)}»`).join("; ")}`);
  return `ata: [{pj, tipo: ${TIPOS_ATADURA.join("|")}, pierde: qué SUYO y concreto pierde si se va, gancho?: id}] a ${lista(toca.map((p) => p.nombre))}. ${[...suyos, hechosParaAtar(partida)].filter(Boolean).join(" | ")}`.trim();
}

/** Hechos jugados de quien no trae trasfondo (solo para la llamada de decidir del modo ahorro, que no lleva todas las notas). */
export function hechosParaAtar(partida: Partida): string {
  const sin = activos(partida).filter((p) => !p.trasfondo && !p.ganchos?.length).map((p) => plano(p.nombre));
  if (!sin.length) return "";
  const notas = (partida.notas_mundo ?? []).filter((n) => sin.some((x) => plano(n).includes(x)) || /\b(promet|jur[oóa]|deuda|mat[oó]|rob[oó]|ayud)/i.test(n)).slice(-3);
  return notas.length ? `Hechos jugados a los que atar: ${notas.map((n) => recorta(n, 90)).join(" | ")}` : "";
}

/** Instrucciones bajo demanda (consultar_reglas {tema: "arcos"}, solo con `reglas_ataduras`). */
export const REGLAS_ATADURAS = `## Ataduras: por qué le toca a ESTE personaje (solo partidas nuevas)
- Al abrir un arco declara ata: [{pj, tipo, pierde, gancho?}] o libre: true. «pierde» responde a «¿qué pierde este personaje si se va?»: algo SUYO y concreto. El primer arco y la trama principal atan; como mucho uno de cada tres es libre; por turnos, a quien menos lleve; no repitas tipo con el mismo personaje, y «suyo» como mucho una vez de cada cuatro.
- Lo que ata se VE en la primera escena: el personaje reconoce por su nombre a la persona, el objeto o la acusación. Un lazo que solo está en tus notas no ata. «La ocasión de reparar algo» es débil: di qué le quitan, a quién pierde o quién viene a por él.
- Si no hay trasfondo, usa lo jugado (a quién ayudó, robó, prometió o mató); no inventes parientes ni pasado que contradigan al jugador; si falta un dato, pídele UNO.
- El jugador puede irse, pero cuesta: no le obligues ni le regañes; el arco avanza, su «pierde» se cumple por pasos y vuelve a por él. Un arco libre ignorado se resuelve sin ellos y sin castigo. Nunca digas «te ata» ni muestres nada de esto.
- Ejemplos buenos:
  · suyo: {pj: "Ivana", tipo: "suyo", pierde: "su aprendiz Teo arde en la hoguera de la Inquisición en tres días"}
  · culpa: {pj: "Bruno", tipo: "culpa", pierde: "la sal que él vendió mató el pozo de la viuda que le dio cobijo: si se va, ella lo nombra"}
  · acusado: {pj: "Ayla", tipo: "acusado", pierde: "su nombre: en Aldenmar ya se paga por su cabeza por un incendio que no prendió"}
  · deuda: {pj: "Korr", tipo: "deuda", pierde: "el enano que le salvó en Karak-Dûm reclama el juramento; romperlo le cierra las forjas"}
  · busca: {pj: "Sela", tipo: "busca", pierde: "el único registro de quién vendió a su madre a la Corte Pálida saldrá de la ciudad"}
  · cuerpo: {pj: "Nadir", tipo: "cuerpo", pierde: "la mordedura de la Ciénaga se le pudre y solo el barquero tiene el remedio"}
  · paga (la más débil; con secuela): {pj: "Bruno", tipo: "paga", pierde: "60 po con las que rescata su espada empeñada", secuela: "el patrón Orlo empieza a presentarle como hombre suyo"}
- Ejemplos malos: «morirá gente inocente» (le pasa a cualquiera) · «el reino caerá en la oscuridad» (nada suyo) · «perderá algo importante» (no dice qué).
## Secuelas: lo que queda después de cobrar
- Una secuela es una CONSECUENCIA con nombre y dueño, no un enigma: no abre misterio. secuela: {pj, tipo: ${TIPOS_SECUELA.join("|")}, texto}. Es obligatoria al cerrar un arco con paga, opcional en los demás, y se pide al cobrar contratos y encargos (una de cada dos pesa; no toda paga es trampa ni todo patrón traiciona).
- Buena: «el capataz usa las llaves que Bruno le consiguió para echar a la posadera Ofelia». Mala: «una sombra los observa y algo se pondrá en marcha».
- Pendientes como mucho 3: apóyate en una al atar el siguiente arco (ata[].gancho: "s1") o ciérrala con cerrar_secuela.`;
