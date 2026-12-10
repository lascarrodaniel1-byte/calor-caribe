// Optimización de uso (docs/OPTIMIZACION.md §10): reglas por situación (P1), creación con el prompt típico (P2), catálogo por fases y recorte de avisos (Q3).
// «Imprescindibles»: en cuanto la situación aparece en el estado, la regla COMPLETA está en el prompt de ese turno (el DM no necesita consultarla); sin la situación, no viaja.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { sistemaWeb, catalogoCompacto, consultarReglas, ACCIONES_DE_CLASE } from "../../src/prompt-web.ts";
import { mesaParaPrompt } from "../../src/navegador.ts";
import { ACCIONES_POR_FASE, OPTIMIZACION_USO, SITUACIONES, accionesActivas, situacionesActivas, situacionesDeMesa } from "../../src/fases.ts";
import { REGLAS_NAVES } from "../../src/naves.ts";
import { REGLAS_AGUA } from "../../src/agua.ts";
import { REGLAS_ENFERMEDADES } from "../../src/enfermedades.ts";
import { REGLAS_TRAMPAS } from "../../src/trampas.ts";
import { REGLAS_MONTURA } from "../../src/montura.ts";
import { REGLAS_GUARIDA } from "../../src/guarida.ts";
import { CLASES } from "../../src/mundo.ts";
import { finales, validarFicha, textoFicha, DATOS_FORMULARIO, type DatosFicha } from "../../src/formulario.ts";
import { herramientas } from "../../src/herramientas.ts";
import { readFileSync } from "node:fs";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const REGLAS = { naves: REGLAS_NAVES, agua: REGLAS_AGUA, enfermedades: REGLAS_ENFERMEDADES, trampas: REGLAS_TRAMPAS, montura: REGLAS_MONTURA, guarida: REGLAS_GUARIDA } as const;
const ATR = { fue: 14, des: 14, con: 14, int: 10, sab: 12, car: 10 };

function mesa(clases: [string, string][] = [["Mercenario del Cuervo", "Humano del Faro"], ["Cazador de Brujas", "Humano del Faro"]]) {
  const p = nuevaPartida(); normalizarPartida(p);
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  clases.forEach(([c, r], i) => E("guardar_personaje", { don_arcano: false, nombre: `P${i}`, jugador: `J${i}`, raza: r, clase: c, nivel: 3, pv_max: 30, ca: 13, atributos: ATR, inventario: ["Espada larga", "Daga"], ...(r === "Humano del Faro" ? { dote: "Terco" } : {}) }));
  return { p, E };
}
/** Lo que la página arma para un turno: prompt fijo y catálogo con la regla de la mesa. */
const turno = (p: any, sinFicha = false) => { const m = mesaParaPrompt(p, sinFicha); return { m, sistema: sistemaWeb(m.clases, m.mesa), catalogo: catalogoCompacto(m.clases, m.mesa) }; };

// ---- 1. Sin ninguna situación: nada de esas reglas viaja, y una línea fija remite a consultar_reglas
{
  const { p } = mesa();
  t(situacionesActivas(p).length === 0 && situacionesDeMesa(p).length === 0, "una mesa normal no tiene ninguna situación activa");
  const { sistema } = turno(p);
  for (const s of SITUACIONES) t(!sistema.includes(REGLAS[s]), `sin ${s}: la regla completa no viaja (${REGLAS[s].length} car.)`);
  t(/Reglas de situación que ahora no están en juego/.test(sistema) && SITUACIONES.every((s) => sistema.includes(`"${s}"`) || sistema.includes(`|"${s}"`) || sistema.includes(`${s}`)) && /consultar_reglas \{tema: "naves"\|"agua"\|"enfermedades"\|"trampas"\|"montura"\|"guarida"\}/.test(sistema), "una línea fija remite a consultar_reglas con los seis temas");
  const completo = sistemaWeb(["Mercenario del Cuervo", "Cazador de Brujas"], { situaciones: SITUACIONES });
  const total = SITUACIONES.reduce((a, s) => a + REGLAS[s].length, 0);
  t(completo.length - sistema.length > total - 400 && sistema.length < completo.length, "el ahorro es el de las seis reglas menos la línea fija", `${completo.length} → ${sistema.length} (−${completo.length - sistema.length}; reglas ${total})`);
  for (const s of SITUACIONES) t(consultarReglas(s) === REGLAS[s], `consultar_reglas {tema: "${s}"} devuelve la regla completa`);
  const TODAS = CLASES.map((c) => c.nombre);
  const ref = sistemaWeb(), conTodo = sistemaWeb(TODAS, { situaciones: SITUACIONES }), sinSit = sistemaWeb(TODAS);
  t(SITUACIONES.every((s) => !ref.includes(REGLAS[s])) && ref.length <= 67600, "sin argumentos (prompt de referencia): sin reglas de situación y ≤ 67.600", String(ref.length));
  t(SITUACIONES.every((s) => conTodo.includes(REGLAS[s])), "con las seis situaciones (SITUACIONES) van todas las reglas");
  // Presupuestos: el de referencia sigue en 67.600 (ahora con margen de verdad); el peor caso (todas las clases y las seis situaciones a la vez, que no ocurre en una mesa real) ≤ 70.000.
  t(sinSit.length <= 67600 - 5000, "todas las clases con el Cantor completo y sin situaciones: más de 5.000 car. de margen bajo 67.600 (para las runas del Flagelante y la fase 3 del Bardo)", `${sinSit.length} (margen ${67600 - sinSit.length})`);
  t(conTodo.length <= 70000, "peor caso (todas las clases + las seis situaciones): ≤ 70.000", String(conTodo.length));
}

