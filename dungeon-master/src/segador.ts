// Segador de Neter: recolector de almas. Neter, dios de las cosechas y la vegetación, pactó al morir con sus fieles para
// trasladar su esencia a ellos. El Segador blande una guadaña de los huesos del dios, descarga fuerza sobrenatural, habla con
// los muertos y sella las almas de los vivos a los que hiere (les quita su habilidad firma). Todo poder suma Deuda con
// Neter, que pesa más cuanto más poder tiene y se paga con almas.
import { exigirAlma } from "./demonios_base.js";
import { HABILIDADES } from "./enemigos_base.js";
import type { Partida, Personaje } from "./estado.js";
import { localizar, NombreAmbiguo, turnoDe, type Combatiente, type DatosAtaque, type ResultadoAtaque } from "./combate.js";
import { describir, tirar } from "./dados.js";
import { terminarFuria } from "./furia.js";
import { motivoNoActua } from "./condiciones.js";
import { distanciaPlano } from "./espacio.js";
import { anotarNota } from "./heridas.js";
import { envejecer } from "./magia.js";
import { competencia, mod, salvacion, signo, valor } from "./reglas.js";
import { ALDESCANSAR, RECURSOS_CLASE, RECURSOS_DINAMICOS, recursosDe, usarRecurso, type DefRecurso } from "./recursos.js";
import { AJUSTE_SEGADOR, almaParaQuemar, capacidadAlmas, DEUDA_COBRO, esSegador, etapaDeuda, exigirLibre, FIRMAS, invocacionesDe, maxInvocaciones, multiplicadorDeuda, pagoPorMuerte, puedeQuemar, segadorNuevo, selloDe, type AlmaSellada, restarPV } from "./segador_base.js";
import { esSub } from "./segador_subclases_base.js";

import { nvl } from "./niveles.js";
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const GUADANA = "Guadaña de Neter";
const R_QUEMAR = "Quemar un alma", R_AVATAR = "Avatar de la cosecha";
const ALCANCE_SIEGA = 3, ALCANCE_PASO = 9;

function segador(partida: Partida, quien: string): Personaje {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(quien) || (x.jugador && norm(x.jugador) === norm(quien)));
  if (!p) throw new Error(`No hay ningún personaje llamado «${quien}».`);
  if (!esSegador(p)) throw new Error(`${p.nombre} no es un Segador.`);
  return p;
}
const vivo = (p: Personaje) => {
  if (p.condiciones.includes("muerto") || p.pv <= 0) throw new Error(`${p.nombre} está a 0 PV o muerto.`);
};

// ------------------------------------------------------------------ Deuda de Neter

/** Suma Deuda (multiplicada por el nivel). Devuelve lo que ha pasado. */
export function sumarDeuda(p: Personaje, puntos: number, causa: string): string {
  const mult = multiplicadorDeuda(p.nivel, segadorNuevo(p));
  const antes = p.deuda ?? 0;
  const suma = puntos * mult;
  p.deuda = antes + suma;
  const lineas = [`Deuda de Neter +${suma}${mult > 1 ? ` (${puntos} ×${mult} por su poder)` : ""} por ${causa}: ${p.deuda}.`];
  const e0 = etapaDeuda(antes), e1 = etapaDeuda(p.deuda);
  if (e1.desde > e0.desde && e1.desde < DEUDA_COBRO) lineas.push(`Etapa «${e1.nombre}»: ${e1.efecto}.`);
  if (p.deuda >= DEUDA_COBRO) lineas.push(cobro(p));
  return lineas.join(" ");
}

/** Paga Deuda con almas. */
export function pagarDeuda(p: Personaje, puntos: number, causa: string): string {
  const antes = p.deuda ?? 0;
  p.deuda = Math.max(0, antes - puntos);
  return `Neter recibe ${causa}: la Deuda baja ${antes - p.deuda} (${p.deuda}).`;
}

/** A 15, Neter cobra por su cuenta: años de vida, un hueso roto (2d6 de daño) o la guadaña se resiste un día. */
function cobro(p: Personaje): string {
  if (p.marca && !p.marca.muerta && esSub(p, "acreedor", 4) && !p.gastados?.["Que pague la marca"]) { // Acreedor: la marca paga en su lugar (el daño lo aplica resolverSubSegador)
    (p.gastados ??= {})["Que pague la marca"] = 1;
    p.cobro_marca = true;
    p.deuda = (p.deuda ?? 0) - 5;
    return `⛓ Neter va a cobrar, pero la deuda recae en ${p.marca.nombre}: paga la marca. La Deuda baja a ${p.deuda}.`;
  }
  const d = tirar("1d3").total;
  p.deuda = (p.deuda ?? 0) - 5;
  if (d === 1) {
    const a = tirar("1d6").total;
    if (p.magia) { p.magia.anios_perdidos = Math.round((p.magia.anios_perdidos + a) * 10) / 10; const log: string[] = []; envejecer(p, log); return `☠ NETER COBRA: le arranca ${a} año(s) de vida. ${log.join(" ")} La Deuda baja a ${p.deuda}.`; }
    return `☠ NETER COBRA: le arranca ${a} año(s) de vida (envejece de golpe). La Deuda baja a ${p.deuda}.`;
  }
  if (d === 2) {
    const dano = tirar("2d6").total;
    const t = restarPV(p, dano).texto;
    anotarNota(p, "un hueso se le partió desde dentro (Neter cobra)");
    return `☠ NETER COBRA: un hueso se le parte desde dentro: ${dano} de daño (PV ${p.pv}/${p.pv_max}).${t ? ` ${t}` : ""} La Deuda baja a ${p.deuda}.`;
  }
  if (!p.condiciones.includes("guadaña fría (1 día)")) p.condiciones.push("guadaña fría (1 día)");
  p.inventario = p.inventario.filter((x) => !new RegExp(GUADANA, "i").test(x));
  if (p.manos?.principal && new RegExp(GUADANA, "i").test(p.manos.principal)) p.manos = {};
  return `☠ NETER COBRA: la guadaña se queda fría y callada un día entero y no puede invocarla. La Deuda baja a ${p.deuda}.`;
}

