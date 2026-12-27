// Skandia: cinco criaturas autóctonas, el Wendigo, el Ulfhedinn y el Hombre oso en las islas, el lore de «el invierno empuja» y los encuentros de la
// Salida en la costa de Velmora (solo `reglas_skandia`). Dados fijos o sembrados.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { BESTIARIO, buscarCriatura } from "../../src/bestiario.ts";
import { sortearEncuentro, TABLA } from "../../src/encuentros.ts";
import { TEMAS } from "../../src/saber.ts";
import { LORE_SKANDIA, textoZona } from "../../src/zonas.ts";
import { fechaDe } from "../../src/clima.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any): string => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const SKA = "Islas del norte (Skandia)";

const NUEVAS: [string, number, string][] = [["Oso blanco de los fiordos", 2, "3"], ["Draugr", 3, "6"], ["Trol de escarcha", 3, "6"], ["Jötunn", 4, "10"], ["Hafgufa", 5, "16"]];

function mk(nivel = 9, pv = 900) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  for (const n of ["Aldo", "Brea"]) E("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: pv, ca: 10, atributos: { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" });
  return { p, E };
}

// ---- 1. Las cinco criaturas: ficha, aparecer, atacar y habilidades sin error
for (const [nombre, peligro, vd] of NUEVAS) {
  const c = BESTIARIO.find((x) => x.nombre === nombre)!;
  t(!!c && c.peligro === peligro && c.vd === vd && /^Solo en Skandia/.test(c.region), `${nombre}: peligro ${peligro}, VD ${vd}, solo en Skandia`);
  t(nombre === "Draugr" || !!c.blindaje?.length, `${nombre}: blindaje`);
  t(!!c.botin && !!c.botinItems?.length, `${nombre}: botín con objetos`);
  const m = mk();
  const a = m.E("aparecer_criatura", { nombre }); t(!a.error && !!m.p.jefes[nombre], `${nombre}: aparece`, txt(a).slice(0, 60));
  iniciarRegistroDados(Array.from({ length: 80 }, () => ({ caras: 20, valor: 1 }))); // fallan todas las salvaciones
  for (const h of c.habilidades) {
    if (h.nombre === "Tragar") m.p.personajes.Aldo.condiciones.push("agarrado");
    const r = m.E("habilidad_criatura", { criatura: nombre, habilidad: h.nombre, objetivos: ["Aldo"] });
    t(!r.error, `${nombre}: usa «${h.nombre}»`, txt(r).slice(0, 160));
    if (h.condicion) t(m.p.personajes.Aldo.condiciones.some((x) => x.startsWith(h.condicion!.split(" ")[0])), `${nombre}: «${h.nombre}» deja ${h.condicion}`, m.p.personajes.Aldo.condiciones.join("|"));
    if (h.nombre === "Rompehielos") t(m.p.personajes.Aldo.condiciones.some((x) => /^en el agua/.test(x)) && m.p.personajes.Aldo.condiciones.some((x) => /^ralentizado/.test(x)), "Rompehielos: en el agua y ralentizado por el frío", m.p.personajes.Aldo.condiciones.join("|"));
    if (h.nombre === "Tragar") t(m.p.personajes.Aldo.condiciones.some((x) => x === `tragado (por ${nombre})`), "Hafgufa: Tragar deja dentro", m.p.personajes.Aldo.condiciones.join("|"));
    if (h.nombre !== "Tragar") m.p.personajes.Aldo.condiciones.length = 0;
  }
  liberarDados();
  const ini = m.E("iniciativa", { participantes: ["Aldo", "Brea", nombre] }); t(!ini.error, `${nombre}: iniciativa`, txt(ini).slice(0, 80));
  const at = m.E("atacar", { atacante: nombre, objetivo: "Brea", arma: c.ataques[0].split(":")[0], bono: 20, dano: "1d8+3" });
  t(!at.error, `${nombre}: ataca`, txt(at).slice(0, 100));
  const f = consultarReglas("criatura", nombre); t(f.includes(c.descripcion), `${nombre}: ficha en consultar_reglas`);
}
t(buscarCriatura("troll")!.nombre === "Troll de ciénaga" && buscarCriatura("Troll de escarcha")!.nombre === "Trol de escarcha", "el Troll de ciénaga sigue igual; «Troll de escarcha» es alias");
t(BESTIARIO.find((c) => c.nombre === "Troll de ciénaga")!.pv === "8d10+40", "Troll de ciénaga sin cambios");

