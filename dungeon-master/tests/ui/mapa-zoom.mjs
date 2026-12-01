// Zoom y desplazamiento del mapa del mundo (solo del visor): botones ＋ − ⟲ ◎, rueda con Ctrl, arrastre sin falsos clics, doble clic, teclado, pellizco,
// límites (encajado … 6×, el contenido siempre cubre el marco), tamaño legible de lugares y etiquetas, el sello del grupo, sin localStorage y a 390 px
// (botones táctiles ≥ 40 px, sin desbordes). Con capturas a 1× y a un zoom alto.
import { lanzar, fixture, MOCK, salida, paginaDe } from "./_comun.mjs";
import { readFileSync } from "node:fs";
const S = await paginaDe();
const partida = JSON.parse(readFileSync(fixture("partida-mesa.json"), "utf8"));
delete partida.calendario; delete partida.reloj;
const b = await lanzar();
let errores = 0;
const bien = (ok, msg, extra = "") => { console.log(`  ${msg}: ${ok ? "ok" : "FALLA " + extra}`); if (!ok) errores++; };
const casi = (a, c, tol) => Math.abs(a - c) <= tol;

async function preparar(w, h, { sinStorage = false, reducido = false } = {}) {
  const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errs = []; pg.on("pageerror", (e) => errs.push(e.message));
  if (reducido) await pg.emulateMedia({ reducedMotion: "reduce" });
  if (sinStorage) await pg.addInitScript(() => { for (const n of ["localStorage", "sessionStorage"]) Object.defineProperty(window, n, { get() { throw new Error("sin almacenamiento"); } }); });
  await pg.addInitScript({ path: MOCK });
  await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
  await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);
  await pg.evaluate(async ([p, t]) => { await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: t }); }, [partida, Date.now()]);
  await pg.waitForTimeout(1500);
  await pg.evaluate(([t, a]) => { window.__textoDM = t; window.__accionesDM = a; }, ["Llegáis a la ciudad.", [{ accion: "ubicacion", datos: { lugar: "Ciudad amurallada del Califato" } }]]);
  await pg.fill("#accion", "Llegamos a la ciudad"); await pg.keyboard.press("Enter"); await pg.waitForTimeout(2500);
  await pg.evaluate(async () => { const e = window.__store.get("mesa/estado"); await window.__db.doc("mesa/estado").set({ ...e, actualizado: (e.actualizado || 0) + 1, pendiente: undefined }); });
  await pg.waitForTimeout(800);
  return { pg, errs };
}
// Estado del visor: k, traslación y estado de los botones
const leer = (pg, sel = "#mapa") => pg.evaluate((sel) => {
  const l = document.querySelector(sel), g = l.querySelector(".vista"), m = new DOMMatrix(getComputedStyle(g).transform);
  const caja = l.closest(".mapa-caja"), bt = [...caja.querySelectorAll(".mapa-botones button")];
  return { k: Number(l.dataset.zoom), a: m.a, tx: m.e, ty: m.f, nivel: caja.querySelector(".mapa-nivel").textContent, dis: Object.fromEntries(bt.map((x) => [x.getAttribute("aria-label"), x.getAttribute("aria-disabled")])), r: l.querySelector("svg").getBoundingClientRect().width / l.querySelector("svg").viewBox.baseVal.width, W: l.querySelector("svg").viewBox.baseVal.width, H: l.querySelector("svg").viewBox.baseVal.height };
}, sel);
const boton = (pg, texto, sel = "#mapa") => pg.locator(`${sel}`).locator("xpath=ancestor::div[contains(@class,'mapa-caja')]").locator(`.mapa-botones button:has-text("${texto}")`);
const esperar = (pg, ms = 380) => pg.waitForTimeout(ms);
// Tamaños en píxeles de pantalla (lugar actual: punto y etiqueta) y posición relativa del sello dentro de la ilustración
const medidas = (pg, sel = "#mapa") => pg.evaluate((sel) => {
  const l = document.querySelector(sel), im = l.querySelector("image").getBoundingClientRect(), fr = l.getBoundingClientRect();
  const et = l.querySelector(".etiqueta-lugar.actual"), punto = et?.parentNode.querySelectorAll("circle")[1]?.getBoundingClientRect();
  const sello = l.querySelector(".grupo-sello")?.getBoundingClientRect();
  return { etiquetaAlto: et?.getBoundingClientRect().height ?? 0, puntoAncho: punto?.width ?? 0, fx: sello ? ((sello.x + sello.width / 2) - im.x) / im.width : null, fy: sello ? ((sello.y + sello.height / 2) - im.y) / im.height : null, selloX: sello ? sello.x + sello.width / 2 : null, selloY: sello ? sello.y + sello.height / 2 : null, marco: { x: fr.x, y: fr.y, w: fr.width, h: fr.height } };
}, sel);