RECURSOS_CLASE["Segador"] = [
  {
    nombre: "Descarga sobrenatural",
    desde: 1,
    max: (p) => (p.nivel >= nvl(2) ? 2 : 1),
    recarga: "corto",
    efecto: (p) => `${p.nombre} canaliza la fuerza del dios muerto.`,
  },
];
// Partidas nuevas: rasgos con usos propios (Siega ancha, Quemar un alma, Avatar de la cosecha).
RECURSOS_DINAMICOS.push((p) => {
  if (!segadorNuevo(p)) return [];
  const out: DefRecurso[] = [];
  if ((p.invocaciones ?? []).includes("Siega ancha")) out.push({ nombre: "Siega ancha", desde: 1, max: () => 1, recarga: "corto", automatico: "invocacion {accion: usar, nombre: «Siega ancha»}", efecto: () => "" });
  if (puedeQuemar(p) || esSub(p, "sembrador", 2)) out.push({ nombre: R_QUEMAR, desde: 1, max: () => 1, recarga: "corto", gastaEspacios: true, efecto: () => { throw new Error(`Di qué hace con el alma: opcion «curar», «golpe» o «salvacion».`); } });
  if (p.nivel >= nvl(15)) out.push({ nombre: R_AVATAR, desde: 1, max: () => 1, recarga: "largo", adicional: true, efecto: (q, partida) => {
    q.avatar = { asaltos: AJUSTE_SEGADOR.avatarAsaltos, desde: partida?.reloj?.segundos ?? 0 };
    return `${q.nombre} se convierte en el Avatar de la cosecha durante 1 minuto: ataca con ventaja y, si cae a 0 PV, quema un alma y queda en 1. ${sumarDeuda(q, AJUSTE_SEGADOR.deudaAvatar, "el avatar de la cosecha")}`;
  } });
  return out;
});
ALDESCANSAR.push((p, tipo) => {
  if (!esSegador(p)) return;
  delete p.avatar; delete p.siega; delete p.guardia; delete p.quema_golpe; delete p.quema_salv;
  if (tipo === "largo") delete p.pv_temp;
  delete p.pielHueso;
  if (tipo === "largo") p.condiciones = p.condiciones.filter((c) => !/guadaña fría/.test(c));
});

// ------------------------------------------------------------------ guadaña y descarga

export function guadana(partida: Partida, d: { quien: string; accion: "invocar" | "despedir" }): string {
  const p = segador(partida, d.quien);
  vivo(p);
  if (d.accion === "invocar") exigirLibre(p, "Guadaña");
  const tiene = p.inventario.some((x) => new RegExp(GUADANA, "i").test(x));
  if (d.accion === "despedir") {
    if (!tiene) throw new Error(`${p.nombre} no tiene la guadaña invocada.`);
    p.inventario = p.inventario.filter((x) => !new RegExp(GUADANA, "i").test(x));
    if (p.manos?.principal && new RegExp(GUADANA, "i").test(p.manos.principal)) p.manos = {};
    return `${p.nombre} despide la guadaña: los huesos de Neter se deshacen en polvo entre sus manos.`;
  }
  if (p.condiciones.some((c) => /guadaña fría/.test(c))) throw new Error(`La guadaña está dormida (Neter cobró): no responde hasta el próximo descanso largo.`);
  if (tiene && p.manos?.dosManos && new RegExp(GUADANA, "i").test(p.manos.principal ?? "")) throw new Error(`${p.nombre} ya empuña la guadaña.`);
  const t = partida.combate ? turnoDe(partida, p.nombre) : undefined;
  if (t) {
    if (t.adicional) throw new Error(`${p.nombre} ya usó su acción adicional este asalto (${t.adicional}).`);
    t.adicional = "invocar la guadaña";
  }
  if (!tiene) p.inventario.push(GUADANA);
  p.manos = { principal: GUADANA, dosManos: true };
  return `${p.nombre} invoca la guadaña: un hueso largo y blanco del dios muerto se cierra en sus manos${t ? " (acción adicional)" : ""}. Ataca con CAR, 1d10 cortante, alcance 3 m, a dos manos${p.nivel >= nvl(3) ? ", mágica" : ""}.`;
}

