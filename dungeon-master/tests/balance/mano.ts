// Balance de la Mano Vacía (docs/BALANCE.md §61). Motor real (`ejecutar`), sin plano; nadie cura ni huye.
//   npx tsx tests/balance/mano.ts --jefa       [--n 300]   (la Primera Mano frente a otros jefes, 3 y 4 PJ, niveles 15 y 17)
//   npx tsx tests/balance/mano.ts --berserker  [--n 300]   (Berserker sin furia frente a sus compañeros y devolver el fuego)
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { ataquesPorAccion } from "../../src/rasgos.ts";
import { AJUSTE_JEFA, FUERZA_DE_AESIR, NOMBRE_JEFA } from "../../src/mano.ts";
import { AJUSTE_CIRUJANO, FROTAR, NOMBRE_CIRUJANO } from "../../src/negador.ts";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1]! : d; };
let semilla = 1;
const azar = () => { semilla = (semilla + 0x6d2b79f5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b) => { b[0] = Math.floor(azar() * 4294967296); return b; };
const sembrar = (id: string) => { semilla = [...id].reduce((h, x) => Math.imul(h ^ x.charCodeAt(0), 16777619), 2166136261) | 0; };

const PJS = {
  Mercenario: { clase: "Mercenario del Cuervo", d: 10, ca: 18, attr: "fue", arma: "Espada larga", dado: "1d8", inv: ["Armadura de escamas", "Espada larga", "Escudo"] },
  Caballero: { clase: "Caballero Juramentado", d: 10, ca: 19, attr: "fue", arma: "Espada larga", dado: "1d8", inv: ["Armadura de escamas", "Espada larga", "Escudo"] },
  Degollador: { clase: "Degollador", d: 8, ca: 17, attr: "des", arma: "Daga", dado: "1d8", inv: ["Armadura de cuero", "Daga"] },
  Berserker: { clase: "Berserker de Ceniza", d: 12, ca: 16, attr: "fue", arma: "Hacha a dos manos", dado: "1d12", inv: ["Pieles de ceniza", "Hacha a dos manos"] },
  Veterano: { clase: "Mercenario del Cuervo", d: 10, ca: 18, attr: "fue", arma: "Espada larga", dado: "1d8", inv: ["Armadura de escamas", "Espada larga", "Escudo"] },
} as const;
type Nombre = keyof typeof PJS;

function mesa(nivel: number, quienes: Nombre[]) {
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza;
  const E = (n: string, d: object) => { try { return ejecutar(n, d as never, p); } catch (e) { return { contenido: (e as Error).message, error: true, aviso: null }; } };
  for (const nombre of quienes) {
    const t = PJS[nombre];
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase: t.clase, nivel, pv_max: t.d + 2 + (nivel - 1) * (t.d / 2 + 3), ca: t.ca, atributos: { fue: 12, des: 12, con: 16, int: 10, sab: 12, car: 12, [t.attr]: 20 }, inventario: [...t.inv], dote: "Alerta" });
    if (r.error) throw new Error(String(r.contenido));
    E("empunar", { quien: nombre, principal: t.arma, ...(t.dado === "1d12" ? { a_dos_manos: true } : {}) });
  }
  return { p, E };
}
interface Opciones { furia?: boolean; devolver?: boolean; sinFuria?: boolean; fuera?: boolean }
function pelea(nivel: number, quienes: Nombre[], jefe: string, o: Opciones) {
  const m = mesa(nivel, quienes), { p, E } = m;
  const nuestra = jefe === NOMBRE_JEFA;
  if (o.sinFuria) { const b = p.personajes["Berserker"]!; b.sin_furia = true; b.atributos.fue += FUE; }
  if (nuestra) {
    p.mano!.mundo = { fuerza: Number(arg("mundo", "0")), carteles: {}, rivales: [] };
    for (const x of Object.values(p.personajes)) x.en_sala = true;
    const r = E("usar_recurso", { quien: quienes[0], recurso: "Mano Vacía", opcion: "jefa" });
    if (r.error) throw new Error(String(r.contenido));
  } else E("aparecer_criatura", { nombre: jefe, plantilla: jefe });
  const ini = E("iniciativa", { participantes: [...quienes, jefe] });
  if (ini.error) throw new Error(String(ini.contenido));
  const def = p.jefes[jefe]!.definicion;
  const [, ataque, veces, golpe, tipo] = /^(.*?) \(x(\d+)\): \+\d+, (\d+d\d+(?:\+\d+)?) (\S+)/.exec(def.ataques[0]!) ?? ["", def.ataques[0]!.split(":")[0]!, "1", /(\d+d\d+(?:\+\d+)?)/.exec(def.ataques[0]!)![1]!, "necrótico"];
  const extra = /\+ (\d+d\d+) (?:de )?(fuego|necr[oó]tico)/.exec(def.ataques[0]!)?.[1];
  const dano = extra ? `${golpe}+${extra}` : golpe!;
  const legend = /(\d) acciones legendarias/.exec(def.rasgos.join(" "))?.[1];
  const vivos = () => quienes.map((q) => p.personajes[q]!).filter((x) => x.pv > 0);
  const pvJ = () => p.jefes[jefe]?.pv ?? 0;
  const usadas = new Set<string>();
  if (o.fuera) E("usar_recurso", { quien: quienes[0], recurso: "Mano Vacía", opcion: "sacar", mano: { como: "la arrastraron hasta la puerta" } });
  let asalto = 0, devuelto = false;
  for (; asalto < 30 && pvJ() > 0 && vivos().length; asalto++) {
    if (asalto) E("siguiente_asalto", {});
    for (const { nombre } of [...p.combate!.orden]) {
      if (pvJ() <= 0 || !vivos().length) break;
      const pj = p.personajes[nombre];
      if (pj) {
        if (pj.pv <= 0) continue;
        const t = PJS[nombre as Nombre];
        if (o.devolver && nombre === "Berserker" && !devuelto && pvJ() < p.jefes[jefe]!.pv_max * 0.7) {
          devuelto = true;
          E("usar_recurso", { quien: nombre, recurso: "Mano Vacía", opcion: "devolver", objetivo: nombre });
          const r = E("usar_recurso", { quien: nombre, recurso: "Mano Vacía", opcion: "devolver", objetivo: nombre, mano: { confirmar: true, cita: "sí" } });
          if (r.error) throw new Error(String(r.contenido));
          continue; // su acción del asalto
        }
        if (o.furia && nombre === "Berserker" && !pj.furia && !pj.sin_furia) E("usar_recurso", { quien: nombre, recurso: "Furia" });
        const md = Math.floor((pj.atributos[t.attr] - 10) / 2);
        for (let k = 0; k < ataquesPorAccion(pj) && pvJ() > 0; k++) if (E("atacar", { atacante: nombre, objetivo: jefe, arma: t.arma, dano: `${t.dado}+${md}`, ...(nombre === "Caballero" && !nuestra && k === 0 ? { castigo: true } : {}) }).error) E("atacar", { atacante: nombre, objetivo: jefe, arma: t.arma, dano: `${t.dado}+${md}` });
        continue;
      }
      const elegir = () => { const l = vivos(); return l[Math.floor(azar() * l.length)]!; };
      let hab = false;
      if (nuestra && (p.mano!.recuerdos ?? 0) > 0) hab = !E("usar_recurso", { quien: quienes[0], recurso: "Mano Vacía", opcion: "apagar", objetivo: elegir().nombre }).error;
      for (const h of def.habilidades) {
        if (hab || /legendaria/i.test(h.descripcion) || /adicional/i.test(h.descripcion)) continue;
        if (!h.recarga && usadas.has(h.nombre)) continue;
        usadas.add(h.nombre);
        hab = !E("habilidad_criatura", { criatura: jefe, habilidad: h.nombre, objetivos: vivos().slice(0, 2).map((x) => x.nombre) }).error;
      }
      for (let k = 0; k < Number(veces) && vivos().length; k++) E("atacar", { atacante: jefe, objetivo: elegir().nombre, arma: ataque, dano, tipo_dano: tipo });
      for (let k = 0; k < Number(legend ?? 0) && vivos().length; k++) E("atacar", { atacante: jefe, objetivo: elegir().nombre, arma: ataque, dano, tipo_dano: tipo, legendaria: true });
    }
  }
  return { gana: pvJ() <= 0 && vivos().length > 0, caidos: (quienes.length - vivos().length) / quienes.length, asaltos: asalto };
}
function media(n: number, id: string, f: () => ReturnType<typeof pelea>) {
  let g = 0, c = 0, a = 0;
  for (let i = 0; i < n; i++) { sembrar(`${id}|${i}`); const r = f(); g += +r.gana; c += r.caidos; a += r.asaltos; }
  return `${((100 * g) / n).toFixed(0)} % / ${((100 * c) / n).toFixed(0)} % (${(a / n).toFixed(1)} as.)`;
}
const FUE = Number(arg("fue", String(FUERZA_DE_AESIR)));
const N = Number(arg("n", "300"));
// --ajuste "a,b,c,d": PV de la jefa (3 PJ n15, 4 PJ n15, 3 PJ n17, 4 PJ n17) para calibrar sin editar.
if (arg("ajuste", "")) { const [a, b, c, d] = arg("ajuste", "").split(",").map(Number); AJUSTE_JEFA.pv15 = [a!, b!]; AJUSTE_JEFA.pv17 = [c!, d!]; }
const G: Record<number, Nombre[]> = { 3: ["Mercenario", "Caballero", "Degollador"], 4: ["Mercenario", "Caballero", "Degollador", "Berserker"] };
if (process.argv.includes("--jefa")) {
  console.log("| jefe | 3 PJ nv 15 | 3 PJ nv 17 | 4 PJ nv 15 | 4 PJ nv 17 |\n|---|---|---|---|---|");
  for (const jefe of [NOMBRE_JEFA, "El Juez Sin Ojos", "Vaskar, el Lobo del Eclipse", "Ysolde, la Reina Pálida"]) {
    console.log(`| ${jefe} | ${[3, 4].flatMap((g) => [15, 17].map((n) => media(N, `j|${g}|${n}`, () => pelea(n, G[g]!, jefe, { furia: true })))).join(" | ")} |`);
  }
  console.log(`| ${NOMBRE_JEFA}, sacada de la Sala | ${[3, 4].flatMap((g) => [15, 17].map((n) => media(N, `j|${g}|${n}`, () => pelea(n, G[g]!, NOMBRE_JEFA, { furia: true, fuera: true })))).join(" | ")} |`);
  console.log(`| ${NOMBRE_JEFA}, el Berserker devuelve el fuego | — | — | ${[15, 17].map((n) => media(N, `j|4|${n}`, () => pelea(n, G[4]!, NOMBRE_JEFA, { furia: true, devolver: true }))).join(" | ")} |`);
}
if (process.argv.includes("--berserker")) {
  // El mismo grupo contra un jefe corriente, cambiando solo el cuarto.
  console.log("| cuarto del grupo (Mercenario, Caballero, Degollador +) | nv 15 | nv 17 |\n|---|---|---|");
  const filas: [string, Nombre[], Opciones][] = [["nadie (3 PJ)", G[3]!, {}], ["otro Mercenario", [...G[3]!, "Veterano"], {}], ["Berserker con furia", G[4]!, { furia: true }], ["Berserker sin furia (devolvió el fuego)", G[4]!, { sinFuria: true }], ["Berserker que no usa la furia ni la devolvió", G[4]!, {}]];
  for (const jefe of ["El Juez Sin Ojos", "Ysolde, la Reina Pálida"]) for (const [nombre, q, o] of filas)
    console.log(`| ${jefe}: ${nombre} | ${[15, 17].map((n) => media(N, `b|${jefe}|${n}`, () => pelea(n, q, jefe, o))).join(" | ")} |`);
}
// --cirujano: El Cirujano (reglas_mano 4) frente a grupos de 3 y 4, niveles 9 a 17; roba la sangre, se la frota y nadie lava / uno lava cuando hay un negado.
// --ajuste-cir "base,porNivel,trio,grupo" para calibrar sin editar.
if (process.argv.includes("--cirujano")) {
  if (arg("ajuste-cir", "")) { const [a, b, t, g] = arg("ajuste-cir", "").split(",").map(Number); Object.assign(AJUSTE_CIRUJANO, { base: a, porNivel: b, trio: t, grupo: g }); }
  const G4: Record<number, Nombre[]> = { 3: G[3]!, 4: G[4]! };
  let negados = 0, turnos = 0;
  const pelea = (nivel: number, quienes: Nombre[], modo: "sin negar" | "nadie lava" | "lavan") => {
    const { p, E } = mesa(nivel, quienes);
    const r = E("usar_recurso", { quien: quienes[0], recurso: "Mano Vacía", opcion: "cinco", objetivo: "cirujano" }); if (r.error) throw new Error(String(r.contenido));
    const J = NOMBRE_CIRUJANO, def = p.jefes[J]!.definicion; E("iniciativa", { participantes: [...quienes, J] });
    const veces = Number(/\(x(\d)/.exec(def.ataques[0]!)![1]), dano = /(\dd6\+\d+)/.exec(def.ataques[0]!)![1]!;
    const vivos = () => quienes.map((q) => p.personajes[q]!).filter((x) => x.pv > 0), pv = () => p.jefes[J]?.pv ?? 0;
    let a = 0;
    for (; a < 30 && pv() > 0 && vivos().length; a++) {
      if (a) E("siguiente_asalto", {});
      let lavado = false;
      for (const { nombre } of [...p.combate!.orden]) {
        if (pv() <= 0 || !vivos().length) break;
        const pj = p.personajes[nombre];
        if (pj) {
          if (pj.pv <= 0) continue;
          turnos++; if (pj.negado) negados++;
          if (modo === "lavan" && !lavado && vivos().some((x) => x.negado) && !E("usar_recurso", { quien: nombre, recurso: "Lavar la sangre" }).error) lavado = true;
          if (nombre === "Berserker" && !pj.furia) E("usar_recurso", { quien: nombre, recurso: "Furia" });
          const t = PJS[nombre as Nombre], md = Math.floor((pj.atributos[t.attr] - 10) / 2);
          for (let k = 0; k < ataquesPorAccion(pj) && pv() > 0; k++) { const d: Record<string, unknown> = { atacante: nombre, objetivo: J, arma: t.arma, dano: `${t.dado}+${md}` }; if (E("atacar", { ...d, ...(nombre === "Caballero" && k === 0 ? { castigo: true } : {}) }).error) E("atacar", d); }
          continue;
        }
        const elegir = () => { const l = vivos(); return l[Math.floor(azar() * l.length)]!; };
        for (const h of ["Estacas de sutura", "Ceniza a los ojos"]) if (!E("habilidad_criatura", { criatura: J, habilidad: h, objetivos: vivos().slice(0, 2).map((x) => x.nombre) }).error) break;
        for (let k = 0; k < veces && vivos().length; k++) E("atacar", { atacante: J, objetivo: elegir().nombre, arma: "Cuchilla de amputar", dano, tipo_dano: "cortante" });
        if (modo !== "sin negar") for (const x of vivos()) if (!x.negado && p.jefes[J]?.sangre?.includes(x.nombre) && !E("habilidad_criatura", { criatura: J, habilidad: FROTAR, objetivos: [x.nombre] }).error) break;
      }
    }
    return { gana: pv() <= 0 && vivos().length > 0, caidos: (quienes.length - vivos().length) / quienes.length, asaltos: a };
  };
  console.log("| El Cirujano | 3 PJ nv 9 | nv 13 | nv 17 | 4 PJ nv 9 | nv 13 | nv 17 |\n|---|---|---|---|---|---|---|");
  for (const modo of ["sin negar", "nadie lava", "lavan"] as const) { negados = turnos = 0; const fila = arg("grupos", "3,4").split(",").map(Number).flatMap((g) => [9, 13, 17].map((n) => media(N, `c|${g}|${n}`, () => pelea(n, G4[g]!, modo)))); console.log(`| ${modo} (turnos negados ${((100 * negados) / turnos).toFixed(0)} %) | ${fila.join(" | ")} |`); }
}
