// Subclases del Segador: la mecánica (docs/SEGADOR_SUBCLASES.md, BALANCE §50). Las cifras y los predicados puros están en segador_subclases_base.ts.
// Se engancha a lo que ya existe: los recursos con usos (usar_recurso, descansos), el ataque (golpe extra del Filo, raíces del Sembrador), el cierre de cada acción
// (Raíz de vida, marca, sombra) y los PNJ aliados compactos del Druida (la sombra del Pastor). Sin herramientas nuevas.
//
// SIN CADENAS: el golpe extra del Filo es uno por asalto (turno.segoFilo), la Siega ancha uno por descanso corto y la Cosecha total uno por descanso largo (más el del Avatar).
import type { Partida, Personaje } from "./estado.js";
import { localizar, puedeActuar, retirarCaido, turnoDe, type Combatiente, type DatosAtaque, type PnjCombate, type ResultadoAtaque } from "./combate.js";
import { alcanceCuerpo } from "./acciones.js";
import { danarConTipo, perfilDePnj } from "./bestiario.js";
import { tirar } from "./dados.js";
import { aplicarDano, notaDano } from "./danos.js";
import { actualizarPlano, distanciaPlano } from "./espacio.js";
import { estadoPorDano, type DefEstado } from "./estados.js";
import { cortarHemorragia } from "./heridas.js";
import { levantarse } from "./muerte.js";
import { ataquesPorAccion } from "./rasgos.js";
import { ALDESCANSAR, RECURSOS_DINAMICOS, type DefRecurso } from "./recursos.js";
import { competencia, mod, signo, valor } from "./reglas.js";
import { pagarDeuda } from "./segador.js";
import { pagoPorMuerte, segadorNuevo } from "./segador_base.js";
import { AJUSTE_SUB_SEGADOR, NOMBRES_SUB_SEGADOR, buscarSubSegador, esSub, puedeElegirSubSegador, rangoSeg, subSegadorDe } from "./segador_subclases_base.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const cdSub = (p: Personaje) => 8 + competencia(p) + mod(valor(p, "car"));
const GUADANA = "Guadaña de Neter";
export const R_COSECHA = "Cosecha total", R_SOMBRA = "Sombra del caído", R_DISTRAER = "Sombra que distrae", R_OJOS = "Ojos de la sombra", R_MARCA = "Marca del acreedor", R_TRASPASO = "Traspasar la deuda";
const R_RAIZ_VIDA = "Raíz de vida", R_PAGA_MARCA = "Que pague la marca";

const ESTADO_RAICES: DefEstado = { emoji: "🌿", salva: "fue", normal: [{ condicion: "retenido", duracion: "breve" }] };

/** Pega con atacar (lo aporta herramientas.ts: el ataque completo, con sus ganchos). */
export type Golpear = (d: DatosAtaque) => ResultadoAtaque;

// ------------------------------------------------------------------ elegir la subclase (modificar_personaje {subclase})
/** Fija la subclase del Segador: una sola vez, nivel 3+, solo con `reglas_segador` 2. No se cambia nunca. */
export function elegirSubSegador(p: Personaje, subclase: string): string {
  if (!puedeElegirSubSegador(p)) throw new Error((p.reglas_segador ?? 0) >= 2 ? `${p.nombre} aún no puede elegir subclase (a partir del nivel 3).` : `${p.nombre} es de una partida empezada antes de las subclases del Segador: no las tiene.`);
  const id = buscarSubSegador(subclase);
  if (!id) throw new Error(`Subclase desconocida «${subclase}». Elige una: ${Object.values(NOMBRES_SUB_SEGADOR).join(", ")}.`);
  if (p.subclase) throw new Error(`${p.nombre} ya eligió la subclase ${NOMBRES_SUB_SEGADOR[buscarSubSegador(p.subclase)!]}: no se cambia.`);
  p.subclase = id;
  return `subclase ${NOMBRES_SUB_SEGADOR[id]}`;
}