/** Gasta un uso de la descarga y prepara los rayos (uno; dos desde el nivel 7). */
export function prepararDescarga(partida: Partida, d: { quien: string; objetivo: string; objetivo2?: string }): { ataques: DatosAtaque[]; gastar: () => string; deuda: () => string } {
  const p = segador(partida, d.quien);
  const quieto = motivoNoActua(p);
  if (quieto) throw new Error(`${quieto}: no puede descargar.`);
  exigirLibre(p, "Descarga sobrenatural");
  const uso = recursosDe(p).find((x) => x.def.nombre === "Descarga sobrenatural");
  if (!uso || uso.gastados >= uso.max) throw new Error(`${p.nombre} ya gastó la descarga sobrenatural (0/${uso?.max ?? 1}); la recupera con un descanso corto.`);
  const rayos = p.nivel >= nvl(5) ? 2 : 1;
  // Daño de fuerza mágico (en todas las partidas): no es físico, así que la armadura no lo frena; sin estado por daño (la Descarga no derriba).
  const base = { atacante: p.nombre, arma: "Descarga sobrenatural", dano: "1d10", a_distancia: true, atributo: "car" as const, tipo_dano: "fuerza" as const, magico: true, sin_estado: true };
  const ataques: DatosAtaque[] = [{ ...base, objetivo: d.objetivo }];
  if (rayos === 2) ataques.push({ ...base, objetivo: d.objetivo2 ?? d.objetivo });
  // La Deuda se suma después de los rayos: si Neter cobra, no le quita la descarga a medias.
  // El uso y la Deuda se cobran después de lanzar los rayos: si el primero falla, no se gasta nada.
  return { ataques, gastar: () => usarRecurso(partida, { quien: p.nombre, recurso: "Descarga sobrenatural" }).replace(/ Quedan.*/, ""), deuda: () => sumarDeuda(p, 1, "la descarga") };
}

/** Una criatura muerta bajo la guadaña o la descarga paga la Deuda (su peligro). */
export function cosechar(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): string {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p || !esSegador(p) || !(/guada[ñn]a|descarga sobrenatural/i.test(e.arma ?? "") || (!e.arma && /guada[ñn]a/i.test(p.manos?.principal ?? "")))) return "";
  if (segadorNuevo(p)) return cosecharNuevo(partida, p, e, r);
  if (!r.muerto) return "";
  const j = Object.values(partida.jefes).find((x) => norm(x.nombre) === norm(r.muerto!));
  const valorAlma = j ? j.definicion.peligro : 1;
  return `💀 ${p.nombre} siega el alma de ${r.muerto}. ` + pagarDeuda(p, valorAlma, `el alma de ${r.muerto} (peligro ${valorAlma})`);
}

/** Partidas nuevas: cada muerte (criatura o PNJ, una sola vez) paga según el peligro y el nivel; la guadaña con Cosecha amarga da PV temporales. */
function cosecharNuevo(partida: Partida, p: Personaje, e: DatosAtaque, r: ResultadoAtaque): string {
  let victima: { nombre: string; peligro: number; marca: { segado?: boolean } } | undefined;
  if (r.muerto) {
    const j = Object.values(partida.jefes).find((x) => norm(x.nombre) === norm(r.muerto!));
    if (j) victima = { nombre: j.nombre, peligro: j.definicion.peligro, marca: j };
  } else if ((r.dano ?? 0) > 0) {
    const n = Object.values(partida.combate?.pnj ?? {}).find((x) => norm(x.nombre) === norm(e.objetivo));
    if (n && n.pv !== undefined && n.pv <= 0) victima = { nombre: n.nombre, peligro: 1, marca: n };
  }
  if (!victima || victima.marca.segado) return "";
  victima.marca.segado = true;
  const marcada = !!p.marca && norm(p.marca.nombre) === norm(victima.nombre); // Acreedor: la marca paga el doble
  if (marcada) delete p.marca;
  const pago = pagoPorMuerte(p.nivel, victima.peligro) * (marcada ? 2 : 1);
  let texto = `💀 ${p.nombre} siega el alma de ${victima.nombre}. ` + pagarDeuda(p, pago, `el alma de ${victima.nombre} (peligro ${victima.peligro}${marcada ? ", marcada: el doble" : ""})`);
  if (!/descarga/i.test(e.arma ?? "") && (p.invocaciones ?? []).includes("Cosecha amarga")) {
    const temp = Math.max(1, mod(valor(p, "car")) + victima.peligro);
    p.pv_temp = Math.max(p.pv_temp ?? 0, temp);
    texto += ` 🌾 Cosecha amarga: ${p.pv_temp} PV temporales.`;
  }
  return texto;
}

