// La página al empezar y al acabar una pelea, y lo que pasaba sin avisar: abre quien gana la iniciativa, el combate se cierra al caer el último rival,
// quedarse sin usos se anota y se reintenta, el reloj no avanza dos veces en el repaso y los recuerdos de otra aventura no entran en la nueva.
import { lanzar, fixture, MOCK, paginaDe } from "./_comun.mjs";
import { readFileSync } from "node:fs";
const S = await paginaDe();
const partida = JSON.parse(readFileSync(fixture("partida-mesa.json"), "utf8"));
const b = await lanzar();
let fallos = 0, erroresPagina = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };
async function montar(preparar) {
  const pg = await b.newPage({ viewport: { width: 1280, height: 860 } });
  pg.on("pageerror", (e) => { erroresPagina++; console.log("  error de página:", e.message.slice(0, 200)); });
  await pg.addInitScript({ path: MOCK });
  await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
  await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);
  const p = JSON.parse(JSON.stringify(partida)); delete p.combate; p.jefes = {};
  await pg.evaluate(async ([p, cuerpo, t]) => {
    new Function("V", "p", cuerpo)(window.Velmora, p);
    await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: t });
    await window.__db.doc("jugadores/uBeto").set({ nombre: "Beto", entrada: 2, visto: t });
    await window.__db.doc("mesa/orden").set({ modo: "turnos", turno: "u1", ronda: 1, desde: t });
  }, [p, preparar, Date.now()]);
  await pg.waitForTimeout(1300);
  return pg;
}
const enviar = async (pg, texto) => { await pg.fill("#accion", texto); await pg.keyboard.press("Enter"); };
const turnos = (pg) => pg.evaluate(() => [...window.__store.entries()].filter(([k]) => k.startsWith("turnos/")).map(([, v]) => v).sort((a, b) => a.ts - b.ts));
const jugar = async (pg, texto) => { const n = (await turnos(pg)).length; await enviar(pg, texto); for (let i = 0; i < 60 && (await turnos(pg)).length <= n; i++) await pg.waitForTimeout(250); await pg.waitForTimeout(600); return (await turnos(pg)).pop(); };
const doc = (pg, k) => pg.evaluate((k) => window.__store.get(k), k);