// ------------------------------------------------------------------ recursos
const libre = (nombre: string, adicional: boolean, como: string): DefRecurso => ({ nombre, desde: 1, max: () => 1, recarga: "corto", adicional, gastaEspacios: true, efecto: (p) => `${p.nombre}: ${como}` });
RECURSOS_DINAMICOS.push((p) => {
  const id = subSegadorDe(p);
  if (!id) return [];
  const r = rangoSeg(p), out: DefRecurso[] = [];
  if (id === "filo" && r >= 4) out.push({ nombre: R_COSECHA, desde: 1, max: () => 1, recarga: "largo", efecto: (q) => `${q.nombre} siega en redondo.` });
  if (id === "sembrador" && r >= 4) out.push({ nombre: R_RAIZ_VIDA, desde: 1, max: () => 1, recarga: "largo", automatico: "sola, cuando un aliado cae a 0 PV", efecto: () => "" });
  if (id === "pastor") {
    out.push(libre(R_SOMBRA, true, "llama a la sombra de un caído."));
    if (r >= 2) out.push(libre(R_DISTRAER, false, "di a qué aliado ayuda (objetivo)."));
    if (r >= 3) out.push(libre(R_OJOS, false, "di adónde manda a su sombra (objetivo)."));
  }
  if (id === "acreedor") {
    out.push(libre(R_MARCA, true, "di a quién marca (objetivo)."));
    if (r >= 2) out.push(libre(R_TRASPASO, false, "di cuánta Deuda traspasa (opcion: 1-3)."));
    if (r >= 4) out.push({ nombre: R_PAGA_MARCA, desde: 1, max: () => 1, recarga: "largo", automatico: "sola, cuando Neter va a cobrar", efecto: () => "" });
  }
  return out;
});
const limpiar = (p: Personaje) => { delete p.marca; delete p.traspasado; delete p.cobro_marca; delete p.savia; delete p.alma_gastada; };
ALDESCANSAR.push((p) => limpiar(p));

// ------------------------------------------------------------------ quién está en la escena
const enPie = (c: Combatiente): boolean => (c.tipo === "pj" ? c.p.pv > 0 && !c.p.condiciones.includes("muerto") : c.tipo === "criatura" ? c.j.pv > 0 : (c.n.pv ?? 1) > 0);
const esAliado = (c: Combatiente): boolean => c.tipo === "pj" || (c.tipo === "pnj" && !!c.n.aliado);
const todos = (partida: Partida): Combatiente[] => [
  ...Object.values(partida.personajes).map((p) => ({ tipo: "pj" as const, nombre: p.nombre, p })),
  ...Object.values(partida.jefes).map((j) => ({ tipo: "criatura" as const, nombre: j.nombre, j })),
  ...Object.values(partida.combate?.pnj ?? {}).map((n) => ({ tipo: "pnj" as const, nombre: n.nombre, n })),
];
/** A `metros` de `centro` (en el plano; sin plano, quien está en la iniciativa). */
function alAlcance(partida: Partida, centro: string, c: Combatiente, metros: number): boolean {
  const d = distanciaPlano(partida, centro, c.nombre);
  if (d) return d.metros <= metros + 0.05;
  return !partida.plano && !!partida.combate?.orden.some((o) => norm(o.nombre) === norm(c.nombre));
}
/** Enemigos en pie al alcance de la guadaña, el más cercano primero. */
function enemigosAlAlcance(partida: Partida, p: Personaje, excluir?: string): string[] {
  const alcance = Math.max(AJUSTE_SUB_SEGADOR.alcance, alcanceCuerpo(partida, p.nombre, GUADANA));
  const d = (n: string) => distanciaPlano(partida, p.nombre, n)?.metros ?? 0;
  return todos(partida).filter((c) => !esAliado(c) && enPie(c) && norm(c.nombre) !== norm(excluir ?? "") && alAlcance(partida, p.nombre, c, alcance)).map((c) => c.nombre).sort((a, b) => d(a) - d(b));
}
const atacantePj = (partida: Partida, e: DatosAtaque): Personaje | undefined => Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
const esGuadanazo = (p: Personaje, e: DatosAtaque): boolean => !e.a_distancia && /guada[ñn]a/i.test(e.arma ?? p.manos?.principal ?? "");
/** El enemigo que este golpe acaba de matar (criatura, o PNJ no aliado a 0 PV), o undefined. */
function victima(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): string | undefined {
  if (r.muerto) return r.muerto;
  if (!((r.dano ?? 0) > 0)) return undefined;
  const n = Object.values(partida.combate?.pnj ?? {}).find((x) => norm(x.nombre) === norm(e.objetivo));
  return n && !n.aliado && n.pv !== undefined && n.pv <= 0 ? n.nombre : undefined;
}

