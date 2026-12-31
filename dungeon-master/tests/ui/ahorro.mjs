// Modo «ahorro» (docs/OPTIMIZACION.md §11): apagado por defecto; encendido, el turno son dos llamadas sin herramientas (decidir en JSON y narrar),
// el programa ejecuta lo decidido y el registro de la narración, los bloques internos no se ven, se pide otra ronda solo cuando hace falta,
// una decisión ilegible vuelve al turno de siempre y el repaso solo salta con pista fuerte.
import { lanzar, fixture, MOCK, paginaDe } from "./_comun.mjs";
import { readFileSync } from "node:fs";
const S = await paginaDe();
const partida = JSON.parse(readFileSync(fixture("partida-mesa.json"), "utf8"));
const b = await lanzar();
let fallos = 0, erroresPagina = 0;
const t = (c, m, x = "") => { console.log(c ? "ok  " : "FALLA", m, x); if (!c) fallos++; };

async function turno({ ahorro = true, decisiones = [], narraciones = [], repaso = '{"acciones":[]}', accion = "Miro alrededor con calma", base = partida, progs = {} }) {
  const pg = await b.newPage({ viewport: { width: 1280, height: 860 } });
  pg.on("pageerror", (e) => { erroresPagina++; console.log("  error de página:", e.message.slice(0, 200)); });
  await pg.addInitScript({ path: MOCK });
  await pg.goto("file://" + S + "/mesa-de-velmora.html"); await pg.waitForTimeout(700);
  await pg.click("#form-tutorial button[type=submit]").catch(() => {}); await pg.fill("#nombre", "Ana"); await pg.click("#form-nombre button"); await pg.waitForTimeout(400);
  const porDefecto = await pg.evaluate(() => window.Velmora.OPTIMIZACION_USO.ahorro);
  await pg.evaluate(async ([p, t0, ahorro, decisiones, narraciones, repaso, progs]) => {
    window.Velmora.OPTIMIZACION_USO.ahorro = ahorro;
    window.__sec = [];
    window.__responder = (entrada, opts) => {
      const texto = typeof entrada === "string" ? entrada : entrada.map((m) => m.content).join("\n");
      const tipo = opts.repaso ? "repaso" : opts.tools ? "herramientas" : /Cómo responder \(obligatorio\)/.test(texto) || /responde con otro JSON/.test(texto) ? "decidir" : "narrar";
      window.__sec.push({ tipo, car: texto.length, herramientas: !!opts.tools, nivel: opts.modelTier, texto });
      if (tipo === "herramientas") return undefined; // el turno de siempre del simulador
      const r = tipo === "repaso" ? repaso : tipo === "decidir" ? (decisiones.shift() ?? '{"acciones":[]}') : (narraciones.shift() ?? "La posada huele a cerveza y a sebo quemado.");
      opts.onText?.({ text: r });
      return { text: r, truncated: false };
    };
    await window.__db.doc("mesa/estado").set({ partida: p, cronica: "Nota privada.", actualizado: t0 });
    for (const [id, d] of Object.entries(progs)) await window.__db.doc("programadas/" + id).set(d);
    if (Object.keys(progs).length) { // con reacciones escritas hacen falta dos jugadores por turnos
      await window.__db.doc("jugadores/uBeto").set({ nombre: "Beto", entrada: 1, visto: Date.now() });
      await window.__db.doc("mesa/orden").set({ modo: "turnos", turno: "u1", ronda: 1, desde: Date.now() });
    }
  }, [base, Date.now(), ahorro, decisiones, narraciones, repaso, progs]);
  await pg.waitForTimeout(900);
  await pg.fill("#accion", accion); await pg.keyboard.press("Enter");
  await pg.waitForFunction(() => [...window.__store.keys()].some((k) => k.startsWith("consumo/")), null, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(500);
  const r = await pg.evaluate(() => {
    const doc = (col) => [...window.__store.entries()].filter(([k]) => k.startsWith(col + "/")).map(([, v]) => v);
    return { sec: window.__sec, consumo: doc("consumo")[0] || {}, turnos: doc("turnos"), errores: doc("errores"), estado: window.__store.get("mesa/estado"), pantalla: document.body.innerText };
  });
  await pg.close();
  return { porDefecto, ...r };
}
const nota = (r) => JSON.stringify(r.estado?.partida?.notas_mundo ?? []);
const relato = (r) => r.turnos.map((x) => x.texto).join("\n");

// 1. Apagado: el turno de siempre (una llamada con la herramienta)
let r = await turno({ ahorro: false });
t(r.porDefecto === false, "el modo ahorro viene apagado");
t(r.sec.length === 1 && r.sec[0].herramientas && !r.consumo.modo, "apagado: una llamada con herramientas, como siempre", r.sec.map((x) => x.tipo).join(","));
const enteroActual = r.sec[0].car;

// 1b. «Fuera de rol» solo si lo piden (docs: el DM se copiaba a sí mismo)
r = await turno({ narraciones: ["El tabernero asiente.\n\n**Fuera de rol:** te quedan 7 po."] });
t(relato(r).includes("El tabernero asiente.") && !/fuera de rol|7 po/i.test(relato(r)) && !/te quedan 7 po/.test(r.pantalla), "sin pedirlo, la nota «Fuera de rol» no sale", relato(r));
t(r.sec.some((x) => x.tipo === "narrar" && x.texto.includes("Nadie ha hablado fuera de rol")), "y se le recuerda al narrador");
r = await turno({ accion: "Fuera de rol: ¿cuánto oro tengo?", narraciones: ["El tabernero asiente.\n\n**Fuera de rol:** te quedan 7 po."] });
t(relato(r).includes("te quedan 7 po"), "si lo piden, contesta", relato(r));

// 2. Encendido: decidir, ejecutar, narrar, registrar
r = await turno({
  decisiones: ['{"acciones":[{"accion":"tirar_dados","datos":{"expresion":"1d20","motivo":"vigilar"}}]}'],
  narraciones: ['La plaza está vacía y la ceniza cae despacio.\n<<registro [{"accion":"anotar_mundo","datos":{"nota":"NOTA-DE-REGISTRO: la plaza estaba vacía."}}]>>'],
});
t(r.sec.map((x) => x.tipo).join(",") === "decidir,narrar" && r.sec.every((x) => !x.herramientas), "dos llamadas sin herramientas: decidir y narrar", r.sec.map((x) => x.tipo).join(","));
t(r.sec[1].texto.includes("LO QUE YA SE HA RESUELTO") && r.sec[1].texto.includes("vigilar"), "la narración recibe el resultado de la tirada");
t(r.sec.every((x) => x.texto.includes("## Dónde están ahora mismo")), "el sitio y lo que pesa van en las dos llamadas");
t(!r.sec[0].texto.includes("Nota privada.") && r.sec[1].texto.includes("Nota privada."), "la crónica va al narrar y no al decidir");
t(r.sec[0].car < enteroActual && r.sec[1].car < enteroActual, "cada llamada pesa menos que la de siempre", `${r.sec[0].car} y ${r.sec[1].car} frente a ${enteroActual}`);
t(relato(r).includes("La plaza está vacía") && !/<<registro|<<motor/.test(relato(r) + r.pantalla), "el relato se publica sin los bloques internos");
t(nota(r).includes("NOTA-DE-REGISTRO"), "el registro de la narración se aplica a la partida");
t(r.consumo.modo === "ahorro" && r.consumo.llamadas === 2 && r.consumo.entrada >= r.sec[0].car + r.sec[1].car - 200, "consumo: modo, llamadas y entrada sumada", JSON.stringify({ m: r.consumo.modo, l: r.consumo.llamadas, e: r.consumo.entrada }));

// 3. Ronda de continuación cuando la decisión la pide
r = await turno({ decisiones: ['{"acciones":[{"accion":"tirar_dados","datos":{"expresion":"1d6","motivo":"primero"}}],"otra":true}', '{"acciones":[{"accion":"tirar_dados","datos":{"expresion":"1d4","motivo":"segundo"}}]}'] });
t(r.sec.map((x) => x.tipo).join(",") === "decidir,decidir,narrar", "otra:true abre una segunda ronda de decisión", r.sec.map((x) => x.tipo).join(","));
t(r.sec[1].car < r.sec[0].car && r.sec[2].texto.includes("primero") && r.sec[2].texto.includes("segundo"), "la continuación es más corta y la narración recibe las dos", `${r.sec[1].car} < ${r.sec[0].car}`);

// 4. Decisión ilegible: el turno de siempre, sin perder la acción
r = await turno({ decisiones: ["Aldo mira alrededor."] });
t(r.sec.map((x) => x.tipo).join(",") === "decidir,herramientas" && relato(r).includes("posada"), "una decisión que no es JSON vuelve al turno normal", r.sec.map((x) => x.tipo).join(","));
t(r.errores.some((e) => /ahorro/.test(JSON.stringify(e))), "y queda anotado en errores");

// 5. La narración pide una tirada que faltaba
r = await turno({ narraciones: ['<<motor [{"accion":"tirar_dados","datos":{"expresion":"1d8","motivo":"faltaba"}}]>>', "La puerta cede con un crujido largo."] });
t(r.sec.map((x) => x.tipo).join(",") === "decidir,narrar,narrar" && r.sec[2].texto.includes("faltaba") && relato(r).includes("La puerta cede") && !/<<motor/.test(relato(r)), "<<motor>> se ejecuta y se vuelve a narrar", r.sec.map((x) => x.tipo).join(","));

// 6. En el registro solo caben acciones de registro; lo rechazado va al repaso, que es mínimo y sin herramientas
r = await turno({
  narraciones: ['El tabernero asiente sin decir nada.\n<<registro [{"accion":"tirar_dados","datos":{"expresion":"1d20","motivo":"COLADA"}}]>>'],
  repaso: '{"acciones":[{"accion":"anotar_mundo","datos":{"nota":"NOTA-DEL-REPASO: el tabernero calla."}}]}',
});
const rep = r.sec.find((x) => x.tipo === "repaso");
t(!!rep && !rep.herramientas && rep.car < 25000 && rep.texto.includes("tirar_dados"), "lo que no se pudo registrar va a un repaso corto, sin herramientas", rep ? String(rep.car) : "sin repaso");
t(nota(r).includes("NOTA-DEL-REPASO"), "lo que decide el repaso se aplica");

// 7. Sin pista fuerte no hay repaso
r = await turno({});
t(!r.sec.some((x) => x.tipo === "repaso"), "sin pistas, sin repaso", r.sec.map((x) => x.tipo).join(","));

// Un viaje mandado: las horas las pone el mapa y el motor lo acepta con la frase del jugador (sin ella, un salto de 6 h o más se rechaza)
const conMapa = JSON.parse(JSON.stringify(partida));
conMapa.reloj ??= { segundos: 115200 };
const sitio = (id, nombre, y) => ({ id, nombre, region: "Aldenmar", tipo: "aldea", x: 1060, y });
conMapa.mapa = { ...(conMapa.mapa || {}), rastro: ["L1"], posicion: "L1", ruta: undefined, lugares: { L1: sitio("L1", "Molino de Harnsel", 560), L2: sitio("L2", "Vado Hueco", 594) } };
r = await turno({ base: conMapa, accion: "Salimos ahora mismo hacia el Vado.", decisiones: ['{"acciones":[{"accion":"viajar","datos":{"horas":0.5,"ritmo":"normal","terreno":"camino"}},{"accion":"ubicacion","datos":{"lugar":"Vado Hueco"}}]}'] });
const horas = (r.estado.partida.reloj.segundos - conMapa.reloj.segundos) / 3600;
t(horas >= 7 && horas < 8 && r.estado.partida.mapa.posicion === "L2", "el viaje dura lo que dice el mapa y el grupo llega", `${horas.toFixed(2)} h ${r.estado.partida.mapa.posicion}`);

// Combate: el golpe declarado no se queda sin tirar, y las reacciones salen en su momento (pasó en partida real: solo atacaban los enemigos)
const pgC = await b.newPage(); await pgC.addInitScript({ path: MOCK }); await pgC.goto("file://" + S + "/mesa-de-velmora.html"); await pgC.waitForTimeout(500);
const pelea = await pgC.evaluate((p) => {
  const V = window.Velmora, f = (a, d) => { const r = V.ejecutar(a, d, p); if (r.error) throw new Error(a + ": " + r.contenido); };
  delete p.combate; p.jefes = {}; delete p.plano;
  const pj = Object.values(p.personajes).find((x) => x.jugador === "Ana"); pj.pv = pj.pv_max = 80; pj.condiciones = [];
  const e1 = "Matón gris", e2 = "Matón pardo";
  f("iniciativa", { participantes: [pj.nombre], pnj: [e1, e2].map((nombre) => ({ nombre, bono_ataque: 4, ca: 12, pv: 500 })) });
  p.combate.orden = [pj.nombre, e1, e2].map((nombre, i) => ({ nombre, total: 20 - i }));
  f("plano", { escena: "un patio", poner: [{ nombre: pj.nombre, tipo: "pj" }, { nombre: e1, tipo: "pnj", ref: pj.nombre, direccion: "N", metros: 1.4 }, { nombre: e2, tipo: "pnj", ref: pj.nombre, direccion: "S", metros: 1.4 }] });
  return { p, pj: pj.nombre, e1, e2, arma: pj.manos?.principal || "Espada larga" };
}, partida);
await pgC.close();
const J = (acciones) => JSON.stringify({ acciones: acciones.map(([accion, datos]) => ({ accion, datos })) });
const avisosDe = (x) => x.turnos.flatMap((y) => y.avisos || []).map((y) => y.texto).filter((y) => / → .*d20/.test(y.split("\n").join(" ")));
const deEnemigo = ["atacar", { atacante: pelea.e2, objetivo: pelea.pj, dano: "1d4" }];
const suyo = ["atacar", { atacante: pelea.pj, objetivo: pelea.e1, arma: pelea.arma, dano: "1d8+3" }];
r = await turno({ base: pelea.p, accion: `Ataco a ${pelea.e1} con la espada`, decisiones: [J([deEnemigo]), J([suyo, deEnemigo])] });
let av = avisosDe(r);
t(r.sec.map((x) => x.tipo).join(",") === "decidir,decidir,narrar" && r.sec[1].texto.includes("FALTA TIRAR"), "si solo atacó el enemigo, se pide el golpe del jugador", r.sec.map((x) => x.tipo).join(","));
t(av.length === 2 && av.some((x) => x.includes(`${pelea.pj} → `)), "su golpe se tira y el del enemigo no se repite", av.join(" | "));
r = await turno({ base: pelea.p, accion: `Ataco a ${pelea.e1} con la espada`, decisiones: [J([suyo, deEnemigo])] });
t(r.sec.map((x) => x.tipo).join(",") === "decidir,narrar", "si ya se tiró, no se gasta otra llamada", r.sec.map((x) => x.tipo).join(","));
r = await turno({ base: pelea.p, accion: `Ataco a ${pelea.e2} con la espada`, decisiones: [J([["atacar", { ...suyo[1], objetivo: pelea.e2 }], ["plano", { mover: [{ nombre: pelea.e1, direccion: "N", metros: 6 }] }], deEnemigo]), J([["atacar", { atacante: pelea.pj, objetivo: pelea.e1, arma: pelea.arma, dano: "1d8+3", reaccion: true }]])] });
av = avisosDe(r);
t(r.sec[1]?.texto.includes("REACCIÓN AHORA") && av.length === 3 && /\(reacción\)/.test(av[1]) && av[2].includes(`${pelea.e2} → `), "el ataque de oportunidad se tira en su momento, antes de lo que sigue", av.join(" | "));
r = await turno({ base: pelea.p, accion: "Espero en guardia", decisiones: [J([deEnemigo])], progs: { u1: { jid: "u1", nombre: "Ana", reaccion: "Si me atacan, me cubro con el escudo", reaccionAsalto: 1, ronda: 1, texto: "", ts: 1 } } });
av = avisosDe(r);
t(av.length === 1 && /desventaja/.test(av[0]), "la reacción escrita «me cubro» da desventaja a ese ataque", av.join(" | "));

const flojo = JSON.parse(JSON.stringify(pelea.p)); flojo.combate.pnj[pelea.e2].bono_ataque = -10; // siempre falla
r = await turno({ base: flojo, accion: "Espero en guardia", decisiones: [J([deEnemigo]), J([["atacar", { atacante: pelea.pj, objetivo: pelea.e2, arma: pelea.arma, dano: "1d8+3" }]])], progs: { u1: { jid: "u1", nombre: "Ana", reaccion: "Parar el golpe y devolver con una estocada", reaccionAsalto: 1, ronda: 1, texto: "", ts: 1 } } });
av = avisosDe(r);
t(av.length === 2 && /desventaja/.test(av[0]) && /\(reacción\)/.test(av[1]), "«parar y devolver»: si el golpe falla, sale el contraataque", av.join(" | "));

r = await turno({ base: pelea.p, accion: `Ataco a ${pelea.e1} con la espada`, decisiones: [J([deEnemigo]), J([])] });
const sinHacer = r.turnos.flatMap((y) => y.avisos || []).map((y) => y.texto).filter((x) => x.startsWith("⏸️"));
t(sinHacer.length === 1 && sinHacer[0].includes(pelea.pj), "si el DM no llega a tirar el golpe declarado, la mesa ve el aviso", sinHacer.join(" | "));

r = await turno({ base: pelea.p, accion: `Ataco a ${pelea.e1} con la espada y me pongo a cubierto tras la columna`, decisiones: [J([suyo, ["atacar", { ...deEnemigo[1], a_distancia: true, cobertura: undefined }]])] });
const cubre = r.turnos.flatMap((y) => y.avisos || []).map((y) => y.texto).join("\n");
t(/🛡 Aldo se pone a cubierto tras la columna/.test(cubre), "«me pongo a cubierto» queda anotado aunque el DM no lo pida, y la mesa lo ve", cubre);

const pareja = JSON.parse(JSON.stringify(pelea.p)), dos = Object.values(pareja.personajes).find((x) => x.nombre !== pelea.pj);
Object.assign(dos, { pv: 80, pv_max: 80, condiciones: [] }); pareja.personajes[pelea.pj].manos = { principal: pelea.arma, secundaria: "Escudo" };
r = await turno({ base: pareja, accion: `Ataco a ${pelea.e1} con la espada y cubro a ${dos.nombre} con el escudo`, decisiones: [J([suyo, ["atacar", { atacante: pelea.e2, objetivo: dos.nombre, dano: "1d4" }]])] });
const escudo = r.turnos.flatMap((y) => y.avisos || []).map((y) => y.texto).join("\n");
t(/cruza el escudo para cubrir a/.test(escudo) && /desventaja/.test(escudo), "«cubro a … con el escudo» da desventaja al golpe contra el compañero", escudo);

const ponzona = JSON.parse(JSON.stringify(pelea.p)); ponzona.personajes[pelea.pj].inventario.push("Veneno (x2)"); ponzona.personajes[pelea.pj].manos = { principal: pelea.arma };
r = await turno({ base: ponzona, accion: `Enveneno mi arma y ataco a ${pelea.e1}`, decisiones: [J([suyo])] });
const untada = r.turnos.flatMap((y) => y.avisos || []).map((y) => y.texto).join("\n");
t(/unta .* con Hiel de Víbora Gris/.test(untada), "«enveneno mi arma» unta aunque el DM lo olvide", untada);

await b.close();
console.log("errores de página:", erroresPagina);
process.exit(fallos || erroresPagina ? 1 : 0);
