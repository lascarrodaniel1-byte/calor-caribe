// Línea de la historia (opcional): el dueño la escribe en el menú ☰ antes de que empiece la historia y se guarda en mesa/config.linea sin tocar el nivel;
// quien no puede editar no la ve; el DM la recibe en «Fase de la mesa» solo hasta abrir el primer arco; Reiniciar la vacía; sin ella todo es como siempre; 390 px sin desbordes.
import { lanzar, MOCK, salida, paginaDe } from "./_comun.mjs";
const S = await paginaDe();
const b = await lanzar();
const errs = [];
let fallos = 0;
const t = (c, m) => { console.log(c ? "ok  " : "FALLA", m); if (!c) fallos++; };

async function montar({ editor = true, ancho = 1280, alto = 860 } = {}) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, hasTouch: ancho < 600 });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errs.push(e.message));
  await pg.addInitScript({ path: MOCK });
  await pg.addInitScript((editor) => {
    if (!editor) { const usar = window.claude.use; window.claude.use = async (n) => (n === "user" ? { id: async () => "u2", isOwner: async () => false, canEdit: async () => false, can: async () => true } : usar(n)); }
  }, editor);
  await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
  await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(700);
  return pg;
}
const nTurnos = (pg) => pg.evaluate(() => [...window.__store.keys()].filter((k) => k.startsWith("turnos/")).length);
async function narrar(pg, txt) {
  const n = await nTurnos(pg);
  await pg.fill("#accion", txt); await pg.keyboard.press("Enter");
  await pg.waitForFunction((n) => [...window.__store.keys()].filter((k) => k.startsWith("turnos/")).length > n, n, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(400);
}
const menu = async (pg) => { if (await pg.evaluate(() => document.getElementById("menu-panel").hidden)) await pg.click("#menu-barra"); };
const cfg = (pg) => pg.evaluate(() => window.__store.get("mesa/config") ?? null);
const ultimaEntrada = (pg) => pg.evaluate(() => (window.__entradas || []).slice(-1)[0] || "");
const caja = (pg) => pg.evaluate(() => { const c = document.getElementById("linea-mesa"), x = document.getElementById("linea-txt"); return { visible: !c.hidden && c.offsetParent !== null, v: x.value, ro: x.readOnly, cuenta: document.getElementById("linea-cuenta").textContent, guardar: !document.getElementById("linea-guardar").hidden, nota: document.getElementById("linea-nota").textContent }; });
const TXT = "Un regreso a casa que descubre que su familia es investigada por la Llama Gris";

// 1. Sin línea: la caja es opcional y todo es como hoy (el DM no recibe nada)
{
  const pg = await montar();
  await menu(pg);
  let c = await caja(pg);
  t(c.visible && c.v === "" && c.guardar, "el dueño ve la caja vacía y editable en el menú");
  t(await pg.evaluate(() => document.getElementById("linea-txt").placeholder.startsWith("p. ej.: un regreso a casa")), "placeholder con el ejemplo");
  t((await cfg(pg)) === null, "sin tocar nada no se escribe mesa/config");
  await narrar(pg, "Miro la sala");
  const e = await ultimaEntrada(pg);
  t(e.length > 0 && !e.includes("SUGERENCIA DEL DUEÑO"), "sin línea, el DM no recibe sugerencia");
  await pg.context().close();
}

// 2. El dueño la guarda (con el nivel ya fijado), el contador cuenta y el nivel no se toca
{
  const pg = await montar();
  await menu(pg);
  await pg.selectOption("#nivel", "default"); await pg.waitForTimeout(300);
  await pg.fill("#linea-txt", TXT);
  t((await caja(pg)).cuenta === TXT.length + " / 500", "el contador de caracteres cuenta");
  await pg.click("#linea-guardar"); await pg.waitForTimeout(400);
  let c = await cfg(pg);
  t(c?.linea?.texto === TXT && c.linea.por === "Ana" && c.linea.ts > 0, "guarda mesa/config.linea {texto, por, ts}");
  t(c?.nivel === "default" && c.por === "Ana", "el nivel y lo demás de mesa/config siguen igual");
  // cambiar el nivel después no borra la línea
  await pg.selectOption("#nivel", "complex"); await pg.waitForTimeout(400);
  c = await cfg(pg);
  t(c?.nivel === "complex" && c.linea?.texto === TXT, "cambiar el nivel conserva la línea");
  // texto largo con saltos: se sanea y se topa
  await pg.evaluate(() => { const x = document.getElementById("linea-txt"); x.removeAttribute("maxlength"); x.value = "  Hola\n\n   mundo " + "x".repeat(700); x.dispatchEvent(new Event("input")); });
  await pg.click("#linea-guardar"); await pg.waitForTimeout(400);
  c = await cfg(pg);
  t(c.linea.texto.length === 500 && c.linea.texto.startsWith("Hola mundo x") && !/[\n]/.test(c.linea.texto), "se sanea (un párrafo) y se topa a 500");
  // el DM la recibe en la entrada, dentro de «Fase de la mesa»
  await pg.fill("#linea-txt", TXT); await pg.click("#linea-guardar"); await pg.waitForTimeout(300);
  await narrar(pg, "Miro la sala");
  let e = await ultimaEntrada(pg);
  const i = e.indexOf("## FASE DE LA MESA"), j = e.indexOf("SUGERENCIA DEL DUEÑO PARA LA HISTORIA");
  t(i >= 0 && j > i && e.includes(TXT) && /no la cites literalmente/.test(e), "antes del primer arco, el DM la recibe dentro de «Fase de la mesa»");
  // el DM abre el primer arco: la línea queda de solo lectura y deja de enviarse
  await pg.evaluate(() => { window.__accionesDM = [{ accion: "trama", datos: { amenaza: "Orlo quiere el astillero y ya compra las deudas del puerto", abrir_arco: "La llama gris", premisa: "Una familia investigada por la Inquisición", quien: "El prestamista Orlo", quiere: "quedarse con el astillero", porque: "venganza: lo arruinaron", si_nadie_lo_frena: "40 familias pierden el trabajo", situacion: "Orlo compra las deudas del puerto; el grupo sabe de los pagarés y sospecha del escribano" } }]; });
  await narrar(pg, "Sigo adelante");
  await pg.evaluate(() => { window.__accionesDM = null; });
  const arcos = await pg.evaluate(() => (window.__store.get("mesa/estado")?.partida?.trama?.arcos || []).length);
  t(arcos === 1, "el DM abrió el primer arco");
  // Los datos de la trama con finalidad son notas del DM: ni la barra de objetivo ni la página ni los avisos los muestran.
  const vis = await pg.evaluate(() => { const e = document.getElementById("objetivo-barra"); return { barra: e.textContent, pagina: document.body.innerText }; });
  const INTERNO = /Qué está pasando|Mueve:|Orlo|venganza|40 familias|escribano|pagarés|Costó/;
  t(!INTERNO.test(vis.barra) && !INTERNO.test(vis.pagina), "la página y la barra de objetivo NO muestran situación, quién/quiere/porqué ni la amenaza (notas internas del DM)");
  await narrar(pg, "Hablo con el posadero");
  e = await ultimaEntrada(pg);
  t(!e.includes("SUGERENCIA DEL DUEÑO"), "tras abrir el primer arco, el DM ya no la recibe");
  t(/Qué está pasando: Orlo compra/.test(e) && /Mueve: El prestamista Orlo/.test(e), "el DM sí recibe la situación y el «Mueve:» en su estado (notas internas)");
  c = await caja(pg);
  t(c.visible && c.ro && !c.guardar && c.v === TXT && /Ya empez/.test(c.nota), "el dueño la ve de solo lectura (sin botones) con su nota");
  t((await cfg(pg)).linea?.texto === TXT, "el texto sigue guardado (historial)");
  await pg.context().close();
}

// 3. Quien no puede editar no la ve (ni editable ni pendiente ni abierta)
{
  const pg = await montar({ editor: false });
  await pg.evaluate(() => window.__db.doc("mesa/config").set({ nivel: "default", por: "Fabián", ts: Date.now(), linea: { texto: "Secreto del dueño", por: "Fabián", ts: Date.now() } }));
  await pg.waitForTimeout(400);
  await menu(pg);
  const c = await caja(pg);
  t(!c.visible, "el que no puede editar no ve la caja mientras la línea está pendiente");
  t(!(await pg.evaluate(() => document.body.innerText.includes("Secreto del dueño"))), "ni su texto aparece en la página");
  await narrar(pg, "Miro la sala");
  t((await ultimaEntrada(pg)).includes("Secreto del dueño"), "pero el DM sí la recibe cuando narra otro jugador");
  await pg.context().close();
}

// 4. Reiniciar la vacía y conserva el nivel
{
  const pg = await montar();
  await menu(pg);
  await pg.selectOption("#nivel", "default"); await pg.waitForTimeout(300);
  await pg.fill("#linea-txt", TXT); await pg.click("#linea-guardar"); await pg.waitForTimeout(300);
  await pg.click("#reiniciar"); await pg.waitForTimeout(200);
  await pg.click("#confirmar-reinicio"); await pg.waitForTimeout(1200);
  const c = await cfg(pg);
  t(c && !c.linea && c.nivel === "default", "Reiniciar vacía la línea y conserva el nivel");
  await menu(pg);
  const k = await caja(pg);
  t(k.visible && k.v === "" && k.guardar, "tras Reiniciar la caja vuelve vacía y editable");
  await pg.context().close();
}

// 4b. Importar también la vacía (como Reiniciar) y conserva el nivel
{
  const pg = await montar();
  await narrar(pg, "Miro la sala");
  const run = await pg.evaluate(() => { const e = JSON.parse(JSON.stringify(window.__store.get("mesa/estado"))); delete e.pendiente; return { formato: "velmora-partida", version: 1, exportado: new Date().toISOString(), estado: e, memoria: null, turnos: [] }; });
  await menu(pg);
  await pg.selectOption("#nivel", "default"); await pg.waitForTimeout(300);
  await pg.fill("#linea-txt", TXT); await pg.click("#linea-guardar"); await pg.waitForTimeout(300);
  t(!!(await cfg(pg))?.linea, "importar: la línea de la partida anterior está guardada antes de importar");
  await pg.setInputFiles("#archivo-importar", { name: "run.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(run)) }); await pg.waitForTimeout(500);
  await pg.click("#confirmar-importar"); await pg.waitForTimeout(1500);
  const c = await cfg(pg);
  t(c && !c.linea && c.nivel === "default", "Importar vacía la línea y conserva el nivel");
  await menu(pg);
  const k = await caja(pg);
  t(k.visible && k.v === "" && k.guardar, "tras Importar la caja vuelve vacía y editable");
  await pg.context().close();
}

// 5. Borrar
{
  const pg = await montar();
  await menu(pg);
  await pg.fill("#linea-txt", TXT); await pg.click("#linea-guardar"); await pg.waitForTimeout(300);
  await pg.click("#linea-borrar"); await pg.waitForTimeout(400);
  const c = await cfg(pg);
  t(c && !c.linea, "Borrar quita la línea");
  t((await caja(pg)).v === "", "la caja queda vacía");
  await pg.context().close();
}

// 6. Móvil a 390 px: sin desbordes, la barra no crece y el menú con la caja cabe; captura
{
  const pg = await montar({ ancho: 390, alto: 844 });
  await menu(pg);
  await pg.fill("#linea-txt", TXT); await pg.click("#linea-guardar"); await pg.waitForTimeout(300);
  await menu(pg);
  const m = await pg.evaluate(() => { const p = document.getElementById("menu-panel").getBoundingClientRect(), f = document.querySelector("footer.redaccion").getBoundingClientRect(); return { desborde: document.documentElement.scrollWidth > innerWidth + 1, dentro: p.left >= -1 && p.right <= innerWidth + 1 && p.bottom <= innerHeight + 1 && p.top >= -1, barra: Math.round(f.height), vh: innerHeight, bot: Math.round(p.bottom) }; });
  t(!m.desborde && m.dentro, `390 px: sin desbordes y el menú cabe en pantalla (abajo ${m.bot} de ${m.vh})`);
  t(m.barra <= 0.15 * m.vh, `390 px: la barra no supera el 15 % (${m.barra}px)`);
  await pg.screenshot({ path: salida("linea-historia-390.png") });
  console.log("captura:", salida("linea-historia-390.png"));
  await pg.context().close();
}

console.log("errores de página:", errs.length, errs.slice(0, 3).join(" | "));
await b.close();
process.exit(fallos || errs.length ? 1 : 0);