// ------------------------------------------------------------------ Filo de la siega
/** Segada sin pausa: tras matar con la guadaña, a quién más golpea (una vez por asalto). */
export function golpeDeFilo(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): string | undefined {
  const p = atacantePj(partida, e);
  if (!p || !partida.combate || !esSub(p, "filo") || !esGuadanazo(p, e)) return undefined;
  const muerto = victima(partida, e, r);
  if (!muerto) return undefined;
  const t = turnoDe(partida, p.nombre);
  if (t.segoFilo) return undefined;
  const objetivo = enemigosAlAlcance(partida, p, muerto)[0];
  if (objetivo) t.segoFilo = true;
  return objetivo;
}

/** Cosecha total: un golpe de guadaña a cada enemigo al alcance. `gratis`: al entrar en el Avatar (no gasta el uso ni la acción de atacar). */
export function cosechaTotal(partida: Partida, p: Personaje, golpear: Golpear, gratis: boolean): { texto: string; aviso: string } {
  if (!partida.combate) throw new Error("La Cosecha total solo tiene sentido en combate.");
  if (!/guada[ñn]a de neter/i.test(p.manos?.principal ?? "")) throw new Error(`${p.nombre} no empuña la guadaña: invócala antes.`);
  const t = turnoDe(partida, p.nombre);
  if (!gratis && (t.ataques ?? 0) > 0) throw new Error(`La Cosecha total ocupa la acción de atacar, y ${p.nombre} ya atacó este asalto.`);
  const blancos = enemigosAlAlcance(partida, p);
  if (!blancos.length) throw new Error(`${p.nombre} no tiene enemigos al alcance de la guadaña.`);
  const siega = p.siega; delete p.siega; // la Siega ancha preparada no se gasta aquí
  const textos: string[] = [`🌾 Cosecha total: ${p.nombre} gira la guadaña de Neter sobre ${blancos.join(", ")}.`], avisos = [...textos];
  let dados = 0;
  for (const objetivo of blancos) {
    try {
      const x = golpear({ atacante: p.nombre, objetivo, arma: GUADANA, dano: `1d10${signo(mod(valor(p, "car")))}`, sin_contar: true });
      textos.push(x.texto); avisos.push(x.aviso); dados++;
    } catch (err) { textos.push(`(${objetivo}: ${(err as Error).message})`); }
  }
  if (siega !== undefined && p.siega === undefined) p.siega = siega;
  if (!dados) throw new Error(textos.slice(1).join(" ") || "No se pudo golpear a nadie.");
  if (!gratis) t.ataques = ataquesPorAccion(p);
  return { texto: textos.join("\n"), aviso: avisos.join("\n") };
}

