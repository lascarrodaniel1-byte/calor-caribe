// «Una misma acción se narró dos veces» (dos turnos con las mismas acciones y las mismas tiradas, pero narraciones distintas).
// Causa: `narrarCola` esperaba al candado de narrador ANTES de marcar `narrandoYo`; dos disparadores a la vez (botón, temporizador de reintento,
// relevo, entrega tardía) pasaban los dos, y como el candado se renueva con el mismo titular, ambos narraban las mismas acciones y ambos guardaban.
// Comprobaciones (datos sintéticos):
//  1. dos arranques simultáneos sobre las mismas acciones → UN solo turno, UNA sola llamada al DM, UN solo registro de consumo.
//  2. otra ejecución guarda un turno con esas mismas acciones mientras esta narra → este se descarta sin efectos (estado intacto, sin consumo, acciones fuera).
//  3. otra ejecución está dentro de la sección de guardado → este turno se descarta y las acciones siguen en cola.
//  4. flujo normal: un turno por acción, con id determinista (mismo id para las mismas acciones y el mismo estado).
import { lanzar, MOCK, paginaDe } from "./_comun.mjs";
const S = await paginaDe();
const b = await lanzar();
let fallos = 0, erroresPagina = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };
const pg = await b.newPage({ viewport: { width: 1280, height: 860 } });
pg.on("pageerror", (e) => { erroresPagina++; console.log("  error de página:", e.message.slice(0, 160)); });
await pg.addInitScript({ path: MOCK });
await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);
const n = (pref) => pg.evaluate((pref) => [...window.__store.keys()].filter((k) => k.startsWith(pref)).length, pref);
const AZAR = { accion: "tirar_dados", datos: { expresion: "1d1000", motivo: "Azar sintético" } };
const encolar = (textos) => pg.evaluate(async (tx) => { let ts = Date.now(); for (const x of tx) await window.__db.collection("acciones").add({ nombre: "Ana", uid: "u1", jid: "", texto: x, ts: ts++ }); }, textos);
const limpiar = () => pg.evaluate(() => { for (const k of [...window.__store.keys()]) if (/^(turnos|acciones|consumo)\//.test(k)) window.__store.delete(k); const e = window.__store.get("mesa/estado"); if (e?.pendiente) { delete e.pendiente; window.__store.set("mesa/estado", e); } window.__llamadas.length = 0; window.__accionesDM = null; window.__trasMotor = null; window.__leasesReales = false; window.__leases = {}; });
const botonDM = () => pg.getByRole("button", { name: "Que el DM responda" });
await limpiar();

// 1. dos arranques simultáneos
await pg.evaluate(() => { window.__retrasoDM = 400; window.__accionesDM = [{ accion: "tirar_dados", datos: { expresion: "1d1000", motivo: "Azar sintético" } }]; window.__textoDM = "El viento arrastra hojas secas por la plaza."; });
await encolar(["Miro alrededor de la plaza"]);
await botonDM().waitFor({ timeout: 8000 });
await pg.evaluate(() => { const bt = [...document.querySelectorAll("button")].find((x) => x.textContent === "Que el DM responda"); bt.click(); bt.click(); setTimeout(() => bt.click(), 30); });
await pg.waitForFunction(() => [...window.__store.keys()].some((k) => k.startsWith("turnos/")), null, { timeout: 15000 }).catch(() => {});
await pg.waitForTimeout(2500);
const llam = await pg.evaluate(() => window.__llamadas.filter((x) => x === "turno").length);
t((await n("turnos/")) === 1, "1. dos arranques a la vez dejan UN solo turno", String(await n("turnos/")));
t(llam === 1, "1. el DM se llama UNA vez", String(llam));
t((await n("consumo/")) <= 1, "1. un solo registro de consumo", String(await n("consumo/")));
t((await n("acciones/")) === 0, "1. la acción sale de la cola");

// 2. otra ejecución guarda el mismo trabajo mientras esta narra
await limpiar();
await pg.evaluate(() => { window.__retrasoDM = 0; window.__textoDM = "Narración de la ejecución repetida."; window.__trasMotor = async () => { const ids = [...window.__store.keys()].filter((k) => k.startsWith("acciones/")).map((k) => k.slice(9)); window.__store.set("turnos/tajeno", { ts: Date.now() + 5, ids, acciones: [{ nombre: "Ana", texto: "Subo a la torre" }], texto: "Narración de la otra ejecución.", avisos: [] }); }; });
await encolar(["Subo a la torre"]);
const estadoAntes = await pg.evaluate(() => JSON.stringify(window.__store.get("mesa/estado") || null));
const consAntes = await n("consumo/");
await (await botonDM()).click().catch(() => {});
await pg.waitForTimeout(4000);
t((await n("turnos/")) === 1 && await pg.evaluate(() => window.__store.has("turnos/tajeno")), "2. solo queda el turno de la otra ejecución", String(await n("turnos/")));
t(await pg.evaluate((a) => JSON.stringify(window.__store.get("mesa/estado") || null) === a, estadoAntes), "2. el estado de la partida no se tocó (nada se aplica dos veces)");
t((await n("consumo/")) === consAntes, "2. sin consumo duplicado");
t((await n("acciones/")) === 0, "2. las acciones ya narradas salen de la cola");

// 3. otra ejecución dentro de la sección de guardado
await limpiar();
await pg.evaluate(() => { window.__retrasoDM = 0; window.__textoDM = "Narración que no debe guardarse."; window.__leasesReales = true; window.__leases = { "mesa/guardado": { holder: "otra:tx", hasta: Date.now() + 60000 } }; });
await encolar(["Abro el cofre"]);
await (await botonDM()).click().catch(() => {});
await pg.waitForTimeout(3500);
t((await n("turnos/")) === 0, "3. con otra ejecución guardando, este turno se descarta", String(await n("turnos/")));
t((await n("acciones/")) === 1, "3. la acción sigue en cola");

// 4. flujo normal y id determinista
await limpiar();
await pg.evaluate(() => { window.__retrasoDM = 0; window.__textoDM = "El cofre cruje y se abre."; });
await encolar(["Abro el cofre otra vez"]);
await (await botonDM()).click().catch(() => {});
await pg.waitForFunction(() => [...window.__store.keys()].some((k) => k.startsWith("turnos/")), null, { timeout: 15000 }).catch(() => {});
await pg.waitForTimeout(800);
const r4 = await pg.evaluate(() => { const k = [...window.__store.keys()].filter((x) => x.startsWith("turnos/")); const e = window.__store.get("mesa/estado"); return { k, pend: e?.pendiente?.id, ids: window.__store.get(k[0])?.ids }; });
t(r4.k.length === 1 && r4.k[0] === "turnos/" + r4.pend, "4. un turno, con el id que apunta el estado", JSON.stringify(r4.k));
t(/^t[0-9a-z]+$/.test(r4.pend || ""), "4. id con forma de huella", String(r4.pend));
console.log("errores de página:", erroresPagina);
await b.close();
process.exit(fallos || erroresPagina ? 1 : 0);