// ---- 2. Imprescindibles por tema: en cuanto la situación está en el estado, la regla COMPLETA va en el prompt de ese turno
{
  const casos: [string, (m: ReturnType<typeof mesa>) => void][] = [
    ["naves", ({ E }) => { const r = E("nave", { accion: "crear", nave: "La Gaviota", tipo: "bote" }); t(!r.error, "(nave creada)", String(r.contenido).slice(0, 80)); }],
    ["agua", ({ p }) => { (p.personajes.P0 as any).condiciones.push("sumergido (aire 5)"); }],
    ["enfermedades", ({ p }) => { (p.personajes.P0 as any).enfermedades = [{ id: "fiebre_de_los_pantanos", etapa: "incubando", t: 99999, exitos: 0, fallos: 0 }]; }],
    ["trampas", ({ E }) => { const r = E("trampa", { accion: "colocar", nombre: "Foso", cd_detectar: 12, cd_desarmar: 12, efecto: { nombre: "Foso", descripcion: "Un foso con estacas", salvacion: "des", cd: 12, dano: "2d6", tipo_dano: "perforante" } }); t(!r.error, "(trampa colocada)", String(r.contenido).slice(0, 100)); }],
    ["montura", ({ p }) => { (p.personajes.P0 as any).montura = { nombre: "Ceniza", control: "controlada", grande: true }; }],
    ["guarida", ({ E }) => { E("aparecer_criatura", { nombre: "Vaskar, el Lobo del Eclipse" }); }],
  ];
  for (const [s, crear] of casos) {
    const m = mesa(); crear(m);
    const activas = situacionesActivas(m.p as any);
    t(activas.includes(s as any), `${s}: la situación aparece en el estado`, activas.join(","));
    const { sistema, catalogo } = turno(m.p);
    t(sistema.includes((REGLAS as any)[s]), `${s}: la regla COMPLETA está en el prompt de ese turno (el DM no necesita consultarla)`);
    const otras = SITUACIONES.filter((x) => x !== s && !activas.includes(x));
    t(otras.every((x) => !sistema.includes(REGLAS[x])), `${s}: las demás situaciones siguen sin viajar`, otras.join(","));
    const linea = /Reglas de situación que ahora no están en juego\n[^\n]*/.exec(sistema)?.[0] ?? "";
    t(!linea.includes(`(${s},`) && !new RegExp(`[(, ]${s}[,)]`).test(linea.split("\n")[1] ?? ""), `${s}: la línea fija ya no lo nombra entre las ausentes`, linea.slice(-120));
    t(accionesActivas(m.p as any).length > 0 && /^- /m.test(catalogo), `${s}: el catálogo sigue completo para lo activo`);
  }
}

// ---- 3. Pegajosas: lo ya visto sigue cargado (el prefijo cambia una vez por situación, no al aparecer y al desaparecer)
{
  const m = mesa(); m.E("nave", { accion: "crear", nave: "La Gaviota", tipo: "bote" });
  t((m.p.situacionesVistas ?? []).includes("naves"), "ejecutar anota la situación vista");
  const antes = turno(m.p).sistema;
  delete (m.p as any).naves; // la nave desaparece
  t(!situacionesActivas(m.p).includes("naves"), "(la nave ya no está en el estado)");
  t(turno(m.p).sistema === antes && antes.includes(REGLAS_NAVES), "pegajosa: sin la nave, el prompt es idéntico byte a byte (la caché no se rompe) y la regla sigue");
  OPTIMIZACION_USO.situacionesPegajosas = false;
  t(!turno(m.p).sistema.includes(REGLAS_NAVES), "con situacionesPegajosas = false, desaparece con la situación");
  OPTIMIZACION_USO.situacionesPegajosas = true;
  t(turno(mesa().p).sistema.includes(REGLAS_NAVES) === false, "una mesa nueva (sin historia) no la lleva");
}