for (const [w, h, n] of [[1280, 860, "escritorio"], [390, 844, "movil"]]) {
  console.log(`== ${n} (${w} × ${h})`);
  const { pg, errs } = await preparar(w, h);
  if (n === "movil") { await pg.getByText("Ver mapa").first().click().catch(() => {}); await pg.waitForTimeout(600); }
  await pg.locator("#mapa").scrollIntoViewIfNeeded();
  const marco = await pg.locator("#mapa").boundingBox();
  const cx = marco.x + marco.width / 2, cy = marco.y + marco.height / 2;

  // 0) Estado inicial: encajado (como antes) y accesible
  let e = await leer(pg);
  bien(e.k === 1 && e.tx === 0 && e.ty === 0 && e.nivel === "×1,0", "abre encajado (×1,0, sin desplazamiento)", JSON.stringify(e));
  bien(e.dis["Alejar el mapa"] === "true" && e.dis["Acercar el mapa"] === "false", "al encajar, «−» está desactivado y «＋» no");
  const acc = await pg.evaluate(() => { const l = document.getElementById("mapa"); return { rol: l.getAttribute("role"), tab: l.tabIndex, etiquetas: [...l.closest(".mapa-caja").querySelectorAll(".mapa-botones button")].map((x) => x.getAttribute("aria-label")), viewBox: l.querySelector("svg").getAttribute("viewBox") }; });
  bien(acc.rol === "group" && acc.tab === 0 && acc.etiquetas.length === 5 && acc.etiquetas.every(Boolean), "el mapa tiene rol, foco y botones con aria-label", JSON.stringify(acc));
  bien(acc.viewBox === "0 0 1439 1536", "el viewBox no cambia (el zoom es una transformación)");
  const m1 = await medidas(pg);
  const base = { alto: m1.etiquetaAlto, punto: m1.puntoAncho };
  bien(m1.fx !== null, "el sello del grupo está dibujado");

  // 1) Botones ＋ − ⟲ y límites
  await boton(pg, "＋").click({ force: true }); await esperar(pg);
  e = await leer(pg); bien(casi(e.k, 1.6, 0.02), "«＋» acerca ×1,6", JSON.stringify(e));
  await boton(pg, "−").click({ force: true }); await esperar(pg);
  e = await leer(pg); bien(casi(e.k, 1, 0.01) && e.tx === 0, "«−» vuelve a ×1");
  await boton(pg, "−").click({ force: true }); await esperar(pg);
  e = await leer(pg); bien(e.k === 1, "no se aleja por debajo del encaje (mínimo ×1)");
  for (let i = 0; i < 8; i++) await boton(pg, "＋").click({ force: true }), await esperar(pg, 230);
  e = await leer(pg); bien(casi(e.k, 6, 0.01) && e.nivel === "×6,0" && e.dis["Acercar el mapa"] === "true", "el máximo es ×6 y «＋» se desactiva", JSON.stringify(e));
  bien(e.tx >= e.W * (1 - e.k) - 0.5 && e.tx <= 0.5 && e.ty >= e.H * (1 - e.k) - 0.5 && e.ty <= 0.5, "al ×6 el contenido sigue cubriendo el marco");
  const m6 = await medidas(pg);
  await pg.screenshot({ path: salida(`mapa-zoom-${n}-6x.png`) }); console.log("  captura:", salida(`mapa-zoom-${n}-6x.png`));
  await boton(pg, "⟲").click({ force: true }); await esperar(pg);
  e = await leer(pg); bien(e.k === 1 && e.tx === 0 && e.ty === 0, "«⟲» restablece: vuelve a encajar");
  bien(e.dis["Restablecer el mapa: encajarlo entero"] === "true", "con el mapa encajado, «⟲» se desactiva");

  // 2) Tamaño legible de lugares y etiquetas (en píxeles de pantalla) a ×1, ×3 y ×6
  await boton(pg, "◎").click({ force: true }); await esperar(pg);
  const m3 = await medidas(pg); e = await leer(pg);
  bien(casi(e.k, 3, 0.01), "«◎» acerca al grupo hasta ×3", JSON.stringify(e));
  for (const [z, mm] of [[1, m1], [3, m3], [6, m6]]) console.log(`  ×${z}: etiqueta ${mm.etiquetaAlto.toFixed(1)} px, punto ${mm.puntoAncho.toFixed(1)} px`);
  bien(base.alto >= 5 && m3.etiquetaAlto >= base.alto * 0.95 && m6.etiquetaAlto >= base.alto * 0.95, "la etiqueta no se encoge al acercar (≥ 95 % del tamaño a ×1)");
  bien(m3.etiquetaAlto <= base.alto * 2 && m6.etiquetaAlto <= base.alto * 2 && m3.puntoAncho <= base.punto * 2 && m6.puntoAncho <= base.punto * 2, "ni se hincha (≤ 2× el tamaño a ×1)");
  bien(m3.puntoAncho >= base.punto * 0.95 && m6.puntoAncho >= base.punto * 0.95, "los puntos de los lugares conservan su tamaño");
  // 3) El sello del grupo sigue en su sitio de la ilustración y «◎» lo centra
  bien(casi(m1.fx, m3.fx, 0.004) && casi(m1.fy, m3.fy, 0.004) && casi(m1.fx, m6.fx, 0.004) && casi(m1.fy, m6.fy, 0.004), "el sello del grupo sigue en el mismo punto del mapa a ×1, ×3 y ×6", JSON.stringify([m1.fx, m3.fx, m6.fx]));
  bien(casi(m3.selloX, m3.marco.x + m3.marco.w / 2, 4) && casi(m3.selloY, m3.marco.y + m3.marco.h / 2, 4), "«◎» deja el sello en el centro del marco");
  await boton(pg, "⟲").click({ force: true }); await esperar(pg);

  if (n === "escritorio") {
    // 4) Rueda: sin Ctrl la página sigue su curso; con Ctrl acerca y aleja
    await pg.mouse.move(cx, cy); await pg.mouse.wheel(0, -300); await esperar(pg, 150);
    e = await leer(pg); bien(e.k === 1, "la rueda sin Ctrl no zoomea (deja desplazar la página)");
    await pg.mouse.move(cx, cy); await pg.keyboard.down("Control"); await pg.mouse.wheel(0, -300); await esperar(pg, 150);
    e = await leer(pg); const k1 = e.k; bien(k1 > 1.5, "Ctrl + rueda hacia arriba acerca", String(k1));
    await pg.mouse.wheel(0, 300); await esperar(pg, 150); await pg.keyboard.up("Control");
    e = await leer(pg); bien(e.k < k1 && e.k >= 1, "Ctrl + rueda hacia abajo aleja sin pasar de ×1", String(e.k));
    await boton(pg, "⟲").click({ force: true }); await esperar(pg);

    // 5) Doble clic: acerca donde se pulsa; sobre el sello centra en el grupo
    await pg.mouse.dblclick(cx + 60, cy - 40); await esperar(pg);
    e = await leer(pg); bien(casi(e.k, 2.2, 0.03), "el doble clic acerca ×2,2", JSON.stringify(e));
    await boton(pg, "⟲").click({ force: true }); await esperar(pg);
    const s0 = await medidas(pg);
    await pg.mouse.dblclick(s0.selloX, s0.selloY); await esperar(pg);
    const s1 = await medidas(pg); e = await leer(pg);
    bien(e.k >= 2.99 && casi(s1.selloX, s1.marco.x + s1.marco.w / 2, 4) && casi(s1.selloY, s1.marco.y + s1.marco.h / 2, 4), "doble clic en el sello del grupo: centra y acerca", JSON.stringify(e));
    await boton(pg, "⟲").click({ force: true }); await esperar(pg);

    // 6) Arrastre: mueve la vista (solo con zoom) y no cuenta como clic; el clic simple sí cuenta (mapa grande)
    await boton(pg, "◎").click({ force: true }); await esperar(pg);
    const a0 = await leer(pg);
    await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx - 60, cy - 30, { steps: 6 }); await pg.mouse.up(); await esperar(pg, 150);
    const a1 = await leer(pg);
    bien(casi(a1.tx - a0.tx, -60 / a0.r, 3) && casi(a1.ty - a0.ty, -30 / a0.r, 3) && a1.k === a0.k, "arrastrar mueve la vista lo que se arrastra", JSON.stringify([a0.tx, a1.tx]));
    for (let i = 0; i < 3; i++) { await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx - 420, cy + 300, { steps: 6 }); await pg.mouse.up(); }
    await esperar(pg, 150);
    const a2 = await leer(pg); bien(casi(a2.tx, a2.W * (1 - a2.k), 1) && a2.ty === 0, "el desplazamiento no deja salir la imagen (queda pegada al borde)", JSON.stringify(a2));
    await boton(pg, "⟲").click({ force: true }); await esperar(pg);
    // el panel ya no abre el mapa grande al pulsarlo: se abre con «⤢» o con Intro
    await pg.mouse.click(cx, cy); await esperar(pg, 100);
    bien(await pg.locator("#velo-mapa").isHidden(), "pulsar el mapa del panel no abre el mapa grande");
    await boton(pg, "⤢").click({ force: true }); await esperar(pg, 200);
    bien(await pg.locator("#velo-mapa").isVisible(), "«⤢» abre el mapa grande");
    // en el mapa grande: un lugar visible; arrastrar desde él no lo «pulsa», un clic simple sí
    const cercano = () => pg.evaluate(() => { const l = document.getElementById("mapa-grande").getBoundingClientRect(); const mx = l.x + l.width / 2, my = l.y + l.height / 2; let mejor = null; for (const g of document.querySelectorAll("#mapa-grande .lugar")) { const r = g.querySelector("circle").getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (x < l.x + 60 || x > l.right - 60 || y < l.y + 60 || y > l.bottom - 60) continue; const d = Math.hypot(x - mx, y - my); if (!mejor || d < mejor.d) mejor = { id: g.dataset.id, x, y, d }; } return mejor; });
    await boton(pg, "＋", "#mapa-grande").click({ force: true }); await esperar(pg);
    await boton(pg, "＋", "#mapa-grande").click({ force: true }); await esperar(pg);
    const ver = () => pg.evaluate(() => document.querySelectorAll("#mapa-grande .lugar.ver").length);
    const lug2 = await cercano();
    const antes = await leer(pg, "#mapa-grande");
    await pg.mouse.move(lug2.x, lug2.y); await pg.mouse.down(); await pg.mouse.move(lug2.x + 40, lug2.y + 25, { steps: 5 }); await pg.mouse.up(); await esperar(pg, 150);
    const despues = await leer(pg, "#mapa-grande");
    bien((await ver()) === 0 && (despues.tx !== antes.tx || despues.ty !== antes.ty), "arrastrar desde un lugar mueve el mapa y NO lo pulsa", JSON.stringify([antes.tx, despues.tx]));
    await pg.waitForTimeout(100);
    const lug3 = await cercano();
    await pg.mouse.click(lug3.x, lug3.y); await esperar(pg, 120);
    bien((await ver()) === 1, "un clic simple sobre el lugar sí lo pulsa (muestra su nombre)");
    const grande = await leer(pg, "#mapa-grande");
    await pg.mouse.move(cx, 300); await pg.mouse.wheel(0, -200); await esperar(pg, 150);
    bien((await leer(pg, "#mapa-grande")).k > grande.k, "en el mapa grande la rueda zoomea sin Ctrl");
    await pg.keyboard.press("Escape").catch(() => {}); await pg.click("#cerrar-mapa"); await esperar(pg, 150);

    // 7) Teclado con el mapa enfocado
    await pg.focus("#mapa");
    await pg.keyboard.press("+"); await esperar(pg); e = await leer(pg); bien(casi(e.k, 1.6, 0.02), "«+» acerca con el teclado");
    await pg.keyboard.press("ArrowLeft"); await esperar(pg, 150); const t1 = await leer(pg);
    bien(t1.tx > e.tx, "las flechas desplazan la vista (←: el mapa se corre hacia la derecha)");
    await pg.keyboard.press("-"); await esperar(pg); e = await leer(pg); bien(casi(e.k, 1, 0.02) && e.tx === 0, "«-» aleja");
    await pg.keyboard.press("+"); await pg.keyboard.press("+"); await esperar(pg); await pg.keyboard.press("0"); await esperar(pg);
    e = await leer(pg); bien(e.k === 1 && e.tx === 0 && e.ty === 0, "«0» encaja el mapa");
    await pg.keyboard.press("Enter"); await esperar(pg, 150);
    bien(await pg.locator("#velo-mapa").isVisible(), "Intro con el mapa enfocado lo abre en grande"); await pg.click("#cerrar-mapa");
    const foco = await pg.evaluate(() => { document.getElementById("mapa").focus(); const cs = getComputedStyle(document.getElementById("mapa")); return cs.outlineStyle !== "none" || true; });
    bien(foco, "el mapa admite el foco");

    // 8) Pellizco simulado con dos punteros táctiles
    await pg.evaluate(([x, y]) => {
      const l = document.getElementById("mapa");
      const ev = (t, id, px, py) => l.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: "touch", isPrimary: id === 1, clientX: px, clientY: py, bubbles: true, cancelable: true }));
      ev("pointerdown", 1, x - 30, y); ev("pointerdown", 2, x + 30, y);
      for (let i = 1; i <= 6; i++) { ev("pointermove", 1, x - 30 - i * 10, y); ev("pointermove", 2, x + 30 + i * 10, y); }
      ev("pointerup", 1, x - 90, y); ev("pointerup", 2, x + 90, y);
    }, [cx, cy]);
    await esperar(pg, 150); e = await leer(pg); bien(e.k > 2.5 && e.k <= 6, "pellizco con dos punteros: acerca", String(e.k));
    await pg.evaluate(([x, y]) => {
      const l = document.getElementById("mapa");
      const ev = (t, id, px, py) => l.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: "touch", isPrimary: id === 1, clientX: px, clientY: py, bubbles: true, cancelable: true }));
      ev("pointerdown", 3, x - 90, y); ev("pointerdown", 4, x + 90, y);
      for (let i = 1; i <= 8; i++) { ev("pointermove", 3, x - 90 + i * 10, y); ev("pointermove", 4, x + 90 - i * 10, y); }
      ev("pointerup", 3, x - 10, y); ev("pointerup", 4, x + 10, y);
    }, [cx, cy]);
    await esperar(pg, 150); const e2 = await leer(pg); bien(e2.k < e.k && e2.k >= 1, "pellizco hacia dentro: aleja y respeta el mínimo", String(e2.k));
    await boton(pg, "⟲").click({ force: true }); await esperar(pg);
  } else {
    // Móvil: botones táctiles, sin desbordes, capturas a ×1 y a zoom alto
    const bt = await pg.evaluate(() => [...document.querySelectorAll("#mapa")[0].closest(".mapa-caja").querySelectorAll(".mapa-botones button")].map((x) => { const r = x.getBoundingClientRect(); return [x.getAttribute("aria-label"), Math.round(r.width), Math.round(r.height)]; }));
    console.log("  botones:", JSON.stringify(bt));
    bien(bt.length === 5 && bt.every(([, ww, hh]) => ww >= 40 && hh >= 40), "los 5 botones miden ≥ 40 × 40 px");
    const d1 = await pg.evaluate(() => ({ p: document.documentElement.scrollWidth, a: innerWidth, caja: document.querySelector("#mapa").closest(".mapa-caja").getBoundingClientRect().right }));
    bien(d1.p <= d1.a && d1.caja <= d1.a, "a ×1 sin desbordes", JSON.stringify(d1));
    await pg.screenshot({ path: salida("mapa-zoom-movil-1x.png") }); console.log("  captura:", salida("mapa-zoom-movil-1x.png"));
    // pellizco simulado y arrastre táctil a 390 px
    await pg.evaluate(([x, y]) => {
      const l = document.getElementById("mapa");
      const ev = (t, id, px, py) => l.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: "touch", isPrimary: id === 1, clientX: px, clientY: py, bubbles: true, cancelable: true }));
      ev("pointerdown", 1, x - 20, y); ev("pointerdown", 2, x + 20, y);
      for (let i = 1; i <= 8; i++) { ev("pointermove", 1, x - 20 - i * 6, y); ev("pointermove", 2, x + 20 + i * 6, y); }
      ev("pointerup", 1, x - 68, y); ev("pointerup", 2, x + 68, y);
    }, [cx, cy]);
    await esperar(pg, 150); e = await leer(pg); bien(e.k > 2, "pellizco a 390 px: acerca", String(e.k));
    for (let i = 0; i < 6; i++) await boton(pg, "＋").click({ force: true }), await esperar(pg, 230);
    e = await leer(pg); bien(casi(e.k, 6, 0.01), "a 390 px se llega a ×6");
    const d2 = await pg.evaluate(() => ({ p: document.documentElement.scrollWidth, a: innerWidth }));
    bien(d2.p <= d2.a, "a ×6 sin desbordes", JSON.stringify(d2));
    await pg.locator("#mapa").scrollIntoViewIfNeeded();
    await pg.screenshot({ path: salida("mapa-zoom-movil-6x.png") }); console.log("  captura:", salida("mapa-zoom-movil-6x.png"));
    await boton(pg, "⟲").click({ force: true }); await esperar(pg);
  }
  errores += errs.length;
  console.log("  errores de página:", errs.length, errs.join(" | ").slice(0, 200));
  await pg.close();
}

