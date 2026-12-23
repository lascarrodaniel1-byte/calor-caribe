// Arte de criaturas (prueba): la página pinta sola la imagen de cada criatura que está en el combate visible (la misma lista que la barra de iniciativa), sin tocar al DM, y SOLO UNA VEZ por visor.
// Comprueba Duende, Hambriento y Lobo de Ceniza (imagen correcta, alt, carga perezosa, pixelada), que no aparece sin combate ni sin la criatura ni para una criatura sin arte, que no se repite
// (turno siguiente, otro combate, recarga), que otra criatura distinta sí sale, que se cierra con ×, con clic fuera y sola, que no tapa el cuadro de texto, que sin almacenamiento no rompe y 390 px. Con capturas.
import { lanzar, fixture, MOCK, salida, paginaDe } from "./_comun.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const S = await paginaDe();
// «Criatura sin arte» no depende de qué ilustraciones existan: la página de esta prueba lleva la del Ogro quitada.
const htmlSinOgro = readFileSync(S + "/mesa-de-velmora.html", "utf8").replace(/"ogro":\s*"data:[^"]*",?/, "");
writeFileSync(S + "/mesa-sin-ogro.html", htmlSinOgro);
const partida0 = JSON.parse(readFileSync(fixture("partida-mesa.json"), "utf8"));
const b = await lanzar();
let fallos = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };
const errs = [];

async function montar(ancho, alto, { sinStorage = false } = {}) {
  const pg = await b.newPage({ viewport: { width: ancho, height: alto } });
  pg.on("pageerror", (e) => errs.push(e.message));
  if (sinStorage) await pg.addInitScript(() => { for (const n of ["localStorage", "sessionStorage"]) Object.defineProperty(window, n, { get() { throw new Error("sin almacenamiento"); } }); });
  await pg.addInitScript({ path: MOCK });
  await pg.goto("file://" + S + "/mesa-sin-ogro.html"); await pg.waitForTimeout(800);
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
  await pg.waitForTimeout(700);
}
const tarjetas = (pg) => pg.evaluate(async () => {
  const sec = document.getElementById("arte-escena");
  const out = { visible: !sec.hidden && sec.offsetHeight > 0, fig: [] };
  for (const f of sec.querySelectorAll("figure")) {
    const i = f.querySelector("img"); await i.decode().catch(() => {});
    const r = i.getBoundingClientRect();
    out.fig.push({ alt: i.alt, lazy: i.loading, rend: getComputedStyle(i).imageRendering, cargada: i.complete && i.naturalWidth > 0, nat: i.naturalWidth, ancho: Math.round(r.width), alto: Math.round(r.height), webp: i.src.startsWith("data:image/webp;base64,"), src: i.src.length + ":" + i.src.slice(-30) });
  }
  return out;
});
const alts = async (pg) => (await tarjetas(pg)).fig.map((f) => f.alt).sort().join();
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
/** Quita el combate y vuelve a poner otro con las criaturas dadas (otro combate). */
async function otroCombate(pg, enemigos) {
  await pg.evaluate(async () => { const e = window.__store.get("mesa/estado"); const p = JSON.parse(JSON.stringify(e.partida)); delete p.combate; p.jefes = {}; await window.__db.doc("mesa/estado").set({ ...e, partida: p, actualizado: Date.now() }); });
  await pg.waitForTimeout(400);
  await poner(pg, enemigos, true);
}
const cerrarTodas = (pg) => pg.evaluate(() => document.querySelectorAll("#arte-escena .cerrar-arte").forEach((b) => b.click()));

