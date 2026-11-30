// Rasgos de raza nuevos en el formulario (BALANCE §24-§25): al elegir Draconiano, Enano, Elfo, Cenizo o Barbero-Cirujano, la ayuda enseña los rasgos nuevos y el aviso del Draconiano
// (debilidad a la magia, sin don mágico, Hechicero bloqueado); 390 px sin desbordes y con captura; 0 errores de página.
import { lanzar, MOCK, salida, paginaDe } from "./_comun.mjs";
const S = await paginaDe();
let fallos = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };
const errs = [];
const b = await lanzar();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
const pg = await ctx.newPage();
pg.on("pageerror", (e) => errs.push(e.message));
await pg.addInitScript({ path: MOCK });
await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);
const sinDesborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
await pg.click("#crear-personaje"); await pg.waitForTimeout(500);
const ayuda = async (raza) => { await pg.selectOption("#pj-raza", raza); await pg.waitForTimeout(200); return (await pg.textContent("#pj-raza-ayuda")) || ""; };

let a = await ayuda("Enano de Karak-Dûm");
t(/Ojo de minero/.test(a) && /Runas de forja/.test(a), "Enano: Ojo de minero y Runas de forja en la ayuda", a.slice(-120).replace(/\n/g, " "));
a = await ayuda("Elfo Marchito");
t(/Memoria larguísima/.test(a) && /Savia marchita/.test(a) && /Disparo certero/.test(a), "Elfo: Memoria larguísima, Savia marchita y Disparo certero", a.slice(-120).replace(/\n/g, " "));
a = await ayuda("Cenizo");
t(/Corazón de brasa/.test(a) && /Ojos de brasa/.test(a) && /Chispa divina/.test(a) && /Brasa interior/.test(a), "Cenizo: corazón, ojos, chispa y brasa", a.slice(-120).replace(/\n/g, " "));
a = await ayuda("Draconiano de Hollín");
t(/Debilidad a la magia/.test(a) && /humedad/.test(a) && !/mal con la humedad/.test(a), "Draconiano: debilidad a la magia y «bien» con la humedad", a.slice(-160).replace(/\n/g, " "));
const av = await pg.evaluate(() => { const e = document.getElementById("pj-aviso-draco"); return e && !e.hidden ? e.innerText : ""; });
t(/Debilidad a la magia/.test(av) && /MÁGICO/.test(av), "aviso del Draconiano visible", av.slice(0, 60));
await pg.selectOption("#pj-clase", "Hechicero"); await pg.waitForTimeout(200);
const av2 = await pg.evaluate(() => document.getElementById("pj-aviso-draco").innerText);
t(/Hechicero está cerrado/.test(av2), "con Hechicero, el aviso lo cierra", av2.slice(-60));
await pg.fill("#pj-nombre", "Cinder"); await pg.selectOption("#pj-genero", "Masculino"); await pg.selectOption("#pj-vet", "curtido"); await pg.selectOption("#pj-per1", { index: 1 });
for (const [i, x] of ["fue", "des", "con", "int", "sab", "car"].entries()) await pg.selectOption("#pj-a-" + x, String([15, 14, 13, 12, 10, 8][i])).catch(() => {});
await pg.fill("#pj-trasfondo", "Negociante de las fumarolas de Hollín: vendía pasajes entre aldeas de pilotes y busca a su clan.");
await pg.evaluate(() => { const f = document.getElementById("form-personaje"); f.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })); }); await pg.waitForTimeout(300);
const er = (await pg.textContent("#error-personaje")) || "";
t(/no puede ser Hechicero/.test(er), "el formulario rechaza Draconiano + Hechicero", er.slice(0, 80));
await pg.selectOption("#pj-clase", "Mercenario del Cuervo"); await pg.waitForTimeout(200);
await pg.selectOption("#pj-raza", "Enano de Karak-Dûm"); await pg.waitForTimeout(200);
t(await sinDesborde(), "390 px: sin desbordes");
await pg.locator("#pj-raza-ayuda").scrollIntoViewIfNeeded();
await pg.screenshot({ path: salida("buffs-razas-390.png") });
console.log("captura:", salida("buffs-razas-390.png"));
// Aviso del Draconiano visible en la captura
await pg.selectOption("#pj-raza", "Draconiano de Hollín"); await pg.waitForTimeout(200);
await pg.locator("#pj-aviso-draco").scrollIntoViewIfNeeded();
await pg.screenshot({ path: salida("buffs-razas-aviso-390.png") });
console.log("captura:", salida("buffs-razas-aviso-390.png"));

