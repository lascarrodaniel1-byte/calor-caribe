// Cantor de Pira en el formulario de personaje (docs/BARDO.md): al elegir la clase salen el instrumento (obligatorio, 6 a elegir) y las dos pericias
// (por defecto Persuasión y Engaño); la ayuda de la clase dice «+1 CAR de clase»; el atributo CAR final suma 1 más que con otra clase; sin instrumento o con
// pericias repetidas no se envía; el Draconiano de Hollín no puede serlo (aviso, mensaje claro y el formulario no se envía); la ficha enviada al DM lleva
// instrumento, pericias y el +1 CAR; otras clases no ven esos campos; 390 px sin desbordes y con captura.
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
const visible = (id) => pg.evaluate((i) => { const e = document.getElementById(i); return !!e && !e.closest("[hidden]") && e.offsetParent !== null; }, id);
const fin = async (a) => (await pg.textContent("#pj-f-" + a)) || "";
const error = async () => ((await pg.locator("#error-personaje").isHidden()) ? "" : (await pg.textContent("#error-personaje")) || "");

await pg.click("#crear-personaje"); await pg.waitForTimeout(500);
await pg.fill("#pj-nombre", "Lira"); await pg.selectOption("#pj-genero", "Femenino");
await pg.selectOption("#pj-raza", "Elfo Marchito"); await pg.selectOption("#pj-clase", "Mercenario del Cuervo");
await pg.selectOption("#pj-vet", "curtido"); await pg.selectOption("#pj-per1", { index: 1 });
for (const [i, a] of ["fue", "des", "con", "int", "sab", "car"].entries()) await pg.selectOption("#pj-a-" + a, String([8, 14, 13, 10, 12, 15][i])).catch(() => {});
await pg.fill("#pj-trasfondo", "Cantaba junto a las piras de la Marca Hueca para que los muertos no se alzaran y busca a su maestra.");
await pg.waitForTimeout(200);
const carOtra = await fin("car");
t(!(await visible("pj-instrumento")) && !(await visible("pj-pericia1")), "con otra clase (Mercenario) no salen el instrumento ni las pericias");

// 1. Elegir Cantor de Pira
await pg.selectOption("#pj-clase", "Cantor de Pira"); await pg.waitForTimeout(200);
t(await visible("pj-instrumento") && await visible("pj-pericia1") && await visible("pj-pericia2"), "con Cantor de Pira salen el instrumento y las dos pericias");
const inst = await pg.locator("#pj-instrumento option").allTextContents();
t(inst.length === 7 && ["Flauta de hueso", "Zanfona", "Arpa de tripa", "Tambor de pellejo", "Cuerno de latón", "Laúd de oficio"].every((n) => inst.includes(n)), "ofrece los 6 instrumentos (más «Elige…»)", inst.join(" | "));
t(await pg.inputValue("#pj-pericia1") === "persuasion" && await pg.inputValue("#pj-pericia2") === "engano", "las pericias vienen por defecto en Persuasión y Engaño");
const per = await pg.locator("#pj-pericia1 option").allTextContents();
t(per.length === 7 && ["Persuasión", "Engaño", "Interpretación", "Percepción", "Sigilo", "Perspicacia", "Historia"].every((n) => per.includes(n)), "las pericias a elegir son las 7 de oficio", per.join(" | "));
const ayuda = await pg.textContent("#pj-clase-ayuda");
t(/atributo principal CAR y DES/.test(ayuda) && /\+1 CAR de clase/.test(ayuda) && /CAR hasta 22/.test(ayuda) && /instrumento/.test(ayuda) && /Draconiano/.test(ayuda) && /actitud de la gente/.test(ayuda) && /Secretos mágicos/.test(ayuda), "la ayuda de la clase dice +1 CAR, tope 22, instrumento, la voz que mueve la actitud, los Secretos mágicos y la restricción del Draconiano", ayuda.slice(0, 120));
t(/Narrativo/.test(await pg.textContent("#pj-instrumento-ayuda")) && /Doble competencia/.test(await pg.textContent("#pj-pericia1-ayuda")), "los campos nuevos explican qué hacen");
const carCantor = await fin("car");
const num = (s) => Number((/= (\d+)/.exec(s) || [])[1]);
t(num(carCantor) === num(carOtra) + 1 && /\+ \d/.test(carCantor), "el CAR final del Cantor suma 1 más que con otra clase (+1 CAR de clase)", `${carOtra} → ${carCantor}`);

// 2. Validación
await enviarForm();
let e = await error();
t(/instrumento/i.test(e) && await pg.evaluate(() => !document.getElementById("velo-personaje").hidden), "sin instrumento no se envía y lo dice", e.slice(0, 100));
await pg.selectOption("#pj-instrumento", "Zanfona"); await pg.selectOption("#pj-pericia2", "persuasion");
await enviarForm(); e = await error();
t(/dos habilidades distintas/i.test(e), "con la misma pericia dos veces no se envía", e.slice(0, 100));
t(await sinDesborde(), "390 px: sin desbordes con los campos del Cantor");
await pg.locator("#pj-instrumento").scrollIntoViewIfNeeded();
await pg.screenshot({ path: salida("cantor-formulario-390.png") });
console.log("captura:", salida("cantor-formulario-390.png"));

// 3. Draconiano: no puede ser Cantor
await pg.selectOption("#pj-raza", "Draconiano de Hollín"); await pg.selectOption("#pj-pericia2", "engano"); await pg.waitForTimeout(200);
const av = await pg.evaluate(() => { const x = document.getElementById("pj-aviso-draco"); return x && !x.hidden ? x.innerText : ""; });
t(/Cantor de Pira está cerrado para él/.test(av) && /no aprende magia arcana/.test(av) && /Debilidad a la magia/.test(av), "con Draconiano + Cantor el aviso dice que la clase está cerrada", av.slice(-110));
await enviarForm(); e = await error();
t(/no puede ser Cantor de Pira/.test(e) && /magia arcana/.test(e) && /Elige otra clase/.test(e) && await pg.evaluate(() => !document.getElementById("velo-personaje").hidden), "el formulario rechaza Draconiano + Cantor con mensaje claro", e.slice(0, 120));

// 4. Envío válido: ficha al DM con instrumento, pericias y el +1 CAR
await pg.selectOption("#pj-raza", "Elfo Marchito"); await pg.selectOption("#pj-instrumento", "Tambor de pellejo"); await pg.selectOption("#pj-pericia1", "percepcion"); await pg.selectOption("#pj-pericia2", "sigilo");
await pg.waitForTimeout(200);
await enviarForm(); e = await error();
t(e === "", "una ficha de Cantor válida se envía sin errores", e.slice(0, 100));
const reg = await pg.evaluate(() => document.getElementById("registro")?.innerText || "");
t(/Clase: Cantor de Pira \(d8\)/.test(reg) && /Instrumento: Tambor de pellejo/.test(reg) && /Pericias: Percepción y Sigilo/.test(reg) && /pericias: \[«percepcion», «sigilo»\]/.test(reg), "la ficha enviada al DM lleva clase, instrumento y pericias", (/Instrumento:[^\n]*/.exec(reg) || [""])[0].slice(0, 120));
t(/\+1 CAR del Cantor/.test(reg) && new RegExp(`CAR ${num(carCantor)} `).test(reg), "y el CAR final con el +1 de clase ya sumado", (/Atributos[^\n]*/.exec(reg) || [""])[0].slice(0, 140));

console.log("errores de página:", errs.length, errs.slice(0, 2));
console.log(fallos ? `FALLAN ${fallos}` : "todo bien");
await b.close();
process.exit(fallos ? 1 : 0);
