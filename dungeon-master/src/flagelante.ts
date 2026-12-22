// Flagelante de Haema: monje guerrero hecho para recibir daño y devolverlo. Su comunión del dolor le da más daño cuanto
// más cerca de la muerte está (cuatro niveles por cuartos de PV, sin tocar sus características), devuelve el golpe a
// quien lo hiere, se cura con la sangre ajena y ata o acerca a sus enemigos con las cadenas.
import type { Partida, Personaje } from "./estado.js";
import { danar } from "./bestiario.js";
import { aplicarCondicion, condsDe, localizar, puedeActuar, turnoDe, type DatosAtaque, type ResultadoAtaque } from "./combate.js";
import { describir, tirar } from "./dados.js";
import { bonoDolor, esFlagelante, esquivaAutomatica, nivelDolor, pasoElusivoActivo } from "./flagelante_base.js";
import { cortarHemorragia } from "./heridas.js";
import { usosAturdirExtra } from "./subclases_flagelante_base.js";
import { ALDESCANSAR, RECURSOS_CLASE } from "./recursos.js";
import { motivoNoActua, reconocer } from "./condiciones.js";
import { actualizarPlano, distanciaPlano } from "./espacio.js";
import { bonoManiobra } from "./maniobras.js";
import { competencia, mod, signo, valor } from "./reglas.js";
import { exigirLibre, selloDe } from "./segador_base.js";
import { gradoHaema, alcanceCadenas, asaltosCestos, bonoCadenas, bonoDanoCestos, cestosActivos, conSangre, manoHaema, NOMBRE_CESTOS, sangreViva, TABLA_CESTOS, topeCuraCestos, usosCestos } from "./runas_haema_base.js";
import { esHemorragia, iniciarHemorragia } from "./heridas.js";

import { nvl } from "./niveles.js";
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

function flagelante(partida: Partida, quien: string): Personaje {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(quien) || (x.jugador && norm(x.jugador) === norm(quien)));
  if (!p) throw new Error(`No hay ningún personaje llamado «${quien}».`);
  if (!esFlagelante(p)) throw new Error(`${p.nombre} no es un Flagelante.`);
  return p;
}

RECURSOS_CLASE["Flagelante"] = [
  {
    nombre: "Golpe aturdidor",
    desde: 5,
    max: (p) => 1 + usosAturdirExtra(p),
    recarga: "corto",
    efecto: (p) => `${p.nombre} golpea un punto vital: el objetivo hace una salvación de CON contra CD ${8 + competencia(p) + mod(valor(p, "sab"))} o queda aturdido hasta el final de su próximo turno (aplícalo con condicion).`,
  },
  { nombre: NOMBRE_CESTOS, desde: 1, adicional: true, max: usosCestos, recarga: "corto", efecto: (p, partida) => conjurarCestos(p, partida) },
];

// ------------------------------------------------------------------ cestos de sangre (docs/FLAGELANTE.md)

function conjurarCestos(p: Personaje, partida?: Partida): string {
  if (!partida?.combate) throw new Error("Los cestos de sangre se conjuran en combate (duran asaltos): empieza el combate con iniciativa.");
  if (cestosActivos(p)) throw new Error(`${p.nombre} ya lleva los cestos de sangre (${p.cestos!.asaltos} asalto(s)): solo un conjuro activo a la vez; no se gasta el uso.`);
  const asaltos = asaltosCestos(p);
  p.cestos = { asaltos, curado: 0 };
  return `🩸 ${p.nombre} abre la mano y la sangre de Haema se endurece en cestos (guanteletes de sangre) durante ${asaltos} asalto(s): +${TABLA_CESTOS.ataque[gradoDe(p)]} al ataque y +${TABLA_CESTOS.dano[gradoDe(p)]} al daño cuerpo a cuerpo; cada golpe que hiere deja hemorragia y le cura la mitad del daño (hasta ${topeCuraCestos(p)} PV por asalto). Acción adicional.`;
}
const gradoDe = (p: Personaje) => gradoHaema(p.nivel) - 1;

ALDESCANSAR.push((p) => { delete p.cestos; });

/** Cada asalto nuevo: los cestos duran un asalto menos y la cura por asalto se reinicia; al llegar a 0 (o caer a 0 PV) se disipan. */
export function pasarAsaltoHaema(partida: Partida): string[] {
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) {
    if (!p.cestos) continue;
    if (p.pv <= 0 || p.condiciones.includes("muerto")) { delete p.cestos; out.push(`🩸 Los cestos de sangre de ${p.nombre} se disipan: cae.`); continue; }
    p.cestos.curado = 0;
    p.cestos.asaltos -= 1;
    if (p.cestos.asaltos <= 0) { delete p.cestos; out.push(`🩸 Los cestos de sangre de ${p.nombre} se disipan.`); }
  }
  return out;
}