// 1. Quién abre: se repite hasta ver los dos resultados posibles de la iniciativa.
{
  const visto = new Set();
  for (let i = 0; i < 14 && visto.size < 2; i++) {
    const pg = await montar(`V.ejecutar("aparecer_criatura", { nombre: "Ogro", repetir: true }, p);`);
    await pg.evaluate(() => { window.__accionesDM = [{ accion: "iniciativa", datos: { participantes: ["Aldo", "Bruna", "Ogro"] } }]; window.__textoDM = "El Ogro les corta el paso."; });
    await jugar(pg, "Sigo por el camino");
    const c = (await doc(pg, "mesa/estado")).partida.combate, o = await doc(pg, "mesa/orden");
    const primero = c.orden.find((x) => ["Aldo", "Bruna"].includes(x.nombre)).nombre;
    const res = await pg.evaluate(() => window.__resultadosMotor[0][0].resultado);
    if (!visto.has(primero)) {
      t(o.turno === (primero === "Aldo" ? "u1" : "uBeto") && o.entrada === primero, `1. gana la iniciativa ${primero}: abre su jugador`, JSON.stringify(o));
      t(new RegExp(`La palabra pasa a (Ana|Beto) \\(${primero}\\)`).test(res), "1. y el DM lo sabe antes de narrar", res.slice(-120));
    }
    visto.add(primero);
    await pg.close();
  }
}
// 1b. Emboscada (partida real): quien la abre golpea, gana la iniciativa y nadie más puede actuar (el Ogro, sorprendido; Bruna, paralizada) → otro asalto, no el mismo con la acción gastada.
{
  let hecho = false;
  for (let i = 0; i < 25 && !hecho; i++) {
    const pg = await montar(`V.ejecutar("aparecer_criatura", { nombre: "Ogro", repetir: true }, p); p.personajes.Bruna.condiciones.push("paralizado");`);
    await pg.evaluate(() => { window.__accionesDM = [{ accion: "iniciativa", datos: { participantes: ["Aldo", "Bruna", "Ogro"], tactica: { bando: ["Aldo"], emboscada: true, plan: "brillante", alerta: "dormidos" } } }, { accion: "atacar", datos: { atacante: "Aldo", objetivo: "Ogro", dano: "1d4" } }]; window.__textoDM = "Aldo salta sobre el Ogro."; });
    const u = await jugar(pg, "Ataco al Ogro por sorpresa");
    const c = (await doc(pg, "mesa/estado")).partida.combate, o = await doc(pg, "mesa/orden");
    if (c && c.orden[0].nombre === "Aldo" && (u.avisos || []).filter((a) => /Ogro: .*SORPRENDIDO/.test(a.texto)).length) {
      hecho = true;
      t(!(u.avisos || []).some((a) => /Bruna: .*SORPRENDIDO/.test(a.texto)), "1b. la emboscada de Aldo no sorprende a su compañera");
      t(o.turno === "u1" && c.ronda === 2 && !c.turnos?.Aldo?.ataques, "1b. vuelve a él en el asalto 2, con la acción nueva", JSON.stringify([o, c.ronda, c.turnos?.Aldo]));
      t((u.avisos || []).some((a) => /Asalto 2/.test(a.texto)), "1b. y la mesa ve el cambio de asalto");
    }
    await pg.close();
  }
  t(hecho, "1b. se llegó a probar");
}
// 2. Cae el último rival: el combate se cierra solo y la mesa vuelve a su rueda.
{
  const pg = await montar(`V.ejecutar("aparecer_criatura", { nombre: "Ogro", repetir: true }, p); V.ejecutar("iniciativa", { participantes: ["Aldo", "Bruna", "Ogro"] }, p); p.combate.orden = ["Aldo", "Ogro", "Bruna"].map((nombre, i) => ({ nombre, total: 30 - i }));`);
  await pg.evaluate(() => { window.__accionesDM = [{ accion: "danar_criatura", datos: { nombre: "Ogro", cantidad: 5 } }]; window.__textoDM = "El Ogro aguanta."; });
  let u = await jugar(pg, "Le tiro una piedra");
  t(!!(await doc(pg, "mesa/estado")).partida.combate && !(u.avisos || []).some((a) => /Fin del combate/.test(a.texto)), "2. con el Ogro en pie el combate sigue");
  await pg.evaluate(async () => { await window.__db.doc("mesa/orden").set({ modo: "turnos", turno: "u1", ronda: 1, desde: Date.now(), entrada: "Aldo" }); window.__accionesDM = [{ accion: "danar_criatura", datos: { nombre: "Ogro", cantidad: 900 } }]; window.__textoDM = "El Ogro cae de rodillas y no vuelve a levantarse."; });
  await pg.waitForTimeout(600);
  u = await jugar(pg, "Lo remato");
  const e = (await doc(pg, "mesa/estado")).partida;
  t(!e.combate, "2. caído el último, el combate se cierra sin pedirlo");
  t((u.avisos || []).filter((a) => /Fin del combate/.test(a.texto)).length === 1 && (u.avisos || []).some((a) => /Experiencia/.test(a.texto)), "2. una sola vez y con su experiencia", JSON.stringify((u.avisos || []).map((a) => a.texto.slice(0, 80))));
  t((await doc(pg, "mesa/orden")).turno === "uBeto", "2. la palabra pasa a Beto");
  await pg.close();
}
// 3. Sin usos: queda anotado, el aviso lo explica y la acción sigue en cola.
{
  const pg = await montar("");
  await pg.evaluate(async () => { await window.__db.doc("jugadores/uBeto").delete(); window.__responder = () => { throw { code: "rate_limited", message: "limite" }; }; });
  await enviar(pg, "Miro el mar"); await pg.waitForTimeout(3500);
  const r = await pg.evaluate(() => ({ errores: [...window.__store.entries()].filter(([k]) => k.startsWith("errores/")).map(([, v]) => v), cola: [...window.__store.keys()].filter((k) => k.startsWith("acciones/")).length, texto: document.body.innerText }));
  t(r.errores.some((x) => x.codigo === "rate_limited"), "3. la causa queda en el registro de errores", JSON.stringify(r.errores.map((x) => x.mensaje)));
  t(r.cola === 1 && /sigue en cola: con la página abierta se reintenta sola/.test(r.texto), "3. la acción sigue en cola y se explica");
  await pg.evaluate(() => { window.__responder = null; const real = Date.now; Date.now = () => real() + 700000; });
  for (let i = 0; i < 80 && !(await turnos(pg)).length; i++) await pg.waitForTimeout(500);
  t((await turnos(pg)).length === 1, "3. pasada la espera, se narra sola sin pulsar nada");
  await pg.close();
}
// 4. El repaso no vuelve a mover el reloj que ya movió el DM.
{
  const pg = await montar(`p.reloj = { segundos: 9 * 3600 };`);
  await pg.evaluate(() => { window.__accionesDM = [{ accion: "tiempo", datos: { avanzar: { minutos: 20 }, motivo: "charla" } }]; window.__accionesRepaso = [{ accion: "tiempo", datos: { avanzar: { minutos: 20 }, motivo: "charla" } }]; window.__textoDM = "Berta les cobra 5 platas por la sopa."; });
  await jugar(pg, "Hablo con Berta");
  const r = await pg.evaluate(() => ({ seg: window.__store.get("mesa/estado").partida.reloj.segundos, rep: (window.__resultadosRepaso || []).flat() }));
  t(r.rep.length === 1 && /ya avanzó/.test(r.rep[0].resultado) && r.seg === 9 * 3600 + 1200, "4. veinte minutos, no cuarenta", JSON.stringify(r));
  await pg.close();
}
// 5. Partida nueva sin memoria guardada: lo que recordaba esta pestaña no pasa a ella.
{
  const pg = await montar("");
  await pg.evaluate(async () => {
    await window.__db.doc("mesa/memoria").set({ diario: "Vieja", anales: ["Capítulo viejo"], detalles: ["Zutano el Viejo: capitán de otra aventura"], compactado_hasta: 0 });
    await new Promise((r) => setTimeout(r, 400));
    window.__store.delete("mesa/memoria"); // borrada sin que esta pestaña se entere
    for (let i = 0; i < 9; i++) await window.__db.doc("turnos/v" + i).set({ ts: 1000 + i, acciones: [{ nombre: "Ana", texto: "ando" }], texto: "Turno " + i, avisos: [] });
    window.__responder = (e) => (typeof e === "string" && /cronista de una partida/.test(e) ? { text: "=== CAPÍTULO ===\nAndan.\n=== SITUACIÓN ===\nEn el puerto.\n=== DETALLES ===\n- Berta: posadera coja\n=== OBSOLETOS ===\n", truncated: false } : undefined);
  });
  await jugar(pg, "Sigo andando"); await pg.waitForTimeout(2500);
  const m = await doc(pg, "mesa/memoria");
  t(!!m && m.detalles.some((x) => /Berta/.test(x)) && !JSON.stringify(m).includes("Zutano") && !JSON.stringify(m).includes("Capítulo viejo"), "5. la memoria nueva empieza de cero", JSON.stringify(m)?.slice(0, 200));
  await pg.close();
}
// 6. Mientras el cronista funde los capítulos viejos, otro turno relee la memoria guardada: el diario nuevo no se pierde.
{
  const pg = await montar("");
  await pg.evaluate(async () => {
    const largo = (n) => `Capítulo ${n}. ` + "Pasaron muchas cosas en el camino. ".repeat(50);
    await window.__db.doc("mesa/memoria").set({ diario: "SITUACIÓN VIEJA", anales: [1, 2, 3, 4, 5].map(largo), detalles: [], compactado_hasta: 1 });
    for (let i = 0; i < 9; i++) await window.__db.doc("turnos/v" + i).set({ ts: 1000 + i, acciones: [{ nombre: "Ana", texto: "ando" }], texto: "Turno " + i, avisos: [] });
    window.__responder = async (e) => {
      if (typeof e !== "string") return undefined;
      if (/cronista de una partida/.test(e)) { window.__pedidoCronista = e; return { text: "=== CAPÍTULO ===\nAndan.\n=== SITUACIÓN ===\nSITUACIÓN NUEVA\n=== DETALLES ===\n=== OBSOLETOS ===\n", truncated: false }; }
      if (/^Funde estos capítulos/.test(e)) { window.__fundiendo = true; await new Promise((r) => setTimeout(r, 3500)); return { text: "Todo lo viejo, en breve.", truncated: false }; }
      return undefined;
    };
  });
  await jugar(pg, "Sigo andando");
  for (let i = 0; i < 40 && !(await pg.evaluate(() => window.__fundiendo)); i++) await pg.waitForTimeout(100);
  await pg.evaluate(() => window.__db.doc("mesa/orden").set({ modo: "turnos", turno: "u1", ronda: 2, desde: Date.now() })); await pg.waitForTimeout(300);
  await jugar(pg, "Miro atrás"); await pg.waitForTimeout(6000);
  const m = await doc(pg, "mesa/memoria");
  t(m.diario === "SITUACIÓN NUEVA" && m.compactado_hasta > 1 && m.anales.some((x) => /Todo lo viejo/.test(x)), "6. el diario nuevo se guarda aunque otro turno relea la memoria", JSON.stringify({ d: m.diario, c: m.compactado_hasta, n: m.anales.length }));
  t(/HECHOS COMPROBADOS/.test(await pg.evaluate(() => window.__pedidoCronista)), "6. y el cronista recibe los hechos del programa");
  await pg.close();
}
await b.close();
console.log(`errores de página: ${erroresPagina}`);
console.log(fallos ? `${fallos} fallos` : "todo bien");
process.exit(fallos || erroresPagina ? 1 : 0);