/** Siega ancha preparada y un golpe de guadaña que acierta: a quién más alcanza (o undefined: sigue preparada). Gasta su uso y la desarma. */
export function segundoDeLaSiega(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): { objetivo: string; deuda: () => string } | undefined {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p || !segadorNuevo(p) || p.siega === undefined || e.a_distancia || !/guada[ñn]a/i.test(e.arma ?? p.manos?.principal ?? "")) return undefined;
  if (!["impacto", "critico", "roce"].includes(r.resultado ?? "")) return undefined;
  const uso = recursosDe(p).find((x) => x.def.nombre === "Siega ancha");
  if (!uso || uso.gastados >= uso.max) return undefined;
  const enemigos = [
    ...Object.values(partida.jefes).filter((j) => j.pv > 0).map((j) => j.nombre),
    ...Object.values(partida.combate?.pnj ?? {}).filter((n) => !n.aliado && (n.pv ?? 1) > 0).map((n) => n.nombre),
  ].filter((n) => norm(n) !== norm(e.objetivo));
  const cerca = (n: string) => distanciaPlano(partida, p.nombre, n)?.metros;
  let objetivo = p.siega ? enemigos.find((n) => norm(n) === norm(p.siega!)) : undefined;
  if (objetivo && (cerca(objetivo) ?? 0) > ALCANCE_SIEGA) objetivo = undefined;
  objetivo ??= enemigos.filter((n) => (cerca(n) ?? Infinity) <= ALCANCE_SIEGA).sort((a, b) => cerca(a)! - cerca(b)!)[0];
  if (!objetivo) return undefined;
  delete p.siega;
  (p.gastados ??= {})["Siega ancha"] = 1;
  return { objetivo, deuda: () => sumarDeuda(p, 1, "la siega ancha") };
}

/** Tras herir con la guadaña: su sangre está fresca para sellar un alma este asalto. */
export function anotarHerida(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): void {
  if (!partida.combate || !((r.dano ?? 0) > 0)) return;
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p || !esSegador(p) || !/guada[ñn]a/i.test(e.arma ?? p.manos?.principal ?? "")) return;
  const t = turnoDe(partida, p.nombre);
  (t.heridos ??= []).push(e.objetivo);
}

// ------------------------------------------------------------------ sellar almas

function cdSello(p: Personaje) {
  return 8 + competencia(p) + mod(valor(p, "car"));
}

export function sellarAlma(partida: Partida, d: { quien: string; objetivo: string; habilidad?: string; con_sangre?: boolean }): string {
  const p = segador(partida, d.quien);
  const quieto = motivoNoActua(p);
  if (quieto) throw new Error(`${quieto}: no puede sellar un alma.`);
  if (p.nivel < nvl(2)) throw new Error(`${p.nombre} aún no sabe sellar almas (nivel 4).`);
  if ((p.almas ?? []).length >= capacidadAlmas(p.nivel)) throw new Error(`${p.nombre} ya sostiene ${capacidadAlmas(p.nivel)} alma(s) selladas (su límite): libera una con liberar_alma o entrégala a Neter.`);
  const c = localizar(partida, d.objetivo);
  if (c.nombre === p.nombre) throw new Error("No puede sellar su propia alma.");
  const caido = c.tipo === "pj" ? c.p.pv <= 0 || c.p.condiciones.includes("muerto") : c.tipo === "criatura" ? c.j.pv <= 0 : c.n.pv !== undefined && c.n.pv <= 0;
  if (caido) throw new Error(`${c.nombre} ya ha caído: solo se sella el alma de un vivo.`);
  // La sangre tiene que ser fresca: lo hirió con la guadaña este mismo turno.
  if (partida.combate) {
    const t = turnoDe(partida, p.nombre);
    if (!(t.heridos ?? []).some((n) => norm(n) === norm(c.nombre))) throw new Error(`${p.nombre} no ha herido a ${c.nombre} con la guadaña este asalto: sin su sangre fresca no puede sellar su alma.`);
    if (t.adicional) throw new Error(`${p.nombre} ya usó su acción adicional este asalto (${t.adicional}).`);
    t.adicional = "sellar un alma";
  } else if (!d.con_sangre) throw new Error("Fuera de combate hace falta su sangre fresca: pasa con_sangre=true si acaba de herirlo con la guadaña.");
  // La víctima: qué habilidad.
  const sellos = c.tipo === "pj" ? (c.p.sellos ??= []) : c.tipo === "criatura" ? (c.j.sellos ??= []) : (c.n.sellos ??= []);
  let habilidad = d.habilidad;
  if (c.tipo === "pj") {
    const firmas = FIRMAS[c.p.clase] ?? ["Habilidad de clase"];
    habilidad = habilidad ? firmas.find((f) => norm(f).includes(norm(habilidad!)) || norm(habilidad!).includes(norm(f))) : firmas.find((f) => !selloDe(sellos, f));
    if (!habilidad) throw new Error(`${c.p.nombre} (${c.p.clase}) no tiene esa habilidad que sellar. Sus habilidades firma: ${firmas.join(", ")}.`);
  } else {
    habilidad ??= c.tipo === "criatura" ? (c.j.definicion.habilidades[0]?.nombre ?? c.j.definicion.rasgos[0]) : c.n.ficha?.habilidades.map((h) => HABILIDADES[h].nombre)[0];
    if (!habilidad) throw new Error("Di qué poder o rasgo sella (habilidad).");
  }
  if (selloDe(sellos, habilidad)) throw new Error(`${c.nombre} ya tiene sellada su ${habilidad}.`);
  const cd = cdSello(p);
  let exito: boolean;
  let linea: string;
  if (c.tipo === "pj") {
    const s = salvacion(c.p, "car", cd);
    exito = s.exito; linea = `${c.nombre}: ${s.texto}.`;
  } else {
    const car = c.tipo === "criatura" ? Number(/CAR\s*(\d+)/i.exec(c.j.definicion.atributos)?.[1] ?? 10) : 10;
    const t = tirar(`1d20${signo(mod(car))}`);
    exito = t.total >= cd; linea = `${c.nombre}: salvación de CAR ${describir(t)} vs CD ${cd} → ${exito ? "éxito" : "fallo"}.`;
  }
  const lineas = [`${p.nombre} hunde la mano en la sangre de ${c.nombre} y reclama su alma para Neter. ${linea}`];
  if (exito) { // superó la salvación: el alma resiste
    lineas.push(`El alma de ${c.nombre} resiste: la sangre se seca sin sellar nada.`);
  } else {
    sellos.push({ habilidad, por: p.nombre });
    const valorAlma = (c.tipo === "criatura" ? c.j.definicion.peligro : c.tipo === "pj" ? Math.max(1, Math.ceil(c.p.nivel / 2)) : 1) * 2;
    (p.almas ??= []).push({ nombre: c.nombre, habilidad, valor: valorAlma } as AlmaSellada);
    lineas.push(`¡ALMA SELLADA! ${c.nombre} pierde su ${habilidad} mientras ${p.nombre} la sostenga (${p.almas.length}/${capacidadAlmas(p.nivel)}).`);
    if (c.tipo === "pj" && /furia/i.test(habilidad) && c.p.furia?.activa) lineas.push(terminarFuria(c.p, "su alma sellada la apaga"));
    if (/ataque adicional/i.test(habilidad)) lineas.push("(El Ataque adicional no lo lleva el motor: ya no ataca dos veces. Júzgalo tú.)");
  }
  lineas.push(sumarDeuda(p, 3, "sellar un alma"));
  return lineas.join("\n");
}