// 1. cada una de las tres, en una página limpia (cada contexto tiene su propio almacenamiento)
for (const nombre of ["Duende", "Hambriento", "Lobo de Ceniza"]) {
  const pg = await montar(1280, 860);
  await poner(pg, [nombre], true);
  const r = await tarjetas(pg);
  t(r.visible && r.fig.length === 1 && r.fig[0].alt === nombre && r.fig[0].cargada && r.fig[0].webp, `${nombre}: aparece su imagen`, JSON.stringify(r.fig[0]));
  t(r.fig[0]?.lazy === "lazy" && r.fig[0]?.rend === "pixelated" && r.fig[0]?.nat === 512 && r.fig[0]?.ancho === r.fig[0]?.alto && r.fig[0]?.ancho <= 148, `${nombre}: perezosa, pixelada, 512 px y tarjeta cuadrada contenida`, `${r.fig[0]?.ancho}×${r.fig[0]?.alto}`);
  if (nombre === "Hambriento") await pg.screenshot({ path: salida("arte-criaturas-escritorio.png") });
  await pg.close();
}
// 2. las tres a la vez (distintas) y una criatura sin arte (Ogro) que no sale ni da error
{
  const pg = await montar(1280, 860);
  await poner(pg, ["Duende", "Hambriento 1", "Hambriento 2", "Lobo de Ceniza", "Ogro"], true);
  const r = await tarjetas(pg);
  t(r.fig.map((x) => x.alt).sort().join() === "Duende,Hambriento,Lobo de Ceniza", "las tres a la vez (dos Hambrientos = una tarjeta) y el Ogro, sin arte, no aparece", await alts(pg));
  t(new Set(r.fig.map((f) => f.src)).size === 3, "cada criatura enseña una imagen distinta");
  await pg.close();
}
// 3. nada sin combate ni sin criatura
{
  const pg = await montar(1280, 860);
  await poner(pg, [], false);
  t(!(await tarjetas(pg)).visible, "sin criaturas ni combate: nada");
  await poner(pg, ["Hambriento"], false);
  t(!(await tarjetas(pg)).visible, "criatura en la partida pero sin combate (no revelada): nada");
  await poner(pg, ["Ogro"], true);
  t((await tarjetas(pg)).fig.length === 0, "criatura sin arte en combate: nada");
  await pg.close();
}
// 4. una sola vez: turno siguiente, otro combate, recarga; otra criatura distinta sí
{
  const pg = await montar(1280, 860);
  await poner(pg, ["Duende"], true);
  t((await alts(pg)) === "Duende", "primera aparición del Duende: se muestra");
  await cerrarTodas(pg);
  // turno siguiente del mismo combate (el estado se vuelve a escribir y se repinta)
  for (let k = 0; k < 2; k++) {
    await pg.evaluate(async () => { const e = window.__store.get("mesa/estado"); const p = JSON.parse(JSON.stringify(e.partida)); p.combate.ronda++; await window.__db.doc("mesa/estado").set({ ...e, partida: p, actualizado: Date.now() }); });
    await pg.waitForTimeout(700);
  }
  t((await alts(pg)) === "", "turno siguiente del mismo combate: no vuelve");
  await otroCombate(pg, ["Duende"]);
  t((await alts(pg)) === "", "otro combate con la misma criatura: no vuelve");
  await otroCombate(pg, ["Duende", "Hambriento"]);
  t((await alts(pg)) === "Hambriento", "otra criatura distinta en el combate: sale solo la nueva", await alts(pg));
  await cerrarTodas(pg);
  const guardado = await pg.evaluate(() => localStorage.getItem("velmora.arte.vistas"));
  t(/duende/.test(guardado) && /hambriento/.test(guardado), "lo visto se recuerda en el navegador", guardado);
  const enPartida = await pg.evaluate(() => JSON.stringify(window.__store.get("mesa/estado")).includes("velmora.arte") || JSON.stringify(window.__store.get("mesa/estado")).includes("arteVista"));
  t(!enPartida, "nada de esto entra en el estado compartido de la partida");
  // recarga: mismo navegador (el almacenamiento persiste) → no vuelve, y el estado rehidratado tampoco la muestra
  await pg.reload(); await pg.waitForTimeout(800);
  await pg.click("#form-tutorial button[type=submit]", { timeout: 1500 }).catch(() => {}); await pg.fill("#nombre", "Ana", { timeout: 1500 }).catch(() => {}); await pg.click("#form-nombre button", { timeout: 1500 }).catch(() => {}); await pg.waitForTimeout(500);
  await poner(pg, ["Duende", "Hambriento"], true); // la partida con el combate en curso se rehidrata
  t((await alts(pg)) === "", "tras recargar y rehidratar el combate en curso: no vuelve");
  await otroCombate(pg, ["Lobo de Ceniza"]);
  t((await alts(pg)) === "Lobo de Ceniza", "tras recargar, una criatura nueva sí sale");
  await pg.close();
}
// 5. descartable: × , clic fuera y sola; no tapa el cuadro de texto; no bloquea el turno
{
  const pg = await montar(1280, 860);
  await poner(pg, ["Duende", "Hambriento"], true);
  t((await tarjetas(pg)).fig.length === 2, "dos criaturas nuevas: dos tarjetas");
  const solape = await pg.evaluate(() => { const a = document.getElementById("arte-escena").getBoundingClientRect(), c = document.getElementById("accion").getBoundingClientRect(); return !(a.bottom <= c.top || a.top >= c.bottom || a.right <= c.left || a.left >= c.right); });
  t(!solape, "la tarjeta no solapa el cuadro de texto");
  await pg.screenshot({ path: salida("arte-criaturas-doble.png") });
  await pg.click("#arte-escena .cerrar-arte");
  t((await tarjetas(pg)).fig.length === 1, "el × cierra una tarjeta");
  await pg.mouse.click(5, 400); await pg.waitForTimeout(200);
  t(!(await tarjetas(pg)).visible, "un clic fuera cierra las demás");
  await otroCombate(pg, ["Lobo de Ceniza"]);
  t((await tarjetas(pg)).fig.length === 1, "tarjeta nueva abierta…");
  await pg.waitForTimeout(8600);
  t(!(await tarjetas(pg)).visible, "…y se cierra sola a los 8 s");
  await pg.fill("#accion", "sigo").catch(() => {});
  t(await pg.evaluate(() => document.getElementById("accion").value === "sigo"), "los controles siguen utilizables");
  await pg.close();
}
// 6. sin almacenamiento: no rompe; se muestra una vez por carga de página
{
  const pg = await montar(1280, 860, { sinStorage: true });
  await poner(pg, ["Duende"], true);
  t((await alts(pg)) === "Duende", "sin almacenamiento: se muestra la primera vez");
  await cerrarTodas(pg);
  await otroCombate(pg, ["Duende"]);
  t((await alts(pg)) === "", "sin almacenamiento: no repite mientras siga abierta la página (respaldo en memoria)");
  await pg.close();
}
// 7. móvil 390 px
{
  const pg = await montar(390, 844);
  await poner(pg, ["Duende", "Hambriento", "Lobo de Ceniza"], true);
  const r = await tarjetas(pg);
  t(r.fig.length === 3 && r.fig.every((f) => f.ancho <= 104 && f.cargada), "390 px: tres tarjetas pequeñas", r.fig.map((f) => f.ancho).join());
  t(await sinDesborde(pg), "390 px: sin desbordes");
  const caja = await pg.evaluate(() => { const a = document.getElementById("arte-escena").getBoundingClientRect(); return { b: a.bottom, h: innerHeight, r: a.right, w: innerWidth }; });
  t(caja.r <= caja.w && caja.b < caja.h * 0.8, "390 px: dentro de la pantalla y sin llegar a los controles", JSON.stringify(caja));
  await pg.screenshot({ path: salida("arte-criaturas-390.png") });
  console.log("capturas:", salida("arte-criaturas-escritorio.png"), salida("arte-criaturas-doble.png"), salida("arte-criaturas-390.png"));
  await pg.close();
}
console.log("errores de página:", errs.length, errs.slice(0, 2));
console.log(fallos ? `FALLAN ${fallos}` : "todo bien");
await b.close();
process.exit(fallos || errs.length ? 1 : 0);
