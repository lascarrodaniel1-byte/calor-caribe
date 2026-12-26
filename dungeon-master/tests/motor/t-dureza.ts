// Dureza del mundo (docs/DUREZA.md; BALANCE §46): interruptor por partida `reglas_dureza`, PV/ataque/daño por tramo de nivel, jefes exentos, secuaces, humanos escalados
// y que una partida sin el interruptor (empezada antes, o las pruebas viejas) NO cambia ni una cifra. Dados fijos y fichas sintéticas.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { BESTIARIO, buscarCriatura, type Criatura } from "../../src/bestiario.ts";
import { TABLA, sortearEncuentro } from "../../src/encuentros.ts";
import { VERSION_REGLAS_DUREZA, TABLAS, paramsDureza, exentaDeDureza, extraDano, statsConDureza, secuacesTexto, reglasDurezaNuevas } from "../../src/dureza_base.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

/** Grupo de 2 PJ del nivel dado. `interruptor: false` simula una partida empezada antes (sin `reglas_dureza`). */
function mundo(nivel: number, interruptor = true): { p: Partida; E: (n: string, d: object) => any } {
  const p = nuevaPartida(); normalizarPartida(p);
  if (!interruptor) delete p.reglas_dureza;
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  for (const n of ["Ana", "Bruno"]) E("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 90, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: ["Espada larga"], dote: "Terco" });
  return { p, E };
}
const OGRO: Criatura = { nombre: "Ogro de prueba", categoria: "monstruo", peligro: 3, region: "x", descripcion: "x", ca: 11, pv: "40", velocidad: "9 m", atributos: "x", ataques: ["Maza: +6, 2d8+4 contundente"], rasgos: [], habilidades: [] };
const JEFE: Criatura = { ...OGRO, nombre: "Jefe de prueba", categoria: "jefe", peligro: 5 };
const LEGEND: Criatura = { ...OGRO, nombre: "Legendario de prueba", rasgos: ["2 acciones legendarias por ronda"] };
const salir = (E: (n: string, d: object) => any, def: Criatura, nombre = def.nombre): any => E("aparecer_criatura", { nombre, definicion: def, repetir: true });
const golpe = (E: (n: string, d: object) => any, de: string): string => { iniciarRegistroDados(Array.from({ length: 30 }, () => ({ caras: 20, valor: 10 }))); const r = E("atacar", { atacante: de, objetivo: "Ana", dano: "2d8+4", bono: 6 }).contenido as string; liberarDados(); return r; };

// ---- interruptor
{ const p = nuevaPartida();
  t(p.reglas_dureza === VERSION_REGLAS_DUREZA && VERSION_REGLAS_DUREZA === 2, "nuevaPartida escribe reglas_dureza = 2 (Duro)");
  const vieja = nuevaPartida(); delete vieja.reglas_dureza; normalizarPartida(vieja);
  t(vieja.reglas_dureza === undefined && !reglasDurezaNuevas(vieja) && paramsDureza(vieja) === null, "normalizarPartida nunca activa el interruptor en una partida empezada antes");
  const guardada = JSON.parse(JSON.stringify(vieja)) as Partida; normalizarPartida(guardada);
  t(guardada.reglas_dureza === undefined, "una partida guardada y recargada sin el campo sigue sin él"); }

// ---- sin interruptor: todo idéntico
for (const nv of [1, 5, 9, 13]) {
  const { p, E } = mundo(nv, false); salir(E, OGRO);
  t(p.jefes["Ogro de prueba"].pv === 40 && p.jefes["Ogro de prueba"].pv_max === 40, `sin interruptor, nivel ${nv}: los PV de la criatura son los de su ficha`);
  E("iniciativa", { participantes: ["Ana", "Ogro de prueba"] });
  const r = golpe(E, "Ogro de prueba");
  t(!/dureza/.test(r) && /\[10\] \+ 6 = 16 \[ataque \+6\]/.test(r), `sin interruptor, nivel ${nv}: el ataque de la criatura no suma dureza`, r.split("\n")[0]);
}
{ const { p } = mundo(9, false);
  t(statsConDureza(p, "ataque +3, CA 12, 9 PV, garrote", 1) === "ataque +3, CA 12, 9 PV, garrote" && secuacesTexto(p, 3) === "", "sin interruptor, los stats de humanos y los secuaces no cambian"); }
{ const { p } = mundo(9, false); let nada = true; for (let i = 0; i < 60; i++) { const r = sortearEncuentro(p, { sin_jefe: true, tipo: "combate", region: "Aldenmar" }); if (/DUREZA|daño \d/.test(r)) nada = false; }
  t(nada, "sin interruptor, 60 sorteos de nivel 9 no traen secuaces ni stats con daño"); }

// ---- con interruptor: PV, ataque y daño por tramo
const TRAMOS: [number, number, number, number][] = [[1, 1, 1, 0], [2, 1, 1, 0], [3, 1.1, 2, 0], [4, 1.25, 2, 0.25], [5, 1.25, 2, 0.25], [8, 1.25, 2, 0.25], [9, 1.5, 3, 0.5], [12, 1.5, 3, 0.5], [13, 1.5, 3, 0.5], [18, 1.5, 3, 0.5]];
for (const [nv, pvM, atq, pct] of TRAMOS) {
  const { p, E } = mundo(nv); salir(E, OGRO);
  const pd = paramsDureza(p)!;
  t(pd.pv === pvM && pd.atq === atq && pd.danoPct === pct, `Duro, nivel ${nv}: PV ×${pvM}, ataque +${atq}, daño +${pct * 100} %`);
  t(p.jefes["Ogro de prueba"].pv === Math.round(40 * pvM) && p.jefes["Ogro de prueba"].pv_max === Math.round(40 * pvM), `Duro, nivel ${nv}: aparecer da ${Math.round(40 * pvM)} PV (la ficha, ${40})`);
  E("iniciativa", { participantes: ["Ana", "Ogro de prueba"] });
  const r = golpe(E, "Ogro de prueba");
  t(new RegExp(`\\[10\\] \\+ ${6 + atq} = ${16 + atq} \\[ataque \\+6, dureza \\+${atq}\\]`).test(r), `Duro, nivel ${nv}: el ataque suma +${atq} y lo dice («dureza +${atq}»)`, r.split("\n")[0]);
  const extra = pct ? Math.round(13 * pct) : 0;
  t(pct ? new RegExp(`2d8\\[\\d+,\\d+\\] \\+ 4 \\+ ${extra} = `).test(r) : !/2d8\[\d+,\d+\] \+ 4 \+ \d/.test(r), `Duro, nivel ${nv}: el daño ${pct ? `suma +${extra} (el ${pct * 100} % de 13)` : "no cambia"}`, r.split("\n").find((l) => /^Daño/.test(l)));
}
t(extraDano("2d8+4", 0.25) === "+3" && extraDano("1d4", 0.25) === "+1" && extraDano("2d6+3", 0) === "" && extraDano("1d8", 1) === "+5", "extraDano: % del daño medio, mínimo +1, 0 % no suma");
{ // el nivel medio es el real del grupo: dos PJ de nivel 3 y 6 → 4,5 → 5
  const { p } = mundo(3); p.personajes.Bruno.nivel = 6; t(paramsDureza(p)!.pv === 1.25, "nivel medio 3 y 6 (4,5 → 5): tramo 4-8");
  const v: Partida = nuevaPartida(); t(paramsDureza(v)!.pv === 1, "sin personajes: nivel 1, tramo 1-2 (suave)"); }

// ---- jefes exentos
for (const [nv, def] of [[5, JEFE], [13, JEFE], [13, LEGEND]] as [number, Criatura][]) {
  const { p, E } = mundo(nv); salir(E, def);
  t(exentaDeDureza(def) && p.jefes[def.nombre].pv === 40, `${def.nombre} (nivel ${nv}) está exento: PV de su ficha`);
  E("iniciativa", { participantes: ["Ana", def.nombre] });
  const r = golpe(E, def.nombre);
  t(!/dureza/.test(r) && /\[ataque \+6\]/.test(r) && !/\+ 4 \+ \d/.test(r), `${def.nombre} (nivel ${nv}): ataque y daño sin dureza`, r.split("\n")[0]);
}
{ const juez = buscarCriatura("El Juez") ?? BESTIARIO.find((c) => c.categoria === "jefe")!;
  const regentes = BESTIARIO.filter((c) => c.regente), jefes = BESTIARIO.filter((c) => c.categoria === "jefe"), legend = BESTIARIO.filter((c) => c.rasgos.some((r) => /acciones legendarias/i.test(r)));
  t(jefes.length > 0 && regentes.length > 0 && legend.length > 0 && [...jefes, ...regentes, ...legend].every((c) => exentaDeDureza(c)), `todos los jefes (${jefes.length}), regentes (${regentes.length}) y legendarias (${legend.length}) del bestiario están exentos`);
  const { p, E } = mundo(13); E("aparecer_criatura", { nombre: juez.nombre, plantilla: juez.nombre, repetir: true });
  t(!/\d+d\d+/.test(juez.pv) ? p.jefes[juez.nombre].pv === Number(juez.pv) : p.jefes[juez.nombre].pv_max <= Number(/(\d+)d(\d+)/.exec(juez.pv)![1]) * Number(/(\d+)d(\d+)/.exec(juez.pv)![2]) + 300, `${juez.nombre} aparece sin multiplicar los PV`);
  const comunes = BESTIARIO.filter((c) => !exentaDeDureza(c));
  t(comunes.length > 30 && comunes.every((c) => c.categoria !== "jefe"), `las ${comunes.length} criaturas comunes sí reciben la dureza`); }

// ---- humanos y PNJ del sorteo
{ const { p } = mundo(5);
  t(statsConDureza(p, "ataque +3, CA 12, 9 PV, garrote o ballesta", 1) === "ataque +8, CA 13, 18 PV, daño 1d6+4, garrote o ballesta", "humanos nivel 5: «ataque +3, CA 12, 9 PV» → +8, CA 13, 18 PV y daño 1d6+4 (el 70 % del medio, 3, se funde con el +1)", statsConDureza(p, "ataque +3, CA 12, 9 PV, garrote o ballesta", 1));
  const { p: p1 } = mundo(1); t(/^ataque \+4, CA 12, 10 PV, daño 1d6\+1, /.test(statsConDureza(p1, "ataque +3, CA 12, 9 PV, garrote", 1)), "humanos nivel 1: +1 al ataque, PV ×1,1 y sin cambiar la CA", statsConDureza(p1, "ataque +3, CA 12, 9 PV, garrote", 1));
  const sube = (nv: number) => { const { p: q } = mundo(nv); const m = /ataque \+(\d+), CA (\d+), (\d+) PV/.exec(statsConDureza(q, "ataque +4, CA 14, 16 PV", 2))!; return [Number(m[1]), Number(m[2]), Number(m[3])]; };
  const [a1, c1, v1] = sube(1), [a5, c5, v5] = sube(5), [a9, c9, v9] = sube(9), [a13, c13, v13] = sube(13);
  t(a1 < a5 && a5 < a9 && a9 < a13 && v1 < v5 && v5 < v9 && v9 <= v13 && c1 <= c5 && c13 - 14 <= 1 && c9 <= 15, "los stats de humanos crecen con el nivel (ataque y PV) y la CA sube como mucho +1", `${a1}/${a5}/${a9}/${a13} · ${v1}/${v5}/${v9}/${v13} · CA ${c1}/${c5}/${c9}/${c13}`);
  const conStats = TABLA.filter((x) => x.stats && !x.bestiario);
  t(conStats.length >= 15 && conStats.every((x) => /ataque \+\d+, CA \d+, \d+ PV/.test(statsConDureza(p, x.stats!, x.peligro)) && /daño \d/.test(statsConDureza(p, x.stats!, x.peligro))), `las ${conStats.length} plantillas con stats se reescriben (ataque, CA, PV y daño)`);
  t(TABLAS[2].humanos.every((h) => h.ca <= 1) && TABLAS[1].humanos.every((h) => h.ca <= 1), "ninguna tabla sube la CA de los humanos más de +1");
  // el sorteo lo usa: un combate de humanos de nivel 9 trae el texto escalado y más enemigos
  let visto = false, mas = false;
  for (let i = 0; i < 200 && !(visto && mas); i++) { const q = mundo(9).p; delete q.reglas_enemigos; /* con él, la gente viene con oficio y sin cifras: t-enemigos */ const r = sortearEncuentro(q, { sin_jefe: true, tipo: "combate", region: "Aldenmar" }); if (/iniciativa con pnj \((\d+) enemigos\) — ataque \+\d+, CA \d+, \d+ PV, daño /.test(r)) { visto = true; const m = /Qué es: (.+?) \(combate, (\d+)\)/.exec(r); const pl = TABLA.find((x) => x.nombre === m?.[1]); if (m && pl && Number(m[2]) >= pl.cuantos[0] + 2) mas = true; } }
  t(visto, "el encuentro de humanos del sorteo trae los stats escalados con el nivel (nivel 9)");
  t(mas, "y vienen 2 enemigos más que el mínimo de su plantilla como poco (los humanos no traen secuaces de otra plantilla)"); }

// ---- secuaces
{ t(secuacesTexto(mundo(1).p, 3) === "" && secuacesTexto(mundo(3).p, 3) === "", "niveles 1-3: sin secuaces");
  const t5 = secuacesTexto(mundo(5).p, 3), t4 = secuacesTexto(mundo(4).p, 3), t13 = secuacesTexto(mundo(13).p, 4);
  t(/añade 2 criaturas de peligro 2/.test(t5) && t4 === t5 && /añade 2 criaturas de peligro 3/.test(t13), "nivel 4-8: 2 secuaces de peligro−1; nivel 13: 2 de peligro−1", `${t5} | ${t13}`);
  t(/peligro 1/.test(secuacesTexto(mundo(5).p, 1)), "el peligro de los secuaces no baja de 1");
  const buscar = (nv: number, n = 400): string[] => { const p = mundo(nv).p; const r: string[] = []; for (let i = 0; i < n; i++) r.push(sortearEncuentro(p, { sin_jefe: true, tipo: "combate" })); return r; };
  const n5 = buscar(5), n2 = buscar(2);
  t(n5.filter((r) => /aparecer_criatura con plantilla/.test(r)).length > 20 && n5.filter((r) => /aparecer_criatura con plantilla/.test(r)).every((r) => /DUREZA: añade 2 criaturas de peligro \d \(/.test(r)), "el sorteo de nivel 5: toda plantilla del bestiario trae la indicación de secuaces");
  t(n2.every((r) => !/DUREZA/.test(r)), "el sorteo de nivel 2 no trae ninguna");
  t(n5.every((r) => !/DUREZA.*DUREZA/s.test(r)) && n5.filter((r) => /DUREZA/.test(r)).every((r) => !/aparecer_criatura con plantilla «(El Juez|Ysolde|La Madre)/.test(r)), "la indicación va una sola vez y nunca en un jefe"); }

// ---- tablas: monótonas y acotadas
{ for (const v of [1, 2]) { const c = TABLAS[v].criaturas;
    t(c.every((x, i) => i === 0 || (x.pv >= c[i - 1].pv && x.atq >= c[i - 1].atq && x.danoPct >= c[i - 1].danoPct && x.secuaces >= c[i - 1].secuaces)) && c.every((x, i) => i === 0 || x.desde > c[i - 1].desde), `v${v}: la dureza de criaturas crece (o se mantiene) con el nivel`); }
  const en = (v: number, n: number) => [...TABLAS[v].criaturas].reverse().find((x) => n >= x.desde)!;
  t([1, 2, 3, 4, 5, 8, 9, 13].every((n) => en(2, n).pv >= en(1, n).pv && en(2, n).atq >= en(1, n).atq && en(2, n).danoPct >= en(1, n).danoPct), "Duro ≥ Moderado en cada nivel"); }

// ---- prompt y reglas
{ const s = sistemaWeb(); t(s.length <= 67600 && !/DUREZA|reglas_dureza/.test(s), "el prompt fijo no lleva la dureza y sigue bajo el tope", String(s.length));
  const c = consultarReglas("combate");
  t(/### Dureza/.test(c) && /EXENTOS/.test(c) && /SECUACES/.test(c), "consultar_reglas combate explica la dureza, los secuaces y los exentos"); }

console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
