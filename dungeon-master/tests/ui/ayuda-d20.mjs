// Ayuda «Los dados»: explica que el 20 y el 1 naturales solo son automáticos en los ataques (y que pruebas y salvaciones no tienen resultado automático);
// ya no promete un «éxito brillante» ni un «desastre» en cualquier tirada.
import { lanzar, MOCK, paginaDe } from "./_comun.mjs";
const S = await paginaDe();
const b = await lanzar();
const pg = await b.newPage({ viewport: { width: 1100, height: 900 } });
const errs = []; pg.on("pageerror", (e) => errs.push(e.message));
let fallos = 0;
const t = (c, m) => { console.log(c ? "ok  " : "FALLA", m); if (!c) fallos++; };
await pg.addInitScript({ path: MOCK });
await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
const texto = await pg.evaluate(() => [...document.querySelectorAll("li")].map((l) => l.textContent || "").find((x) => /El d20/.test(x)) || "");
t(/El d20/.test(texto), "la ayuda de los dados está en la página");
t(/un 20 natural siempre acierta y es crítico/.test(texto) && /1 natural siempre falla/.test(texto), "ataques: el 20 acierta y es crítico, el 1 falla", texto.slice(-260));
t(/en una prueba o una salvación no hay resultados automáticos/.test(texto), "pruebas y salvaciones: sin resultado automático");
t(!/éxito brillante/.test(texto) && !/un desastre/.test(texto), "ya no promete éxito o desastre en cualquier tirada");
console.log("errores de página:", errs.length, errs.slice(0, 2));
await b.close();
process.exit(fallos ? 1 : 0);
