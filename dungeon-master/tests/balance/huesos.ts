// Balance de `reglas_huesos` (docs/BALANCE.md §58). Motor real (`ejecutar`), sin plano; nadie cura ni huye.
//   npx tsx tests/balance/huesos.ts --quemar   [--n 300] [--niveles 1,5,9,13]
//   npx tsx tests/balance/huesos.ts --guardian [--n 200] [--niveles 5,9,13] [--solo forja,pozo] [--grupos 4]
//   npx tsx tests/balance/huesos.ts --astillas [--n 4000]
//   npx tsx tests/balance/huesos.ts --dioses   [--n 400]   (cada astilla puesta en los cuatro PJ, contra vivos y contra no-muertos)
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { statsConDureza } from "../../src/dureza_base.ts";
import { ataquesPorAccion } from "../../src/rasgos.ts";
import { CUSTODIOS, custodio, type Dios } from "../../src/huesos_base.ts";
import { DIOSES_ASTILLA, TABLA_GUARDIAN } from "../../src/huesos.ts";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1]! : d; };
let semilla = 1;
const azar = () => { semilla = (semilla + 0x6d2b79f5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b) => { b[0] = Math.floor(azar() * 4294967296); return b; };
const sembrar = (id: string) => { semilla = [...id].reduce((h, x) => Math.imul(h ^ x.charCodeAt(0), 16777619), 2166136261) | 0; };

const PJS = [
  { clase: "Mercenario del Cuervo", d: 10, ca: 17, attr: "fue", arma: "Espada larga", dado: "1d8", inv: ["Armadura de escamas", "Espada larga", "Escudo"] },
  { clase: "Caballero Juramentado", d: 10, ca: 18, attr: "fue", arma: "Espada larga", dado: "1d8", inv: ["Armadura de escamas", "Espada larga", "Escudo"] },
  { clase: "Degollador", d: 8, ca: 15, attr: "des", arma: "Daga", dado: "1d8", inv: ["Armadura de cuero", "Daga"] },
  { clase: "Berserker de Ceniza", d: 12, ca: 14, attr: "fue", arma: "Hacha a dos manos", dado: "1d12", inv: ["Pieles de ceniza", "Hacha a dos manos"] },
];
const PELIGRO: Record<number, number> = { 1: 1, 5: 2, 9: 3, 13: 3 };
const HUMANO: Record<number, [number, number, number]> = { 1: [3, 12, 9], 2: [4, 13, 16], 3: [5, 14, 28] };

function mesa(nivel: number, grupo: number) {
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza;
  const E = (n: string, d: object) => { try { return ejecutar(n, d as never, p); } catch (e) { return { contenido: (e as Error).message, error: true, aviso: null }; } };
  for (const t of PJS.slice(0, grupo)) {
    const nombre = t.clase.split(" ")[0]!;
    const base = Math.min(20, 16 + [4, 8, 12, 16, 19].filter((n) => nivel >= n).length * 2);
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase: t.clase, nivel, pv_max: t.d + 2 + (nivel - 1) * (t.d / 2 + 3), ca: t.ca, atributos: { fue: 12, des: 12, con: 14, int: 10, sab: 12, car: 12, [t.attr]: base }, inventario: [...t.inv, "Astilla de hueso de dios (9)"], dote: "Alerta" });
    if (r.error) throw new Error(String(r.contenido));
    E("empunar", { quien: nombre, principal: t.arma, ...(t.dado === "1d12" ? { a_dos_manos: true } : {}) });
  }
  return { p, E };
}

