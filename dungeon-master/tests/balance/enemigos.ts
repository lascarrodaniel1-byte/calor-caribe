// Balance de `reglas_enemigos` (docs/BALANCE.md §57): el encuentro genérico de siempre contra el de la misma gente con raza y oficio. Motor real (`ejecutar`), sin plano.
//   npx tsx tests/balance/enemigos.ts [--n 200] [--niveles 3,5,9,13,17] [--grupos 3,4] [--bandos bandidos,…] [--clases]
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { statsConDureza } from "../../src/dureza_base.ts";
import { composicion, HABILIDADES, OFICIOS, pesoRango } from "../../src/enemigos_base.ts";
import { ataquesPorAccion } from "../../src/rasgos.ts";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const N = Number(arg("n", "200")), NIVELES = arg("niveles", "3,5,9,13,17").split(",").map(Number), GRUPOS = arg("grupos", "3,4").split(",").map(Number);
let semilla = 1;
const azar = () => { semilla = (semilla + 0x6d2b79f5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b) => { b[0] = Math.floor(azar() * 4294967296); return b; };

const PJS = [
  { clase: "Mercenario del Cuervo", d: 10, ca: 17, attr: "fue", arma: "Espada larga", dado: "1d8", inv: ["Armadura de escamas", "Espada larga", "Escudo"] },
  { clase: "Caballero Juramentado", d: 10, ca: 18, attr: "fue", arma: "Espada larga", dado: "1d8", inv: ["Armadura de escamas", "Espada larga", "Escudo"] },
  { clase: "Degollador", d: 8, ca: 15, attr: "des", arma: "Daga", dado: "1d8", inv: ["Armadura de cuero", "Daga"] },
  { clase: "Berserker de Ceniza", d: 12, ca: 14, attr: "fue", arma: "Hacha a dos manos", dado: "1d12", inv: ["Pieles de ceniza", "Hacha a dos manos"] },
];
const PELIGRO: Record<number, number> = { 1: 1, 3: 1, 5: 2, 9: 3, 13: 3, 17: 4 };
const HUMANO = [[3, 12, 9], [4, 13, 16], [5, 14, 28], [6, 15, 45]];

type Brazo = "antes" | "nuevo";
function combate(nivel: number, grupo: number, cuantos: number, brazo: Brazo, gente: (n: number) => { nombre: string; rango: string; clase?: string; raza: string }[]) {
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza;
  if (brazo === "antes") delete p.reglas_enemigos;
  const E = (n: string, d: object) => { try { return ejecutar(n, d as never, p); } catch (e) { return { contenido: (e as Error).message, error: true, aviso: null }; } };
  for (const t of PJS.slice(0, grupo)) {
    const nombre = t.clase.split(" ")[0];
    const subir = [4, 8, 12, 16, 19].filter((n) => nivel >= n).length * 2;
    const base = Math.min(20, 16 + subir), con = 14;
    const atr = { fue: 12, des: 12, con, int: 10, sab: 12, car: 12, [t.attr]: base };
    const pv = t.d + 2 + (nivel - 1) * (t.d / 2 + 3);
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase: t.clase, nivel, pv_max: pv, ca: t.ca, atributos: atr, inventario: t.inv, dote: "Alerta" });
    if (r.error) throw new Error(String(r.contenido));
    E("empunar", { quien: nombre, principal: t.arma, ...(t.dado === "1d12" ? { a_dos_manos: true } : {}) });
  }
  const nombres = Object.values(p.personajes).map((x) => x.nombre);
  const n = cuantos;
  let pnj: object[], dano: string | undefined;
  const [atq, ca, pv] = HUMANO[PELIGRO[nivel] - 1];
  if (brazo === "antes") {
    const s = statsConDureza(p, `ataque +${atq}, CA ${ca}, ${pv} PV`, PELIGRO[nivel]);
    const num = (re: RegExp, d: number) => Number(re.exec(s)?.[1] ?? d);
    dano = /(\d+d\d+(?:\s*\+\s*\d+)*)/.exec(s)?.[1].replace(/\s/g, "") ?? "1d8+2";
    pnj = Array.from({ length: n }, (_, i) => ({ nombre: `Matón ${i + 1}`, bono_ataque: num(/ataque \+(\d+)/, atq), ca: num(/CA (\d+)/, ca), pv: num(/(\d+) PV/, pv) }));
  } else pnj = gente(n);
  const ini = E("iniciativa", { participantes: nombres, pnj });
  if (ini.error) throw new Error(String(ini.contenido));
  const c = p.combate!;
  const enemigos = Object.keys(c.pnj);
  const vivoE = () => enemigos.filter((x) => (c.pnj[x].pv ?? 0) > 0);
  const vivoP = () => Object.values(p.personajes).filter((x) => x.pv > 0);
  const debil = () => [...vivoP()].sort((a, b) => a.pv - b.pv)[0];
  let asalto = 0;
  for (; asalto < 25 && vivoE().length && vivoP().length; asalto++) {
    if (asalto) E("siguiente_asalto", {});
    for (const { nombre } of [...c.orden]) {
      if (!vivoE().length || !vivoP().length) break;
      const pj = p.personajes[nombre];
      if (pj) {
        if (pj.pv <= 0) continue;
        const t = PJS.find((x) => x.clase === pj.clase)!;
        const m = Math.floor((pj.atributos[t.attr as "fue"] - 10) / 2);
        for (let k = 0; k < ataquesPorAccion(pj) && vivoE().length; k++) {
          const obj = vivoE().sort((a, b) => c.pnj[a].pv! - c.pnj[b].pv!)[0];
          if (E("atacar", { atacante: nombre, objetivo: obj, arma: t.arma, dano: `${t.dado}+${m}` }).error) break;
        }
        continue;
      }
      const e = c.pnj[nombre];
      if (!e || (e.pv ?? 0) <= 0) continue;
      const usar = (h: string, objetivo?: string, objetivos?: string[]) => !E("usar_recurso", { quien: nombre, recurso: HABILIDADES[h].nombre, objetivo, objetivos }).error;
      let actuo = false;
      for (const [h, q] of Object.entries(e.ficha?.usos ?? {})) {
        if (!q || h === "castigo" || actuo) continue;
        const a = HABILIDADES[h].a;
        if (a === "si") { if (h === "furia" ? !(e.ficha!.furia! >= c.ronda) : e.pv! < e.pv_max! / 2) usar(h); }
        else if (a === "suyo") { const x = vivoE().concat(h === "cura" ? enemigos.filter((y) => (c.pnj[y].pv ?? 0) <= 0) : []).filter((y) => c.pnj[y].pv! < c.pnj[y].pv_max! / 2)[0]; if (x) actuo = usar(h, x); }
        else if (a === "pj") { const obj = debil().nombre; if (HABILIDADES[h].adicional) usar(h, obj); else actuo = usar(h, obj); }
        else if (vivoP().length >= 2) actuo = usar(h, undefined, vivoP().slice(0, 3).map((x) => x.nombre));
      }
      if (actuo) continue;
      for (let k = 0; k < (e.ataques_por_asalto ?? 1) && vivoP().length; k++) {
        const castigo = !!e.ficha?.usos.castigo && c.ronda > 1;
        if (E("atacar", { atacante: nombre, objetivo: debil().nombre, ...(dano ? { arma: "garrote", dano } : {}), ...(castigo ? { castigo } : {}) }).error) break;
      }
    }
  }
  const pj = Object.values(p.personajes);
  return { gana: !vivoE().length && !!vivoP().length, caidos: pj.filter((x) => x.pv <= 0).length / pj.length, muertos: pj.filter((x) => x.condiciones.includes("muerto")).length, asaltos: asalto, enemigos: enemigos.length };
}

