// «Cómo jugar» por capítulos desplegables (con el de ataques de oportunidad) y vista previa de raza y clase en el formulario: capítulos que se abren y cierran (también
// con teclado), vista para TODAS las razas y clases, mirar no cambia lo elegido, una partida antigua enseña sus datos antiguos, 360 px sin desbordes y 44 px de toque.
import { lanzar, MOCK, salida, paginaDe } from "./_comun.mjs";
const S = await paginaDe();
let fallos = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };
const errs = [];
const b = await lanzar();
const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true });
const pg = await ctx.newPage();
pg.on("pageerror", (e) => errs.push(e.message));
await pg.addInitScript({ path: MOCK });
await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);

const abiertos = () => pg.$$eval(".capitulo", (l) => l.filter((c) => c.open).map((c) => c.id));
const ids = await pg.$$eval(".capitulo", (l) => l.map((c) => c.id));
t(ids.length === 10 && ids.includes("cap-oportunidad"), "«Cómo jugar» tiene sus capítulos, con el de ataques de oportunidad", ids.join(" "));
t((await abiertos()).join() === "cap-primeros", "el primero abierto y el resto cerrados");
for (const id of ids) {
  const antes = (await abiertos()).includes(id);
  await pg.click(`#${id} > summary`);
  const despues = (await abiertos()).includes(id);
  await pg.focus(`#${id} > summary`); await pg.keyboard.press("Enter");
  t(antes !== despues && (await abiertos()).includes(id) === antes, `${id}: se abre y se cierra con el dedo y con el teclado`);
}
await pg.click("#cap-oportunidad > summary");
const oa = await pg.textContent("#cap-oportunidad");
t(/una reacción por asalto/.test(oa) && /Retírate/.test(oa) && /armas largas/.test(oa), "el capítulo explica la reacción, retirarse y las armas largas");
const medidas = () => pg.evaluate(() => {
  const d = document.documentElement.scrollWidth - innerWidth;
  const cajas = [...document.querySelectorAll(".velo:not([hidden])")].map((v) => Math.max(...[v, ...v.querySelectorAll(".tutorial, form")].map((e) => e.scrollWidth - e.clientWidth)));
  const bajos = [...document.querySelectorAll(".capitulo > summary, .catalogo > summary, .opcion-vista, .vista summary, .mirando button, #pj-raza, #pj-clase")]
    .filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect().height).filter((h) => h < 43.5);
  return { d, caja: Math.max(0, ...cajas), bajos };
});
let m = await medidas();
t(m.d <= 1 && m.caja <= 1 && !m.bajos.length, "360 px: «Cómo jugar» sin desbordes y con toques de 44 px", JSON.stringify(m));
await pg.click("#form-tutorial button[type=submit]"); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);

await pg.click("#crear-personaje"); await pg.waitForTimeout(500);
const revisarTodas = async (tipo) => {
  const nombres = await pg.$$eval(`#pj-${tipo} option`, (l) => l.map((o) => o.value).filter(Boolean));
  const sin = [];
  for (const n of nombres) {
    await pg.selectOption("#pj-" + tipo, n);
    const v = await pg.evaluate((s) => { const e = document.getElementById(s); return { titulo: e.querySelector("h3, h4")?.textContent || "", texto: e.textContent, hab: e.querySelectorAll(".pliegue").length }; }, `pj-${tipo}-ayuda`);
    if (v.titulo !== n || !/Destaca en/.test(v.texto) || !v.hab) sin.push(n);
  }
  t(!sin.length, `vista previa de todas las ${tipo === "raza" ? "razas" : "clases"} (${nombres.length})`, sin.join(", "));
  return nombres;
};
const razas = await revisarTodas("raza"), clases = await revisarTodas("clase");
t(razas.length === 8 && clases.length === 12, "ocho razas y doce clases");

// Mirar no cambia lo elegido
await pg.selectOption("#pj-clase", "Degollador");
await pg.click("#pj-clase-catalogo > summary");
t((await pg.$$("#pj-clase-catalogo .opcion-vista")).length === 12, "«Comparar» lista las doce clases");
await pg.click('#pj-clase-catalogo .opcion-vista[data-nombre="Segador"]');
let v = await pg.textContent("#pj-clase-ayuda");
t(/Solo estás mirando/.test(v) && /Segador/.test(v) && (await pg.inputValue("#pj-clase")) === "Degollador", "mirar otra clase no cambia la elegida");
t(/Subclases \(4\)/.test(v), "el Segador nuevo enseña sus cuatro subclases");
m = await medidas();
t(m.d <= 1 && m.caja <= 1 && !m.bajos.length, "360 px: el formulario con la vista previa, sin desbordes y con toques de 44 px", JSON.stringify(m));
await pg.screenshot({ path: salida("guia-vista-360.png") });
await pg.click('#pj-clase-ayuda .mirando button:has-text("Volver a Degollador")');
v = await pg.textContent("#pj-clase-ayuda");
t(!/Solo estás mirando/.test(v) && /Degollador/.test(v), "se vuelve a la elegida con un toque");
await pg.click('#pj-clase-catalogo .opcion-vista[data-nombre="Flagelante"]');
await pg.click('#pj-clase-ayuda .mirando button:has-text("Elegir Flagelante")');
t((await pg.inputValue("#pj-clase")) === "Flagelante", "y «Elegir» la deja elegida");

// Partida antigua (sin los interruptores): sus datos antiguos
await pg.evaluate(() => { document.getElementById("velo-personaje").hidden = true; });
await pg.evaluate(async () => {
  const V = window.Velmora; const p = V.nuevaPartida(); V.normalizarPartida(p);
  for (const k of ["reglas_razas", "reglas_armadura", "reglas_clases", "reglas_subclases", "reglas_segador"]) delete p[k];
  await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: Date.now() });
});
await pg.waitForTimeout(1300);
await pg.click("#crear-personaje"); await pg.waitForTimeout(500);
const ver = async (tipo, n) => { await pg.selectOption("#pj-" + tipo, n); return pg.textContent(`#pj-${tipo}-ayuda`); };
t(/\+2 CON, \+1 FUE/.test(await ver("raza", "Enano de Karak-Dûm")), "antigua: el Enano con sus atributos de siempre");
t(/\+2 DES, \+1 SAB/.test(await ver("raza", "Elfo Marchito")), "antigua: el Elfo igual");
t(!/Lamer heridas/.test(await ver("raza", "Varg")), "antigua: el Varg sin los rasgos nuevos");
const sa = await ver("clase", "Segador"), fa = await ver("clase", "Flagelante");
t(!/Subclases \(/.test(sa) && !/Subclases \(/.test(fa), "antigua: ni Segador ni Flagelante ofrecen subclases");
await ctx.close(); await b.close();
console.log("errores de página:", errs.length, errs.slice(0, 3));
process.exit(fallos ? 1 : 0);
