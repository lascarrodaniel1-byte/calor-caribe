// Las dos zonas nuevas en el panel del mapa: la ilustración ampliada (1439 × 1536, con el Califato zhalsemenida y Skandia), un lugar de Skandia
// con su invierno larguísimo en el panel y una travesía por mar hacia el Califato; sin ensanchar la página en el móvil (390 px). Con capturas.
import { lanzar, fixture, MOCK, salida, paginaDe } from "./_comun.mjs";
import { readFileSync } from "node:fs";
const S = await paginaDe();
const partida = JSON.parse(readFileSync(fixture("partida-mesa.json"), "utf8"));
delete partida.calendario; delete partida.reloj; // la página activa las estaciones sola
const b = await lanzar();
let errores = 0;
const bien = (ok, msg) => { console.log(`  ${msg}: ${ok ? "ok" : "FALLA"}`); if (!ok) errores++; };
for (const [w, h, n] of [[1280, 860, "escritorio"], [390, 844, "movil"]]) {
  const pg = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; pg.on("pageerror", (e) => errs.push(e.message)); pg.on("console", (c) => { if (c.type() === "error") console.log("  consola:", c.text().slice(0, 200)); });
  await pg.addInitScript({ path: MOCK });
  await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
  await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);
  await pg.evaluate(async ([p, t]) => { await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: t }); }, [partida, Date.now()]);
  await pg.waitForTimeout(1500);
  const turno = async (texto, acciones, accion) => {
    await pg.evaluate(([t, a]) => { window.__textoDM = t; window.__accionesDM = a; }, [texto, acciones]);
    await pg.fill("#accion", accion); await pg.keyboard.press("Enter");
    await pg.waitForTimeout(2500);
    await pg.evaluate(async () => { const e = window.__store.get("mesa/estado"); await window.__db.doc("mesa/estado").set({ ...e, actualizado: (e.actualizado || 0) + 1, pendiente: undefined }); });
    await pg.waitForTimeout(800);
  };
  // 1) Skandia: el grupo en el Puerto de Skandia (lugar fijo del mapa) con el reloj fijado
  await turno("La ventisca cae sobre el fiordo.", [
    { accion: "ubicacion", datos: { lugar: "Puerto de Skandia" } },
    { accion: "tiempo", datos: { fijar: { dia: 1, hora: 11, minuto: 0 } } },
  ], "Llegamos al puerto de las islas");
  await pg.waitForFunction(() => document.getElementById("mapa-estacion"), null, { timeout: 8000 }).catch(() => {});
  const a = await pg.evaluate(() => {
    const svg = document.querySelector("#mapa svg");
    const e = document.getElementById("mapa-estacion"), d = document.getElementById("mapa-donde");
    return { viewBox: svg?.getAttribute("viewBox"), etiquetas: [...document.querySelectorAll("#mapa .etiqueta-lugar")].map((x) => x.textContent), estacion: e?.textContent ?? null, titulo: e?.getAttribute("title") ?? "", donde: d ? d.innerText.replace(/\n/g, " | ") : null, anchoPagina: document.documentElement.scrollWidth, ancho: innerWidth };
  });
  console.log(n, JSON.stringify(a));
  bien(a.viewBox === "0 0 1439 1536", "el mapa dibuja la ilustración ampliada (1439 × 1536)");
  bien(a.etiquetas.includes("Puerto de Skandia"), "el Puerto de Skandia está en el mapa");
  bien(/Invierno/.test(a.estacion ?? "") && /Skandia/.test(a.titulo), "el panel muestra el invierno de Skandia");
  bien(a.anchoPagina <= a.ancho, "sin desbordar la página");
  if (n === "movil") { await pg.getByText("Ver mapa").first().click().catch(() => {}); await pg.waitForTimeout(600); }
  await pg.screenshot({ path: salida(`zonas-skandia-${n}.png`) });
  console.log("  captura:", salida(`zonas-skandia-${n}.png`));
  if (n === "movil") { await pg.keyboard.press("Escape").catch(() => {}); await pg.waitForTimeout(300); }
  // 2) travesía por mar: del Puerto de Aldenmar al Puerto de las Salinas (Califato), a medio camino
  await turno("Zarpamos hacia el desierto.", [
    { accion: "ubicacion", datos: { lugar: "Puerto de Aldenmar", viajando_hacia: "Puerto de las Salinas", progreso: 0.5 } },
  ], "Zarpamos");
  const c = await pg.evaluate(() => {
    const svg = document.querySelector("#mapa svg");
    return { etiquetas: [...document.querySelectorAll("#mapa .etiqueta-lugar")].map((x) => x.textContent), ruta: !!svg?.querySelector("line[stroke-dasharray]"), anchoPagina: document.documentElement.scrollWidth, ancho: innerWidth };
  });
  console.log(n, JSON.stringify(c));
  bien(c.etiquetas.includes("Puerto de las Salinas") && c.etiquetas.includes("Puerto de Aldenmar"), "la travesía muestra los dos puertos");
  bien(c.ruta, "la ruta marítima se dibuja");
  bien(c.anchoPagina <= c.ancho, "sin desbordar la página (travesía)");
  await pg.screenshot({ path: salida(`zonas-travesia-${n}.png`) });
  console.log("  captura:", salida(`zonas-travesia-${n}.png`));
  errores += errs.length;
  console.log("  errores de página:", errs.length, errs.join(" | ").slice(0, 200));
  await pg.close();
}
await b.close();
console.log("errores de página:", errores);
process.exit(errores ? 1 : 0);
