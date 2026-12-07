// Arte de criaturas (prueba): la página pinta sola la imagen de cada criatura que está en el combate visible (la misma lista que la barra de iniciativa), sin tocar al DM.
// Comprueba Duende, Hambriento y Lobo de Ceniza (imagen correcta, alt, carga perezosa, pixelada, de verdad cargada), que no aparece sin combate ni sin la criatura (criatura sin arte: nada y sin errores),
// que varios Hambrientos son una sola tarjeta «×N», que desaparece al acabar el combate y que a 390 px no hay desbordes. Con capturas.
import { lanzar, fixture, MOCK, salida, paginaDe } from "./_comun.mjs";
import { readFileSync } from "node:fs";
const S = await paginaDe();
const partida0 = JSON.parse(readFileSync(fixture("partida-mesa.json"), "utf8"));
const b = await lanzar();
let fallos = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };
const errs = [];

async function montar(ancho, alto) {
  const pg = await b.newPage({ viewport: { width: ancho, height: alto } });
  pg.on("pageerror", (e) => errs.push(e.message));
  await pg.addInitScript({ path: MOCK });
  await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
  await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);
  return pg;
}
/** Escribe el estado: criaturas que aparecen y, si `combate`, iniciativa con ellas. */
async function poner(pg, enemigos, combate) {
  await pg.evaluate(async ([p, t, enemigos, combate]) => {
    const V = window.Velmora;
    enemigos.forEach((e, i) => V.ejecutar("aparecer_criatura", { nombre: e, plantilla: e.replace(/ \d+$/, ""), repetir: true }, p));
    if (combate) V.ejecutar("iniciativa", { participantes: ["Aldo", "Bruna", ...Object.values(p.jefes).map((j) => j.nombre)] }, p);
    await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: t });
    await window.__db.doc("mesa/orden").set({ modo: "turnos", turno: "u1", ronda: 1, desde: t });
  }, [JSON.parse(JSON.stringify(partida0)), Date.now(), enemigos, combate]);
  await pg.waitForTimeout(1500);
}
const tarjetas = (pg) => pg.evaluate(async () => {
  const sec = document.getElementById("arte-escena");
  const out = { visible: !sec.hidden && sec.offsetHeight > 0, fig: [] };
  for (const f of sec.querySelectorAll("figure")) {
    const i = f.querySelector("img"); await i.decode().catch(() => {});
    const r = i.getBoundingClientRect();
    out.fig.push({ alt: i.alt, cap: f.querySelector("figcaption").textContent, lazy: i.loading, rend: getComputedStyle(i).imageRendering, cargada: i.complete && i.naturalWidth > 0, nat: i.naturalWidth, ancho: Math.round(r.width), alto: Math.round(r.height), webp: i.src.startsWith("data:image/webp;base64,") });
  }
  return out;
});
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

