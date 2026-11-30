// Draconiano de Hollín en el formulario de personaje (BALANCE §24) y purga del Mediano: la lista de razas ofrece al Draconiano con su bono «+2 CAR, +1 DES» y ya no ofrece
// ningún Mediano; elegirlo enseña su descripción (cuernos, cola, escamas de hollín), los atributos finales suman +2 CAR y +1 DES, no pide subespecie ni dote, la ficha enviada
// al DM lleva su raza y el bono; una ficha guardada se ve con su Aliento de ácido (1/1) y su ayuda pulsable (aliento, escamas, palabra de dragón, clima); 390 px sin desbordes y con captura.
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
const enviarForm = async () => { await pg.evaluate(() => { const f = document.getElementById("form-personaje"); f.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })); }); await pg.waitForTimeout(300); };
const sinDesborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const subvisible = () => pg.evaluate(() => { const e = document.getElementById("pj-subespecie"); return !!e && !e.parentElement.hidden && e.offsetParent !== null; });

await pg.click("#crear-personaje"); await pg.waitForTimeout(500);
const ops = await pg.locator("#pj-raza option").allTextContents();
t(ops.includes("Draconiano de Hollín (+2 CAR, +1 DES)"), "la lista de razas ofrece «Draconiano de Hollín (+2 CAR, +1 DES)»", ops.join(" | "));
t(!ops.some((o) => /mediano/i.test(o)) && ops.length === 9, "ya no ofrece ningún Mediano (ocho razas más «Elige…»)", `${ops.length} opciones`);
await pg.fill("#pj-nombre", "Cinder"); await pg.selectOption("#pj-genero", "Masculino");
await pg.selectOption("#pj-raza", "Draconiano de Hollín"); await pg.selectOption("#pj-clase", "Mercenario del Cuervo");
await pg.selectOption("#pj-vet", "curtido"); await pg.selectOption("#pj-per1", { index: 1 });
for (const [i, a] of ["fue", "des", "con", "int", "sab", "car"].entries()) await pg.selectOption("#pj-a-" + a, String([15, 14, 13, 12, 10, 8][i])).catch(() => {});
await pg.fill("#pj-trasfondo", "Negociante de las fumarolas de Hollín: vendía pasajes entre aldeas de pilotes y busca a su clan.");
await pg.waitForTimeout(200);
const desc = await pg.textContent("#pj-raza-ayuda");
t(/escamas/.test(desc) && /cuernos/.test(desc) && /cola/.test(desc) && /Ciénagas de Hollín/.test(desc) && /negociadores/.test(desc), "al elegirlo, la ayuda enseña su descripción", desc.slice(0, 90));
const fin = async (a) => (await pg.textContent("#pj-f-" + a)) || "";
t(/8 \+ 2 = 10/.test(await fin("car")) && /14 \+ 1 = 15/.test(await fin("des")) && !/\+ /.test(await fin("fue")), "los atributos finales suman +2 CAR (8 → 10) y +1 DES (14 → 15)", `${await fin("car")} | ${await fin("des")} | ${await fin("fue")}`);
t(!(await subvisible()), "no pide subespecie");
t(await pg.evaluate(() => document.getElementById("pj-dotes").hidden), "ni la dote gratis del Humano");
const av = await pg.evaluate(() => { const e = document.getElementById("pj-aviso-draco"); return e && !e.hidden ? e.innerText : ""; });
t(/Debilidad a la magia/.test(av) && /MÁGICO/.test(av), "al elegir Draconiano aparece el aviso (debilidad a la magia y sin don mágico)", av.slice(0, 80));
t(await sinDesborde(), "390 px: sin desbordes con el formulario");
await pg.locator("#pj-raza").scrollIntoViewIfNeeded();
await pg.screenshot({ path: salida("draconiano-formulario-390.png") });
console.log("captura:", salida("draconiano-formulario-390.png"));
await enviarForm();
const e = (await pg.textContent("#error-personaje")) || "";
t(await pg.locator("#error-personaje").isHidden() || !/raza|subespecie/i.test(e), "se envía sin errores de raza ni de subespecie", e.slice(0, 100));
const reg = await pg.evaluate(() => document.getElementById("registro")?.innerText || "");
t(/Raza: Draconiano de Hollín \(\+2 CAR, \+1 DES\)/.test(reg) && /CAR 10/.test(reg) && /DES 15/.test(reg) && !/subespecie/i.test(reg), "la ficha enviada al DM lleva la raza, el bono y los atributos finales, sin subespecie", (/Raza:[^\n]*/.exec(reg) || [""])[0].slice(0, 100));

// Una ficha guardada: Aliento de ácido 1/1 y la ayuda pulsable
await pg.evaluate(async () => {
  const V = window.Velmora; const p = V.nuevaPartida(); V.normalizarPartida(p);
  V.ejecutar("guardar_personaje", { don_arcano: false, nombre: "Cinder", jugador: "Ana", raza: "Draconiano de Hollín", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: { fue: 15, des: 15, con: 13, int: 12, sab: 10, car: 10 }, inventario: ["Espada larga"] }, p);
  await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: Date.now() });
});
await pg.waitForTimeout(1300);
await pg.evaluate(() => document.getElementById("velo-personaje").hidden = true);
await pg.evaluate(() => document.getElementById("ver-fichas").click()); await pg.waitForTimeout(400);
const ficha = await pg.evaluate(() => [...document.querySelectorAll("#lista-fichas .ficha")].map((f) => f.innerText).find((x) => /Cinder/.test(x)) || "");
t(/Draconiano de Hollín Mercenario/.test(ficha) && /Aliento de ácido 1\/1/.test(ficha) && /Jerga de Hollín/.test(ficha), "la ficha muestra la raza, el Aliento de ácido 1/1 y la Jerga de Hollín", ficha.split("\n")[0]);
await pg.evaluate(() => document.querySelector('#lista-fichas .chip[data-nombre="Draconiano de Hollín"][data-pj="Cinder"]')?.click());
await pg.waitForTimeout(400);
const pop = await pg.evaluate(() => (document.querySelector(".ayuda-pop:not([hidden])") || { innerText: "" }).innerText);
t(/Aliento de ácido/.test(pop) && /Escamas de hollín/.test(pop) && /Palabra de dragón/.test(pop) && /frío bien/.test(pop) && /humedad bien/.test(pop), "pulsar la raza enseña aliento, escamas, palabra de dragón y clima", pop.slice(0, 90).replace(/\n/g, " "));
await pg.keyboard.press("Escape");
t(await sinDesborde(), "390 px: sin desbordes con la ficha");
await pg.evaluate(() => document.querySelector("#lista-fichas .ficha")?.scrollIntoView());
await pg.screenshot({ path: salida("draconiano-ficha-390.png") });
console.log("captura:", salida("draconiano-ficha-390.png"));
console.log("errores de página:", errs.length, errs.slice(0, 2));
console.log(fallos ? `FALLAN ${fallos}` : "todo bien");
await b.close();
process.exit(fallos ? 1 : 0);
