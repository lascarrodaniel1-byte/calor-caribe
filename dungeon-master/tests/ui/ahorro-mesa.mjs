// La opción «💰 Modo ahorro (en prueba)» de la mesa: apagada por defecto, la cambia quien puede fijar el nivel, se ve quién la encendió,
// cambia el turno sin perder nada, «Consumo del DM» separa los turnos con y sin ahorro, y a 360 px nada desborda.
import { lanzar, fixture, MOCK, paginaDe } from "./_comun.mjs";
import { readFileSync } from "node:fs";
const S = await paginaDe();
const partida = JSON.parse(readFileSync(fixture("partida-mesa.json"), "utf8"));
const b = await lanzar();
let fallos = 0, erroresPagina = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };

async function abrir(dueno, w = 360) {
  const pg = await b.newPage({ viewport: { width: w, height: 760 } });
  pg.on("pageerror", (e) => { erroresPagina++; console.log("  error de página:", e.message.slice(0, 200)); });
  await pg.addInitScript({ path: MOCK });
  if (!dueno) await pg.addInitScript(() => { const u = window.claude.use; window.claude.use = async (n) => { const x = await u(n); return n === "user" ? { ...x, isOwner: async () => false, canEdit: async () => false } : x; }; });
  await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
  await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);
  await pg.evaluate(async ([p, t0]) => {
    window.__sec = [];
    window.__responder = (entrada, opts) => {
      const texto = typeof entrada === "string" ? entrada : entrada.map((m) => m.content).join("\n");
      const tipo = opts.repaso ? "repaso" : opts.tools ? "herramientas" : /Cómo responder \(obligatorio\)/.test(texto) ? "decidir" : "narrar";
      window.__sec.push(tipo);
      if (tipo === "herramientas") return undefined;
      if (tipo === "decidir" && window.__rompeDecision) { window.__rompeDecision = false; throw new Error("se cayó la decisión"); }
      const r = tipo === "narrar" ? "La posada huele a cerveza y a sebo quemado." : '{"acciones":[]}';
      opts.onText?.({ text: r });
      return { text: r, truncated: false };
    };
    await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: t0 });
  }, [partida, Date.now()]);
  await pg.waitForTimeout(900);
  return pg;
}
let turnos = 0;
async function jugar(pg, texto) {
  await pg.evaluate(() => { window.__sec.length = 0; });
  await pg.fill("#accion", texto); await pg.keyboard.press("Enter");
  turnos++;
  await pg.waitForFunction((n) => [...window.__store.keys()].filter((k) => k.startsWith("consumo/")).length >= n, turnos, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(700);
  return pg.evaluate(() => window.__sec.join(","));
}
const menu = async (pg) => { await pg.click("#menu-barra"); await pg.waitForTimeout(100); };

const pg = await abrir(true);
await menu(pg);
t(await pg.locator("#control-ahorro").isVisible() && !(await pg.isChecked("#ahorro")) && (await pg.isEnabled("#ahorro")), "la opción está en el menú, apagada y la puede cambiar quien lleva la mesa");
t(/Modo ahorro \(en prueba\)/.test(await pg.locator("#control-ahorro").innerText()) && /Gasta menos usos.*en prueba.*apagar/s.test(await pg.locator("#nota-ahorro").innerText()), "con un texto corto y honesto");
const m = await pg.evaluate(() => { const p = document.getElementById("menu-panel").getBoundingClientRect(); return { ancho: document.documentElement.scrollWidth, vp: innerWidth, izq: p.left, der: p.right }; });
t(m.ancho <= m.vp && m.izq >= 0 && m.der <= m.vp, "a 360 px no desborda", JSON.stringify(m));
await menu(pg);
let s = await jugar(pg, "Miro alrededor");
t(s === "herramientas", "apagado: el turno de siempre", s);
await menu(pg); await pg.check("#ahorro"); await pg.waitForTimeout(300);
let cfg = await pg.evaluate(() => window.__store.get("mesa/config"));
t(cfg?.ahorro?.on === true && cfg.ahorro.por === "Ana" && !("nivel" in cfg), "se guarda en la mesa con quién la encendió", JSON.stringify(cfg));
t(/Encendido por Ana/.test(await pg.locator("#nota-ahorro").innerText()), "se ve quién la tiene encendida");
await menu(pg);
s = await jugar(pg, "Escucho tras la puerta");
t(s === "decidir,narrar", "encendida: decidir y narrar", s);
// Un golpe a quien no tiene ficha: la narración pide dos veces una acción; antes el turno acababa sin relato.
await pg.evaluate(() => { const antes = window.__responder; let n = 0; window.__quita = () => { window.__responder = antes; };
  window.__responder = (en, o) => { const r = antes(en, o); if (window.__sec.at(-1) !== "narrar") return r;
    const tx = en.map((m) => m.content).join("\n"); n++;
    if (n === 1) return { text: '<<motor [{"accion":"atacar","datos":{"atacante":"Nadie","objetivo":"Fulano","dano":"1d8"}}]>>' };
    window.__ya = /ESCRIBE YA EL RELATO/.test(tx) && /NO SE HIZO/.test(tx); return r; }; });
s = await jugar(pg, "Le doy un espadazo a Fulano");
t(s === "decidir,narrar,decidir,narrar" && await pg.evaluate(() => window.__ya === true), "si la narración pide algo que falla, se corrige una vez y luego está obligada a contar", s);
const cons = await pg.evaluate(() => [...window.__store.entries()].filter(([k]) => k.startsWith("consumo/")).map(([, v]) => v).sort((a, b) => a.ts - b.ts).at(-1));
t(!cons.sinNarracion && cons.llamadas === 4, "sin turno vacío", JSON.stringify({ s: cons.sinNarracion, l: cons.llamadas }));
await pg.evaluate(() => window.__quita());
await pg.evaluate(() => { window.__rompeDecision = true; });
s = await jugar(pg, "Sigo escuchando");
t(s === "decidir,herramientas", "si la decisión falla, sigue el turno de siempre", s);
await menu(pg); await pg.uncheck("#ahorro"); await pg.waitForTimeout(300);
await menu(pg);
s = await jugar(pg, "Vuelvo a mi mesa");
cfg = await pg.evaluate(() => window.__store.get("mesa/config"));
const guardados = await pg.evaluate(() => [...window.__store.keys()].filter((k) => k.startsWith("turnos/")).length);
t(s === "herramientas" && !cfg?.ahorro && guardados === 5, "apagarla a mitad de partida no pierde nada", `${s} turnos=${guardados}`);
await menu(pg); await pg.click("#ver-consumo"); await pg.waitForSelector("#consumo-cuerpo table", { timeout: 5000 }).catch(() => {});
const txt = await pg.evaluate(() => document.getElementById("consumo-cuerpo").innerText);
t(/Con y sin modo ahorro/i.test(txt) && /Con ahorro\s+3/.test(txt) && /Sin ahorro\s+2/.test(txt), "el consumo separa los turnos con y sin ahorro", txt.match(/Con ahorro[^\n]*/)?.[0]);
t(await pg.evaluate(() => { const c = document.getElementById("consumo-cuerpo"); return document.documentElement.scrollWidth <= innerWidth && c.scrollWidth <= c.clientWidth + 1; }), "el panel no desborda a 360 px");
await pg.close();

const otro = await abrir(false);
await otro.evaluate(async () => { await window.__db.doc("mesa/config").set({ ahorro: { on: true, por: "Beto", ts: 1 } }); });
await otro.waitForTimeout(400); await menu(otro);
t((await otro.isChecked("#ahorro")) && !(await otro.isEnabled("#ahorro")) && /Encendido por Beto/.test(await otro.locator("#nota-ahorro").innerText()), "quien no lleva la mesa lo ve pero no lo cambia");
t(await otro.isEnabled("#nivel"), "y su selector de nivel sigue siendo suyo");
await otro.close();

await b.close();
console.log("errores de página:", erroresPagina);
process.exit(fallos || erroresPagina ? 1 : 0);