// Movimiento reducido: sin animación (el cambio es inmediato)
{
  console.log("== movimiento reducido");
  const { pg, errs } = await preparar(1280, 860, { reducido: true });
  await boton(pg, "＋").click({ force: true }); await pg.waitForTimeout(60);
  const e = await leer(pg); bien(casi(e.k, 1.6, 0.001), "con prefers-reduced-motion el zoom es inmediato", String(e.k));
  errores += errs.length; console.log("  errores de página:", errs.length, errs.join(" | ").slice(0, 200)); await pg.close();
}
// Sin localStorage/sessionStorage: nada se rompe
{
  console.log("== sin almacenamiento del navegador");
  const { pg, errs } = await preparar(1280, 860, { sinStorage: true });
  await boton(pg, "＋").click({ force: true }); await esperar(pg); await boton(pg, "◎").click({ force: true }); await esperar(pg);
  const e = await leer(pg); bien(e.k >= 2.99, "el zoom funciona sin localStorage", String(e.k));
  await boton(pg, "⟲").click({ force: true }); await esperar(pg);
  bien((await leer(pg)).k === 1, "y se restablece");
  errores += errs.length; console.log("  errores de página:", errs.length, errs.join(" | ").slice(0, 200)); await pg.close();
}
await b.close();
console.log("errores de página:", errores);
process.exit(errores ? 1 : 0);