// ---- 2. Draugr: resiste lo no mágico, vulnerable al hierro frío
{ const m = mk(); m.E("aparecer_criatura", { nombre: "Draugr" }); const j = m.p.jefes["Draugr"];
  const golpe = (extra: object) => { j.pv = j.pv_max = 500; m.E("danar_criatura", { nombre: "Draugr", cantidad: 20, tipo_dano: "cortante", ...extra }); return 500 - j.pv; };
  t(golpe({}) === 10 && golpe({ material: "hierro frío" }) === 40 && golpe({ magico: true }) === 20, "Draugr: 20 → 10 no mágico, 40 hierro frío, 20 mágico", [golpe({}), golpe({ material: "hierro frío" }), golpe({ magico: true })].join()); }

// ---- 3. Encuentros: solo donde deben
const mkE = (nivel: number) => { const { p } = mk(nivel, 40); return p; };
const sondear = (region: string | undefined, nivel: number, mod: (q: Partida) => void = () => {}) => {
  const vistos = new Map<string, number>(); const base = mkE(nivel);
  for (let v = 1; v <= 1000; v++) {
    const q = structuredClone(base); mod(q);
    iniciarRegistroDados([{ caras: 1000, valor: v }, { caras: 100, valor: 50 }]);
    const o = sortearEncuentro(q, { sin_jefe: true, ...(region ? { region } : {}) }); liberarDados();
    const x = TABLA.find((e) => o.includes(`Qué es: ${e.nombre} (`)); if (x) vistos.set(x.id, (vistos.get(x.id) ?? 0) + 1);
  }
  return vistos;
};
const PROPIOS = ["oso_blanco_skandia", "draugr_skandia", "trol_escarcha_skandia", "jotunn_skandia", "hafgufa_skandia", "ulfhedinn_skandia", "hombre_oso_skandia", "wendigo_skandia"];
const sk = sondear(SKA, 9), skMar = sondear("Mar abierto de Skandia", 9);
t(PROPIOS.filter((i) => i !== "hafgufa_skandia").every((i) => sk.has(i)), "en Skandia salen los autóctonos, el Ulfhedinn, el Hombre oso y el Wendigo", PROPIOS.map((i) => `${i}:${sk.get(i) ?? 0}`).join(" "));
t(!sk.has("hafgufa_skandia") && skMar.has("hafgufa_skandia"), "la Hafgufa solo en mar abierto (no en tierra ni puerto)", String(skMar.get("hafgufa_skandia")));
const abordo = sondear(SKA, 9, (q) => { q.naves = { N: { estado: "a flote" } as any }; q.personajes.Aldo.nave = "N"; });
t(abordo.has("hafgufa_skandia"), "a bordo de una nave en Skandia también");
for (const reg of ["Aldenmar", "Las Ciénagas de Hollín", "La Marca Hueca", "El Bosque de Velo Rojo", "Las Agujas de Vahl", "Karak-Dûm", "Zhal", "Mar abierto frente a la Ciudad-Faro", undefined]) {
  const r = sondear(reg, 9);
  t(!PROPIOS.some((i) => r.has(i)), `${reg ?? "sin región"}: ningún encuentro autóctono de Skandia`, PROPIOS.filter((i) => r.has(i)).join());
}
const p45 = [...sk.entries()].filter(([i]) => TABLA.find((e) => e.id === i)!.peligro >= 4).reduce((s, [, n]) => s + n, 0) / 1000;
const auto = PROPIOS.slice(0, 5).reduce((s, i) => s + (sk.get(i) ?? 0), 0) / 1000;
t(p45 < 0.2 && auto > 0.2, "en Skandia (nivel 9) los autóctonos abundan (>20 %) y el peligro 4-5 es raro (<20 %)", `autóctonos ${auto} · P4+ ${p45}`);
const n3 = sondear(SKA, 3), n1 = sondear(SKA, 1);
t(!n3.has("jotunn_skandia") && !n3.has("wendigo_skandia") && !n1.has("draugr_skandia") && n1.has("oso_blanco_skandia"), "topes por nivel: sin peligro 4 en el 3, sin peligro 3 en el 1");