// ------------------------------------------------------------------ Sembrador
/** Raíces de Neter: donde muere un enemigo bajo su guadaña o Descarga. Una vez por asalto. */
export function raicesDeNeter(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): string {
  const p = atacantePj(partida, e);
  if (!p || !partida.combate || !esSub(p, "sembrador") || !(esGuadanazo(p, e) || /descarga sobrenatural/i.test(e.arma ?? ""))) return "";
  const muerto = victima(partida, e, r);
  if (!muerto) return "";
  const t = turnoDe(partida, p.nombre);
  if (t.raices) return "";
  const campo = rangoSeg(p) >= 3, metros = AJUSTE_SUB_SEGADOR.raices[campo ? 1 : 0], cd = cdSub(p);
  const blancos = todos(partida).filter((c) => c.nombre !== p.nombre && norm(c.nombre) !== norm(muerto) && enPie(c) && !(campo && esAliado(c)) && alAlcance(partida, muerto, c, metros)
    && (c.tipo === "pj" || !!partida.plano || !!partida.combate!.orden.some((o) => norm(o.nombre) === norm(c.nombre))));
  if (!blancos.length) return "";
  t.raices = true;
  if (!partida.plano || !partida.plano.puntos) return `🌿 Raíces de Neter brotan donde cae ${muerto} (${metros} m): sin plano, decide a quién alcanzan (salvación de FUE CD ${cd} o retenido un turno).`;
  const yo = localizar(partida, p.nombre);
  const out = [`🌿 Raíces de Neter brotan donde cae ${muerto} (${metros} m, salvación de FUE CD ${cd})${campo ? "; no tocan a los aliados" : ""}.`];
  for (const c of blancos) out.push(...estadoPorDano({ partida, objetivo: c, atacante: yo, tipo: "fuerza", final: 0, efecto: `las raíces de ${p.nombre}`, etiqueta: "enraizado", cd, def: ESTADO_RAICES }).lineas);
  return out.join("\n");
}

/** Los aliados a los que puede llegar la Savia compartida, el más herido primero. */
export function aliadosDeSavia(partida: Partida, p: Personaje): Combatiente[] {
  const pv = (c: Combatiente) => (c.tipo === "pj" ? c.p.pv / c.p.pv_max : c.tipo === "pnj" && c.n.pv !== undefined ? c.n.pv / (c.n.pv_max ?? c.n.pv) : 1);
  return todos(partida).filter((c) => c.nombre !== p.nombre && esAliado(c) && !(c.tipo === "pj" && c.p.condiciones.includes("muerto")) && pv(c) < 1
    && (distanciaPlano(partida, p.nombre, c.nombre)?.metros ?? 0) <= AJUSTE_SUB_SEGADOR.alcanceSavia).sort((a, b) => pv(a) - pv(b));
}
function savia(partida: Partida, p: Personaje): string {
  const s = p.savia!;
  delete p.savia;
  const c = (s.aliado ? aliadosDeSavia(partida, p).find((x) => x.nombre === s.aliado) : undefined) ?? aliadosDeSavia(partida, p)[0];
  if (!c) return "🌿 Savia compartida: ningún aliado herido al alcance.";
  if (c.tipo === "pj") {
    const antes = c.p.pv;
    c.p.pv = Math.min(c.p.pv_max, c.p.pv + s.cura);
    const de = antes <= 0 ? levantarse(c.p) : "";
    if (antes <= 0) cortarHemorragia(c.p);
    return `🌿 Savia compartida: ${c.nombre} recupera ${c.p.pv - antes} PV (${c.p.pv}/${c.p.pv_max}).${de ? ` ${de}` : ""}`;
  }
  if (c.tipo !== "pnj" || c.n.pv === undefined) return "";
  const antes = c.n.pv;
  c.n.pv = Math.min(c.n.pv_max ?? antes, antes + s.cura);
  return `🌿 Savia compartida: ${c.nombre} recupera ${c.n.pv - antes} PV (${c.n.pv}/${c.n.pv_max ?? "?"}).`;
}

