// Cuánto cuesta un turno: modo actual frente a modo «ahorro» (docs/OPTIMIZACION.md §11), por escena, con partidas sintéticas de 100 turnos.
// MEDIDO: los caracteres de cada llamada que arma la página de verdad (con el DM simulado). ESTIMADO: cuántas rondas y llamadas tiene un turno.
// Uso: node tests/auditoria/ahorro.mjs [carpeta-para-volcar-las-entradas]   (≈ 1 min; necesita Playwright, como npm run test:ui)
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lanzar, MOCK } from "../ui/_comun.mjs";
import { construirPagina } from "../ui/construir.mjs";

const RAIZ = fileURLToPath(new URL("../../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "velmora-ahorro-"));
execFileSync(join(RAIZ, "node_modules/.bin/tsx"), ["tests/auditoria/ahorro-partidas.ts", join(dir, "escenas.json")], { cwd: RAIZ });
const DATOS = JSON.parse(readFileSync(join(dir, "escenas.json"), "utf8"));
const volcar = process.argv[2];
if (volcar) mkdirSync(volcar, { recursive: true });

// ---- supuestos (ESTIMADOS; la distribución de rondas es la de 206 turnos reales agregados)
/** Rondas del modo actual (llamada con herramientas: cada ronda reenvía todo). Media real: 2,6. Reparto por escena, a ojo. */
const RONDAS_ACTUAL = { dialogo: 2.2, exploracion: 2.5, combate: 3.0, magia: 2.9, viaje: 2.6, creacion: 2.3 };
/** Probabilidad de que la decisión necesite otra ronda (en los datos reales, el 31 % de los turnos usó 2 o más rondas con herramienta). */
const OTRA_DECIDIR = { dialogo: 0.1, exploracion: 0.3, combate: 0.45, magia: 0.4, viaje: 0.3, creacion: 0.2 };
const OTRA_NARRAR = 0.05;   // la narración pide una tirada o un recuerdo que falta
const RESPALDO = 0.03;      // la decisión no es un JSON válido: turno normal entero
const REPASO = { actual: 0.19, ahorro: 0.05 };

const S = construirPagina();
const b = await lanzar();

async function medir(escena, ahorro) {
  const pg = await b.newPage({ viewport: { width: 1280, height: 860 } });
  pg.on("pageerror", (e) => console.log("error de página:", e.message.slice(0, 200)));
  await pg.addInitScript({ path: MOCK });
  await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(500);
  await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(300);
  await pg.evaluate(async ([ahorro, partida, mem, turnos]) => {
    window.Velmora.OPTIMIZACION_USO.ahorro = ahorro;
    window.__medidas = [];
    window.__responder = (entrada, opts) => {
      const msgs = typeof entrada === "string" ? [{ content: entrada }] : entrada;
      const car = msgs.reduce((n, m) => n + m.content.length, 0);
      const decidir = !opts.tools && /Cómo responder \(obligatorio\)/.test(msgs[0].content);
      const tipo = opts.repaso ? "repaso" : decidir ? "decidir" : opts.tools ? "actual" : "narrar";
      window.__medidas.push({ tipo, car, prefijo: msgs[0].content.length, entrada: msgs.map((m) => m.content).join("\n\n=====\n\n") });
      if (opts.repaso) return { text: '{"acciones":[]}', truncated: false };
      // La primera decisión pide una continuación, para medir también su tamaño.
      if (decidir) return { text: window.__medidas.filter((m) => m.tipo === "decidir").length > 1 ? '{"acciones":[]}' : '{"acciones":[{"accion":"consultar_reglas","datos":{"tema":"ficha","nombre":"Bruna"}}],"otra":true}', truncated: false };
      return { text: "La lluvia cae sobre la plaza.", truncated: false };
    };
    await window.__db.doc("mesa/memoria").set({ diario: mem.diario, anales: mem.anales, detalles: mem.detalles, compactado_hasta: 0 });
    for (const t of turnos) await window.__db.doc("turnos/t" + t.ts).set(t);
    await window.__db.doc("mesa/estado").set({ partida, cronica: mem.cronica, actualizado: Date.now() });
  }, [ahorro, escena.partida, DATOS.memoria, DATOS.turnos]);
  await pg.waitForTimeout(900);
  await pg.evaluate(() => { window.__medidas = []; });
  await pg.fill("#accion", escena.accion); await pg.keyboard.press("Enter");
  await pg.waitForFunction(() => window.__medidas.some((m) => m.tipo === "narrar" || m.tipo === "actual"), null, { timeout: 20000 });
  await pg.waitForTimeout(300);
  const medidas = await pg.evaluate(() => window.__medidas);
  await pg.close();
  return medidas;
}

const filas = [];
for (const esc of DATOS.escenas) {
  const ahora = await medir(esc, false), nuevo = await medir(esc, true);
  const actual = ahora.find((m) => m.tipo === "actual");
  const [decidir, continuar] = nuevo.filter((m) => m.tipo === "decidir"), narrar = nuevo.find((m) => m.tipo === "narrar");
  if (volcar) for (const [n, m] of [["actual", actual], ["ahorro-decidir", decidir], ["ahorro-continuar", continuar], ["ahorro-narrar", narrar]]) writeFileSync(join(volcar, `${esc.nombre}-${n}.txt`), m.entrada);
  filas.push({ n: esc.nombre, actual, decidir, continuar, narrar });
}
await b.close();

// ---- modelos de coste (en caracteres equivalentes)
const ESCRIBIR = 1.25, LEER = 0.1;
const DELTA = 1500; // lo que añade cada ronda (llamada y resultado)
/** Un bloque de `rondas` rondas sobre una entrada de `car` caracteres; `prefijo` = lo que puede venir ya en caché del turno anterior. */
const conCache = (car, rondas, prefijo = 0) => LEER * prefijo + ESCRIBIR * (car - prefijo) + (rondas - 1) * (LEER * car + ESCRIBIR * DELTA);
const sinCache = (car, rondas) => car * rondas + DELTA * (rondas - 1);

const res = filas.map((f) => {
  const R = RONDAS_ACTUAL[f.n], p = OTRA_DECIDIR[f.n];
  const A = f.actual.car, D = f.decidir.car, C = f.continuar.car, N = f.narrar.car;
  const repasoA = REPASO.actual * 0.19 * A, repasoN = REPASO.ahorro * 4000; // el repaso actual pesa ≈ 19 % de una ronda (estado sin reglas); el mínimo, ≈ 4.000
  const coste = (fn, prefA, prefD, prefN) => {
    const actual = fn(A, R, prefA) + repasoA;
    const nuevo = fn(D, 1, prefD) + p * fn(C, 1, 0) + fn(N, 1 + OTRA_NARRAR, prefN) + RESPALDO * fn(A, R, prefA) + repasoN;
    const peor = fn(D, 1, prefD) + 1.2 * fn(C, 1, 0) + fn(N, 1.3, prefN) + 0.1 * fn(A, R, prefA) + repasoN;
    return { actual, nuevo, peor };
  };
  // C1 (una sola llamada con herramientas y el contexto recortado: reglas y catálogo de decidir + narración): dos rondas cuando hay herramienta.
  const c1car = N + f.decidir.prefijo;
  return {
    n: f.n, A, D, C, N, R,
    frio: coste(sinCache, 0, 0, 0),
    cacheFrio: coste(conCache, 0, 0, 0),
    cacheTemplado: coste(conCache, f.actual.prefijo, f.decidir.prefijo, f.narrar.prefijo),
    c1: sinCache(c1car, 1.95),
  };
});

const k = (x) => (x / 1000).toFixed(0).padStart(4) + " k";
const veces = (a, b) => (a / b).toFixed(1) + "×";
console.log("\nMEDIDO — caracteres de entrada por llamada (partida sintética de 100 turnos)");
console.log("escena        actual (1 ronda)   decidir   narrar   decidir+narrar   (continuación, si hace falta)");
for (const r of res) console.log(r.n.padEnd(13), k(r.A).padStart(10), "       ", k(r.D), "  ", k(r.N), "  ", k(r.D + r.N), "        ", k(r.C));
for (const [titulo, campo] of [["SIN CACHÉ", "frio"], ["CON CACHÉ, sin nada de turnos anteriores (escritura ×1,25, lectura ×0,1)", "cacheFrio"], ["CON CACHÉ y el prefijo fijo ya cacheado del turno anterior", "cacheTemplado"]]) {
  console.log(`\nESTIMADO — total por turno, ${titulo}`);
  console.log("escena        rondas act.   actual   ahorro   (peor caso)   mejora");
  for (const r of res) console.log(r.n.padEnd(13), String(r.R).padStart(6), "     ", k(r[campo].actual), "", k(r[campo].nuevo), "  ", k(r[campo].peor), "     ", veces(r[campo].actual, r[campo].nuevo));
  // Media ponderada por una mezcla de escenas de una partida (a ojo: combate 30 %, exploración 25 %, diálogo 25 %, viaje 10 %, magia 7 %, creación 3 %).
  const PESO = { combate: 0.3, exploracion: 0.25, dialogo: 0.25, viaje: 0.1, magia: 0.07, creacion: 0.03 };
  const media = (q) => res.reduce((a, r) => a + PESO[r.n] * r[campo][q], 0);
  console.log("MEDIA".padEnd(13), "".padStart(6), "     ", k(media("actual")), "", k(media("nuevo")), "  ", k(media("peor")), "     ", veces(media("actual"), media("nuevo")));
  console.log(`(con la base real de 340 k por turno, la misma proporción da ≈ ${Math.round((340 * media("nuevo")) / media("actual"))} k; en el peor caso ≈ ${Math.round((340 * media("peor")) / media("actual"))} k)`);
}
console.log("\nVariante descartada C1 (una llamada con herramientas y el contexto recortado, ≈ 1,95 rondas), sin caché:", res.map((r) => `${r.n} ${k(r.c1).trim()} (C2 ${k(r.frio.nuevo).trim()})`).join(" · "));