// ---- 4. La Salida en la costa: solo con reglas_skandia
const COSTA = ["nave_skandia", "banda_skandia", "naufragos_skandia"];
t(nuevaPartida().reglas_skandia === 1, "nuevaPartida escribe reglas_skandia");
{ const vieja = nuevaPartida(); delete vieja.reglas_skandia; normalizarPartida(vieja); t(vieja.reglas_skandia === undefined, "normalizarPartida no lo activa"); }
for (const reg of ["Aldenmar", "Las Ciénagas de Hollín"]) {
  const con = sondear(reg, 5), sin = sondear(reg, 5, (q) => { delete q.reglas_skandia; });
  const mar = sondear(`costa de ${reg}`, 5); // la nave saqueadora solo toca tierra en la costa
  t(!con.has("nave_skandia") && mar.has("nave_skandia"), `${reg}: la nave, solo en la costa`, `${con.get("nave_skandia") ?? 0} · ${mar.get("nave_skandia") ?? 0}`);
  t(COSTA.slice(1).every((i) => con.has(i)) && !COSTA.some((i) => sin.has(i)), `${reg}: la Salida solo con reglas_skandia`, COSTA.map((i) => `${i}:${con.get(i) ?? 0}`).join(" "));
}
for (const reg of [SKA, "La Marca Hueca", "Zhal"]) t(!COSTA.some((i) => sondear(reg, 5).has(i)), `${reg}: la Salida no sale`);
// sin el interruptor, el sorteo es idéntico al de antes: igual que con la tabla sin las plantillas nuevas (misma semilla)
{ const azar = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const correr = (reg: string) => {
    const r = azar(7), out: string[] = []; const base = mkE(5); delete base.reglas_skandia;
    for (let i = 0; i < 300; i++) { const q = structuredClone(base); iniciarRegistroDados([{ caras: 1000, valor: 1 + Math.floor(r() * 1000) }, { caras: 100, valor: 1 + Math.floor(r() * 100) }, { caras: 100, valor: 1 + Math.floor(r() * 100) }, { caras: 100, valor: 1 + Math.floor(r() * 100) }]); out.push(sortearEncuentro(q, { region: reg, sin_jefe: true })); liberarDados(); }
    return out.join("\n");
  };
  const regs = ["Aldenmar", "Las Ciénagas de Hollín", "La Marca Hueca", "El Bosque de Velo Rojo", "Las Agujas de Vahl", "Karak-Dûm", "Zhal"];
  const con = regs.map(correr);
  const nuevas = TABLA.filter((e) => e.skandia || PROPIOS.includes(e.id));
  const guardada = [...TABLA]; TABLA.splice(0, TABLA.length, ...guardada.filter((e) => !nuevas.includes(e)));
  const antes = regs.map(correr); TABLA.splice(0, TABLA.length, ...guardada);
  t(nuevas.length === 11 && con.every((x, i) => x === antes[i]), "sin reglas_skandia, fuera de Skandia el sorteo es idéntico (pesos, orden y dados) con y sin las plantillas nuevas", regs.filter((_, i) => con[i] !== antes[i]).join()); }

// ---- 5. Fechas de la Salida y lore
{ const cal = { inicio: 1 } as any;
  const f = (region: string, dia: number) => fechaDe(cal, region, dia);
  t(f(SKA, 160).estacion === 2 && f(SKA, 199).estacion === 2 && f(SKA, 200).estacion === 3 && f(SKA, 159).estacion === 1, "el otoño de Skandia son los días 160-199");
  t(f("Aldenmar", 160).estacion === 1 && f("Aldenmar", 180).estacion === 1 && f("Aldenmar", 181).estacion === 2 && f("Aldenmar", 199).estacion === 2, "en Velmora: fin del verano (160-180) y principio del otoño (181-199)");
  t(/160 a 199/.test(LORE_SKANDIA) && /260 de los 360/.test(LORE_SKANDIA) && /Salida/i.test(LORE_SKANDIA) && /bocas que alimentar/.test(LORE_SKANDIA), "LORE_SKANDIA cuenta que el invierno empuja");
  t(textoZona(SKA) === LORE_SKANDIA, "textoZona de Skandia");
  const ska = TEMAS.find((x) => x.id === "skandia")!;
  t(/jarl decide/.test(ska.publico!) && /contratan/.test(ska.rumor!) && /bocas que alimentar/.test(ska.erudito!) && !ska.secreto, "saber: público, rumor y erudito");
  const delatores = TEMAS.flatMap((x) => (x.delata ? [x.delata] : []));
  const publico = [LORE_SKANDIA, ska.publico, ska.rumor, ska.erudito, ...BESTIARIO.filter((c) => /Skandia/.test(c.region)).map((c) => `${c.descripcion} ${c.region} ${c.botin}`)].join(" ");
  t(!delatores.some((d) => d.test(publico)) && !/al morir en (plena )?furia|comió carne/i.test([LORE_SKANDIA, ska.publico, ska.rumor, ska.erudito].join(" ")), "ningún secreto en el lore público de Skandia", delatores.filter((d) => d.test(publico)).join());
  const aes = TEMAS.find((x) => x.id === "aesir")!;
  t(![aes.publico, aes.rumor, aes.erudito].some((x) => x && aes.delata!.test(x)) && aes.delata!.test(aes.secreto!), "Æsir es público; su vínculo con los Berserkers, no"); }
t(sistemaWeb().length === 59454, "el prompt fijo sigue en 59.454", String(sistemaWeb().length));
console.log(`\n${ok} ok, ${mal} fallas`);
