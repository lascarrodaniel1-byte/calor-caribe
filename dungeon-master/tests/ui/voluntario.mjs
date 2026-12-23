// «Narrar con mis usos»: apagado por defecto; solo cada cual se ofrece; con un voluntario conectado los demás no gastan (su acción la narra él),
// se ve claro quién paga, y si se va, se le acaban los usos o no responde, todo vuelve a como era.
import { lanzar, fixture, MOCK, paginaDe } from "./_comun.mjs";
import { readFileSync } from "node:fs";
const S = await paginaDe();
const partida = JSON.parse(readFileSync(fixture("partida-mesa.json"), "utf8"));
const b = await lanzar();
let fallos = 0, erroresPagina = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };
const pg = await b.newPage({ viewport: { width: 1280, height: 860 } });
pg.on("pageerror", (e) => { erroresPagina++; console.log("  error de página:", e.message.slice(0, 200)); });
await pg.addInitScript({ path: MOCK });
await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);
await pg.evaluate(async ([p, t0]) => { await window.__db.doc("mesa/orden").set({ modo: "libre" }); await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: t0 }); }, [partida, Date.now()]);
await pg.waitForTimeout(1000);
const estado = () => pg.evaluate(() => ({ yo: window.__store.get("jugadores/u1"), barra: document.getElementById("barra-voluntario"), texto: document.getElementById("barra-voluntario").textContent, oculta: document.getElementById("barra-voluntario").hidden, casilla: document.getElementById("voluntario").checked, llamadas: window.__llamadas.length, cola: [...window.__store.keys()].filter((k) => k.startsWith("acciones/")).length }));
const beto = (extra) => pg.evaluate(async (extra) => { await window.__db.doc("jugadores/u2").set({ nombre: "Beto", entrada: Date.now(), visto: Date.now(), ...extra }); }, extra);
const enviar = async (texto) => { await pg.fill("#accion", texto); await pg.keyboard.press("Enter"); };

let e = await estado();
t(!e.casilla && e.oculta && !("voluntario" in e.yo), "apagado por defecto: sin casilla marcada, sin aviso y sin marca en mi ficha de mesa");

// Me ofrezco yo
await pg.click("#menu-barra"); await pg.click("#voluntario"); await pg.waitForTimeout(400);
e = await estado();
t(e.yo.voluntario > 0 && !e.oculta && /tus usos de Claude pagan los turnos de toda la mesa/.test(e.texto), "al ofrecerme: queda en mi ficha y se ve que pago yo", e.texto);
await pg.click("#voluntario"); await pg.waitForTimeout(400);
e = await estado();
t(!("voluntario" in e.yo) && e.oculta, "y puedo dejarlo");
await pg.keyboard.press("Escape");

// Beto es el voluntario: mi acción no gasta mis usos
await beto({ voluntario: 5 }); await pg.waitForTimeout(500);
e = await estado();
t(!e.oculta && /Narra Beto para toda la mesa/.test(e.texto), "todos ven quién narra y quién paga", e.texto);
const antes = e.llamadas;
await enviar("Miro por la ventana"); await pg.waitForTimeout(2500);
e = await estado();
t(e.llamadas === antes && e.cola === 1, "con voluntario conectado, mi acción queda en cola sin gastar mis usos", `llamadas ${e.llamadas - antes}, cola ${e.cola}`);
// Beto se va: vuelve lo de siempre
await beto({ visto: 0 }); await pg.waitForTimeout(3000);
e = await estado();
t(e.llamadas > antes && e.cola === 0 && e.oculta, "si el voluntario se desconecta, la narro yo", `llamadas ${e.llamadas - antes}, cola ${e.cola}`);

// Sin usos: tampoco cuenta como voluntario
await beto({ voluntario: 5, sinUsos: 1 }); await pg.waitForTimeout(500);
let n = (await estado()).llamadas;
await enviar("Bebo agua"); await pg.waitForTimeout(2500);
e = await estado();
t(e.llamadas > n && e.cola === 0, "un voluntario sin usos no retiene nada", `cola ${e.cola}`);

// Conectado pero no responde: pasada la espera, narro yo
await beto({ voluntario: 5 }); await pg.waitForTimeout(500);
n = (await estado()).llamadas;
await enviar("Espero junto al fuego"); await pg.waitForTimeout(1500);
const enEspera = await estado();
t(enEspera.llamadas === n && enEspera.cola === 1, "espero al voluntario", `cola ${enEspera.cola}`);
await pg.evaluate(() => { const real = Date.now; Date.now = () => real() + 41000; });
await pg.waitForTimeout(7000);
e = await estado();
t(e.llamadas > n && e.cola === 0, "si no responde en la espera, se vuelve a como era", `cola ${e.cola}`);

// Pedirlo a mano es decisión propia
await pg.close();
const pg2 = await b.newPage({ viewport: { width: 1280, height: 860 } });
pg2.on("pageerror", (x) => { erroresPagina++; console.log("  error de página:", x.message.slice(0, 200)); });
await pg2.addInitScript({ path: MOCK });
await pg2.goto("file://" + S + "/mesa-de-velmora.html"); await pg2.waitForTimeout(800);
await pg2.click("#form-tutorial button[type=submit]").catch(() => {}); await pg2.fill("#nombre", "Ana"); await pg2.click("#form-nombre button"); await pg2.waitForTimeout(500);
await pg2.evaluate(async ([p, t0]) => { await window.__db.doc("mesa/orden").set({ modo: "libre" }); await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: t0 }); }, [partida, Date.now()]);
await pg2.waitForTimeout(800);
// Yo soy el voluntario y llega la acción de otro: la narro yo sin tocar nada
await pg2.click("#menu-barra"); await pg2.click("#voluntario"); await pg2.keyboard.press("Escape"); await pg2.waitForTimeout(400);
n = await pg2.evaluate(() => window.__llamadas.length);
await pg2.evaluate(async () => { await window.__db.doc("jugadores/u2").set({ nombre: "Beto", entrada: Date.now(), visto: Date.now() }); await window.__db.collection("acciones").add({ nombre: "Beto", uid: "u2", jid: "u2", texto: "Abro la puerta", ts: Date.now() }); });
await pg2.waitForTimeout(3000);
const r = await pg2.evaluate(() => ({ llamadas: window.__llamadas.length, cola: [...window.__store.keys()].filter((k) => k.startsWith("acciones/")).length }));
t(r.llamadas > n && r.cola === 0, "como voluntario, narro la acción de otro jugador", JSON.stringify(r));
// Y por turnos (el modo de fábrica): le toca a Beto y lo narro yo
await pg2.evaluate(async () => { await window.__db.doc("mesa/orden").set({ modo: "turnos", turno: "u2", ronda: 1 }); });
await pg2.waitForTimeout(500);
n = await pg2.evaluate(() => window.__llamadas.length);
await pg2.evaluate(async () => { await window.__db.collection("acciones").add({ nombre: "Beto", uid: "u2", jid: "u2", texto: "Cierro la puerta", ts: Date.now() }); });
await pg2.waitForTimeout(3000);
const r2 = await pg2.evaluate(() => ({ llamadas: window.__llamadas.length, cola: [...window.__store.keys()].filter((k) => k.startsWith("acciones/")).length }));
t(r2.llamadas > n && r2.cola === 0, "por turnos, igual", JSON.stringify(r2));
await b.close();
console.log("errores de página:", erroresPagina);
process.exit(fallos || erroresPagina ? 1 : 0);