/** Tras un golpe cuerpo a cuerpo con los cestos: el objetivo con sangre sangra (hemorragia) y el Flagelante se cura parte del daño, con tope por asalto. */
export function golpeDeCestos(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): string {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p || !esFlagelante(p) || !cestosActivos(p) || e.a_distancia) return "";
  if (!((r.dano ?? 0) > 0) || (r.resultado !== "impacto" && r.resultado !== "critico" && r.resultado !== "roce")) return "";
  let c: ReturnType<typeof localizar>;
  try { c = localizar(partida, e.objetivo); } catch { return ""; }
  if (c.nombre === p.nombre || !conSangre(c)) return "";
  const l: string[] = [];
  if (sangreViva(c)) {
    if (c.tipo === "pj") { const h = iniciarHemorragia(c.p, `cestos de sangre de ${p.nombre}`); if (h) l.push(h); }
    else { const cs = condsDe(c); if (!cs.some(esHemorragia)) { cs.push(`hemorragia (cestos de ${p.nombre})`); l.push(`🩸 ${c.nombre} sangra: hemorragia, 1 PV por asalto hasta que acabe el combate o la detengan.`); } }
  }
  const st = p.cestos!;
  const quiere = Math.max(1, Math.floor((r.dano ?? 0) * TABLA_CESTOS.cura));
  const cura = Math.max(0, Math.min(quiere, topeCuraCestos(p) - st.curado, p.pv_max - p.pv));
  if (cura > 0) { p.pv += cura; st.curado += cura; l.push(`🩸 Cestos de sangre: ${p.nombre} recupera ${cura} PV (${p.pv}/${p.pv_max}${st.curado >= topeCuraCestos(p) ? "; tope del asalto" : ""}).`); }
  else if (p.pv >= p.pv_max) l.push(`🩸 Cestos de sangre: ${p.nombre} ya tiene todos sus PV.`);
  return l.join("\n");
}

// ------------------------------------------------------------------ comunión del dolor

/** Antes de atacar: suma el daño de la comunión del dolor (+1 a +4 según su nivel de dolor), el de la Mano del penitente y el de los Cestos de sangre (los dos últimos solo cuerpo a cuerpo). */
export function aplicarDolor(partida: Partida, e: DatosAtaque): { e: DatosAtaque; nota?: string } {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p || !esFlagelante(p) || !e.dano) return { e };
  const b = bonoDolor(p);
  let extra = b;
  const notas = [b ? `🩸 Comunión del dolor (nivel ${nivelDolor(p)}/4): +${b} al daño.` : "🔒 Su comunión del dolor está sellada: sin daño extra."];
  if (!e.a_distancia) {
    const m = manoHaema(p), c = bonoDanoCestos(p);
    if (m) { extra += m; notas.push(`✋ Mano del penitente: +${m} al daño.`); }
    if (c) { extra += c; notas.push(`🩸 Cestos de sangre: +${c} al daño.`); }
  }
  return { e: extra ? { ...e, dano: `${e.dano}+${extra}` } : e, nota: notas.join("\n") };
}

/** Tras un golpe cuerpo a cuerpo que lo hiere, el Flagelante lo devuelve: (nivel de dolor)d4, una vez por asalto (nivel 2+). */
export function devolverDolor(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): string {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.objetivo));
  if (!p || !esFlagelante(p) || p.nivel < nvl(2) || e.a_distancia || motivoNoActua(p) || selloDe(p.sellos, "Comunión del dolor")) return "";
  if ((r.resultado !== "impacto" && r.resultado !== "critico") || !((r.dano ?? 0) > 0) || p.pv <= 0) return "";
  if (norm(e.atacante) === norm(p.nombre)) return "";
  const t = turnoDe(partida, p.nombre);
  if (t.reaccion) return "";
  const at = localizar(partida, e.atacante);
  if (at.tipo === "pj" || (at.tipo === "pnj" && at.n.aliado)) return ""; // no devuelve el golpe a sus compañeros
  const dist = distanciaPlano(partida, p.nombre, at.nombre);
  if (dist && dist.metros > 2) return "";
  t.reaccion = true;
  const n = nivelDolor(p);
  const d = tirar(`${n}d4`);
  let extra = "";
  if (at.tipo === "criatura") { extra = ` (${danar(at.j, d.total)})`; if (at.j.pv <= 0 && !r.muerto) r.muerto = at.j.nombre; }
  else if (at.n.pv !== undefined) { at.n.pv = Math.max(0, at.n.pv - d.total); extra = ` (${at.n.pv}/${at.n.pv_max ?? "?"} PV)`; }
  return `🩸 Devolver el dolor: ${p.nombre} (dolor ${n}/4) le devuelve el golpe a ${at.nombre}: ${n}d4 ${describir(d)} = ${d.total}${extra}. Gasta su reacción.`;
}

