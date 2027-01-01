// Interacciones al azar: mesas de 3-4 PJ de las 12 clases en partidas nuevas, contra El Cirujano y otras criaturas, con sus acciones de clase, runas, Marca, agua, formas,
// almas y negación mezcladas y sin orden sensato. Tras cada llamada se comprueban invariantes. Uso: npx tsx tests/auditoria/interacciones.ts [semilla] [mesas]
// Imprime «problemas: N» (0 = bien) y, de cada uno, la primera vez que sale.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { CLASES, RAZAS } from "../../src/mundo.ts";
import { BESTIARIO } from "../../src/bestiario.ts";
import { FROTAR, NOMBRE_CIRUJANO, SIN_RASTRO } from "../../src/negador.ts";
import { recursosDe } from "../../src/recursos.ts";

let s = Number(process.argv[2] ?? 1) | 0; const mesas = Number(process.argv[3] ?? 60);
const azar = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b) => { b[0] = Math.floor(azar() * 4294967296); return b; };
const de = <T,>(a: readonly T[]): T => a[Math.floor(azar() * a.length)]!;
const problemas = new Map<string, string>(); let llamadas = 0, errores = 0; const porques = new Map<string, number>(); const usos: Record<string, [number, number]> = {};
const MALO = /TypeError|Cannot read|is not a function|undefined|\bNaN\b|is not iterable|call stack|\[object Object\]|\bNegado nv/;
const ARMA: Record<string, string> = { Segador: "Guadaña de Neter", Degollador: "Daga", "Cazador de Brujas": "Shotel", Flagelante: "Bastón" };