function sellosDe(c: Combatiente | { p: Personaje }): Sello_[] | undefined {
  return "tipo" in c ? (c.tipo === "pj" ? c.p.sellos : c.tipo === "criatura" ? c.j.sellos : c.n.sellos) : c.p.sellos;
}
type Sello_ = NonNullable<Personaje["sellos"]>[number];

export function liberarAlma(partida: Partida, d: { quien: string; nombre?: string; por?: "voluntad" | "rito" }): string {
  const p = segador(partida, d.quien);
  const lista = (p.almas ??= []).filter((a) => !d.nombre || norm(a.nombre) === norm(d.nombre));
  if (!lista.length) throw new Error(`${p.nombre} no sostiene ninguna alma${d.nombre ? ` de ${d.nombre}` : ""}.`);
  const lineas: string[] = [];
  for (const a of lista) {
    if (!a.segada) quitarSello(partida, p, a);
    p.almas = p.almas!.filter((x) => x !== a);
    lineas.push(a.segada
      ? `El alma segada de ${a.nombre} queda libre${d.por === "rito" ? " por el rito de las Hermanas" : ""} y sigue su camino.`
      : `El alma de ${a.nombre} queda libre${d.por === "rito" ? " por el rito de las Hermanas" : ""}: recupera su ${a.habilidad}.`);
  }
  return lineas.join("\n");
}

/** Devuelve al dueño (si sigue en escena) la habilidad sellada de esa alma. */
function quitarSello(partida: Partida, p: Personaje, a: AlmaSellada): void {
  let c: Combatiente | undefined;
  try { c = localizar(partida, a.nombre, true); } catch { /* ya no está en escena */ }
  const sel = c ? sellosDe(c) : undefined;
  if (sel) { const i = sel.findIndex((s) => norm(s.habilidad) === norm(a.habilidad) && s.por === p.nombre && !s.permanente); if (i >= 0) sel.splice(i, 1); }
}