// ------------------------------------------------------------------ sangre ajena

export function sangreAjena(partida: Partida, d: { quien: string; objetivo: string }): string {
  const p = flagelante(partida, d.quien);
  exigirLibre(p, "Sangre ajena");
  if (p.nivel >= nvl(3)) throw new Error(`Desde el nivel 5 ${p.nombre} no necesita untarse la sangre: el mero contacto con la de un enemigo al que hiere cuerpo a cuerpo lo cura solo (pasivo, una vez por asalto).`);
  const motivo = puedeActuar({ tipo: "pj", nombre: p.nombre, p });
  if (motivo) throw new Error(motivo + ".");
  const c = localizar(partida, d.objetivo);
  if (c.nombre === p.nombre) throw new Error("La sangre tiene que ser ajena.");
  const dist = distanciaPlano(partida, p.nombre, c.nombre);
  if (dist && dist.metros > 2) throw new Error(`${c.nombre} está a ${dist.metros} m: tiene que estar a su alcance para recoger su sangre.`);
  if (!sangreViva(c)) throw new Error(`${c.nombre} no tiene sangre viva que sirva: la comunión no funciona con no-muertos ni criaturas sin sangre.`);
  const herido = c.tipo === "pj" ? c.p.pv < c.p.pv_max : c.tipo === "criatura" ? c.j.pv < c.j.pv_max : c.n.pv === undefined || c.n.pv < (c.n.pv_max ?? c.n.pv + 1);
  if (!herido) throw new Error(`${c.nombre} no sangra: tiene que haber perdido PV para que haya sangre que recoger.`);
  if (partida.combate) {
    const t = turnoDe(partida, p.nombre);
    if (t.adicional) throw new Error(`${p.nombre} ya usó su acción adicional este asalto (${t.adicional}).`);
    t.adicional = "sangre ajena";
  }
  return curarConSangre(p, c.nombre, `2d6+${p.nivel}`).join("\n");
}

/** Cura al Flagelante con sangre ajena: PV y su hemorragia se detiene. */
function curarConSangre(p: Personaje, de: string, dados: string): string[] {
  const lineas: string[] = [];
  const cura = tirar(dados);
  const antes = p.pv;
  p.pv = Math.min(p.pv_max, p.pv + cura.total);
  lineas.push(`${p.nombre} recoge la sangre de ${de}: ${describir(cura)} → recupera ${p.pv - antes} PV (${p.pv}/${p.pv_max}).`);
  if (cortarHemorragia(p)) lineas.push("Su hemorragia se detiene.");
  lineas.push(`Su dolor baja a ${nivelDolor(p)}/4.`);
  return lineas;
}

/** Nivel 5+: el mero contacto con la sangre de un enemigo al que hiere cuerpo a cuerpo lo cura (una vez por asalto, sin acción). */
export function curacionPasiva(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): string {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p || !esFlagelante(p) || p.nivel < nvl(3) || e.a_distancia || p.pv <= 0 || !partida.combate || selloDe(p.sellos, "Sangre ajena")) return "";
  if (!((r.dano ?? 0) > 0) || (r.resultado !== "impacto" && r.resultado !== "critico" && r.resultado !== "roce")) return "";
  const c = localizar(partida, e.objetivo);
  if (c.nombre === p.nombre || !sangreViva(c)) return "";
  const t = turnoDe(partida, p.nombre);
  if (t.sangre) return "";
  t.sangre = true;
  return `🩸 Contacto con la sangre (pasivo): ` + curarConSangre(p, c.nombre, "1d6").join(" ");
}

// ------------------------------------------------------------------ cadenas