type Uso = "nada" | "golpe1" | "golpe" | "levantar" | "repetir" | "todo";
function pelear(m: ReturnType<typeof mesa>, enemigos: string[], uso: Uso, turnoEnemigo: (nombre: string, debil: string) => void, pvE: (n: string) => number) {
  const { p, E } = m;
  const c = p.combate!;
  const vivoE = () => enemigos.filter((x) => pvE(x) > 0);
  const vivoP = () => Object.values(p.personajes).filter((x) => x.pv > 0);
  let asalto = 0, quemadas = 0;
  const H = (quien: string, opcion: string, objetivo?: string) => { const r = E("usar_recurso", { quien, recurso: "Astilla", opcion, objetivo }); if (!r.error) quemadas++; return !r.error; };
  for (; asalto < 30 && vivoE().length && vivoP().length; asalto++) {
    if (asalto) E("siguiente_asalto", {});
    for (const { nombre } of [...c.orden]) {
      if (!vivoE().length || !vivoP().length) break;
      const pj = p.personajes[nombre];
      if (pj) {
        if (pj.pv <= 0) continue;
        const t = PJS.find((x) => x.clase === pj.clase)!;
        const caido = Object.values(p.personajes).find((x) => x.pv <= 0 && !x.condiciones.includes("muerto"));
        if ((uso === "levantar" || uso === "todo") && caido && H(nombre, "levantar", caido.nombre)) continue;
        if (uso === "golpe" || uso === "todo" || (uso === "golpe1" && nombre === "Berserker") || (uso === "golpe1" && nombre === "Mercenario" && !p.personajes["Berserker"])) if (!pj.hueso_golpe) H(nombre, "golpe");
        const md = Math.floor((pj.atributos[t.attr as "fue"] - 10) / 2);
        for (let k = 0; k < ataquesPorAccion(pj) && vivoE().length; k++) {
          const obj = vivoE().sort((a, b) => pvE(a) - pvE(b))[0]!;
          if (E("atacar", { atacante: nombre, objetivo: obj, arma: t.arma, dano: `${t.dado}+${md}` }).error) break;
          if (uso === "repetir" && pj.hueso_repetir) H(nombre, "repetir");
        }
        continue;
      }
      if (pvE(nombre) <= 0) continue;
      const debil = [...vivoP()].sort((a, b) => a.pv - b.pv)[0]!;
      turnoEnemigo(nombre, debil.nombre);
    }
  }
  return { gana: !vivoE().length && !!vivoP().length, caidos: Object.values(p.personajes).filter((x) => x.pv <= 0).length / Object.keys(p.personajes).length, asaltos: asalto, quemadas };
}

function media(n: number, id: string, f: () => ReturnType<typeof pelear>) {
  let g = 0, c = 0, q = 0, a = 0;
  for (let i = 0; i < n; i++) { sembrar(`${id}|${i}`); const r = f(); g += +r.gana; c += r.caidos; q += r.quemadas; a += r.asaltos; }
  return { gana: (100 * g) / n, caidos: (100 * c) / n, quemadas: q / n, asaltos: a / n };
}

/** Combate de referencia: matones de la dureza de siempre. */
function matones(nivel: number, grupo: number, cuantos: number, uso: Uso) {
  const m = mesa(nivel, grupo);
  const s = statsConDureza(m.p, (() => { const [a, ca, pv] = HUMANO[PELIGRO[nivel]!]!; return `ataque +${a}, CA ${ca}, ${pv} PV`; })(), PELIGRO[nivel]! as 1);
  const num = (re: RegExp) => Number(re.exec(s)![1]);
  const dano = /(\d+d\d+(?:\s*\+\s*\d+)*)/.exec(s)?.[1]?.replace(/\s/g, "") ?? "1d8+2";
  const ini = m.E("iniciativa", { participantes: Object.keys(m.p.personajes), pnj: Array.from({ length: cuantos }, (_, i) => ({ nombre: `Matón ${i + 1}`, bono_ataque: num(/ataque \+(\d+)/), ca: num(/CA (\d+)/), pv: num(/(\d+) PV/) })) });
  if (ini.error) throw new Error(String(ini.contenido));
  return pelear(m, Object.keys(m.p.combate!.pnj), uso, (n, obj) => { m.E("atacar", { atacante: n, objetivo: obj, dano }); }, (n) => m.p.combate!.pnj[n]!.pv ?? 0);
}

if (process.argv.includes("--quemar")) {
  const N = Number(arg("n", "300")), NIVELES = arg("niveles", "1,5,9,13").split(",").map(Number);
  console.log("| grupo | nivel | matones | sin quemar | 1 golpe | todos golpe | repetir el 1.er fallo | levantar |\n|---|---|---|---|---|---|---|---|");
  for (const grupo of [3, 4]) for (const nivel of NIVELES) {
    const id = `q|${grupo}|${nivel}`;
    const { n, x: base } = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ n, x: media(Math.min(N, 120), id, () => matones(nivel, grupo, n, "nada")) })).sort((a, b) => Math.abs(a.x.gana - 65) - Math.abs(b.x.gana - 65))[0]!;
    const sin = media(N, id, () => matones(nivel, grupo, n, "nada"));
    void base;
    const col = (uso: Uso) => { const r = media(N, id, () => matones(nivel, grupo, n, uso)); return `${r.gana.toFixed(0)} % (${r.quemadas.toFixed(1)} ast.)`; };
    console.log(`| ${grupo} PJ | ${nivel} | ${n} | ${sin.gana.toFixed(0)} % | ${col("golpe1")} | ${col("golpe")} | ${col("repetir")} | ${col("levantar")} |`);
  }
}