/** Si un Segador muere, sus almas quedan libres. */
export function liberarSiMuere(partida: Partida): string[] {
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) {
    if (esSegador(p) && p.condiciones.includes("muerto")) {
      for (const n of Object.values(partida.combate?.pnj ?? {})) if (n.invocado?.sombra && n.invocado.dueno === p.nombre) { delete partida.combate!.pnj[n.nombre]; delete partida.plano?.puntos[n.nombre]; out.push(`${n.nombre} se desvanece con su muerte.`); }
      if (p.almas?.length) {
        out.push(`${p.nombre} ha muerto: sus almas selladas quedan libres y la guadaña vuelve a los huesos de Neter.`);
        try { out.push(liberarAlma(partida, { quien: p.nombre })); } catch { /* nada */ }
      }
      if (p.inventario.some((x) => new RegExp(GUADANA, "i").test(x))) {
        p.inventario = p.inventario.filter((x) => !new RegExp(GUADANA, "i").test(x));
        if (p.manos?.principal && new RegExp(GUADANA, "i").test(p.manos.principal)) p.manos = {};
        out.push(`La guadaña de ${p.nombre} se deshace y vuelve a los huesos de Neter.`);
      }
    }
    // Un alma sellada cuyo dueño ya cayó (murió la criatura, cayó el PNJ) deja de ocupar sitio.
    if (esSegador(p) && p.almas?.length) {
      const nuevo = segadorNuevo(p);
      for (const a of [...p.almas]) {
        if (a.segada) continue;
        let caido = !!a.muerto;
        if (!caido) try {
          const c = localizar(partida, a.nombre, true);
          caido = c.tipo === "pj" ? c.p.condiciones.includes("muerto") : c.tipo === "criatura" ? c.j.pv <= 0 : c.n.pv !== undefined && c.n.pv <= 0;
        } catch { caido = !nuevo; } // partidas nuevas: fuera de escena no es muerto
        if (!caido) continue;
        if (nuevo) { a.segada = true; delete a.muerto; out.push(`🏺 ${a.nombre} muere: ${p.nombre} conserva su alma como alma segada (puede entregarla en una tumba o quemarla).`); }
        else { p.almas = p.almas.filter((x) => x !== a); out.push(`El alma sellada de ${a.nombre} se pierde con su muerte: ${p.nombre} ya no la sostiene.`); }
      }
    }
  }
  return out;
}

export function entregarAlmas(partida: Partida, d: { quien: string; en_tumba: boolean; nombre?: string }): string {
  const p = segador(partida, d.quien);
  if (!d.en_tumba) throw new Error("Las almas solo se entregan en una tumba de Neter (en_tumba=true).");
  const lista = (p.almas ??= []).filter((a) => !d.nombre || norm(a.nombre) === norm(d.nombre));
  if (!lista.length) throw new Error(`${p.nombre} no sostiene ninguna alma que entregar.`);
  const lineas: string[] = [];
  for (const a of lista) {
    let c: Combatiente | undefined;
    if (!a.segada) try { c = localizar(partida, a.nombre, true); } catch { /* ya no está en escena */ }
    const sel = c ? sellosDe(c) : undefined;
    const s = sel?.find((x) => norm(x.habilidad) === norm(a.habilidad) && x.por === p.nombre);
    if (s) s.permanente = true;
    p.almas = p.almas!.filter((x) => x !== a);
    lineas.push(a.segada
      ? `${p.nombre} entrega a Neter el alma segada de ${a.nombre}. ${pagarDeuda(p, a.valor, `un alma segada (${a.valor})`)}`
      : `${p.nombre} entrega a Neter el alma de ${a.nombre}: su ${a.habilidad} se pierde para siempre. ${pagarDeuda(p, a.valor, `un alma sellada (${a.valor})`)}`);
  }
  return lineas.join("\n");
}

// ------------------------------------------------------------------ hablar con los muertos e invocaciones

export function hablarConMuertos(partida: Partida, d: { quien: string; objetivo: string; preguntas?: number }): string {
  const p = segador(partida, d.quien);
  vivo(p);
  exigirAlma(partida, d.objetivo, "responda");
  const n = Math.min(3, Math.max(1, d.preguntas ?? 3));
  const gratis = (p.invocaciones ?? []).includes("Voz de los muertos") && /esp[ií]ritu|fantasma|sombra/i.test(d.objetivo);
  const coste = gratis ? "La Voz de los muertos hace que no le cueste Deuda." : sumarDeuda(p, 1, "hablar con los muertos");
  return `${p.nombre} apoya la mano en ${d.objetivo} y Neter le presta su voz: puede hacerle hasta ${n} pregunta(s); responde con lo que sabía en vida, a su modo, y no miente (pero solo sabe lo que supo). ${coste}`;
}