export function cadenas(partida: Partida, d: { quien: string; objetivo: string; accion: "atar" | "atraer" | "soltar" }): string {
  const p = flagelante(partida, d.quien);
  exigirLibre(p, "Cadenas");
  const m = p.manos;
  if (!p.inventario.some((x) => /cadenas?/i.test(x))) throw new Error(`${p.nombre} no lleva cadenas.`);
  if (m && !/cadenas?/i.test(`${m.principal ?? ""} ${m.secundaria ?? ""}`)) throw new Error(`${p.nombre} no empuña las cadenas: lleva ${m.principal ?? "nada"}${m.secundaria ? ` y ${m.secundaria}` : ""}. Usa empuñar antes.`);
  const at = { tipo: "pj" as const, nombre: p.nombre, p };
  const motivo = puedeActuar(at);
  if (motivo) throw new Error(motivo + ".");
  const ob = localizar(partida, d.objetivo);
  const atado = (c: typeof ob) => condsDe(c).find((x) => reconocer(x)?.id === "agarrado" && x.toLowerCase().includes(`cadenas de ${p.nombre}`.toLowerCase()));
  if (d.accion === "soltar") {
    const x = atado(ob);
    if (!x) throw new Error(`${ob.nombre} no está atado con las cadenas de ${p.nombre}.`);
    const l = condsDe(ob); l.splice(l.indexOf(x), 1);
    return `${p.nombre} suelta las cadenas: ${ob.nombre} queda libre.`;
  }
  const dist = distanciaPlano(partida, p.nombre, ob.nombre);
  const alcance = alcanceCadenas(p);
  if (dist && dist.metros > alcance) throw new Error(`${ob.nombre} está a ${dist.metros} m: las cadenas llegan a ${alcance} m.`);
  if (partida.combate) turnoDe(partida, p.nombre); // gasta su acción (la lleva el DM)
  const a = bonoManiobra(at, "atletismo");
  const atl = bonoManiobra(ob, "atletismo"), acr = bonoManiobra(ob, "acrobacias");
  const def = atl.bono >= acr.bono ? { ...atl, hab: "Atletismo" } : { ...acr, hab: "Acrobacias" };
  const ta = tirar(`1d20${signo(a.bono + bonoCadenas(p))}`), td = tirar(`1d20${signo(def.bono)}`);
  const cab = `${p.nombre} lanza las cadenas a ${ob.nombre} (Atletismo ${describir(ta)}) contra ${def.hab} ${describir(td)}`;
  if (ta.total <= td.total) return `${cab} → FALLA: las cadenas se enredan en el aire o se las quita.`;
  const grande = ob.tipo === "criatura" && ob.j.definicion.peligro >= 4;
  const lineas = [`${cab} → ¡PRESA!`];
  if (d.accion === "atar") {
    lineas.push(aplicarCondicion(partida, { objetivo: ob.nombre, accion: "aplicar", condicion: "agarrado", nota: `cadenas de ${p.nombre}` }).split("\n")[0]);
    lineas.push(`${ob.nombre} queda atado (velocidad 0). Puede soltarse con una prueba de Atletismo o Acrobacias (maniobra escapar) o si ${p.nombre} queda incapacitado.`);
  } else if (grande) lineas.push(`${ob.nombre} es demasiado grande y pesado para arrastrarlo: las cadenas lo traban pero no lo mueven.`);
  else {
    const metros = dist ? Math.max(0, dist.metros - 1.5) : 0;
    if (dist && metros > 0) lineas.push(actualizarPlano(partida, { mover: [{ nombre: ob.nombre, hacia: p.nombre, metros }] }).split("\n")[0]);
    lineas.push(`${p.nombre} tira de las cadenas y atrae a ${ob.nombre} hasta su alcance${dist ? "" : " (muévelo en el plano)"}.`);
  }
  return lineas.join("\n");
}

// ------------------------------------------------------------------ paso elusivo

/** Nivel 7: declara el Paso elusivo (gasta su reacción). Con el dolor al máximo no hace falta: se hace solo y no falla. */
export function pasoElusivo(partida: Partida, d: { quien: string }): string {
  const p = flagelante(partida, d.quien);
  if (!partida.combate) throw new Error("El Paso elusivo se usa en combate.");
  if (!pasoElusivoActivo(p)) throw new Error(`${p.nombre} aún no tiene el Paso elusivo (nivel 7).`);
  const motivo = puedeActuar({ tipo: "pj", nombre: p.nombre, p });
  if (motivo) throw new Error(motivo + ".");
  if (esquivaAutomatica(p)) return `${p.nombre} tiene el dolor al máximo (4/4): su esquiva es automática y no falla nunca; se hace sola ante el siguiente golpe, sin declararla.`;
  const t = turnoDe(partida, p.nombre);
  if (t.reaccion) throw new Error(`${p.nombre} ya usó su reacción este asalto.`);
  t.reaccion = true;
  t.pasoElusivo = true;
  return `${p.nombre} se prepara para apartarse: el siguiente ataque contra él que fuera a acertar se esquiva si su tirada de Acrobacias (1d20 + DES + competencia) iguala o supera el total del ataque. Gasta su reacción. (Con el dolor al máximo es automático.)`;
}