// ---- 4. El interruptor: apagado, el prompt es el de antes (completo)
{
  const { p } = mesa();
  const ref = sistemaWeb(["Mercenario del Cuervo", "Cazador de Brujas"], { situaciones: SITUACIONES });
  OPTIMIZACION_USO.reglasPorSituacion = false;
  t(turno(p).sistema === ref, "reglasPorSituacion = false: el prompt vuelve a ser el completo de las clases de la mesa");
  OPTIMIZACION_USO.reglasPorSituacion = true;
  t(turno(p).sistema.length < ref.length, "…y encendido ahorra");
  OPTIMIZACION_USO.catalogoPorFases = false;
  t(turno(p).catalogo === catalogoCompacto(["Mercenario del Cuervo", "Cazador de Brujas"]), "catalogoPorFases = false: el catálogo vuelve a ser el de antes");
  OPTIMIZACION_USO.catalogoPorFases = true;
}

// ---- 5. P2: la creación usa el prompt típico (clases de las fichas que ya hay) y todas las clases se pueden crear
{
  const vacia = nuevaPartida(); normalizarPartida(vacia);
  const m0 = mesaParaPrompt(vacia, true);
  t(Array.isArray(m0.clases) && m0.clases.length === 0, "sin ninguna ficha y con jugadores sin personaje: clases [] (antes undefined = todas)");
  const s0 = sistemaWeb(m0.clases, m0.mesa), todas = sistemaWeb();
  t(s0.length < todas.length - 14000, "el prompt de creación pesa mucho menos que el completo", `${todas.length} → ${s0.length}`);
  t(/Reglas de clases que ahora no están en la mesa/.test(s0) && /consultar_reglas \{tema: "clase", nombre: "<clase>"\}/.test(s0), "remite a consultar_reglas {tema: clase} para las clases aún no elegidas");
  for (const c of ["Cantor de Pira", "Segador", "Flagelante", "Barbero-Cirujano"]) t(s0.includes(c) && /no están en la mesa/.test(s0), `${c}: nombrada en la lista corta y consultable`);
  t(catalogoCompacto(m0.clases, m0.mesa).length < catalogoCompacto().length - 4000, "el catálogo de creación también va recortado", `${catalogoCompacto().length} → ${catalogoCompacto(m0.clases, m0.mesa).length}`);
  // con una ficha hecha y otro jugador aún sin ficha: las clases son las de las fichas
  const { p } = mesa([["Segador", "Humano del Faro"]]);
  const m1 = mesaParaPrompt(p, true);
  t(m1.clases?.join() === "Segador", "con una ficha y otro jugador sin ficha: las clases son las de las fichas que hay");
  t(sistemaWeb(m1.clases, m1.mesa).includes(consultarReglas("clase", "Segador")), "…y las reglas de esa clase van enteras");
  OPTIMIZACION_USO.creacionTipica = false;
  const m2 = mesaParaPrompt(vacia, true), m3 = mesaParaPrompt(p, true);
  t(m2.clases === undefined && m3.clases === undefined, "creacionTipica = false: como antes (undefined = todas las clases y el catálogo completo)");
  OPTIMIZACION_USO.creacionTipica = true;

  // el formulario valida y guardar_personaje guarda cualquier clase aunque sus reglas no estén en el prompt
  const base: Omit<DatosFicha, "clase"> = { nombre: "Nuevo", jugador: "Ana", genero: "Femenino", raza: "Elfo Marchito", veterania: "curtido", personalidad: ["sereno"], base: { fue: 12, des: 14, con: 13, int: 10, sab: 8, car: 15 }, metodo: "estandar", tipo: "", linaje: "", trasfondo: "Cuenta aquí quién fue su personaje y qué busca ahora.", extra: "" };
  for (const c of CLASES) {
    const f: DatosFicha = { ...base, clase: c.nombre, ...(c.nombre === "Hechicero" ? { tipo: DATOS_FORMULARIO.tipos[0].id, linaje: "noble" } : {}), ...(c.nombre === "Cantor de Pira" ? { instrumento: "Zanfona", pericias: ["persuasion", "engano"] } : {}) };
    const errores = validarFicha(f);
    t(errores.length === 0 && /FICHA DE PERSONAJE/.test(textoFicha(f)), `${c.nombre}: el formulario valida y arma la ficha para el DM con el prompt de creación`, errores.join(" | ").slice(0, 120));
    const q = nuevaPartida(); normalizarPartida(q); const fin = finales(f);
    const r = ejecutar("guardar_personaje", { don_arcano: false, nombre: "Nuevo", jugador: "Ana", raza: f.raza, clase: c.nombre, nivel: 1, pv_max: 12, ca: 12, atributos: fin, inventario: ["Daga"], ...(c.nombre === "Hechicero" ? { tipos_magia: [DATOS_FORMULARIO.tipos[0].id], linaje: "noble" } : {}), ...(c.nombre === "Cantor de Pira" ? { instrumento: "Zanfona", pericias: ["persuasion", "engano"] } : {}) }, q);
    t(!r.error && !!q.personajes.Nuevo, `${c.nombre}: guardar_personaje la guarda`, String(r.contenido).slice(0, 100));
    // y desde el turno siguiente su regla viaja (si la tiene)
    const tras = turno(q).sistema;
    const propia = consultarReglas("clase", c.nombre).split("\n").slice(0, 3).join("\n"); // la consulta añade, en algunas clases, el anexo de armadura (solo consultable)
    if (!/^Indica la clase/.test(propia)) t(tras.includes(propia), `${c.nombre}: ya guardada, sus reglas van enteras en el prompt del turno siguiente`);
  }
}