// ------------------------------------------------------------------ Pastor de sombras
/** La sombra de este Segador (en pie o caída), si la ha llamado en este combate. */
export function sombraDe(partida: Partida, p: Personaje): PnjCombate | undefined {
  return Object.values(partida.combate?.pnj ?? {}).find((n) => n.invocado?.sombra && n.invocado.dueno === p.nombre);
}
function llamarSombra(partida: Partida, p: Personaje): string {
  const c = partida.combate;
  if (!c) throw new Error("La sombra solo se llama en combate; fuera de él, usa Ojos de la sombra (nivel 10) o nárrala.");
  const ya = sombraDe(partida, p);
  if (ya) throw new Error((ya.pv ?? 0) > 0 ? `${ya.nombre} ya lucha a su lado: solo una sombra a la vez.` : `La sombra de ${p.nombre} ya cayó en este combate: no vuelve (salvo al quemar un alma, desde el nivel 14).`);
  const i = rangoSeg(p) - 1, s = AJUSTE_SUB_SEGADOR.sombra, pv = s.pvBase + p.nivel;
  const nombre = `Sombra de ${p.nombre}`;
  c.pnj[nombre] = {
    nombre, bono_ataque: s.bono[i], ca: s.ca[i], ataques_por_asalto: 1, veterania: "curtido", aliado: true, pv, pv_max: pv,
    invocado: { dueno: p.nombre, forma: "sombra", ataque: "Garras de sombra", dano: s.dano[i], tipoDano: "cortante", sinEstado: true, cd: cdSub(p), sombra: true },
  };
  if (partida.plano) try { actualizarPlano(partida, { poner: [{ nombre, ref: p.nombre, direccion: "O", metros: 1.5 }] }); } catch { /* sin él en el plano: la coloca el DM */ }
  return `🌑 La sombra de un caído se alza junto a ${p.nombre}: «${nombre}» (${pv} PV, CA ${s.ca[i]}, ataque +${s.bono[i]}, Garras de sombra ${s.dano[i]} cortante). No tiene magia ni entra en la iniciativa: ${p.nombre} la ordena con su acción adicional con atacar {atacante: «${nombre}», objetivo} (una vez por asalto). Se desvanece al terminar el combate.`;
}
function distraer(partida: Partida, p: Personaje, objetivo: string | undefined, enemigo: string | undefined): string {
  if (!partida.combate) throw new Error("La sombra distrae en combate.");
  const s = sombraDe(partida, p);
  if (!s || !((s.pv ?? 0) > 0)) throw new Error(`${p.nombre} no tiene a su sombra en pie.`);
  if (!objetivo) throw new Error(`${R_DISTRAER}: di a qué aliado ayuda (objetivo).`);
  const c = localizar(partida, objetivo);
  if (!esAliado(c) || c.nombre === p.nombre || c.nombre === s.nombre || !enPie(c)) throw new Error(`${R_DISTRAER}: tiene que ser otro aliado en pie.`);
  const t = turnoDe(partida, p.nombre);
  if (t.distrajo) throw new Error(`La sombra de ${p.nombre} ya distrajo este asalto (una vez por asalto).`);
  t.distrajo = true;
  turnoDe(partida, c.nombre).ayuda = { por: s.nombre, ...(enemigo ? { contra: localizar(partida, enemigo).nombre } : {}) };
  return `🌑 ${s.nombre} se cruza ante el enemigo: el siguiente ataque de ${c.nombre}${enemigo ? ` contra ${enemigo}` : ""} tiene ventaja.`;
}