function celda(id: string, nivel: number, grupo: number, cuantos: number, brazo: Brazo, gente: Parameters<typeof combate>[3]) {
  let g = 0, c = 0, m = 0, a = 0, e = 0;
  for (let i = 0; i < N; i++) {
    semilla = [...`${id}|${nivel}|${grupo}|${i}`].reduce((h, x) => Math.imul(h ^ x.charCodeAt(0), 16777619), 2166136261) | 0;
    const r = combate(nivel, grupo, cuantos, brazo, gente);
    g += +r.gana; c += r.caidos; m += r.muertos; a += r.asaltos; e += r.enemigos;
  }
  return { gana: (100 * g) / N, caidos: (100 * c) / N, muertos: m / N, asaltos: a / N, enemigos: e / N };
}
const f = (x: ReturnType<typeof celda>) => `${x.gana.toFixed(0)} % / ${x.caidos.toFixed(0)} % (${x.enemigos.toFixed(1)} en. · ${x.asaltos.toFixed(1)} as.)`;

// Cuántos matones: la cantidad en la que el encuentro de siempre queda más cerca del 70 % de victorias (así la comparación dice algo).
const cuantosPara = (nivel: number, grupo: number) => [2, 3, 4, 5, 6, 7, 8].map((n) => ({ n, x: celda("antes", nivel, grupo, n, "antes", () => []) })).sort((a, b) => Math.abs(a.x.gana - 70) - Math.abs(b.x.gana - 70))[0];
const BAN = arg("bandos", "bandidos,cuervo,inquisicion,skandia,culto,corte_palida").split(",");

if (process.argv.includes("--clases")) {
  // Dos profesionales de una sola clase (más tropa hasta el mismo peso): ninguna debe disparar las bajas.
  console.log("| clase | " + NIVELES.map((n) => `nv ${n}`).join(" | ") + " |");
  const cuantos = NIVELES.map((nivel) => Math.max(4, cuantosPara(nivel, 4).n));
  for (const clase of arg("solo", Object.keys(OFICIOS).join(",")).split(",")) {
    const fila = NIVELES.map((nivel, k) => f(celda(`clase`, nivel, 4, cuantos[k], "nuevo", (n) => [
      ...[1, 2].map((i) => ({ nombre: `Pro ${i}`, rango: "profesional", clase, raza: "Humano del Faro" })),
      ...Array.from({ length: Math.max(0, Math.round(n - 2 * pesoRango("profesional", PELIGRO[NIVELES[k]]))) }, (_, i) => ({ nombre: `Matón ${i + 1}`, rango: "tropa", raza: "Humano del Faro" })),
    ])));
    console.log(`| ${clase} | ${fila.join(" | ")} |`);
  }
} else {
  console.log(`| grupo | nivel | matones | antes (victorias / caídos) | ${BAN.join(" | ")} |`);
  for (const grupo of GRUPOS) for (const nivel of NIVELES) {
    const { n: cuantos, x: antes } = cuantosPara(nivel, grupo);
    const nuevos = BAN.map((b) => f(celda(b, nivel, grupo, cuantos, "nuevo", (n) => composicion(b, n, azar, PELIGRO[nivel]))));
    console.log(`| ${grupo} PJ | ${nivel} | ${cuantos} | ${f(antes)} | ${nuevos.join(" | ")} |`);
  }
}
