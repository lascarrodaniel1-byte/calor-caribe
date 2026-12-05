// Furia y armadura (README 114) en el formulario de personaje: un Berserker con equipo inicial por defecto no ve ningún aviso; si escribe una armadura de CA > 14 en el equipo
// extra (Cota de mallas, Armadura de placas) aparece el aviso corto «le impediría entrar en furia»; con Coraza o escudo no; otra clase con placas no avisa; el aviso no impide
// enviar la ficha; 390 px sin desbordes y con captura.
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
const aviso = () => pg.evaluate(() => { const e = document.getElementById("pj-aviso-furia"); return e && !e.hidden ? e.innerText : ""; });

await pg.click("#crear-personaje"); await pg.waitForTimeout(500);
await pg.fill("#pj-nombre", "Brun"); await pg.selectOption("#pj-genero", "Masculino");
await pg.selectOption("#pj-raza", "Enano de Karak-Dûm"); await pg.selectOption("#pj-clase", "Berserker de Ceniza");
await pg.selectOption("#pj-vet", "curtido"); await pg.selectOption("#pj-per1", { index: 1 });
for (const [i, a] of ["fue", "des", "con", "int", "sab", "car"].entries()) await pg.selectOption("#pj-a-" + a, String([15, 14, 13, 12, 10, 8][i])).catch(() => {});
await pg.fill("#pj-trasfondo", "Hijo del hielo de Skandia: dejó las islas del norte tras el rito y busca a su clan.");
await pg.waitForTimeout(200);
t((await aviso()) === "", "Berserker con el equipo inicial por defecto: sin aviso de furia");
await pg.fill("#pj-extra", "Coraza, escudo"); await pg.waitForTimeout(150);
t((await aviso()) === "", "Coraza y escudo (CA 14 o menos): sin aviso");
await pg.fill("#pj-extra", "Cota de mallas"); await pg.waitForTimeout(150);
const a1 = await aviso();
t(/Cota de mallas \(CA 16\)/.test(a1) && /entrar en furia/.test(a1) && /CA 14 o menos/.test(a1) && a1.length < 220, "Cota de mallas en el equipo extra: aviso corto", a1);
await pg.fill("#pj-extra", "Armadura de placas"); await pg.waitForTimeout(150);
t(/Armadura de placas \(CA 18\)/.test(await aviso()), "Armadura de placas: aviso con CA 18");
t(await sinDesborde(), "390 px: sin desbordes con el aviso");
await pg.locator("#pj-aviso-furia").scrollIntoViewIfNeeded();
await pg.screenshot({ path: salida("furia-armadura-formulario-390.png") });
console.log("captura:", salida("furia-armadura-formulario-390.png"));
await pg.selectOption("#pj-clase", "Mercenario del Cuervo"); await pg.waitForTimeout(150);
t((await aviso()) === "", "otra clase con placas: sin aviso");
await pg.selectOption("#pj-clase", "Berserker de Ceniza"); await pg.waitForTimeout(150);
t(/placas/.test(await aviso()), "vuelve el aviso al volver a Berserker");
await pg.evaluate(() => { const f = document.getElementById("form-personaje"); f.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })); }); await pg.waitForTimeout(300);
const reg = await pg.evaluate(() => document.getElementById("registro")?.innerText || "");
t(/le impediría entrar en furia/.test(reg), "el aviso no impide enviar la ficha, y el DM lo recibe", (/⚠[^\n]*/.exec(reg) || [""])[0].slice(0, 90));
console.log("errores de página:", errs.length, errs.slice(0, 2));
console.log(fallos ? `FALLAN ${fallos}` : "todo bien");
await b.close();
process.exit(fallos || errs.length ? 1 : 0);