for (let m = 0; m < mesas; m++) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  const nivel = 9 + Math.floor(azar() * 9), clases = [...CLASES].sort(() => azar() - 0.5).slice(0, 3 + Math.floor(azar() * 2)).map((c) => c.nombre);
  const X = (n: string, d: object) => {
    llamadas++; let t = "", mal = false;
    const antes = Object.values(p.personajes).map((x) => x.clase).join();
    try { const r = ejecutar(n, d as never, p); t = `${r.contenido}${r.aviso ?? ""}`; mal = !!r.error; } catch (e) { t = `LANZA ${(e as Error).stack}`; problemas.set(`${n} lanza ${(e as Error).message.slice(0, 60)}`, t.slice(0, 500)); }
    if (mal) { errores++; const k = `${n}: ${t.replace(/P\d/g, "P").replace(/\d+/g, "#").slice(0, 150)}`; porques.set(k, (porques.get(k) ?? 0) + 1); } const u = (usos[n] ??= [0, 0]); u[mal ? 1 : 0]++;
    const nota = (k: string, x = "") => { if (!problemas.has(k)) problemas.set(k, `${n} ${JSON.stringify(d).slice(0, 160)} · ${x}`.slice(0, 600)); };
    const f = MALO.exec(t); if (f) nota(`${n}: sale «${f[0]}»`, t.slice(Math.max(0, f.index - 120), f.index + 120));
    if (n !== "guardar_personaje" && Object.values(p.personajes).map((x) => x.clase).join() !== antes) nota("cambia una clase", antes);
    for (const x of Object.values(p.personajes)) {
      if (!Number.isInteger(x.pv) || x.pv < 0 || x.pv > x.pv_max + 200) nota(`PV raros (${n})`, `${x.nombre} ${x.pv}/${x.pv_max}`);
      if (!!x.negado !== x.condiciones.includes("negado")) nota(`negado y su condición no van juntos (${n})`, x.nombre);
      if (x.negado && (x.furia || x.forma)) nota(`negado con furia o forma (${n})`, `${x.nombre} ${x.clase} furia ${x.furia} forma ${x.forma?.nombre}`);
      if (x.negado && !p.combate) nota(`negado fuera de combate (${n})`, x.nombre);
      if (new Set(x.condiciones).size !== x.condiciones.length) nota(`condición repetida (${n})`, x.condiciones.join("|"));
      if (x.marca_caza?.objetivo && p.jefes[x.marca_caza.objetivo] && p.jefes[x.marca_caza.objetivo]!.pv <= 0) nota(`marca sobre un muerto (${n})`, x.marca_caza.objetivo);
    }
    for (const j of Object.values(p.jefes)) if (!Number.isFinite(j.pv) || j.pv > j.pv_max) nota(`PV de criatura raros (${n})`, `${j.nombre} ${j.pv}/${j.pv_max}`);
    return { t, mal };
  };
  clases.forEach((clase, i) => {
    const r = X("guardar_personaje", { don_arcano: false, nombre: `P${i}`, jugador: `j${i}`, linaje: "noble", raza: "Humano del Faro", clase, nivel, pv_max: 60 + nivel * 5, ca: 15, atributos: { fue: 16, des: 16, con: 14, int: 16, sab: 16, car: 16 }, inventario: [ARMA[clase] ?? "Espada larga", "Arco largo", "Frasco de sal", "Papel sagrado"], dote: "Duro de pelar" });
    if (r.mal) problemas.set(`no se crea ${clase}`, r.t.slice(0, 200)); else { const x = p.personajes[`P${i}`]!; x.manos = { principal: ARMA[clase] ?? "Espada larga" } as never; if (azar() < 0.4) { const raza = de(RAZAS).nombre; if (!/Trit|Drac/.test(raza)) x.raza = raza; } }
  });
  const pj = Object.keys(p.personajes); if (!pj.length) continue;
  for (const n of pj) { const g = p.personajes[n]!.magia; if (g) { g.tipos = [...new Set([...(g.tipos ?? []), "agua", "tierra", "fuego", "viento"])]; if (!g.escuelas.includes("elemental")) g.escuelas.push("elemental"); } }
  const cir = azar() < 0.75; if (cir) X("usar_recurso", { quien: pj[0], recurso: "Mano Vacía", opcion: "cinco", objetivo: "cirujano" });
  for (let k = 0; k < (cir ? 1 : 3); k++) X("aparecer_criatura", { nombre: de(BESTIARIO.filter((c) => c.peligro <= 4)).nombre, repetir: true });
  X("iniciativa", { participantes: [...pj, ...Object.keys(p.jefes)] });
  for (const n of pj) if (p.personajes[n]!.clase === "Caballero Juramentado") X("juramento", { quien: n, accion: "jurar", votos: ["Amparo", "Luz", "Merced"] });
  if (azar() < 0.4) X("plano", { escena: "sala", poner: [{ nombre: pj[0] }] }); if (p.plano) for (const n of [...pj.slice(1), ...Object.keys(p.jefes)]) X("plano", { poner: [{ nombre: n, ref: pj[0], direccion: de(["N", "S", "E", "O", "NE", "SO"]), metros: de([1.5, 1.5, 1.5, 6]) }] });
  for (let k = 0; k < 90; k++) {
    const q = de(pj), x = p.personajes[q]!, malos = Object.keys(p.jefes), o = malos.length ? de(malos) : "nadie", otro = de(pj);
    if (!p.combate && azar() < 0.5) X("iniciativa", { participantes: [...pj, ...malos] });
    /** El que tiene esa clase en la mesa (si no hay, no se llama). */
    const con = (clase: string, f: (n: string) => void) => () => { const n = pj.find((v) => p.personajes[v]!.clase === clase); if (n) f(n); else golpe(); };
    const usar = (recurso: string | undefined, d: object = {}) => X("usar_recurso", { quien: q, recurso: recurso ?? "Furia", ...d });
    const C = NOMBRE_CIRUJANO;
    const golpe = () => X("atacar", { atacante: q, objetivo: o, arma: x.manos?.principal ?? "puño", dano: "1d8+3", ...(azar() < 0.2 ? { ventaja: true } : {}), ...(x.clase === "Caballero Juramentado" && azar() < 0.4 ? { castigo: true } : {}) });
    const suyo = () => { const j = p.jefes[o]; if (!j) return; const l = j.definicion.ataques[0] ?? "Garra: +5, 2d6 cortante"; X("atacar", { atacante: o, objetivo: q, arma: l.split(/[:(]/)[0]!.trim(), dano: /\d+d\d+(\+\d+)?/.exec(l)?.[0] ?? "2d6", ...(azar() < 0.15 ? { reaccion: true } : {}) }); };
    de([golpe, golpe, golpe, suyo, suyo, suyo,
      () => usar(de(recursosDe(x)).def?.nombre, azar() < 0.5 ? { objetivo: de([o, otro]) } : {}), () => usar(de(recursosDe(x)).def?.nombre, { objetivo: de([o, otro]) }),
      () => usar("Lavar la sangre"),
      () => X("lanzar_hechizo", { lanzador: q, hechizo: de(["Conjurar agua", "Conjurar agua", "Telaraña", "Descarga de fuego"]), objetivo: o }), () => X("lanzar_hechizo", { lanzador: q, hechizo: de(["Volar", "Acelerar", "Escudo", "Curar heridas", "Silencio sagrado"]), objetivo: otro }),
      () => X("habilidad_criatura", { criatura: C, habilidad: de([FROTAR, FROTAR, FROTAR, SIN_RASTRO, "Ceniza a los ojos", "Estacas de sutura"]), objetivos: [p.jefes[C]?.sangre?.[0] ?? q] }),
      () => { const j = p.jefes[o]; if (j?.definicion.habilidades.length) X("habilidad_criatura", { criatura: o, habilidad: de(j.definicion.habilidades).nombre, objetivos: [q, otro].filter((v, i, a) => a.indexOf(v) === i) }); },
      con("Cazador de Brujas", (n) => X("papeles", { quien: n, accion: de(["colocar", "recoger", "ver", "escribir", "clavar", "tomar_sangre", "marcar_sangre"]), objetivo: o, escenario: "cerrado", cantidad: 4 })),
      con("Artificiero", (n) => X("artificiero", { quien: n, accion: de(["automata_crear", "automata_atacar", "automata_atacar", "infundir", "infundir", "fusionar", "separar", "ver"]), objetivo: o, nombre: "Tuerca", ...(azar() < 0.5 ? { plano: "arma_ceniza", objeto: "Espada larga" } : { plano: "filo_brasa", objeto: "Espada larga" }) })),
      con("Segador", (n) => X("guadana", { quien: n, accion: de(["invocar", "invocar", "despedir"]) })), con("Segador", (n) => X("sellar_alma", { quien: n, objetivo: o })), con("Segador", (n) => X("descarga", { quien: n, objetivo: o })), con("Segador", (n) => X("invocacion", { quien: n, accion: de(["ver", "elegir", "usar"]) })),
      con("Caballero Juramentado", (n) => X("imposicion_manos", { quien: n, objetivo: otro, pv: 5 })), con("Degollador", (n) => X("estudiar_presa", { quien: n, objetivo: o })), con("Druida", (n) => X("usar_recurso", { quien: n, recurso: "Forma salvaje", opcion: de(["lobo", "oso", "aguila", "volver"]) })),
      () => X("accion_combate", { quien: q, accion: de(["esquivar", "correr", "retirarse", "esconderse"]) }), () => X("reaccion", { quien: q, tipo: "ataque_oportunidad", objetivo: o }), con("Flagelante", (n) => X(de(["sangre_ajena", "cadenas"]), { quien: n, objetivo: o, accion: de(["atar", "atraer", "soltar"]) })),
      () => { const pa = p.personajes[q]!; if (azar() < 0.7 && !pa.inventario.some((i) => /explosivo/i.test(i))) pa.inventario.push("Explosivo de minero (x3)"); X("atacar", { atacante: q, objetivo: de([o, otro, "la puerta"]), arma: "Explosivo de minero", alcanza: azar() < 0.5 ? [o, otro] : azar() < 0.5 ? [] : [o, "Desconocido"], ca: 8 + Math.floor(azar() * 8) }); },
      () => X("siguiente_asalto", {}), () => X("siguiente_asalto", {}), () => X("siguiente_asalto", {}), () => X("danar_criatura", { nombre: o, cantidad: 1 + Math.floor(azar() * 30) }), () => X("modificar_personaje", { nombre: q, pv: Math.floor(azar() * 40) - 10 }), () => X("modificar_personaje", { nombre: q, quitar_condiciones: ["negado"] }),
    ])();
    if (k % 30 === 29) { const q2: Partida = JSON.parse(JSON.stringify(p)); normalizarPartida(q2); if (/undefined|NaN|\[object/.test(estadoParaDM(q2))) problemas.set("estado del DM", /.{80}(undefined|NaN|\[object).{40}/.exec(estadoParaDM(q2))?.[0] ?? ""); }
    if (azar() < 0.01) X("terminar_combate", { resultado: "se van" });
  }
  X("terminar_combate", { resultado: "fin" }); X("descanso", { tipo: "largo", personajes: pj });
}
console.log(`mesas ${mesas}, llamadas ${llamadas} (rechazadas ${errores}); problemas: ${problemas.size}`);
if (process.argv.includes("--usos")) console.log(Object.entries(usos).map(([k, [a, b]]) => `${k} ${a}/${a + b}`).join(" · "));
if (process.argv.includes("--porques")) for (const [k, v] of [...porques].sort((a, b) => b[1] - a[1]).slice(0, 60)) console.log(`${v} ${k}`);
for (const [k, v] of problemas) console.log(`- ${k}\n    ${v}`);
process.exit(problemas.size ? 1 : 0);