if (process.argv.includes("--guardian")) {
  const N = Number(arg("n", "200")), NIVELES = arg("niveles", "5,9,13").split(",").map(Number), GRUPOS = arg("grupos", "4").split(",").map(Number);
  const solo = arg("solo", "").split(",").filter(Boolean);
  // --ajuste "pv:golpe,…" (un par por fila de TABLA_GUARDIAN desde la del nivel 5): multiplicadores para calibrar sin editar la tabla.
  arg("ajuste", "").split(",").filter(Boolean).forEach((par, i) => {
    const [kp, kg] = par.split(":").map(Number); const fila = TABLA_GUARDIAN[i]!;
    fila.pv = Math.round(fila.pv * kp!);
    fila.golpe = fila.golpe.replace(/(\d+)d(\d+)\+(\d+)/, (_, n, d, m) => `${Math.round(Number(n) * kg!)}d${d}+${Math.round(Number(m) * kg!)}`);
  });
  const lista = CUSTODIOS.filter((c) => c.guardian?.criatura && (!solo.length || solo.includes(c.id)));
  console.log(`| guardián | ${GRUPOS.flatMap((g) => NIVELES.map((n) => `${g} PJ nv ${n}`)).join(" | ")} |\n|---|${GRUPOS.flatMap(() => NIVELES.map(() => "---")).join("|")}|`);
  for (const cu of lista) {
    const celdas = GRUPOS.flatMap((grupo) => NIVELES.map((nivel) => {
      const r = media(N, `g|${cu.id}|${grupo}|${nivel}`, () => {
        const m = mesa(nivel, grupo);
        m.p.huesos!.piezas = [{ custodio: cu.id }];
        const s = m.E("usar_recurso", { quien: "Mercenario", recurso: "Hueso mayor", opcion: "guardian", objetivo: custodio(cu.id).tierra });
        if (s.error) throw new Error(String(s.contenido));
        const g = Object.keys(m.p.jefes)[0]!;
        const ini = m.E("iniciativa", { participantes: [...Object.keys(m.p.personajes), g] });
        if (ini.error) throw new Error(String(ini.contenido));
        const def = m.p.jefes[g]!.definicion;
        const [, ataque, veces, golpe, tipo] = /^(.*?) \(x(\d+)\): \+\d+, (\S+) (\S+)/.exec(def.ataques[0]!)!;
        const usadas = new Set<string>(); // sin recarga, una vez por combate (así la juega un DM)
        return pelear(m, [g], "nada", (n, obj) => {
          for (const h of def.habilidades.filter((h) => h.dano)) {
            if (!h.recarga && usadas.has(h.nombre)) continue;
            usadas.add(h.nombre);
            const objetivos = Object.values(m.p.personajes).filter((x) => x.pv > 0).slice(0, 2).map((x) => x.nombre);
            const x = m.E("habilidad_criatura", { criatura: n, habilidad: h.nombre, objetivos });
            if (!x.error && !/Elige otra acción/.test(String(x.contenido))) return;
          }
          for (let k = 0; k < Number(veces); k++) {
            const vivo = Object.values(m.p.personajes).filter((x) => x.pv > 0).sort((a, b) => a.pv - b.pv)[0];
            if (!vivo) break;
            m.E("atacar", { atacante: n, objetivo: k ? vivo.nombre : obj, arma: ataque, dano: golpe, tipo_dano: tipo });
          }
        }, (n) => m.p.jefes[n]?.pv ?? 0);
      });
      return `${r.gana.toFixed(0)} % / ${r.caidos.toFixed(0)} % (${r.asaltos.toFixed(1)} as.)`;
    }));
    console.log(`| ${cu.guardian!.criatura} (${cu.tierra}) | ${celdas.join(" | ")} |`);
  }
}

if (process.argv.includes("--astillas")) {
  // Un grupo «normal»: BOTINES registros por nivel (cuatro tras pelear, dos hallazgos), con el peligro propio del nivel y sin criatura concreta.
  const N = Number(arg("n", "2000")), BOTINES = 6;
  console.log("| nivel | astillas por nivel (media) | grupos sin ninguna |\n|---|---|---|");
  for (const [nivel, peligro] of [[1, 1], [3, 2], [5, 2], [9, 3], [13, 4]] as const) {
    const m = mesa(nivel, 4);
    let total = 0, sin = 0;
    for (let g = 0; g < N; g++) {
      sembrar(`a|${nivel}|${g}`);
      let n = 0;
      for (let i = 0; i < BOTINES; i++) {
        delete m.p.botinPendiente; m.p.objetos = {};
        n += (String(m.E("generar_botin", { origen: i < 4 ? "saqueo" : "hallazgo", cantidad: 2, peligro }).contenido).match(/Astilla de hueso de dios/g) ?? []).length;
      }
      total += n; sin += +(n === 0);
    }
    console.log(`| ${nivel} | ${(total / N).toFixed(2)} | ${((100 * sin) / N).toFixed(0)} % |`);
  }
}

