import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const mundo = () => { const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p); return { p, E }; };
const ficha = (E: any, n: string, clase: string, nivel: number, extra: any = {}) => E("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza: "Humano del Faro", clase, nivel, pv_max: 60, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: [], dote: "Terco", ...extra });
const fijos = (v: number, n = 40) => iniciarRegistroDados(Array.from({ length: n }, () => ({ caras: 20, valor: v })));
const enemigo = (E: any, n: string, nombre = "Hambriento", metros = 1.5) => { E("aparecer_criatura", { nombre, repetir: true }); E("iniciativa", { participantes: [n, nombre] }); E("plano", { escena: "sala", poner: [{ nombre: n }] }); E("plano", { poner: [{ nombre, ref: n, direccion: "N", metros }] }); };

const esErr = (s: string) => /^ERROR|no empuña|no tiene mano libre|Error/.test(s);
const intenta = (E: any, d: object): string => { try { return txt(E("atacar", d)); } catch (e: any) { return "ERROR " + (e?.message ?? e); } };
const con = (clase: string, inv: string[], manos?: { principal?: string; secundaria?: string; dos?: boolean }) => {
  const { p, E } = mundo(); ficha(E, "Rom", clase, 1, { inventario: inv }); enemigo(E, "Rom");
  if (manos) E("empunar", { quien: "Rom", principal: manos.principal, secundaria: manos.secundaria });
  return { p, E };
};

// ---- Flagelante con la maza en la mano: el puñetazo vale y no cambia lo que empuña
for (const arma of ["puño", "puño de Haema", "puñetazo"]) {
  const { p, E } = con("Flagelante", ["Maza"], { principal: "Maza" });
  fijos(15); const r = intenta(E, { atacante: "Rom", objetivo: "Hambriento", arma }); liberarDados();
  t(!esErr(r) && /Haemajitsu/.test(r) && /1d6/.test(r) && /contundente/i.test(r), `Flagelante con maza: «${arma}» es Haemajitsu`, r.slice(0, 120));
  t(/maza/i.test(p.personajes.Rom.manos?.principal ?? ""), "sigue empuñando la maza", p.personajes.Rom.manos?.principal);
}
{ // sin arma y con la maza: sigue atacando con la maza (como hoy)
  const { E } = con("Flagelante", ["Maza"], { principal: "Maza" });
  fijos(15); const r = intenta(E, { atacante: "Rom", objetivo: "Hambriento", dano: "1d6+3" }); liberarDados();
  t(!/Haemajitsu/.test(r), "sin declarar arma, con la maza en la mano ataca con la maza");
}
{ // manos vacías
  const { E } = con("Flagelante", [], undefined);
  fijos(15); const r = intenta(E, { atacante: "Rom", objetivo: "Hambriento", arma: "puño" }); liberarDados(); const q = con("Flagelante", []); fijos(15); const r2 = intenta(q.E, { atacante: "Rom", objetivo: "Hambriento" }); liberarDados();
  t(/Haemajitsu/.test(r) && /Haemajitsu/.test(r2), "manos vacías: con «puño» y sin arma, Haemajitsu");
}
{ // a dos manos: error claro
  const { p, E } = con("Flagelante", ["Gran hacha"], { principal: "Gran hacha" });
  const r = intenta(E, { atacante: "Rom", objetivo: "Hambriento", arma: "puño" });
  t(esErr(r) && /dos manos/.test(r) && /suelta o cambia/.test(r), "a dos manos: se rechaza con mensaje claro", r.slice(0, 160));
  t(p.personajes.Rom.manos?.dosManos === true, "no cambia lo que empuña");
}
{ // una mano libre (arma + escudo vacío): vale
  const { E } = con("Flagelante", ["Espada corta"], { principal: "Espada corta" });
  fijos(15); const r = intenta(E, { atacante: "Rom", objetivo: "Hambriento", arma: "patada" }); liberarDados();
  t(/Haemajitsu/.test(r), "con una mano libre vale");
}
// ---- no Flagelante
{
  const { p, E } = con("Mercenario del Cuervo", ["Maza"], { principal: "Maza" });
  fijos(15); const r = intenta(E, { atacante: "Rom", objetivo: "Hambriento", arma: "puñetazo", dano: "1+3" }); liberarDados();
  t(!esErr(r) && !/Haemajitsu/.test(r) && /sin armas/i.test(r), "no Flagelante: puñetazo sin error «no empuña», golpe estándar", r.slice(0, 140));
  t(/maza/i.test(p.personajes.Rom.manos?.principal ?? ""), "sigue empuñando la maza");
}
// ---- lo demás sigue igual
{
  const { E } = con("Flagelante", ["Maza", "Espada larga"], { principal: "Maza" });
  const r = intenta(E, { atacante: "Rom", objetivo: "Hambriento", arma: "Espada larga", dano: "1d8" });
  t(esErr(r) && /no empuña «Espada larga»/.test(r) && /Usa empuñar antes/.test(r) && !/puño/.test(r), "un arma no empuñada sigue dando «no empuña» (sin sugerencia)", r.slice(0, 140));
  const r2 = intenta(E, { atacante: "Rom", objetivo: "Hambriento", arma: "pugilato", dano: "1d4" });
  t(esErr(r2) && /no empuña/.test(r2) && /arma: "puño"/.test(r2), "un golpe sin armas no reconocido sugiere «puño»", r2.slice(0, 200));
  for (const a of ["mordisco", "cabezazo", "aguijón"]) {
    const r3 = intenta(E, { atacante: "Rom", objetivo: "Hambriento", arma: a, dano: "1d4" });
    t(!/no empuña/.test(r3), `el ataque de raza «${a}» no pide empuñar`);
  }
}
t(sistemaWeb().length === 59454, "el prompt fijo sigue en 59.454 caracteres", String(sistemaWeb().length));
console.log(`\n${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
