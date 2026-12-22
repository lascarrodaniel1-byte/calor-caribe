// «La fama atrae perseguidores» (docs/FAMA.md, BALANCE §38): interruptor por partida `reglas_fama`, peso de los perseguidores, el más famoso manda, tono gloria/infamia,
// tope de peligro, cuántos vienen, jefes fuera de su zona y texto «por qué vienen». Dados fijos y fichas sintéticas: nada depende del azar ni de datos reales.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { TABLA, topePeligro, sortearEncuentro, REGLAS_ENCUENTROS } from "../../src/encuentros.ts";
import { VERSION_REGLAS_FAMA, reglasFamaNuevas, famaDelGrupo, pesoPorFama, topeConFama, AFINIDAD_FAMA, MULT_PERSECUCION, type FamaGrupo } from "../../src/notoriedad.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

/** Grupo sintético; `fama[i]` = [gloria, infamia] del personaje i (hazañas de magnitud 5 y el resto). `interruptor: false` simula una partida empezada antes. */
function grupo(niveles: number[], fama: ([number, number] | null)[] = [], interruptor = true): Partida {
  const p = nuevaPartida(); normalizarPartida(p); delete p.reglas_dureza; /* la dureza (docs/DUREZA.md) no es el tema de esta prueba: cifras de la ficha tal cual */
  if (!interruptor) delete p.reglas_fama;
  niveles.forEach((nivel, i) => ejecutar("guardar_personaje", { don_arcano: false, nombre: `P${i}`, jugador: `P${i}`, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 40, ca: 14, atributos: { fue: 14, des: 12, con: 14, int: 10, sab: 10, car: 10 }, inventario: [] }, p));
  fama.forEach((f, i) => { if (f) darFama(p, `P${i}`, f[0], f[1]); });
  return p;
}
function darFama(p: Partida, quien: string, gloria: number, infamia: number): void {
  const hazanas: { descripcion: string; magnitud: number; tono: "gloria" | "infamia" }[] = [];
  const parte = (pts: number, tono: "gloria" | "infamia") => { let k = 0; while (pts > 0) { const m = Math.min(5, pts); hazanas.push({ descripcion: `Hazaña sintética ${tono} ${k++}`, magnitud: m, tono }); pts -= m; } };
  parte(gloria, "gloria"); parte(infamia, "infamia");
  p.personajes[quien].leyenda = { hazanas };
}
const sortear = (p: Partida, v: number, cuenta = 50, o: object = {}) => { iniciarRegistroDados([{ caras: 1000, valor: v }, { caras: 100, valor: cuenta }]); const s = sortearEncuentro(p, { sin_jefe: true, ...o }); liberarDados(); return s; };
const nombreDe = (s: string) => /Qué es: (.+?) \((combate|peligro|social|hallazgo)/.exec(s)?.[1] ?? "";
const idDe = (s: string) => TABLA.find((x) => x.nombre === nombreDe(s))?.id ?? "?";
const peligroDe = (s: string) => TABLA.find((x) => x.nombre === nombreDe(s))?.peligro ?? -1;
const cuantosDe = (s: string) => Number(/\((?:combate|peligro|social|hallazgo)(?:, (\d+))?\)/.exec(s)?.[1] ?? 1);
const barrido = (mk: () => Partida, region: string, o: object = {}) => { const r: string[] = []; for (let v = 1; v <= 1000; v += 3) r.push(sortear(mk(), v, 50, { region, ...o })); return r; };
const PERSEGUIDORES = new Set(Object.keys(AFINIDAD_FAMA));
const cuentaPers = (xs: string[], ids = PERSEGUIDORES) => xs.filter((s) => ids.has(idDe(s))).length;

// ---- 1. interruptor: nuevaPartida lo escribe; una partida sin él no
{ const n = nuevaPartida();
  t(n.reglas_fama === VERSION_REGLAS_FAMA && VERSION_REGLAS_FAMA === 1 && reglasFamaNuevas(n), "nuevaPartida escribe reglas_fama: 1");
  const v = grupo([5], [[0, 30]], false);
  t(v.reglas_fama === undefined && !reglasFamaNuevas(v) && famaDelGrupo(v) === null, "una partida sin reglas_fama no tiene fama que valga (famaDelGrupo = null)"); }

// ---- 2. sin interruptor, TODO idéntico a hoy (misma semilla de dados): la fama no se mira
{ const base = () => grupo([5, 5, 5, 5]);
  const famosa = () => grupo([5, 5, 5, 5], [[0, 45], null, null, null], false);
  for (const region of ["Aldenmar", "Marca Hueca", ""]) {
    const a = barrido(base, region), b = barrido(famosa, region);
    t(a.length === b.length && a.every((x, i) => x === b[i]), `sin interruptor, con fama máxima, el sorteo es idéntico al de un grupo sin fama (${a.length} tiradas fijas, ${region || "sin región"})`);
  }
  const conInt = () => grupo([5, 5, 5, 5]); // interruptor puesto, pero nadie famoso
  const c = barrido(conInt, "Aldenmar"), a = barrido(base, "Aldenmar");
  t(c.every((x, i) => x === a[i]), "con interruptor pero sin fama, también idéntico (fama desconocida o «conocido» sin peso extra no cambia nada de base)");
  // incluso el texto de una tirada concreta carece de las líneas nuevas
  const s = sortear(famosa(), 500, 50, { region: "Aldenmar" });
  t(!/Por qué vienen|fama/i.test(s), "sin interruptor el texto no menciona la fama"); }

// ---- 3. niveles, el más famoso manda y los muertos no cuentan
{ const f = (g: number, i: number) => famaDelGrupo(grupo([5, 5], [[g, i], null]))!;
  t(famaDelGrupo(grupo([5, 5], [[2, 1], null])) === null, "«desconocido» (3 puntos) no activa nada");
  t([f(4, 0), f(8, 4), f(15, 10), f(30, 10)].map((x) => x.indice).join(",") === "1,2,3,4", "niveles: conocido (4), renombrado (12), reino (25), legendaria (40)");
  const p = grupo([5, 5, 5], [[0, 8], [0, 14], [10, 0]]); // 8 conocido, 14 renombrado, 10 conocido
  const g = famaDelGrupo(p)!;
  t(g.nombre === "P1" && g.indice === 2 && g.infamia === 14 && g.tono === "infamia", "manda el personaje con más puntos (P1, renombrado) y no se suman las famas del grupo", `${g.nombre} ${g.nivel}`);
  const q = grupo([5, 5], [[0, 8], [0, 8]]);
  t(famaDelGrupo(q)!.indice === 1, "dos «conocido» no hacen un «renombrado» (no se suman entre personajes)");
  p.personajes["P1"].condiciones.push("muerto");
  t(famaDelGrupo(p)!.nombre === "P2" && famaDelGrupo(p)!.indice === 1, "un personaje muerto deja de contar: manda el siguiente");
  t(famaDelGrupo(grupo([5], [[12, 9]]))!.tono === "mixta" && famaDelGrupo(grupo([5], [[30, 2]]))!.tono === "gloria", "tono: gloria, infamia o mixta según los puntos"); }

// ---- 4. pesos: ×1,3 / ×1,7 / ×2,2 / ×3 a las plantillas de persecución con su tono principal; nada al resto
{ const F = (indice: number, gloria: number, infamia: number, tono: FamaGrupo["tono"]): FamaGrupo => ({ nombre: "P0", indice, nivel: "x", gloria, infamia, tono });
  const inf = [1, 2, 3, 4].map((i) => pesoPorFama("cazarrecompensas", F(i, 0, 10 * i, "infamia")));
  t(inf.every((x, i) => Math.abs(x - MULT_PERSECUCION[i + 1]) < 1e-9) && MULT_PERSECUCION.join(",") === "1,1.3,1.7,2.2,3", "cazarrecompensas con infamia pura: ×1,3 / ×1,7 / ×2,2 / ×3", inf.join(","));
  const glo = [1, 2, 3, 4].map((i) => pesoPorFama("bandoleros", F(i, 10 * i, 0, "gloria")));
  t(glo.every((x, i) => Math.abs(x - MULT_PERSECUCION[i + 1]) < 1e-9), "bandoleros con gloria pura: los mismos multiplicadores", glo.join(","));
  t(pesoPorFama("manticora", F(4, 0, 50, "infamia")) === 1 && pesoPorFama("tablon", F(4, 50, 0, "gloria")) === 1 && pesoPorFama("devotos", F(4, 50, 0, "gloria")) === 1, "las plantillas que no persiguen (monstruos, hallazgos, culto) no cambian");
  t(pesoPorFama("cazarrecompensas", null) === 1 && pesoPorFama("cazarrecompensas", F(3, 0, 0, "gloria")) === 1, "sin fama, peso 1");
  // tono: la infamia sube más a cazarrecompensas e Inquisición; la gloria más a bandidos y saqueadores
  const I = F(3, 0, 30, "infamia"), G = F(3, 30, 0, "gloria"), M = F(3, 15, 15, "mixta");
  t(pesoPorFama("cazarrecompensas", I) > pesoPorFama("cazarrecompensas", G) && pesoPorFama("inquisicion", I) > pesoPorFama("inquisicion", G), "con infamia pesan más cazarrecompensas e Inquisición que con gloria");
  t(pesoPorFama("bandoleros", G) > pesoPorFama("bandoleros", I) && pesoPorFama("saqueadores", G) > pesoPorFama("saqueadores", I) && pesoPorFama("desertores", G) > pesoPorFama("desertores", I), "con gloria pesan más bandoleros, saqueadores y desertores que con infamia");
  const m = pesoPorFama("cazarrecompensas", M);
  t(m > pesoPorFama("cazarrecompensas", G) && m < pesoPorFama("cazarrecompensas", I), "con las dos, suma ambas en proporción (queda entre gloria pura e infamia pura)", String(m)); }

// ---- 5. en el sorteo real (barrido fijo) los perseguidores salen más con interruptor y fama alta; sin fama o sin interruptor, igual
{ const mk = (fama: [number, number] | null, interruptor = true) => () => grupo([5, 5, 5, 5], [fama], interruptor);
  const sin = cuentaPers(barrido(mk(null), "Aldenmar")), conoc = cuentaPers(barrido(mk([0, 5]), "Aldenmar")), reino = cuentaPers(barrido(mk([0, 30]), "Aldenmar")), leyenda = cuentaPers(barrido(mk([0, 45]), "Aldenmar"));
  const antigua = cuentaPers(barrido(mk([0, 45], false), "Aldenmar"));
  t(sin < conoc && conoc < reino && reino < leyenda, `perseguidores en el barrido: sin fama ${sin} < conocido ${conoc} < reino ${reino} < legendaria ${leyenda}`);
  t(antigua === sin, "la misma fama en una partida antigua no mueve nada", `${antigua} = ${sin}`);
  const caz = (xs: string[]) => cuentaPers(xs, new Set(["cazarrecompensas", "inquisicion"])), band = (xs: string[]) => cuentaPers(xs, new Set(["bandoleros", "saqueadores", "desertores"]));
  const rI = barrido(mk([0, 40]), "Aldenmar"), rG = barrido(mk([40, 0]), "Aldenmar");
  t(caz(rI) > caz(rG) && band(rG) > band(rI), "tono: infamia → más cazarrecompensas e Inquisición; gloria → más bandoleros, saqueadores y desertores", `inf ${caz(rI)}/${band(rI)} · glo ${caz(rG)}/${band(rG)}`); }

// ---- 6. tope de peligro: +1 desde «renombrado», máx. 5, solo con interruptor
{ const F = (indice: number): FamaGrupo => ({ nombre: "P0", indice, nivel: "x", gloria: 10, infamia: 0, tono: "gloria" });
  t([1, 2, 3, 4].map((i) => topeConFama(3, F(i))).join(",") === "3,4,4,4" && topeConFama(5, F(4)) === 5 && topeConFama(3, null) === 3, "topeConFama: sin cambio hasta «conocido», +1 desde «renombrado» y nunca pasa de 5");
  const pel = (mk: () => Partida) => new Set(barrido(mk, "Marca Hueca").map(peligroDe));
  const base = pel(() => grupo([3, 3, 3, 3])), conocido = pel(() => grupo([3, 3, 3, 3], [[0, 5]])), reno = pel(() => grupo([3, 3, 3, 3], [[0, 13]])), antigua = pel(() => grupo([3, 3, 3, 3], [[0, 45]], false));
  t(topePeligro(3) === 3 && !base.has(4) && !conocido.has(4) && !antigua.has(4), "nivel 3: sin fama, con «conocido» y en partida antigua no sale peligro 4");
  t(reno.has(4) && !reno.has(5), "nivel 3 con «renombrado» (y interruptor): sale peligro 4 y nunca 5", [...reno].sort().join(","));
  const alto = new Set(barrido(() => grupo([9, 9, 9, 9], [[0, 45]]), "Marca Hueca").map(peligroDe));
  t(Math.max(...alto) <= 5, "nivel 9 con fama legendaria: el techo sigue en 5"); }

// ---- 7. cuántos vienen: ×1,25 en renombrado, ×1,5 desde reino; solo con plantillas de más de uno y solo con interruptor
{ const buscar = (mk: () => Partida) => { for (let v = 1; v <= 1000; v++) { const s = sortear(mk(), v, 100, { region: "Marca Hueca" }); if (idDe(s) === "bandoleros") return s; } return ""; };
  // 1d1000 con el mismo valor da la misma plantilla solo si los pesos no mueven; se busca por plantilla en cada partida y se compara a la misma tirada de cantidad (d100 = 100: el máximo)
  const cant = (mk: () => Partida) => cuantosDe(buscar(mk));
  const base = cant(() => grupo([5, 5, 5, 5])), con = cant(() => grupo([5, 5, 5, 5], [[0, 5]])), reno = cant(() => grupo([5, 5, 5, 5], [[0, 13]])), reino = cant(() => grupo([5, 5, 5, 5], [[0, 30]])), ant = cant(() => grupo([5, 5, 5, 5], [[0, 45]], false));
  t(base === 6 && con === 6 && ant === 6, "bandoleros (3-6) al máximo: 6 sin fama, con «conocido» y en partida antigua", `${base}/${con}/${ant}`);
  t(reno === Math.round(6 * 1.25) && reino === 9, "renombrado ×1,25 (6 → 8) y reino ×1,5 (6 → 9)", `${reno}/${reino}`);
  // una plantilla de uno solo no cambia (max = 1)
  let uno = true; for (let v = 1; v <= 1000; v += 7) { const f = grupo([9, 9], [[0, 45]]); const s = sortear(f, v, 100); const pl = TABLA.find((x) => x.nombre === nombreDe(s)); if (pl && pl.cuantos[1] === 1 && cuantosDe(s) !== 1) uno = false; }
  t(uno, "las plantillas de uno solo (max 1) no se multiplican"); }

// ---- 8. el texto dice por qué vienen (sin mecánica para los jugadores) y sugiere un cartel con infamia alta
{ const textoPers = (fama: [number, number], interruptor = true) => { const mk = () => grupo([5, 5], [fama, null], interruptor); for (let v = 1; v <= 1000; v++) { const s = sortear(mk(), v, 50, { region: "Aldenmar" }); if (idDe(s) === "cazarrecompensas") return s; } return ""; };
  const inf = textoPers([0, 45]);
  t(/Por qué vienen \(nota interna del DM/.test(inf) && /fama de P0, legendaria \(gloria 0, infamia 45\)/.test(inf) && /buscado/.test(inf), "encuentro de cazarrecompensas: dice al DM por qué vienen (fama, nivel y tono)");
  t(/buscados \{accion: cartel\}/.test(inf), "con infamia alta sugiere abrir un cartel nuevo (solo lo menciona)");
  const glo = (() => { const mk = () => grupo([5, 5], [[40, 0], null]); for (let v = 1; v <= 1000; v++) { const s = sortear(mk(), v, 50, { region: "Aldenmar" }); if (idDe(s) === "bandoleros") return s; } return ""; })();
  t(/Por qué vienen/.test(glo) && /medirse/.test(glo) && !/cartel nuevo/.test(glo), "con gloria: quieren medirse; no sugiere cartel");
  t(!/Por qué vienen/.test(textoPers([0, 45], false)) && !/Por qué vienen/.test(textoPers([0, 2])), "sin interruptor o sin fama no hay línea de motivo");
  const noPers = (() => { const mk = () => grupo([5, 5], [[0, 45], null]); for (let v = 1; v <= 1000; v++) { const s = sortear(mk(), v, 50, { region: "Marca Hueca" }); if (idDe(s) === "manticora") return s; } return "x"; })();
  t(!/Por qué vienen/.test(noPers), "una mantícora no «viene por tu fama»: sin línea de motivo"); }

// ---- 9. jefes fuera de su zona: +3/+6/+9 a prob y regentes en grupo en legendaria
{
  // región sin bonus de jefe: prob base 5 % (media)
  const R = ""; const j = (fama: [number, number] | null, dado: number, interruptor = true) => { const p = grupo([5, 5], [fama, null], interruptor); iniciarRegistroDados([{ caras: 100, valor: dado }]); const s = sortearEncuentro(p, { region: R }); liberarDados(); return s; };
  const esJefe = (s: string) => /JEFE FUERA DE SU ZONA/.test(s);
  t(!esJefe(j(null, 8)) && esJefe(j(null, 5)), "base: probabilidad de jefe 5 %");
  t(esJefe(j([0, 13], 8)) && !esJefe(j([0, 13], 9)), "renombrado: +3 → 8 %");
  t(esJefe(j([0, 30], 11)) && !esJefe(j([0, 30], 12)), "reino: +6 → 11 %");
  t(esJefe(j([0, 45], 14)) && !esJefe(j([0, 45], 15)), "legendaria: +9 → 14 %");
  t(!esJefe(j([0, 45], 14, false)) && !esJefe(j([0, 8], 6)), "sin interruptor, o con solo «conocido», no hay bonus");
  const fuerza = (fama: [number, number] | null, interruptor = true) => { const p = grupo([5, 5], [fama, null], interruptor); iniciarRegistroDados([{ caras: 100, valor: 50 }, { caras: 100, valor: 50 }]); const s = sortearEncuentro(p, { region: "Aldenmar", jefe: "Ysolde" }); liberarDados(); return s; };
  const l = fuerza([0, 45]), r = fuerza([0, 13]), sin = fuerza(null), ant = fuerza([0, 45], false);
  t(/REGENTE/.test(l) && /Presencia: EMISARIO/.test(l) && /EN GRUPO/.test(l) && /La fama de P0 \(legendaria/.test(l), "jefe regente con fama legendaria: sus servidores pueden venir en grupo y se dice por qué");
  t(!/EN GRUPO/.test(r) && /La fama de P0 \(renombrado/.test(r) && /buscados \{accion: cartel\}/.test(r), "con «renombrado» dice por qué pero no manda en grupo; con infamia alta sugiere cartel");
  t(!/La fama de/.test(sin) && !/La fama de/.test(ant) && !/EN GRUPO/.test(ant), "sin fama o sin interruptor, el texto del jefe no cambia");
}

// ---- 10. el prompt fijo no crece: la regla vive solo en el texto del encuentro (bajo demanda)
{ t(sistemaWeb().length === 59454, "el prompt fijo sigue en 59.454 caracteres (≤ 67.600)", String(sistemaWeb().length));
  t(!/fama/i.test(REGLAS_ENCUENTROS), "REGLAS_ENCUENTROS no cambia: el motivo («por qué vienen») solo sale en el texto del encuentro"); }

// ---- 11. la guía de gloria e infamia vive bajo demanda (consultar_reglas fama), no en el prompt fijo
{ const g = consultarReglas("fama");
  t(/ANTE QUIÉN/.test(g) && /Gloria:/.test(g) && /Infamia:/.test(g) && /sin testigos|Sin testigos/i.test(g) && g.length >= 600 && g.length <= 1000, "consultar_reglas {tema: fama} sirve la guía de gloria e infamia (600-1000 car.)", String(g.length));
  t(!sistemaWeb().includes("Qué da gloria y qué infamia"), "la guía no está en el prompt fijo");
  const p = grupo([3]); const r = ejecutar("hazana", { quienes: ["P0"], descripcion: "Libera a los cautivos de la Llama Gris en Aldenmar.", magnitud: 2, tono: "gloria" }, p).contenido;
  t(/consultar_reglas \{tema: "fama"\}/.test(r), "hazana remite a la guía en su texto de retorno"); }

console.log(`${ok} ok, ${mal} fallas`);