// ------------------------------------------------------------------ Acreedor
const enemigoVivo = (partida: Partida, nombre: string): Combatiente | undefined => todos(partida).find((c) => norm(c.nombre) === norm(nombre) && !esAliado(c) && enPie(c));
function marcar(partida: Partida, p: Personaje, objetivo: string | undefined): string {
  if (!partida.combate) throw new Error("La marca se pone en combate.");
  if (!objetivo) throw new Error(`${R_MARCA}: di a quién marca (objetivo).`);
  const c = localizar(partida, objetivo);
  if (esAliado(c) || !enPie(c)) throw new Error(`${R_MARCA}: tiene que ser un enemigo en pie.`);
  if (p.marca?.nombre === c.nombre) throw new Error(`${c.nombre} ya lleva su marca.`);
  const antes = p.marca?.nombre;
  p.marca = { nombre: c.nombre, peligro: c.tipo === "criatura" ? c.j.definicion.peligro : 1 };
  return `⛓ ${p.nombre} marca a ${c.nombre} como deudor de Neter: si muere, paga el doble de Deuda.${antes ? ` La marca deja a ${antes}.` : ""}`;
}
/** Daño necrótico mágico sobre la marca; la retira si muere. */
function herirMarca(partida: Partida, p: Personaje, cantidad: number): string {
  const c = p.marca ? enemigoVivo(partida, p.marca.nombre) : undefined;
  if (!c) return "";
  if (c.tipo === "criatura") {
    const d = danarConTipo(c.j, cantidad, "necrótico", { magico: true }, partida.combate?.ronda ?? 0);
    if (c.j.pv <= 0) { const dev = retirarCaido(partida, c.j); return `${d.texto}${dev.length ? `\nAl morir, lo robado vuelve a sus dueños: ${dev.join(" ")}` : ""}`; }
    return d.texto;
  }
  if (c.tipo !== "pnj") return "";
  const res = aplicarDano({ objetivo: perfilDePnj(c.n), cantidad, tipo: "necrótico", fuente: { magico: true } });
  if (c.n.pv === undefined) return `${c.nombre} recibe ${res.final} de daño (lleva tú sus PV).`;
  c.n.pv = Math.max(0, c.n.pv - res.final);
  return `${c.nombre}: −${res.final} PV → ${c.n.pv}/${c.n.pv_max ?? "?"}${c.n.pv === 0 ? " — CAE." : ""}${notaDano(res.detalle)}`;
}
function traspasar(partida: Partida, p: Personaje, opcion: string | undefined): string {
  if (!partida.combate) throw new Error("La Deuda se traspasa en combate.");
  if (!p.marca || !enemigoVivo(partida, p.marca.nombre)) throw new Error(`${p.nombre} no tiene a ningún enemigo marcado en pie.`);
  const t = turnoDe(partida, p.nombre);
  if (t.traspaso) throw new Error(`${p.nombre} ya traspasó Deuda este asalto.`);
  const { traspaso, topeTraspaso } = AJUSTE_SUB_SEGADOR;
  const pide = opcion === undefined || opcion.trim() === "" ? traspaso : Number(opcion);
  if (!Number.isInteger(pide) || pide < 1 || pide > traspaso) throw new Error(`${R_TRASPASO}: opcion de 1 a ${traspaso}.`);
  const n = Math.min(pide, p.deuda ?? 0, topeTraspaso - (p.traspasado ?? 0));
  if (n <= 0) throw new Error((p.deuda ?? 0) <= 0 ? `${p.nombre} no tiene Deuda que traspasar.` : `${p.nombre} ya traspasó ${topeTraspaso} puntos en este combate (el tope).`);
  t.traspaso = true;
  p.deuda = (p.deuda ?? 0) - n;
  p.traspasado = (p.traspasado ?? 0) + n;
  return `⛓ ${p.nombre} traspasa ${n} de Deuda a ${p.marca.nombre} (le queda ${p.deuda}; ${p.traspasado}/${topeTraspaso} en este combate). ${herirMarca(partida, p, n)}`;
}

