// «A veces hace doble tirada en una misma acción»: cada vía por la que una acción podía enseñar dos tiradas (🎲/⚔) en pantalla.
//  1. REPASO: la segunda pasada («solo registrar») volvía a tirar lo que el DM ya tiró. Ahora el repaso rechaza dados, ataques y daño y sigue registrando.
//  2. DESCARTE Y RE-NARRACIÓN: un turno descartado por «conflicto» se narra de nuevo; las tiradas que los jugadores ya vieron en el intento descartado
//     vuelven a salir iguales (no una segunda tirada distinta), y el turno guardado lleva solo las del intento bueno.
//  3. VIVO + GUARDADO: quien no narra veía el turno guardado Y la caja «en vivo» (aún sin cerrar) con las mismas tiradas, dos veces.
//  4. LOTE: la misma tirada idéntica dos veces en un turno (dentro de la lista o en vueltas distintas) devuelve la anterior («ya tirado»);
//     con `repetir: true`, otro motivo, otros datos o a otro personaje, se tira de verdad.
//  5. INTENTO CORTADO: las herramientas de un intento ya cortado (el modelo seguía llamando) no tiran ni ensucian el turno siguiente.
import { lanzar, fixture, MOCK, paginaDe } from "./_comun.mjs";
import { readFileSync } from "node:fs";
const S = await paginaDe();
const partida = JSON.parse(readFileSync(fixture("partida-mesa.json"), "utf8"));
const b = await lanzar();
let fallos = 0, erroresPagina = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };
const pg = await b.newPage({ viewport: { width: 1280, height: 860 } });
pg.on("pageerror", (e) => { erroresPagina++; console.log("  error de página:", e.message.slice(0, 160)); });
await pg.addInitScript({ path: MOCK });
await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(800);
await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(500);
await pg.evaluate(async ([p, t0]) => { await window.__db.doc("mesa/estado").set({ partida: p, cronica: "", actualizado: t0 }); }, [partida, Date.now()]);
await pg.waitForTimeout(1200);
const n = (pref) => pg.evaluate((pref) => [...window.__store.keys()].filter((k) => k.startsWith(pref)).length, pref);
const AZAR = { accion: "tirar_dados", datos: { expresion: "1d1000", motivo: "Azar del mercader" } };
const PRUEBA = { accion: "prueba", datos: { quien: "Aldo", habilidad: "atletismo", cd: 12, motivo: "trepar el muro" } };
const NOTA = { accion: "anotar_mundo", datos: { nota: "Berta cobró 5 platas por la sopa en Pozonegro." } };
const reiniciar = (extra = {}) => pg.evaluate((e) => {
  for (const k of ["__accionesDM", "__vueltasDM", "__accionesRepaso", "__trasMotor", "__zombi", "__retrasoDM", "__zombiResultado"]) window[k] = null;
  window.__resultadosMotor = []; window.__resultadosRepaso = [];
  Object.assign(window, e);
}, extra);
async function turno(txt, esperar = 1) {
  const antes = await n("turnos/");
  await pg.fill("#accion", txt); await pg.keyboard.press("Enter");
  await pg.waitForFunction(([a, e]) => [...window.__store.keys()].filter((k) => k.startsWith("turnos/")).length >= a + e, [antes, esperar], { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(600);
  return pg.evaluate((txt) => { // el turno de ESTA acción (no «el último»: si no se guardó, mejor que falle a leer otro)
    const ts = [...window.__store.entries()].filter(([k]) => k.startsWith("turnos/")).map(([, v]) => v).sort((a, b) => a.ts - b.ts);
    return { turno: ts.filter((x) => (x.acciones || []).some((a) => a.texto === txt)).pop(), resultados: window.__resultadosMotor, repaso: window.__resultadosRepaso, vivo: window.__store.get("mesa/turno") };
  }, txt);
}
const dadosAzar = (tr) => (tr || []).filter((d) => d.caras === 1000).map((d) => d.valor);
const tirados = (res) => (res || []).flat().filter((r) => r.accion === "tirar_dados" && /\[\d+\]/.test(String(r.resultado) + "")).length;
const valorDe = (r) => { try { return JSON.parse(r.resultado).dados[0]; } catch { return null; } };
const nAvisos = (tu, re) => (tu?.avisos || []).filter((a) => re.test(a.texto)).length;

// ---------------------------------------------------------------- 1. REPASO
await reiniciar({ __textoDM: "Berta les cobra 5 platas por la sopa.", __accionesDM: [AZAR], __accionesRepaso: [AZAR, PRUEBA, { accion: "atacar", datos: { atacante: "Aldo", objetivo: "Bruna", arma: "puño" } }, { accion: "danar_criatura", datos: { nombre: "Ogro", cantidad: 3 } }, NOTA] });
const R = await turno("Pagamos la sopa");
t(!!R.turno && R.repaso.length === 1, "1. el repaso se ejecutó (hay pista de dinero sin registrar)", String(R.repaso.length));
t(nAvisos(R.turno, /Azar del mercader/) === 1, "1. UNA sola tirada visible: la del DM; el repaso no la repite", String(nAvisos(R.turno, /Azar del mercader/)));
t(dadosAzar(R.turno?.tiradas).length === 1, "1. el turno guarda un solo d1000 en `tiradas`", JSON.stringify(dadosAzar(R.turno?.tiradas)));
t(nAvisos(R.turno, /🎲|⚔|💥|💨/) === 1, "1. ni la prueba ni el ataque del repaso salen en pantalla", JSON.stringify((R.turno?.avisos || []).map((a) => a.texto.slice(0, 40))));
const rr = R.repaso[0] || [];
t(rr.length === 5 && rr.slice(0, 4).every((x) => x.error && /repaso no tira dados/i.test(String(x.resultado))), "1. el repaso recibe «el repaso no tira dados» por cada tirada, prueba, ataque y daño", rr.map((x) => (x.error ? "E:" : "ok:") + String(x.resultado).slice(0, 30)).join(" | "));
t(!rr[4]?.error, "1. lo que sí es registrar (anotar_mundo) sigue funcionando en el repaso", String(rr[4]?.resultado).slice(0, 60));

// ---------------------------------------------------------------- 2. DESCARTE Y RE-NARRACIÓN
await reiniciar({ __textoDM: "El mercader sonríe y mueve la cabeza.", __accionesDM: [AZAR] });
await pg.evaluate(() => { window.__trasMotor = async () => { const e = window.__store.get("mesa/estado"); await window.__db.doc("mesa/estado").set({ ...e, actualizado: (e.actualizado || 0) + 1 }); }; }); // otro jugador guarda mientras el DM narra
const C = await turno("Regateo con el mercader");
const v = (C.resultados || []).map((x) => valorDe(x[0]));
t(C.resultados.length === 2 && v[0] !== null, "2. el turno se descartó por conflicto y se narró de nuevo (2 intentos)", JSON.stringify(v));
t(v.length === 2 && v[0] === v[1], "2. la re-narración repite la MISMA tirada que ya se vio (no una segunda distinta)", JSON.stringify(v));
t(nAvisos(C.turno, /Azar del mercader/) === 1 && dadosAzar(C.turno?.tiradas).length === 1, "2. el turno guardado lleva una sola tirada", `${nAvisos(C.turno, /Azar del mercader/)} aviso(s), tiradas ${JSON.stringify(dadosAzar(C.turno?.tiradas))}`);
t((await n("acciones/")) === 0, "2. la acción se consumió una vez (cola vacía)");
// otra acción distinta: dados nuevos (lo guardado de un intento no se arrastra al turno siguiente)
await reiniciar({ __textoDM: "El mercader asiente.", __accionesDM: [AZAR] });
const C2 = await turno("Compro la lámpara");
const alea = [];
for (let i = 0; i < 3; i++) { await reiniciar({ __textoDM: "Pasa otro cliente.", __accionesDM: [AZAR] }); const x = await turno("Miro el puesto " + i); alea.push(dadosAzar(x.turno?.tiradas)[0]); }
t(new Set([dadosAzar(C2.turno?.tiradas)[0], ...alea]).size > 1, "2. los turnos siguientes tiran dados nuevos", JSON.stringify([dadosAzar(C2.turno?.tiradas)[0], ...alea]));

// ---------------------------------------------------------------- 3. VIVO + GUARDADO
await pg.evaluate(async () => {
  const av = [{ pos: 0, texto: "🎲 Azar de Ben → 1d1000: [777] = 777" }];
  await window.__db.doc("mesa/turno").set({ narrando: true, por: "Ben", ids: ["xb1"], acciones: [{ nombre: "Ben", texto: "tiro" }], texto: "", avisos: av, latido: Date.now() });
  await window.__db.doc("turnos/t-ben").set({ ts: Date.now() + 5, ids: ["xb1"], acciones: [{ nombre: "Ben", texto: "tiro" }], texto: "Ben tira.", avisos: av, tiradas: [{ caras: 1000, valor: 777 }] });
});
await pg.waitForTimeout(900);
const vivoDoble = await pg.evaluate(() => (document.getElementById("registro").innerText.match(/Azar de Ben/g) || []).length);
t(vivoDoble === 1, "3. quien no narra ve la tirada una sola vez aunque la caja «en vivo» no se haya cerrado aún", String(vivoDoble));
await pg.evaluate(async () => { await window.__db.doc("mesa/turno").set({ narrando: false }); await window.__db.doc("turnos/t-ben").delete(); });
await pg.waitForTimeout(500);

// ---------------------------------------------------------------- 4. LOTE: tirada idéntica dos veces
await reiniciar({ __textoDM: "El muro cede bajo vuestras manos.", __accionesDM: [PRUEBA, PRUEBA, AZAR, AZAR, { accion: "tirar_dados", datos: { expresion: "1d1000", motivo: "Azar del mercader, segunda vez" } }, { ...AZAR, datos: { ...AZAR.datos, repetir: true } }] });
const L = await turno("Trepo el muro y regateo");
const r4 = (L.resultados[0] || []);
const avL = (L.turno?.avisos || []).map((a) => a.texto);
t(r4.length === 6 && !r4[1].error && /ya tirad/i.test(String(r4[1].resultado)) && /ya tirad/i.test(String(r4[3].resultado)), "4. la prueba y la tirada idénticas repetidas devuelven «ya tirado»", r4.map((x) => String(x.resultado).slice(0, 14)).join(" | "));
t(avL.filter((x) => /Atletismo/.test(x)).length === 1, "4. la prueba sale una sola vez en pantalla", String(avL.filter((x) => /Atletismo/.test(x)).length));
t(avL.filter((x) => /Azar del mercader/.test(x)).length === 3, "4. con otro motivo o con repetir:true sí se tira de nuevo (3 tiradas: la primera, «segunda vez» y repetir)", String(avL.filter((x) => /Azar del mercader/.test(x)).length));
t(dadosAzar(L.turno?.tiradas).length === 3, "4. `tiradas` y avisos coinciden (3 d1000)", JSON.stringify(dadosAzar(L.turno?.tiradas)));
t(valorDe(r4[3]) === valorDe(r4[2]) || /\[\d+\]/.test(String(r4[3].resultado)), "4. «ya tirado» devuelve el resultado anterior para que el DM lo use");
// en vueltas distintas, igual
await reiniciar({ __textoDM: "El mercader mide la tela.", __vueltasDM: [[AZAR], [AZAR]] });
const L2 = await turno("Pido la tela");
t(nAvisos(L2.turno, /Azar del mercader/) === 1 && dadosAzar(L2.turno?.tiradas).length === 1, "4. en dos vueltas de `motor` la misma tirada tampoco se repite", String(nAvisos(L2.turno, /Azar del mercader/)));
// otro personaje, legítimo; otra CD o motivo para la misma prueba de la misma persona, no (salvo repetir: true)
await reiniciar({ __textoDM: "Los dos trepan el muro sin problemas.", __accionesDM: [PRUEBA, { ...PRUEBA, datos: { ...PRUEBA.datos, quien: "Bruna" } }, { ...PRUEBA, datos: { ...PRUEBA.datos, cd: 15 } }, { ...PRUEBA, datos: { ...PRUEBA.datos, motivo: "bajar luego al patio", repetir: true } }] });
const L3 = await turno("Trepamos los dos");
t(nAvisos(L3.turno, /Atletismo/) === 3, "4. otra persona y repetir: true SÍ tiran; cambiar solo la CD, no (3 pruebas)", String(nAvisos(L3.turno, /Atletismo/)));
t(/YA TIRADA/.test(String(L3.resultados[0][2].resultado)), "4. con otra CD se devuelve la prueba ya hecha");
// partida real: Sigilo con la desventaja de unas escamas que ya no lleva; el DM corrige la ficha y vuelve a pedir la prueba con otro motivo
{
  const SIG = (motivo, desventaja) => ({ accion: "prueba", datos: { quien: "Bruna", habilidad: "sigilo", cd: 13, motivo, desventaja } }), FICHA = (armadura) => ({ accion: "modificar_personaje", datos: { nombre: "Bruna", armadura } });
  await reiniciar({ __textoDM: "Bruna sale sin ruido.", __accionesDM: [FICHA(["escamas"]), SIG("salir por la ventana", true), FICHA(["gambeson"]), SIG("salir por el postigo"), SIG("salir por el tejado")] });
  const V4 = await turno("Bruna sale a hurtadillas"), av = (V4.turno?.avisos || []).map((a) => a.texto).filter((x) => /Sigilo de Bruna/.test(x)), d20 = (V4.turno?.tiradas || []).filter((d) => d.caras === 20);
  t(av.length === 1 && /ficha corregida/.test(av[0]) && !/desventaja/.test(av[0]), "4. corregida la ficha, en pantalla queda una sola prueba y sin desventaja", av.join(" || "));
  t(d20.length === 2 && av[0]?.includes(`[${d20[0].valor}]`), "4. con el mismo dado que ya había salido, sin tirar otro", JSON.stringify(d20));
}
// el tiempo automático y la cola: nada raro
t((await n("acciones/")) === 0, "4. la cola quedó vacía");

// ---------------------------------------------------------------- 5. INTENTO CORTADO
await reiniciar({ __textoDM: "Segundo intento: la puerta se abre.", __zombi: { acciones: [{ accion: "tirar_dados", datos: { expresion: "1d999", motivo: "Zombi del intento cortado" } }], espera: 700 }, __retrasoDM: 1800 });
const antes5 = await n("turnos/");
await pg.fill("#accion", "Abro la puerta"); await pg.keyboard.press("Enter");
await pg.waitForFunction(() => !document.getElementById("detener-dm").hidden, null, { timeout: 10000 }).catch(() => {});
await pg.click("#detener-dm").catch(() => {});
await pg.waitForTimeout(300);
await pg.evaluate(() => { window.__accionesDM = null; });
const bot = pg.getByRole("button", { name: "Que el DM responda" }); await bot.click({ timeout: 5000 }).catch(() => {});
await pg.waitForFunction((a) => [...window.__store.keys()].filter((k) => k.startsWith("turnos/")).length > a, antes5, { timeout: 30000 }).catch(() => {});
await pg.waitForTimeout(800);
const Z = await pg.evaluate(() => { const ts = [...window.__store.entries()].filter(([k]) => k.startsWith("turnos/")).map(([, v]) => v).sort((a, b) => a.ts - b.ts); return { turno: ts[ts.length - 1], zombi: window.__zombiResultado }; });
t(!(Z.turno?.tiradas || []).some((d) => d.caras === 999), "5. la tirada de un intento ya cortado no entra en las tiradas del turno siguiente", JSON.stringify(Z.turno?.tiradas));
t(!(Z.turno?.avisos || []).some((a) => /Zombi/.test(a.texto)), "5. ni en sus avisos");
t(!Z.zombi || Z.zombi.every((x) => x.error), "5. la herramienta del intento cortado responde con error, no con una tirada", JSON.stringify(Z.zombi || null).slice(0, 120));
await b.close();
console.log("errores de página:", erroresPagina);
process.exit(fallos || erroresPagina ? 1 : 0);
