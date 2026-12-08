// Subespecie del Tritón en el formulario de personaje (BALANCE §23): el selector solo sale si la raza es Tritón de las Mareas; es obligatorio (sin ella el
// formulario no se envía y lo dice); cada subespecie enseña su fisonomía, su rasgo de combate y el de utilidad (la Raya, sin «plana»); la ficha enviada al DM
// lleva «subespecie Tiburón» y cómo guardarla; otras razas no la piden; una ficha guardada con subespecie se ve como «Tritón de las Mareas (Tiburón)» y
// su ayuda la explica; un Tritón de una partida antigua (sin subespecie) se ve igual que siempre; 390 px sin desbordes y con captura.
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
const rellenar = async (raza) => {
  await pg.fill("#pj-nombre", "Nerea"); await pg.selectOption("#pj-genero", "Femenino");
  await pg.selectOption("#pj-raza", raza); await pg.selectOption("#pj-clase", "Mercenario del Cuervo");
  await pg.selectOption("#pj-vet", "curtido"); await pg.selectOption("#pj-per1", { index: 1 });
  for (const [i, a] of ["fue", "des", "con", "int", "sab", "car"].entries()) await pg.selectOption("#pj-a-" + a, String([15, 14, 13, 12, 10, 8][i])).catch(() => {});
  await pg.fill("#pj-trasfondo", "Hija de estibadores del estuario, huyó de un puerto que la despreciaba y busca a su hermano.");
};
const visible = () => pg.evaluate(() => { const e = document.getElementById("pj-subespecie"); return !!e && !e.parentElement.hidden && e.offsetParent !== null; });
const sinDesborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

await pg.click("#crear-personaje"); await pg.waitForTimeout(500);
t(await pg.locator("#pj-subespecie").count() === 1 && !(await visible()), "el selector de subespecie existe pero no se ve sin elegir raza");
await rellenar("Humano del Faro"); await pg.selectOption("#pj-dote", { index: 1 }).catch(() => {});
t(!(await visible()), "con Humano del Faro no sale");
await pg.selectOption("#pj-raza", "Tritón de las Mareas");
t(await visible(), "con Tritón de las Mareas sale el selector");
const ops = await pg.locator("#pj-subespecie option").allTextContents();
t(ops.length === 7 && ["Tiburón", "Raya", "Pez espada", "Anguila", "Orca", "Pez linterna"].every((n) => ops.includes(n)), "ofrece las seis subespecies (más «Elige…»)", ops.join(" | "));
const ayudaInicial = await pg.textContent("#pj-subespecie-ayuda");
t(/Obligatoria/.test(ayudaInicial) && /no cambia los atributos/i.test(ayudaInicial), "mientras no elige, explica que es obligatoria y que no cambia los atributos", ayudaInicial.slice(0, 90));
const raza = await pg.textContent("#pj-raza-ayuda");
t(!/Tiburón|Raya|Pez espada|Anguila|Orca|linterna/.test(raza), "la descripción de la raza no se alarga con las subespecies");

// Sin elegir subespecie: no se envía y lo dice
await enviarForm();
let e = (await pg.textContent("#error-personaje")) || "";
t(/subespecie/i.test(e) && !(await pg.locator("#error-personaje").isHidden()), "sin subespecie el formulario no se envía y pide elegirla", e.slice(0, 120));
t(await pg.evaluate(() => !document.getElementById("velo-personaje").hidden), "y el formulario sigue abierto");

// Cada subespecie enseña su descripción
const esperado = { tiburon: [/Piel gris áspera/, /Mordisco/, /acción adicional/, /sin sumar FUE/, /Olfato de sangre/, /estado alterado/, /bajo el agua y en tierra/, /\+1,5 m de velocidad/, /\+1 DES/], raya: [/Cuerpo de Tritón normal/, /Aguijón de cola/, /Aplanarse/], pez_espada: [/Rostro alargado/, /Embestida/, /15 m/, /Tritón base nada 12 m/], anguila: [/lisa y brillante/, /Descarga/, /eléctrico/], orca: [/negra y blanca/, /Cazador de manada/, /Pulso de ecolocalización/, /aturdido/, /Ecolocalización/, /18 m bajo el agua y a 9 m en tierra/], pez_linterna: [/bulbo de luz/, /Destello/, /36 m/, /luz propia de 3 m/, /oscuridad mágica/, /ventaja en las salvaciones contra la magia de oscuridad/] };
for (const [id, res] of Object.entries(esperado)) {
  await pg.selectOption("#pj-subespecie", id);
  const a = await pg.textContent("#pj-subespecie-ayuda");
  t(res.every((r) => r.test(a)), `${id}: la ayuda muestra aspecto, rasgo de combate y de utilidad`, a.slice(0, 80));
}
await pg.selectOption("#pj-subespecie", "raya");
const aRaya = await pg.textContent("#pj-subespecie-ayuda");
t(!/\bplan[ao]s?\b/i.test(aRaya) && /aplana/.test(aRaya) && /normal/.test(aRaya), "la Raya no es «plana»: cuerpo normal que se aplana en el agua", aRaya.slice(0, 70));
t(await sinDesborde(), "390 px: sin desbordes con el selector");
await pg.locator("#pj-subespecie").scrollIntoViewIfNeeded();
await pg.screenshot({ path: salida("subespecie-formulario-390.png") });
console.log("captura:", salida("subespecie-formulario-390.png"));