// ------------------------------------------------------------------ gancho de usar_recurso
/** Resuelve los rasgos de subclase con objetivo; undefined si el recurso no es de subclase del Segador. `golpear`: el ataque completo. */
export function rasgoConObjetivoSubSegador(partida: Partida, p: Personaje, recurso: string, objetivo: string | undefined, opcion: string | undefined, golpear: Golpear): string | undefined {
  if (!segadorNuevo(p) || !subSegadorDe(p)) return undefined;
  switch (recurso) {
    case R_COSECHA: return cosechaTotal(partida, p, golpear, false).texto;
    case R_SOMBRA: return llamarSombra(partida, p);
    case R_DISTRAER: return distraer(partida, p, objetivo, opcion);
    case R_OJOS: return `🌑 ${p.nombre} envía su sombra${objetivo ? ` a ${objetivo}` : ""} (hasta 100 m) y ve y oye por ella mientras está allí. DM: descríbele lo que su sombra percibe; la sombra no habla, no toca ni lucha así, y alguien atento puede verla.`;
    case R_MARCA: return marcar(partida, p, objetivo);
    case R_TRASPASO: return traspasar(partida, p, opcion);
    default: return undefined;
  }
}

// ------------------------------------------------------------------ cierre de cada acción
/** Después de resolverSegador y antes de las caídas a 0. `antes` = PV antes de la acción. */
export function resolverSubSegador(partida: Partida, antes: Record<string, { pv: number; muerto: boolean }>, herramienta: string): string[] {
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) {
    if (!subSegadorDe(p)) continue;
    if (p.savia) out.push(savia(partida, p));
    // Raíz de vida: un aliado que cae a 0 PV queda en 1.
    if (esSub(p, "sembrador", 4) && herramienta !== "guardar_personaje" && !p.gastados?.[R_RAIZ_VIDA] && !puedeActuar({ tipo: "pj", nombre: p.nombre, p })) {
      const q = Object.values(partida.personajes).find((x) => x !== p && x.pv <= 0 && (antes[x.nombre]?.pv ?? 0) > 0 && !x.condiciones.includes("muerto"));
      if (q) { q.pv = 1; (p.gastados ??= {})[R_RAIZ_VIDA] = 1; out.push(`🌿 Raíz de vida: ${q.nombre} debería caer, pero las raíces de ${p.nombre} lo sostienen en 1 PV.`); }
    }
    // Alma para la sombra: al consumirse un alma, la sombra se rehace.
    if (p.alma_gastada) {
      delete p.alma_gastada;
      const s = esSub(p, "pastor", 4) ? sombraDe(partida, p) : undefined;
      if (s && (s.pv ?? 0) < (s.pv_max ?? 0)) { const caida = (s.pv ?? 0) <= 0; s.pv = s.pv_max; out.push(`🌑 Alma para la sombra: ${s.nombre} ${caida ? "vuelve a alzarse" : "se rehace"} (${s.pv}/${s.pv_max} PV).`); }
    }
    // Que pague la marca: el cobro de Neter cae sobre ella.
    if (p.cobro_marca) {
      delete p.cobro_marca;
      const d = tirar(AJUSTE_SUB_SEGADOR.cobroMarca);
      const nombre = p.marca?.nombre ?? "la marca";
      const texto = herirMarca(partida, p, d.total);
      out.push(texto ? `⛓ Neter toma lo suyo de ${nombre} (${AJUSTE_SUB_SEGADOR.cobroMarca} [${d.total}] necrótico). ${texto}` : `⛓ ${nombre} ya había caído: Neter se da por cobrado.`);
    }
    // La marca que muere (la mate quien la mate) paga el doble.
    if (p.marca) {
      const n = Object.values(partida.combate?.pnj ?? {}).find((x) => x.nombre === p.marca!.nombre);
      const j = partida.jefes[p.marca.nombre];
      if (p.marca.muerta || (j && j.pv <= 0) || (n && n.pv !== undefined && n.pv <= 0)) {
        const pago = 2 * pagoPorMuerte(p.nivel, p.marca.peligro);
        out.push(`⛓ Muere la marca de ${p.nombre}. ${pagarDeuda(p, pago, `el alma marcada de ${p.marca.nombre} (el doble)`)}`);
        delete p.marca;
      }
    }
  }
  return out;
}