if (process.argv.includes("--dioses")) {
  const N = Number(arg("n", "400"));
  const ponerAstilla = (m: ReturnType<typeof mesa>, dios: Dios | null) => { if (dios) for (const p of Object.values(m.p.personajes)) p.hueso = [{ objeto: p.inventario[0]!.toLowerCase(), dios }]; };
  const vivos = (nivel: number, cuantos: number, dios: Dios | null) => { const m = mesa(nivel, 4); ponerAstilla(m, dios); 
    const [a, ca, pv] = HUMANO[PELIGRO[nivel]!]!;
    const s = statsConDureza(m.p, `ataque +${a}, CA ${ca}, ${pv} PV`, PELIGRO[nivel]! as 1);
    const num = (re: RegExp) => Number(re.exec(s)![1]);
    const dano = /(\d+d\d+(?:\s*\+\s*\d+)*)/.exec(s)?.[1]?.replace(/\s/g, "") ?? "1d8+2";
    m.E("iniciativa", { participantes: Object.keys(m.p.personajes), pnj: Array.from({ length: cuantos }, (_, i) => ({ nombre: `Matón ${i + 1}`, bono_ataque: num(/ataque \+(\d+)/), ca: num(/CA (\d+)/), pv: num(/(\d+) PV/), dano })) });
    return pelear(m, Object.keys(m.p.combate!.pnj), "nada", (n, obj) => { m.E("atacar", { atacante: n, objetivo: obj, dano, tipo_dano: "cortante" }); }, (n) => m.p.combate!.pnj[n]!.pv ?? 0);
  };
  const fichas = (plantilla: string) => (nivel: number, cuantos: number, dios: Dios | null) => { const m = mesa(nivel, 4); ponerAstilla(m, dios);
    const gs = Array.from({ length: cuantos }, (_, i) => `${plantilla} ${i + 1}`);
    for (const g of gs) m.E("aparecer_criatura", { nombre: g, plantilla });
    const ini = m.E("iniciativa", { participantes: [...Object.keys(m.p.personajes), ...gs] });
    if (ini.error) throw new Error(String(ini.contenido));
    return pelear(m, gs, "nada", (n, obj) => {
      const [, ataque, veces, golpe, tipo] = /^(.*?) \(x(\d+)\): \+\d+, (\S+) (\S+)/.exec(m.p.jefes[n]!.definicion.ataques[0]!) ?? ["", "Garras", "1", "2d6+3", "cortante"];
      for (let k = 0; k < Number(veces); k++) m.E("atacar", { atacante: n, objetivo: obj, arma: ataque, dano: golpe, tipo_dano: tipo });
    }, (n) => m.p.jefes[n]?.pv ?? 0);
  };
  const filas: [string, Dios | null][] = [["sin astilla", null], ...DIOSES_ASTILLA.filter((d) => d !== "nombre").map((d) => [d, d] as [string, Dios])];
  const rivales = [["vivos", vivos], ["no-muertos (Ghul)", fichas("Ghul")], ["grandes (Ogro)", fichas("Ogro")]] as const;
  for (const nivel of [5, 9]) {
    // El número de enemigos que deja al grupo sin astilla más cerca del 60 % de victorias.
    const cuantos = rivales.map(([r, f]) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ n, g: media(120, `d|${r}|${nivel}|${n}`, () => f(nivel, n, null)).gana })).sort((a, b) => Math.abs(a.g - 60) - Math.abs(b.g - 60))[0]!.n);
    console.log(`\n| astilla (en los 4), nivel ${nivel} | ${rivales.map(([r], i) => `${cuantos[i]} ${r}: gana / caídos`).join(" | ")} |\n|---|---|---|---|`);
    for (const [nombre, d] of filas) {
      console.log(`| ${nombre} | ${rivales.map(([r, f], i) => { const x = media(N, `d|${r}|${nivel}`, () => f(nivel, cuantos[i]!, d)); return `${x.gana.toFixed(0)} % / ${x.caidos.toFixed(0)} %`; }).join(" | ")} |`);
    }
  }
  // Salvaciones contra muerte: de 0 PV a estable, en pie o muerto.
  for (const d of [null, "sehra"] as const) {
    let vive = 0;
    for (let i = 0; i < 4000; i++) {
      sembrar(`m|${i}`);
      const m = mesa(5, 1); ponerAstilla(m, d);
      const p = Object.values(m.p.personajes)[0]!; p.pv = 0;
      for (let k = 0; k < 8; k++) { const r = m.E("salvacion_muerte", { quien: p.nombre }); if (r.error) break; }
      vive += +!p.condiciones.includes("muerto");
    }
    console.log(`Sobrevive a 0 PV (${d ?? "sin astilla"}): ${(vive / 40).toFixed(0)} %`);
  }
}