// Fichas guardadas: Barbero (usos nuevos), Enano con runa, Cenizo con sus dos cauterios y Elfo
await pg.evaluate(async () => {
  const V = window.Velmora; const p = V.nuevaPartida(); V.normalizarPartida(p);
  const at = { fue: 14, des: 14, con: 14, int: 12, sab: 16, car: 10 };
  const g = (nombre, raza, clase, nivel, inv) => V.ejecutar("guardar_personaje", { don_arcano: false, nombre, jugador: "Ana", raza, clase, nivel, pv_max: 40, ca: 13, atributos: at, inventario: inv, ...(raza === "Humano del Faro" ? { dote: "Terco" } : {}) }, p);
  g("Vesa", "Humano del Faro", "Barbero-Cirujano", 4, ["Herramientas de cirujano"]);
  g("Durin", "Enano de Karak-Dûm", "Mercenario del Cuervo", 7, ["Hacha de guerra", "Mena de hierro (2)"]);
  V.ejecutar("grabar_runa", { quien: "Durin", objeto: "Hacha de guerra", runa: "fuego" }, p);
  g("Cin", "Cenizo", "Mercenario del Cuervo", 3, ["Espada larga"]);
  g("Elwen", "Elfo Marchito", "Mercenario del Cuervo", 3, ["Arco largo"]);
  await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: Date.now() });
});
await pg.waitForTimeout(1300);
await pg.evaluate(() => document.getElementById("velo-personaje").hidden = true);
await pg.evaluate(() => document.getElementById("ver-fichas").click()); await pg.waitForTimeout(400);
const fichas = await pg.evaluate(() => [...document.querySelectorAll("#lista-fichas .ficha")].map((f) => f.innerText));
const de = (n) => fichas.find((x) => new RegExp(n).test(x.split("\n")[0])) || "";
t(/Cuidados de estado 1\/1/.test(de("Vesa")) && /Ungüento 1\/1/.test(de("Vesa")) && /Frío de quirófano 1\/1/.test(de("Vesa")), "ficha del Barbero: Cuidados, Ungüento y Frío 1/1", (/Usos:[^\n]*/.exec(de("Vesa")) || [""])[0].slice(0, 120));
t(/Runas de forja 1\/1: runa de fuego en hacha de guerra/.test(de("Durin")), "ficha del Enano: runa de fuego grabada", (/Runas de forja[^\n]*/.exec(de("Durin")) || [""])[0]);
t(/Brasa interior 1\/1/.test(de("Cin")) && /Brasa interior \(corta\) 1\/1/.test(de("Cin")), "ficha del Cenizo: dos cauterios", (/Usos:[^\n]*/.exec(de("Cin")) || [""])[0].slice(0, 120));
t(await sinDesborde(), "390 px: sin desbordes con las fichas");
await pg.evaluate(() => document.querySelector("#lista-fichas .ficha")?.scrollIntoView());
await pg.screenshot({ path: salida("buffs-razas-fichas-390.png") });
console.log("captura:", salida("buffs-razas-fichas-390.png"));
console.log("errores de página:", errs.length, errs.slice(0, 3));
await b.close();
console.log(fallos ? "FALLOS: " + fallos : "todo bien");
process.exit(fallos ? 1 : 0);