// 1. escritorio: cada una de las tres, sola
for (const [nombre, alt] of [["Duende", "Duende"], ["Hambriento", "Hambriento"], ["Lobo de Ceniza", "Lobo de Ceniza"]]) {
  const pg = await montar(1280, 860);
  await poner(pg, [nombre], true);
  const r = await tarjetas(pg);
  t(r.visible && r.fig.length === 1 && r.fig[0].alt === alt && r.fig[0].cargada && r.fig[0].webp, `${nombre}: aparece su imagen`, JSON.stringify(r.fig[0]));
  t(r.fig[0]?.lazy === "lazy" && r.fig[0]?.rend === "pixelated" && r.fig[0]?.nat === 512, `${nombre}: carga perezosa, pixelada y 512 px`);
  t(r.fig[0]?.ancho === r.fig[0]?.alto && r.fig[0]?.ancho <= 148, `${nombre}: tarjeta cuadrada y contenida`, `${r.fig[0]?.ancho}×${r.fig[0]?.alto}`);
  const src = await pg.evaluate(() => document.querySelector("#arte-lista img").src);
  t(src.length > 15000, `${nombre}: la imagen incrustada pesa lo esperado`, String(src.length));
  if (nombre === "Hambriento") await pg.screenshot({ path: salida("arte-criaturas-escritorio.png") });
  await pg.close();
}
// Las tres imágenes son distintas (cada nombre trae la suya)
{
  const pg = await montar(1280, 860);
  await poner(pg, ["Duende", "Hambriento", "Lobo de Ceniza", "Ogro"], true);
  const r = await tarjetas(pg);
  t(r.fig.length === 3 && r.fig.map((x) => x.alt).sort().join() === "Duende,Hambriento,Lobo de Ceniza", "las tres a la vez, y el Ogro (sin arte) no aparece ni da error", r.fig.map((x) => x.alt).join());
  const srcs = await pg.evaluate(() => [...document.querySelectorAll("#arte-lista img")].map((i) => i.src.length + ":" + i.src.slice(-40)));
  t(new Set(srcs).size === 3, "cada criatura enseña una imagen distinta");
  await pg.close();
}
// 2. varios Hambrientos: una sola tarjeta con ×N
{
  const pg = await montar(1280, 860);
  await poner(pg, ["Hambriento 1", "Hambriento 2", "Hambriento 3"], true);
  const r = await tarjetas(pg);
  t(r.fig.length === 1 && r.fig[0].cap === "Hambriento ×3", "tres Hambrientos: una tarjeta «Hambriento ×3»", JSON.stringify(r.fig.map((x) => x.cap)));
  await pg.close();
}
// 3. sin criatura, sin combate, criatura sin arte: no hay nada
{
  const pg = await montar(1280, 860);
  await poner(pg, [], false);
  t(!(await tarjetas(pg)).visible, "sin criaturas ni combate: no aparece nada");
  await poner(pg, ["Hambriento"], false);
  t(!(await tarjetas(pg)).visible, "criatura en la partida pero sin combate (aún no revelada): no aparece");
  await poner(pg, ["Ogro"], true);
  const r = await tarjetas(pg);
  t(!r.visible && r.fig.length === 0, "criatura sin arte en combate: no aparece nada");
  // Aparece al empezar el combate con ella, y desaparece al terminar
  await poner(pg, ["Lobo de Ceniza"], true);
  t((await tarjetas(pg)).fig.length === 1, "al entrar en combate aparece");
  await pg.evaluate(async () => { const e = window.__store.get("mesa/estado"); const p = JSON.parse(JSON.stringify(e.partida)); delete p.combate; await window.__db.doc("mesa/estado").set({ ...e, partida: p, actualizado: Date.now() }); });
  await pg.waitForTimeout(1200);
  t(!(await tarjetas(pg)).visible, "al terminar el combate desaparece");
  await pg.close();
}
// 4. criatura derrotada (0 PV): sale de la iniciativa y con ella el arte
{
  const pg = await montar(1280, 860);
  await poner(pg, ["Duende", "Hambriento"], true);
  await pg.evaluate(async () => { const e = window.__store.get("mesa/estado"); const p = JSON.parse(JSON.stringify(e.partida)); const j = Object.values(p.jefes).find((x) => x.nombre === "Duende"); j.pv = 0; await window.__db.doc("mesa/estado").set({ ...e, partida: p, actualizado: Date.now() }); });
  await pg.waitForTimeout(1200);
  const r = await tarjetas(pg);
  t(r.fig.length === 1 && r.fig[0].alt === "Hambriento", "el Duende a 0 PV deja de verse y queda el Hambriento", r.fig.map((x) => x.alt).join());
  await pg.close();
}
// 5. móvil 390 px: sin desbordes; el panel lateral se abre con «Ver mapa»
{
  const pg = await montar(390, 844);
  await poner(pg, ["Duende", "Hambriento", "Lobo de Ceniza"], true);
  t(await sinDesborde(pg), "390 px: sin desbordes");
  await pg.getByText("Ver mapa").first().click().catch(() => {}); await pg.waitForTimeout(600);
  const r = await tarjetas(pg);
  t(r.visible && r.fig.length === 3 && r.fig.every((f) => f.ancho <= 148 && f.cargada), "390 px: tres tarjetas contenidas", r.fig.map((f) => f.ancho).join());
  t(await sinDesborde(pg), "390 px: sin desbordes con el panel abierto");
  await pg.screenshot({ path: salida("arte-criaturas-390.png") });
  console.log("capturas:", salida("arte-criaturas-escritorio.png"), salida("arte-criaturas-390.png"));
  await pg.close();
}
console.log("errores de página:", errs.length, errs.slice(0, 2));
console.log(fallos ? `FALLAN ${fallos}` : "todo bien");
await b.close();
process.exit(fallos || errs.length ? 1 : 0);
