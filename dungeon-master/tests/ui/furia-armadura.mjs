// Armadura en el formulario de personaje. PARTIDA NUEVA (reforma de armaduras, README 130): la armadura que su clase no puede llevar avisa «no te dará CA ni protección» (Berserker con coraza o cota, Mercenario con placas,
// Degollador con cota), el Caballero con placas no avisa, el Degollador con una media sigue avisando del furtivo, el equipo inicial nuevo (Pieles de ceniza, escamas) no avisa y la ayuda de la clase enseña la regla nueva.
// PARTIDA ANTIGUA (se simula quitando el interruptor): las reglas de siempre, Furia y armadura (README 114) y furtivo y armadura (README 119). El aviso no impide enviar la ficha; 390 px sin desbordes y con captura.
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

const rellenar = async (clase, nombre, trasfondo) => {
  await pg.click("#crear-personaje"); await pg.waitForTimeout(500);
  await pg.fill("#pj-nombre", nombre); await pg.selectOption("#pj-genero", "Masculino");
  await pg.selectOption("#pj-raza", "Enano de Karak-Dûm"); await pg.selectOption("#pj-clase", clase);
  await pg.selectOption("#pj-vet", "curtido"); await pg.selectOption("#pj-per1", { index: 1 });
  for (const [i, a] of ["fue", "des", "con", "int", "sab", "car"].entries()) await pg.selectOption("#pj-a-" + a, String([15, 14, 13, 12, 10, 8][i])).catch(() => {});
  await pg.fill("#pj-trasfondo", trasfondo); await pg.fill("#pj-extra", ""); await pg.waitForTimeout(200);
};
const enviarFicha = async () => { await pg.evaluate(() => { const f = document.getElementById("form-personaje"); f.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })); }); await pg.waitForTimeout(300); return pg.evaluate(() => document.getElementById("registro")?.innerText || ""); };
const ayuda = () => pg.evaluate(() => document.getElementById("pj-clase-ayuda")?.innerText || "");
const extra = async (x) => { await pg.fill("#pj-extra", x); await pg.waitForTimeout(150); return aviso(); };

// ---- PARTIDA NUEVA
await rellenar("Berserker de Ceniza", "Brun", "Hijo del hielo de Skandia: dejó las islas del norte tras el rito y busca a su clan.");
let ay = await ayuda();
t(/Pieles de ceniza/.test(ay) && /media y la pesada no cuentan/.test(ay) && !/Hacha a dos manos, 2 hachas de mano, pieles,/.test(ay), "Berserker (nueva): la ayuda enseña las Pieles de ceniza y la regla", ay.slice(0, 200));
t((await aviso()) === "", "Berserker con el equipo inicial por defecto: sin aviso");
t((await extra("Escudo, Armadura de cuero")) === "", "Berserker con escudo y cuero: sin aviso (los lleva)");
const m1 = await extra("Coraza, escudo");
t(/coraza/.test(m1) && /pieles y cuero/.test(m1) && /no te dará CA/.test(m1) && m1.length < 220, "Berserker con coraza: avisa que no cuenta (la media no la lleva)", m1);
const m2 = await extra("Cota de mallas");
t(/cota de malla/.test(m2) && /Caballero/.test(m2) && !/furia/.test(m2) && m2.length < 220, "Berserker con cota: avisa que no cuenta, sin hablar de la furia (ya no la pierde)", m2);
t(/placas/.test(await extra("Armadura de placas")), "Armadura de placas: avisa");
t(await sinDesborde(), "390 px: sin desbordes con el aviso");
await pg.locator("#pj-aviso-furia").scrollIntoViewIfNeeded();
await pg.screenshot({ path: salida("furia-armadura-formulario-390.png") });
console.log("captura:", salida("furia-armadura-formulario-390.png"));
await pg.selectOption("#pj-clase", "Mercenario del Cuervo"); await pg.waitForTimeout(150);
t(/placas/.test(await aviso()) && /Caballero/.test(await aviso()), "Mercenario con placas: no cuentan, avisa");
t(/Armadura de escamas/.test(await ayuda()), "Mercenario (nueva): la ayuda enseña el equipo inicial con escamas");
await pg.selectOption("#pj-clase", "Caballero Juramentado"); await pg.waitForTimeout(150);
t((await aviso()) === "", "Caballero con placas: es el único que las lleva, sin aviso");
await pg.selectOption("#pj-clase", "Flagelante"); await pg.waitForTimeout(150);
t(/placas/.test(await aviso()), "Flagelante con placas: avisa");
t((await extra("Escudo")) !== "" && /escudo/.test(await aviso()), "Flagelante con escudo: avisa");
t((await extra("")) === "" && /Hábito de penitente/.test(await ayuda()), "Flagelante con su equipo inicial: sin aviso, y la ayuda enseña el Hábito de penitente");
await pg.selectOption("#pj-clase", "Berserker de Ceniza"); await pg.waitForTimeout(150); await pg.fill("#pj-extra", "Armadura de placas"); await pg.waitForTimeout(150);
const reg = await enviarFicha();
t(/no te dará CA/.test(reg) && /Pieles de ceniza/.test(reg), "el aviso no impide enviar la ficha, y el DM recibe el equipo nuevo y el aviso", (/⚠[^\n]*/.exec(reg) || [""])[0].slice(0, 90));
// Degollador (nueva): sigue sin furtivo con media; la pesada no cuenta.
await rellenar("Degollador", "Sil", "Asesina a sueldo de Aldenmar que cobra por adelantado y no deja testigos.");
t((await aviso()) === "" && /solo hace ataque furtivo con armadura ligera/.test(await ayuda()), "Degollador (nueva): sin aviso con el equipo inicial; la ayuda enseña la restricción");
t((await extra("Cuero tachonado, escudo")) === "", "Degollador con cuero tachonado y escudo: sin aviso");
const d1 = await extra("Cota de mallas"); t(/cota de malla/.test(d1) && /no te dará CA/.test(d1), "Degollador con cota: no cuenta (aviso corto)", d1);
t(/Coraza \(CA 14\)/.test(await extra("Coraza")) && /ataque furtivo/.test(await aviso()), "Degollador con coraza (media, sí cuenta): aviso del furtivo");
t(await sinDesborde(), "390 px: sin desbordes con el aviso del Degollador");
await pg.locator("#pj-aviso-furia").scrollIntoViewIfNeeded();
await pg.screenshot({ path: salida("furtivo-armadura-formulario-390.png") });
const reg2 = await enviarFicha();
t(/le quitaría el ataque furtivo/.test(reg2), "el aviso del furtivo no impide enviar la ficha, y el DM lo recibe");