// Con subespecie: se envía y la acción lleva la subespecie y cómo guardarla
await pg.selectOption("#pj-subespecie", "tiburon");
await enviarForm();
e = (await pg.textContent("#error-personaje")) || "";
t(await pg.locator("#error-personaje").isHidden() || !/subespecie/i.test(e), "con subespecie ya no hay error de subespecie", e.slice(0, 100));
const reg = await pg.evaluate(() => document.getElementById("registro")?.innerText || "");
t(/subespecie Tiburón/.test(reg) && /guardar_personaje \{subespecie: «tiburon»\}/.test(reg) && /Piel gris áspera/.test(reg), "la ficha enviada al DM lleva la subespecie, su aspecto y cómo guardarla", (/Raza:[^\n]*/.exec(reg) || [""])[0].slice(0, 120));

// Fichas: con subespecie, sin ella (partida antigua) y otra raza
const subir = async (paso) => {
  await pg.evaluate(async (paso) => {
    const V = window.Velmora; const p = V.nuevaPartida(); V.normalizarPartida(p);
    const E = (n, d) => V.ejecutar(n, d, p);
    // eslint-disable-next-line no-new-func
    new Function("p", "E", paso)(p, E);
    await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: Date.now() });
  }, paso);
  await pg.waitForTimeout(1300);
};
const base = `raza: "Tritón de las Mareas", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: { fue: 16, des: 12, con: 15, int: 10, sab: 10, car: 7 }`;
await subir(`E("guardar_personaje", { don_arcano: false, nombre: "Nerea", jugador: "Ana", subespecie: "pez_linterna", ${base} }); E("guardar_personaje", { don_arcano: false, nombre: "Viejo", jugador: "Bea", ${base} }); E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: { fue: 16, des: 12, con: 15, int: 10, sab: 10, car: 7 }, dote: "Terco" });`);
await pg.evaluate(() => document.getElementById("velo-personaje").hidden = true);
console.log("fichas en la página:", await pg.evaluate(() => document.querySelectorAll("#lista-fichas .ficha").length), await pg.evaluate(() => document.getElementById("lista-fichas")?.innerText.slice(0, 200)));
await pg.evaluate(() => document.getElementById("ver-fichas").click()); await pg.waitForTimeout(400);
const fichas = await pg.evaluate(() => [...document.querySelectorAll("#lista-fichas .ficha")].map((f) => ({ nombre: f.dataset.nombre, texto: f.innerText })));
const fN = fichas.find((f) => f.nombre === "Nerea")?.texto ?? "", fV = fichas.find((f) => f.nombre === "Viejo")?.texto ?? "";
t(/Tritón de las Mareas \(Pez linterna\) Mercenario/.test(fN) && /Subespecie Pez linterna: Destello/.test(fN) && /Destello 1\/1/.test(fN), "la ficha muestra «Tritón de las Mareas (Pez linterna)», su rasgo y su uso", fN.split("\n")[0]);
t(/Tritón de las Mareas Mercenario/.test(fV) && !/Subespecie|\(Pez/.test(fV), "el Tritón sin subespecie (partida antigua) se ve como siempre", fV.split("\n")[0]);
await pg.evaluate(() => document.querySelector('#lista-fichas .chip[data-nombre="Tritón de las Mareas"][data-pj="Nerea"]')?.click());
await pg.waitForTimeout(400);
const pop = await pg.evaluate(() => (document.querySelector(".ayuda-pop:not([hidden])") || { innerText: "" }).innerText);
t(/Pez linterna/.test(pop) && /Tu subespecie/.test(pop) && /Destello/.test(pop) && /36 m/.test(pop), "pulsar la raza enseña la ayuda con la subespecie", pop.slice(0, 90).replace(/\n/g, " "));
await pg.keyboard.press("Escape");
await pg.evaluate(() => document.querySelector('#lista-fichas .chip[data-nombre="Tritón de las Mareas"][data-pj="Viejo"]')?.click());
await pg.waitForTimeout(400);
const pop2 = await pg.evaluate(() => (document.querySelector(".ayuda-pop:not([hidden])") || { innerText: "" }).innerText);
t(/Tritón de las Mareas/.test(pop2) && !/Tu subespecie/.test(pop2), "la ayuda del Tritón antiguo no cambia", pop2.slice(0, 60).replace(/\n/g, " "));
await pg.keyboard.press("Escape");
t(await sinDesborde(), "390 px: sin desbordes con las fichas");
await pg.evaluate(() => document.querySelector("#lista-fichas .ficha")?.scrollIntoView());
await pg.screenshot({ path: salida("subespecie-ficha-390.png") });
console.log("captura:", salida("subespecie-ficha-390.png"));
console.log("errores de página:", errs.length, errs.slice(0, 2));
console.log(fallos ? `FALLAN ${fallos}` : "todo bien");
await b.close();
process.exit(fallos ? 1 : 0);
