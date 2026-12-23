// Formulario de personaje, «Proponer un origen: la Salida de Skandia»: solo con Berserker o Mercenario, rota las tres propuestas, no pisa lo escrito sin preguntar,
// al cambiar de clase se esconde y conserva el texto, actualiza el contador, viaja en la ficha, 360 px sin desbordes y 44 px de toque.
import { lanzar, MOCK, salida, paginaDe } from "./_comun.mjs";
const S = await paginaDe();
let fallos = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };
const errs = [];
const b = await lanzar();
const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true });
const pg = await ctx.newPage();
pg.on("pageerror", (e) => errs.push(e.message));
await pg.addInitScript({ path: MOCK });
await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);
await pg.click("#crear-personaje"); await pg.waitForTimeout(500);
const visible = (id) => pg.evaluate((i) => { const e = document.getElementById(i); return !!e && !e.closest("[hidden]") && e.offsetParent !== null; }, id);
const texto = () => pg.inputValue("#pj-trasfondo");
const contador = () => pg.textContent("#pj-trasfondo-ayuda");
const proponer = () => pg.click("#pj-salida-proponer");

t(!(await visible("pj-salida-proponer")), "sin clase elegida no hay botón");
const clases = await pg.$$eval("#pj-clase option", (l) => l.map((o) => o.value).filter(Boolean));
const con = [];
for (const c of clases) { await pg.selectOption("#pj-clase", c); if (await visible("pj-salida-proponer")) con.push(c); }
t(con.sort().join() === "Berserker de Ceniza,Mercenario del Cuervo", "el botón solo sale con Berserker y Mercenario", con.join(", "));

await pg.selectOption("#pj-clase", "Berserker de Ceniza");
const vistos = [];
for (let i = 0; i < 4; i++) { await proponer(); vistos.push(await texto()); }
t(new Set(vistos.slice(0, 3)).size === 3 && vistos[3] === vistos[0] && !(await visible("pj-salida-confirmar")), "rota las tres sin preguntar y vuelve a la primera");
t((await contador()) === `${vistos[3].length}/700`, "el contador se actualiza", await contador());

const mio = "Pesqué en los fiordos hasta que se fue el arenque y ahora busco a mi padre.";
await pg.fill("#pj-trasfondo", mio);
await pg.focus("#pj-salida-proponer"); await pg.keyboard.press("Enter");
t((await visible("pj-salida-confirmar")) && (await texto()) === mio, "con texto propio pregunta antes y no lo toca");
const m = await pg.evaluate(() => ({ d: document.documentElement.scrollWidth - innerWidth, f: document.getElementById("form-personaje").scrollWidth - document.getElementById("form-personaje").clientWidth,
  bajos: [...document.querySelectorAll("#pj-salida button")].map((e) => e.getBoundingClientRect().height).filter((h) => h < 43.5) }));
t(m.d <= 1 && m.f <= 1 && !m.bajos.length, "360 px: sin desbordes y con toques de 44 px", JSON.stringify(m));
t(await pg.evaluate(() => document.activeElement?.id === "pj-salida-no" && getComputedStyle(document.activeElement).outlineStyle !== "none"), "el foco queda, visible, en «Conservar»");
await pg.locator("#pj-salida").scrollIntoViewIfNeeded();
const foto = salida("origen-salida-360.png"); await pg.screenshot({ path: foto }); console.log("captura:", foto);
await pg.keyboard.press("Enter");
t((await texto()) === mio && !(await visible("pj-salida-confirmar")) && (await visible("pj-nombre")), "«Conservar» (con teclado) deja lo escrito y no envía la ficha");
await proponer(); await pg.click("#pj-salida-si");
t(vistos.includes(await texto()), "«Reemplazar» pone una propuesta");

const editado = (await texto()) + " Y no pienso volver.";
await pg.fill("#pj-trasfondo", editado); await proponer();
t((await visible("pj-salida-confirmar")) && (await texto()) === editado, "una propuesta editada también se protege");
await pg.type("#pj-trasfondo", "x");
t(!(await visible("pj-salida-confirmar")), "seguir escribiendo cierra la pregunta");
await proponer(); await pg.selectOption("#pj-clase", "Degollador");
t(!(await visible("pj-salida-proponer")) && (await texto()) === editado + "x", "al cambiar de clase se esconde y el texto se conserva");
await pg.selectOption("#pj-clase", "Mercenario del Cuervo");
t((await visible("pj-salida-proponer")) && !(await visible("pj-salida-confirmar")), "al volver sale el botón, sin la pregunta vieja");

await proponer(); await pg.click("#pj-salida-si");
const elegido = await texto();
await pg.click("#cerrar-personaje"); await pg.click("#crear-personaje"); await pg.waitForTimeout(200);
t((await texto()) === elegido, "al cerrar y reabrir el formulario el texto sigue");
await pg.fill("#pj-nombre", "Ulla"); await pg.selectOption("#pj-genero", "Femenino"); await pg.selectOption("#pj-raza", "Enano de Karak-Dûm");
await pg.selectOption("#pj-vet", "curtido"); await pg.selectOption("#pj-per1", { index: 1 });
for (const [i, a] of ["fue", "des", "con", "int", "sab", "car"].entries()) await pg.selectOption("#pj-a-" + a, String([15, 14, 13, 12, 10, 8][i]));
await pg.evaluate(() => document.getElementById("form-personaje").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }))); await pg.waitForTimeout(300);
const reg = await pg.evaluate(() => document.getElementById("registro")?.innerText || "");
t(reg.includes("Trasfondo: " + elegido), "la propuesta viaja en la ficha", (await pg.textContent("#error-personaje")) || "");
await ctx.close(); await b.close();
console.log("errores de página:", errs.length, errs.slice(0, 3));
process.exit(fallos ? 1 : 0);