// ---- PARTIDA ANTIGUA (sin el interruptor): lo de siempre
await pg.evaluate(async () => { const e = window.__store.get("mesa/estado"); const p = JSON.parse(JSON.stringify(e.partida)); delete p.reglas_armadura; await window.__db.doc("mesa/estado").set({ ...e, partida: p }); }); await pg.waitForTimeout(500);
await rellenar("Berserker de Ceniza", "Brun", "Hijo del hielo de Skandia: dejó las islas del norte tras el rito y busca a su clan.");
ay = await ayuda();
t(/Equipo inicial: Hacha a dos manos, 2 hachas de mano, pieles,/.test(ay) && /no puede entrar en furia/.test(ay), "ANTIGUA Berserker: la ayuda enseña el equipo y la regla de siempre", ay.slice(0, 200));
t((await aviso()) === "", "ANTIGUA: Berserker con el equipo inicial por defecto: sin aviso de furia");
t((await extra("Coraza, escudo")) === "", "ANTIGUA: coraza y escudo (CA 14 o menos): sin aviso");
const a1 = await extra("Cota de mallas");
t(/Cota de mallas \(CA 16\)/.test(a1) && /entrar en furia/.test(a1) && /CA 14 o menos/.test(a1) && a1.length < 220, "ANTIGUA: cota de mallas en el equipo extra: aviso corto de la furia", a1);
t(/Armadura de placas \(CA 18\)/.test(await extra("Armadura de placas")), "ANTIGUA: Armadura de placas: aviso con CA 18");
await pg.selectOption("#pj-clase", "Mercenario del Cuervo"); await pg.waitForTimeout(150);
t((await aviso()) === "" && /Cota de mallas/.test(await ayuda()), "ANTIGUA: otra clase con placas: sin aviso, y el Mercenario sigue con su cota");
await pg.selectOption("#pj-clase", "Berserker de Ceniza"); await pg.waitForTimeout(150);
t(/placas/.test(await aviso()), "ANTIGUA: vuelve el aviso al volver a Berserker");
const regA = await enviarFicha();
t(/le impediría entrar en furia/.test(regA), "ANTIGUA: el aviso no impide enviar la ficha, y el DM lo recibe", (/⚠[^\n]*/.exec(regA) || [""])[0].slice(0, 90));
await rellenar("Degollador", "Sil", "Asesina a sueldo de Aldenmar que cobra por adelantado y no deja testigos.");
ay = await ayuda();
t(/Armadura de cuero/.test(ay) && /solo hace ataque furtivo con armadura ligera/.test(ay), "ANTIGUA Degollador: la ayuda enseña el equipo ligero y la restricción", ay.slice(0, 160));
const a2 = await extra("Cota de mallas");
t(/Cota de mallas \(CA 16\)/.test(a2) && /ataque furtivo/.test(a2) && /ligera/.test(a2) && a2.length < 220, "ANTIGUA: Degollador con cota de mallas: aviso corto del furtivo", a2);
t(/Coraza \(CA 14\)/.test(await extra("Coraza")), "ANTIGUA: Degollador con coraza (media): aviso");
t(/le quitaría el ataque furtivo/.test(await enviarFicha()), "ANTIGUA: el aviso del furtivo llega al DM");
console.log("errores de página:", errs.length, errs.slice(0, 2));
console.log(fallos ? `FALLAN ${fallos}` : "todo bien");
await b.close();
process.exit(fallos || errs.length ? 1 : 0);