export function invocacion(partida: Partida, d: { quien: string; accion: "ver" | "elegir" | "usar"; nombre?: string; objetivo?: string }): string {
  const p = segador(partida, d.quien);
  if (d.accion !== "ver") { const quieto = motivoNoActua(p); if (quieto) throw new Error(`${quieto}: no puede invocar.`); }
  const elegidas = (p.invocaciones ??= []);
  const disponibles = invocacionesDe(p);
  const todas = disponibles.join(", ");
  if (d.accion === "ver") return `${p.nombre}: invocaciones ${elegidas.join(", ") || "ninguna"} (elegibles: ${todas}).`;
  const nombre = disponibles.find((x) => d.nombre && (norm(x).includes(norm(d.nombre)) || norm(d.nombre).includes(norm(x))));
  if (!nombre) throw new Error(`Di cuál: ${todas}.`);
  if (d.accion === "elegir") {
    if (p.nivel < nvl(2)) throw new Error(`${p.nombre} aún no tiene invocaciones (nivel 4).`);
    const max = maxInvocaciones(p);
    if (elegidas.includes(nombre)) throw new Error(`${p.nombre} ya tiene ${nombre}.`);
    if (elegidas.length >= max) throw new Error(`${p.nombre} ya tiene sus ${max} invocaciones.`);
    elegidas.push(nombre);
    return `${p.nombre} recibe de Neter la invocación «${nombre}» (${elegidas.length}/${max}).`;
  }
  if (!elegidas.includes(nombre)) throw new Error(`${p.nombre} no tiene la invocación «${nombre}».`);
  vivo(p);
  switch (nombre) {
    case "Ojos del dios muerto": return `Los ojos de ${p.nombre} se vuelven blancos una hora: ve en la oscuridad a 18 m y sabe quién, a 18 m, está a punto de morir (el cuarto final de sus PV). ${sumarDeuda(p, 1, "los ojos del dios muerto")}`;
    case "Presencia sepulcral": return `Una hora de frío de tumba en torno a ${p.nombre}: las bestias lo evitan y quien lo mira a los ojos hace una salvación de SAB (CD ${cdSello(p)}) o queda asustado un minuto. ${sumarDeuda(p, 1, "la presencia sepulcral")}`;
    case "Voz de los muertos": return `${p.nombre} oye a los espíritus de la zona una hora y puede hablar con ellos sin gastar Deuda.`;
    case "Piel de hueso": p.pielHueso = true; return `Una piel de hueso blanco cubre a ${p.nombre} una hora (hasta el próximo descanso): +2 a la CA. ${sumarDeuda(p, 2, "la piel de hueso")}`;
    case "Siega ancha": {
      const uso = recursosDe(p).find((x) => x.def.nombre === nombre)!;
      if (uso.gastados >= uso.max) throw new Error(`${p.nombre} ya gastó la Siega ancha (0/1); la recupera con un descanso corto.`);
      let objetivo = d.objetivo;
      if (objetivo) try { objetivo = localizar(partida, objetivo).nombre; } catch (e) { if (e instanceof NombreAmbiguo) throw e; } // el golpe compara nombres completos
      p.siega = objetivo ?? "";
      return `${p.nombre} prepara la siega ancha: su próximo golpe de guadaña que acierte alcanzará también a ${objetivo ?? "otro enemigo cercano"} (se gasta y suma Deuda al hacerlo).`;
    }
    case "Cosecha amarga": return `La Cosecha amarga de ${p.nombre} es pasiva: al matar con la guadaña gana PV temporales (CAR + peligro).`;
    case "Paso entre tumbas": return pasoEntreTumbas(partida, p, d.objetivo);
    default:
      p.guardia = true;
      return `${p.nombre} prepara la Guardia de hueso: su reacción reducirá ${AJUSTE_SEGADOR.guardia} + CAR el siguiente golpe que le haga daño (la Deuda se paga al activarse).`;
  }
}

/** Paso entre tumbas: acción adicional; aparece junto a `objetivo` (a 1,5 m) si está a 9 m como mucho. Sin ataques de oportunidad (no camina). */
function pasoEntreTumbas(partida: Partida, p: Personaje, objetivo?: string): string {
  const t = partida.combate ? turnoDe(partida, p.nombre) : undefined;
  if (t?.adicional) throw new Error(`${p.nombre} ya usó su acción adicional este asalto (${t.adicional}).`);
  let destino = objetivo ? `junto a ${objetivo}` : "a 9 m como mucho";
  if (objetivo && partida.plano) {
    const d = distanciaPlano(partida, p.nombre, objetivo);
    if (d && d.metros > 1.5) {
      const yo = partida.plano.puntos[d.de], ref = partida.plano.puntos[d.a];
      const f = 1.5 / d.metros, x = ref.x + (yo.x - ref.x) * f, y = ref.y + (yo.y - ref.y) * f;
      const salto = Math.round(Math.hypot(x - yo.x, y - yo.y) * 10) / 10;
      if (salto > ALCANCE_PASO) throw new Error(`${d.a} está demasiado lejos: el Paso entre tumbas salta ${ALCANCE_PASO} m como mucho (harían falta ${salto} m).`);
      yo.x = Math.round(x * 10) / 10; yo.y = Math.round(y * 10) / 10;
      destino = `junto a ${d.a} (${salto} m)`;
    }
  }
  if (t) t.adicional = "Paso entre tumbas";
  return `${p.nombre} se hunde en la tierra como en una tumba y aparece ${destino}, sin provocar ataques de oportunidad. ${sumarDeuda(p, 1, "el paso entre tumbas")}`;
}

// ------------------------------------------------------------------ quemar almas y cierre de cada acción (partidas nuevas)

