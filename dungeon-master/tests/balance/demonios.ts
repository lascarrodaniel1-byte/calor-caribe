// Balance de los demonios (docs/BALANCE.md §64). Motor real (`ejecutar`), sin plano; nadie cura ni huye.
//   npx tsx tests/balance/demonios.ts --que mascara|coro|menores [--n 150] [--grupos 3,4] [--ajuste "base,porNivel,trio,grupo"] [--sin-nombre]
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { ataquesPorAccion } from "../../src/rasgos.ts";
import { AJUSTE_DEMONIOS, sortearMascara } from "../../src/demonios.ts";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1]! : d; };
let semilla = 1;
const azar = () => { semilla = (semilla + 0x6d2b79f5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b) => { b[0] = Math.floor(azar() * 4294967296); return b; };
Math.random = azar;
const sembrar = (id: string) => { semilla = [...id].reduce((h, x) => Math.imul(h ^ x.charCodeAt(0), 16777619), 2166136261) | 0; };
const PJS = {
  Mercenario: { clase: "Mercenario del Cuervo", d: 10, ca: 18, attr: "fue", arma: "Espada larga", dado: "1d8", inv: ["Armadura de escamas", "Espada larga", "Escudo"] },
  Caballero: { clase: "Caballero Juramentado", d: 10, ca: 19, attr: "fue", arma: "Espada larga", dado: "1d8", inv: ["Armadura de escamas", "Espada larga", "Escudo"] },
  Degollador: { clase: "Degollador", d: 8, ca: 17, attr: "des", arma: "Daga", dado: "1d8", inv: ["Armadura de cuero", "Daga"] },
  Berserker: { clase: "Berserker de Ceniza", d: 12, ca: 16, attr: "fue", arma: "Hacha a dos manos", dado: "1d12", inv: ["Pieles de ceniza", "Hacha a dos manos"] },
} as const;
type Nombre = keyof typeof PJS;
const G: Nombre[] = ["Mercenario", "Caballero", "Degollador", "Berserker"];
const que = arg("que", "mascara"), N = Number(arg("n", "150")), nombran = !process.argv.includes("--sin-nombre");
if (arg("ajuste", "")) { const [base, porNivel, trio, grupo] = arg("ajuste", "").split(",").map(Number); Object.assign(que === "coro" ? AJUSTE_DEMONIOS.coro : AJUSTE_DEMONIOS.mascara, { base, porNivel, trio, grupo }); }

function pelea(nivel: number, n: number, tipo: string) {
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza;
  const quienes = G.slice(0, n), E = (h: string, d: object) => ejecutar(h, d as never, p);
  for (const nombre of quienes) {
    const t = PJS[nombre], sube = nivel >= 12 ? 20 : nivel >= 6 ? 18 : 16;
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase: t.clase, nivel, pv_max: t.d + 2 + (nivel - 1) * (t.d / 2 + 3), ca: t.ca, atributos: { fue: 12, des: 12, con: 14, int: 10, sab: 12, car: 12, [t.attr]: sube }, inventario: [...t.inv], trasfondo: "x" });
    if (r.error) throw new Error(String(r.contenido));
    E("empunar", { quien: nombre, principal: t.arma, ...(t.dado === "1d12" ? { a_dos_manos: true } : {}) });
  }
  const M = (opcion: string, objetivo?: string, demonio?: object, quien: string = quienes[0]!) => { const r = E("usar_recurso", { quien, recurso: "Demonios", opcion, objetivo, demonio }); return r; };
  const [clase, resto] = tipo.split(":");
  if (clase === "mascara") { p.demonios!.mascara = { ...sortearMascara(p), clase: "suplanta", almas: Number(resto) }; M("mostrar"); }
  else if (clase === "coro") M("coro", resto);
  else if (clase === "larva") { M("larva"); p.demonios!.larvas[0]!.favores = 3; M("mostrar", p.demonios!.larvas[0]!.id); }
  else { M("huesped", "Berta"); M("mostrar", "Berta"); }
  const J = Object.keys(p.jefes)[0]!; if (!J) throw new Error(`sin demonio: ${tipo}`);
  const def = p.jefes[J]!.definicion, [, ataque, v, dano, td] = /^(.*?)(?: \(x(\d+)\))?: \+\d+, (\d+d\d+\+\d+) (\S+)/.exec(def.ataques[0]!)!;
  const verdadero = clase === "mascara" ? p.demonios!.mascara!.verdadero : /secreto; que lo encuentren\): (\S+)\.$/.exec("")?.[1];
  const ini = E("iniciativa", { participantes: [...quienes, J] }); if (ini.error) throw new Error(String(ini.contenido));
  const vivos = () => quienes.map((q) => p.personajes[q]!).filter((x) => x.pv > 0), pv = () => p.jefes[J]?.pv ?? 0, elegir = () => { const l = vivos(); return l[Math.floor(azar() * l.length)]!; };
  let a = 0, dicho = !nombran || (clase !== "mascara" && clase !== "coro");
  for (; a < 40 && pv() > 0 && vivos().length; a++) {
    if (a) E("siguiente_asalto", {});
    for (const { nombre } of [...p.combate!.orden]) {
      if (pv() <= 0 || !vivos().length) break;
      const pj = p.personajes[nombre];
      if (pj) {
        if (pj.pv <= 0) continue;
        if (!dicho) { const r = M("nombrar", J, { nombre: verdadero ?? NOMBRES[resto!] }, nombre); if (!r.error) { dicho = true; if (!p.jefes[J]!.nombrado) throw new Error("nombre mal"); continue; } }
        if (nombre === "Berserker" && !pj.furia) E("usar_recurso", { quien: nombre, recurso: "Furia" });
        const t = PJS[nombre as Nombre], md = Math.floor((pj.atributos[t.attr] - 10) / 2);
        for (let k = 0; k < ataquesPorAccion(pj) && pv() > 0; k++) { const d = { atacante: nombre, objetivo: J, arma: t.arma, dano: `${t.dado}+${md}` }; if (E("atacar", { ...d, ...(nombre === "Caballero" && k === 0 ? { castigo: true } : {}) }).error) E("atacar", d); }
        continue;
      }
      for (const h of def.habilidades) if (!E("habilidad_criatura", { criatura: J, habilidad: h.nombre, objetivos: vivos().slice(0, /todos|lo cercano|a la vez|a quien la oye/.test(h.descripcion) ? 6 : 1).map((x) => x.nombre) }).error) break;
      for (let k = 0; k < Number(v ?? 1) && vivos().length; k++) E("atacar", { atacante: J, objetivo: elegir().nombre, arma: ataque, dano, tipo_dano: td });
    }
  }
  return { gana: pv() <= 0 && vivos().length > 0, caidos: (quienes.length - vivos().length) / quienes.length, asaltos: a };
}
const NOMBRES: Record<string, string> = { nhazar: "Nhazar-Ulm-Oreth", velith: "Velith-Sa-Imura", orgoth: "Orgoth-Ban-Khur", tharn: "Tharn-Ek-Solvun" };
const CASOS: Record<string, [string[], number[]]> = { mascara: [["mascara:3", "mascara:7"], [3, 5, 9, 13, 17]], coro: [Object.keys(NOMBRES).map((x) => `coro:${x}`), [13, 15, 17, 20]], menores: [["larva", "huesped"], [2, 3, 5, 7, 9]] };
const [filas, niveles] = CASOS[que]!;
for (const g of arg("grupos", "3,4").split(",").map(Number)) for (const f of filas) console.log(`| ${g} PJ | ${f} | ${niveles.map((n) => { let w = 0, c = 0, a = 0; for (let i = 0; i < N; i++) { sembrar(`${f}|${g}|${n}|${i}`); const r = pelea(n, g, f); w += +r.gana; c += r.caidos; a += r.asaltos; } return `nv ${n}: ${((100 * w) / N).toFixed(0)} % / ${((100 * c) / N).toFixed(0)} % (${(a / N).toFixed(1)})`; }).join(" | ")} |`);