// ---- 6. Catálogo por fases: esquema completo solo de lo usado o activo; el resto, por nombre
{
  const { p, E } = mesa();
  const base = turno(p), full = catalogoCompacto(["Mercenario del Cuervo", "Cazador de Brujas"]);
  const firma = (cat: string, a: string) => new RegExp(`^- ${a}\\(`, "m").test(cat);
  const aparte = (cat: string) => /Acciones poco frecuentes \(sin firma[^\n]*: ([^\n]*)\./.exec(cat)?.[1] ?? "";
  t(ACCIONES_POR_FASE.every((a) => herramientas.some((h) => h.name === a)), "todas las acciones de la lista de fases existen");
  const activasHoy = accionesActivas(p as any);
  t(base.catalogo.length < full.length - 2500, "el catálogo por fases es bastante más corto que el completo", `${full.length} → ${base.catalogo.length}`);
  for (const a of ACCIONES_POR_FASE) {
    const activa = activasHoy.includes(a);
    t(activa ? firma(base.catalogo, a) : (!firma(base.catalogo, a) && aparte(base.catalogo).split(", ").includes(a)), `${a}: ${activa ? "activa, con su firma" : "sin usar ni situación, solo por nombre"}`);
  }
  t(/consultar_reglas \{tema: "accion", nombre\}/.test(base.catalogo.split("Acciones poco frecuentes")[1] ?? ""), "la línea por nombre dice cómo pedir el esquema la primera vez");
  // el esquema sigue accesible por consultar_reglas y todas las acciones existen para el motor (el enum de la herramienta usa todos los nombres)
  for (const a of ACCIONES_POR_FASE) t(/Esquema:/.test(consultarReglas("accion", a)), `consultar_reglas accion ${a} devuelve el esquema`);
  t(herramientas.length >= 88 && ACCIONES_POR_FASE.every((a) => herramientas.some((h) => h.name === a)), "la herramienta motor sigue ofreciendo todos los nombres (las herramientas no se tocan)");
  const web = readFileSync(new URL("../../web/artifact.template.html", import.meta.url), "utf8");
  t(/NOMBRES_ACCIONES/.test(web) && /enum: NOMBRES_ACCIONES/.test(web), "el enum de `motor` en la página sigue siendo NOMBRES_ACCIONES (todos los nombres)");
  // al usar una acción de la lista, su esquema se queda en el catálogo (pegajoso)
  const r = E("sal", { accion: "ver" });
  t((p.accionesUsadas ?? []).includes("sal"), "ejecutar anota la acción poco frecuente usada", JSON.stringify(p.accionesUsadas));
  void r;
  t(firma(turno(p).catalogo, "sal") && !aparte(turno(p).catalogo).split(", ").includes("sal"), "una acción ya usada pasa a llevar su firma completa");
  // una situación activa también trae su acción
  E("nave", { accion: "crear", nave: "La Gaviota", tipo: "bote" });
  t(firma(turno(p).catalogo, "nave"), "con una nave en el estado, la acción nave lleva su firma");
  // acciones de clase: la regla anterior sigue funcionando junto a la nueva
  const sinClase = turno(mesa().p).catalogo;
  t(Object.entries(ACCIONES_DE_CLASE).filter(([c]) => c !== "Cazador de Brujas").flatMap(([, a]) => a).every((a) => !firma(sinClase, a)) && firma(sinClase, "papeles"), "las acciones de las clases ausentes siguen por nombre (y las de la clase presente llevan firma)");
  OPTIMIZACION_USO.catalogoPorFases = false;
  t(firma(turno(p).catalogo, "trampa"), "catalogoPorFases = false: vuelve el catálogo completo");
  OPTIMIZACION_USO.catalogoPorFases = true;
}

console.log(`${ok} ok, ${mal} fallas`);