/** usar_recurso {recurso: «Quemar un alma», opcion: curar | golpe | salvacion, objetivo?: nombre del alma}. */
export function rasgoConObjetivoSegador(partida: Partida, p: Personaje, recurso: string, objetivo?: string, opcion?: string, objetivos?: string[]): string | undefined {
  if (recurso !== R_QUEMAR) return undefined;
  const que = norm(opcion ?? "");
  if (!["curar", "golpe", "salvacion"].includes(que)) throw new Error(`Di qué hace con el alma: opcion «curar», «golpe» o «salvacion».`);
  if (!puedeQuemar(p) && que !== "curar") throw new Error(`Hasta el nivel 7, ${p.nombre} solo puede quemar un alma para curar (opcion «curar»).`); // Sembrador (nivel 6)
  const aliado = que === "curar" && objetivos?.[0] && esSub(p, "sembrador", 2) ? localizar(partida, objetivos[0]) : undefined; // Savia compartida: a quién
  if (aliado && (aliado.nombre === p.nombre || aliado.tipo === "criatura" || (aliado.tipo === "pnj" && !aliado.n.aliado))) throw new Error(`Savia compartida: ${aliado.nombre} no es un aliado.`);
  const t = partida.combate ? turnoDe(partida, p.nombre) : undefined;
  if (t?.quemo) throw new Error(`${p.nombre} ya quemó un alma este asalto (una por asalto).`);
  const alma = almaParaQuemar(p, objetivo);
  if (!alma) throw new Error(objetivo ? `${p.nombre} no sostiene el alma de ${objetivo}.` : `${p.nombre} no sostiene ningún alma que quemar.`);
  if (t) t.quemo = true;
  if (que === "golpe") { p.quema_golpe = alma.nombre; return `${p.nombre} prende el alma de ${alma.nombre} en el filo: su próximo golpe que acierte suma ${AJUSTE_SEGADOR.quemarGolpe} necrótico (el alma se consume entonces).`; }
  if (que === "salvacion") { p.quema_salv = alma.nombre; return `${p.nombre} aprieta el alma de ${alma.nombre}: su próxima salvación fallida se repite (el alma se consume entonces).`; }
  const tirada = tirar(`${AJUSTE_SEGADOR.quemarCura}${signo(mod(valor(p, "car")))}`);
  const antes = p.pv;
  p.pv = Math.min(p.pv_max, p.pv + Math.max(1, tirada.total));
  alma.quemada = true;
  if (esSub(p, "sembrador", 2)) p.savia = { cura: Math.max(1, tirada.total), ...(aliado ? { aliado: aliado.nombre } : {}) };
  return `${p.nombre} quema el alma de ${alma.nombre} y bebe su calor: ${describir(tirada)} → recupera ${p.pv - antes} PV (${p.pv}/${p.pv_max}).`;
}

/** Cierra cada acción (antes de las caídas a 0): Avatar, Deuda de la Guardia y almas quemadas. `antes` = PV antes de la acción. */
export function resolverSegador(partida: Partida, antes: Record<string, { pv: number }>): string[] {
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) {
    if (!segadorNuevo(p)) continue;
    const previo = antes[p.nombre];
    if (p.avatar && !partida.combate && (partida.reloj?.segundos ?? 0) - p.avatar.desde > 60) { delete p.avatar; out.push(`${p.nombre}: se apaga el Avatar de la cosecha.`); }
    if (p.avatar && p.pv <= 0 && previo && previo.pv > 0 && !p.condiciones.includes("muerto")) {
      const alma = almaParaQuemar(p);
      if (alma) { alma.quemada = true; p.pv = 1; out.push(`🌾 Avatar de la cosecha: ${p.nombre} debería caer, pero quema el alma de ${alma.nombre} y queda en 1 PV.`); }
    }
    if (p.guardia_deuda) { delete p.guardia_deuda; out.push(sumarDeuda(p, 1, "la guardia de hueso")); }
    for (const a of (p.almas ?? []).filter((x) => x.quemada)) {
      if (esSub(p, "pastor", 4)) p.alma_gastada = true; // Pastor de sombras: la sombra se rehace
      if (!a.segada) quitarSello(partida, p, a);
      p.almas = p.almas!.filter((x) => x !== a);
      out.push(a.segada ? `El alma segada de ${a.nombre} se consume.` : `El alma de ${a.nombre} se consume: recupera su ${a.habilidad}.`);
    }
  }
  return out;
}

/** Cada asalto nuevo, el Avatar se acorta. */
export function pasarAsaltoSegador(partida: Partida): string[] {
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) {
    if (!p.avatar) continue;
    p.avatar.asaltos -= 1;
    if (p.avatar.asaltos <= 0) { delete p.avatar; out.push(`${p.nombre}: se apaga el Avatar de la cosecha.`); }
  }
  return out;
}

/** Hechizo lanzado por un Segador: suma su círculo a la Deuda. */
export function deudaPorHechizo(p: Personaje, circulo: number, nombre: string): string {
  if (!esSegador(p) || circulo < 1) return "";
  return sumarDeuda(p, circulo, `el hechizo ${nombre}`);
}
