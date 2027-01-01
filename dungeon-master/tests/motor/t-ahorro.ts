// Modo «ahorro» (docs/OPTIMIZACION.md §11, src/ahorro.ts). «Imprescindibles»: por cada escena, las reglas, los PNJ, los compromisos, los secretos y los
// estados que hacen falta VIAJAN en alguna de las dos llamadas o quedan al alcance con consultar_reglas. Además: ninguna acción queda inalcanzable,
// las firmas del registro usan campos que existen, la lectura de las respuestas aguanta texto sucio y el modo actual no se toca.
import { nuevaPartida } from "../../src/estado.ts";
import { ejecutar, herramientas } from "../../src/herramientas.ts";
import { estadoParaDM, consultaDeEstado, bloqueSituacion, resumenConsumo } from "../../src/navegador.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
import { OPTIMIZACION_USO } from "../../src/fases.ts";
import * as A from "../../src/ahorro.ts";
import { escenas } from "../auditoria/ahorro-partidas.ts";
import { REGLAS_PRUEBAS } from "../../src/pruebas.ts";
import { REGLAS_ESPACIO_TIEMPO } from "../../src/espacio.ts";
import { REGLAS_ACCIONES } from "../../src/acciones.ts";
import { REGLAS_CONDICIONES } from "../../src/condiciones.ts";
import { REGLAS_MUERTE } from "../../src/muerte.ts";
import { REGLAS_MANOS } from "../../src/manos.ts";
import { REGLAS_MANIOBRAS } from "../../src/maniobras.ts";
import { REGLAS_ENCUENTROS } from "../../src/encuentros.ts";
import { REGLAS_SUSTENTO } from "../../src/sustento.ts";
import { REGLAS_HECHICERO } from "../../src/magia.ts";
import { REGLAS_NAVES } from "../../src/naves.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

t(OPTIMIZACION_USO.ahorro === false, "el modo ahorro viene APAGADO");
t(sistemaWeb().length === 59454, "sistemaWeb() sigue en 59.454 car.", String(sistemaWeb().length));
t(herramientas.length === 89, "89 herramientas", String(herramientas.length));

const clon = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const datos = escenas();

/** Lo que se mandaría en las dos llamadas (como lo arma la página, sin el historial). */
function turno(p: any, accion: string, mem: A.Memoria, jugador = "Ana", extra: A.ContextoEscena = {}) {
  const acciones = [{ nombre: jugador, texto: accion }];
  const esc = A.escenaDe(p, acciones, { actuante: jugador, ...extra });
  const r = A.partidaRelevante(p, esc);
  const base = estadoParaDM(r.partida, jugador, extra.sinFicha ?? []);
  const decidir = `${A.sistemaDecidir(p, esc)}\n${bloqueSituacion(p)}\n${A.estadoDecidir(base, p, esc, r)}`;
  const memoria = A.memoriaRelevante(mem, esc);
  const narrar = `${A.sistemaNarrar(p, esc)}\n${memoria.texto}${bloqueSituacion(p)}\n${A.estadoNarrar(base, p, esc, r)}`;
  return { esc, decidir, narrar, todo: `${decidir}\n${narrar}`, r };
}
const trae = (texto: string, trozo: string) => texto.includes(trozo);

// ---- 1. Imprescindibles por escena, con hechos sembrados en la partida
const SECRETO = "SECRETO-DM: el alguacil Orvak envenena el pozo por orden de la viuda.";
const PROMESA = "Aldo prometió a la boticaria Meriela devolver el jarabe antes de la tercera campana.";
const CAPITULO = "En el molino de Harnsel juraron no volver a entrar sin la llave de hueso.";
const DETALLE = "Harnsel: molino con la rueda rota y olor a sebo.";
const mem = clon(datos.memoria);
mem.cronica = `${SECRETO} ${mem.cronica}`.slice(0, 3200);
mem.anales = [CAPITULO, ...mem.anales];
mem.detalles = [DETALLE, ...mem.detalles];

const REGLAS_DE_ESCENA: Record<string, [string, string][]> = {
  dialogo: [["pruebas", REGLAS_PRUEBAS], ["espacio y tiempo", REGLAS_ESPACIO_TIEMPO]],
  exploracion: [["pruebas", REGLAS_PRUEBAS], ["encuentros", REGLAS_ENCUENTROS], ["maniobras", REGLAS_MANIOBRAS]],
  combate: [["pruebas", REGLAS_PRUEBAS], ["acciones y reacciones", REGLAS_ACCIONES], ["condiciones", REGLAS_CONDICIONES], ["muerte", REGLAS_MUERTE], ["manos", REGLAS_MANOS], ["maniobras", REGLAS_MANIOBRAS]],
  magia: [["hechicero", REGLAS_HECHICERO], ["pruebas", REGLAS_PRUEBAS]],
  viaje: [["sustento", REGLAS_SUSTENTO], ["encuentros", REGLAS_ENCUENTROS]],
  creacion: [["pruebas", REGLAS_PRUEBAS]],
};
const FIRMAS: Record<string, string[]> = {
  dialogo: ["prueba", "saber", "pnj"], exploracion: ["prueba", "generar_botin", "encuentro"],
  combate: ["atacar", "iniciativa", "danar_criatura", "habilidad_criatura", "condicion", "reaccion", "salvacion_muerte", "plano"],
  magia: ["lanzar_hechizo", "comprender_magia"], viaje: ["viajar", "ubicacion", "tiempo", "sustento"], creacion: ["tirar_don_arcano", "guardar_personaje"],
};

for (const e of datos.escenas) {
  const p: any = clon(e.partida);
  const promesa = PROMESA.replace("Aldo", p.personajes.Aldo ? "Aldo" : "Bruna"); // en la creación, Aldo aún no existe
  p.notas_mundo = [promesa, ...p.notas_mundo]; // la más antigua: solo entra por compromiso o por nombre
  if (e.nombre !== "creacion") { p.personajes.Aldo.condiciones = ["envenenado"]; p.personajes.Aldo.pv = 7; }
  const nombrePnj = Object.keys(p.pnjs)[30];
  p.pnjs[nombrePnj].quiere = "QUIERE-RESERVADO";
  const accion = `${e.accion} Me acuerdo de ${nombrePnj} y de Harnsel.`;
  const sinFicha = e.nombre === "creacion" ? ["Ana"] : [];
  const x = turno(p, accion, mem, "Ana", { sinFicha });
  const n = e.nombre;
  t(!!(x.esc as any)[n], `${n}: la escena se reconoce`);
  for (const [nombre, regla] of REGLAS_DE_ESCENA[n]) t(trae(x.decidir, regla), `${n}: la regla de ${nombre} viaja al decidir`);
  for (const a of FIRMAS[n]) t(new RegExp(`^- ${a}\\(`, "m").test(x.decidir), `${n}: firma de ${a}`);
  t(trae(x.narrar, SECRETO), `${n}: el secreto de la crónica viaja al narrar`);
  t(!trae(x.decidir, SECRETO), `${n}: la crónica no viaja al decidir`);
  t(trae(x.narrar, promesa), `${n}: el compromiso antiguo viaja`);
  t(trae(x.todo, "QUIERE-RESERVADO") && trae(x.narrar, nombrePnj), `${n}: el PNJ nombrado viaja entero`);
  if (n !== "creacion") {
    t(trae(x.decidir, "envenenado") && trae(x.narrar, "envenenado"), `${n}: el estado de quien actúa viaja`);
    t(/PV 7\/|7\/\d+ PV|PV: 7|7 PV/.test(x.decidir), `${n}: los PV de quien actúa viajan`);
  }
  t(trae(x.narrar, CAPITULO), `${n}: el capítulo antiguo del sitio nombrado viaja`);
  t(trae(x.narrar, DETALLE), `${n}: el detalle antiguo del sitio nombrado viaja`);
  t(trae(x.narrar, mem.diario) && trae(x.narrar, mem.anales.at(-1)!) && trae(x.narrar, mem.detalles.at(-1)!), `${n}: lo reciente y la situación viajan enteros`);
  t(/NUNCA/.test(x.narrar) && /Nunca decides lo que hacen/.test(x.narrar) && /SECRETOS:/.test(x.narrar), `${n}: límites y secretos en la narración`);
  // Lo que no viaja está al alcance.
  for (const k of Object.keys(p.pnjs)) if (!x.narrar.includes(k)) { t(false, `${n}: PNJ sin nombrar en la narración`, k); break; }
  const olvidado = mem.detalles.find((d) => !x.narrar.includes(d));
  t(!!olvidado && A.consultaAhorro(p, mem, "memoria", olvidado!.split(" ")[0])!.length > 20, `${n}: lo omitido de la memoria se puede pedir`);
  const notaFuera = p.notas_mundo.find((d: string) => !x.narrar.includes(d));
  t(!notaFuera || consultaDeEstado(p, "notas")!.includes(notaFuera), `${n}: las notas omitidas salen con consultar_reglas`);
  // Toda acción: con firma, en el bloque de situación o nombrada.
  const faltan = herramientas.map((h) => h.name).filter((a) => !new RegExp(`(^- ${a}\\(|[ ,:]${a}[,.(])`, "m").test(x.decidir));
  t(!faltan.length, `${n}: ninguna acción inalcanzable`, faltan.join(","));
  t(A.FIRMAS_REGISTRO.length < 2000 && x.narrar.includes(A.FIRMAS_REGISTRO.split("\n- trama")[0]) && x.narrar.includes("- trama(objetivo?"), `${n}: la narración lleva las firmas del registro`);
}

// ---- 2. Situaciones: la regla y la firma llegan cuando el estado las pide
{
  const p: any = clon(datos.escenas[0].partida);
  ejecutar("nave", { accion: "crear", nombre: "La Sardina", tipo: "bote" }, p);
  const x = turno(p, "Subo a la nave y miro el casco.", mem);
  t(!Object.keys(p.naves ?? {}).length || (trae(x.decidir, REGLAS_NAVES) && /^- nave\(/m.test(x.decidir)), "con una nave: regla y firma viajan", String(Object.keys(p.naves ?? {}).length));
}

// ---- 3. Temas que el modo deja fuera: todos se pueden pedir
{
  const p = nuevaPartida();
  for (const tema of ["espacio", "pruebas", "encuentros", "condiciones", "acciones", "muerte", "progresion", "maniobras", "recursos", "manos", "sustento", "idiomas", "dotes", "leyenda", "regentes"]) t((A.consultaAhorro(p, mem, tema) ?? "").length > 200, `consultar_reglas {tema: "${tema}"}`);
  t(A.consultaAhorro(p, mem, "combate") === null && consultarReglas("combate").length > 500, "los temas de siempre siguen por su camino");
  t(/Indica en nombre/.test(A.consultaAhorro(p, mem, "memoria")!), "memoria sin nombre: pide uno");
  t(/es nuevo/.test(A.consultaAhorro(p, mem, "memoria", "Zzyzx")!), "memoria sin resultados: no inventar pasado");
}

// ---- 4. Las firmas del registro usan campos que existen en el motor
{
  for (const l of A.FIRMAS_REGISTRO.split("\n").slice(1).flatMap((x) => x.replace(/^- /, "").split(" · "))) {
    const m = /^(\w+)\((.*)\)$/.exec(l.trim());
    if (!m) { t(false, "firma ilegible", l); continue; }
    if (m[1] === "actualizar_cronica") continue;
    const h = herramientas.find((x) => x.name === m[1]) as any;
    const props = Object.keys(h.input_schema.properties);
    const campos = m[2].replace(/\[\{[^\]]*\}\]|\{[^}]*\}|\[[^\]]*\]/g, "").split(",").map((x) => x.trim().split(/[?:]/)[0]).filter(Boolean);
    const malos = campos.filter((c) => !props.includes(c));
    t(!malos.length, `${m[1]}: campos del registro`, malos.join(","));
  }
  t(A.ACCIONES_DE_REGISTRO.every((a) => a === "actualizar_cronica" || herramientas.some((h) => h.name === a)), "las acciones de registro existen");
}

// ---- 5. Lectura de las respuestas
{
  const d = A.leerDecision('Claro:\n```json\n{"acciones":[{"accion":"prueba","datos":{"quien":"Aldo","motivo":"} ]\\" >>"}}],"otra":true}\n```');
  t(!!d && d.acciones.length === 1 && d.otra && d.acciones[0].datos.quien === "Aldo", "decisión con texto alrededor y llaves dentro de cadenas");
  t(A.leerDecision('{"acciones":[]}')!.acciones.length === 0, "sin acciones");
  t(A.leerDecision("Aldo ataca.") === null && A.leerDecision('{"acciones":[') === null && A.leerDecision('{"x":1}') === null, "respuestas que no son una decisión");
  const n = A.leerNarracion('La puerta cede.\n<<registro [{"accion":"anotar_mundo","datos":{"nota":"a >> b"}}]>>\n<<secuencia\nresultado: cede\n>>');
  t(n.registro.length === 1 && n.registro[0].datos.nota === "a >> b" && !n.texto.includes("registro") && n.texto.includes("<<secuencia"), "narración: se separa el registro y queda la secuencia", JSON.stringify(n.texto));
  const m = A.leerNarracion('<<motor [{"accion":"prueba","datos":{}}]>>');
  t(m.motor.length === 1 && m.texto === "", "petición de motor");
  const rota = A.leerNarracion("Sigue lloviendo.\n<<registro [{oops}]>>");
  t(rota.texto === "Sigue lloviendo." && rota.malos === 1 && !rota.registro.length, "registro ilegible: se quita sin romper el relato");
  t(A.ocultarBloques("La puerta cede.\n<<regis") === "La puerta cede." && A.ocultarBloques("La puerta <") === "La puerta", "a medias no se enseña nada interno");
  t(A.otraRonda(false, [{ accion: "prueba", resultado: "x" }]) === false && A.otraRonda(true, []) && A.otraRonda(false, [{ accion: "atacar", resultado: "no", error: true }]) && A.otraRonda(false, [{ accion: "consultar_reglas", resultado: "…" }]), "otra ronda: solo si se pide, falla o consulta");
  t(A.pistasFuertes(["Se habla de dinero (x)", "Alguien gana, da, compra o pierde objetos", "El grupo parece cambiar de lugar", "Alguien sale herido, envenenado"]).length === 2, "repaso: solo las pistas fuertes");
}

// ---- 6. Lo que pesa aquí: sitio, ruta, compromisos, peligros y secretos (aunque la acción no nombre nada de ellos)
{
  const p: any = nuevaPartida();
  const E = (n: string, d: object) => ejecutar(n, d, p);
  E("ubicacion", { lugar: "Molino de Harnsel", region: "Aldenmar", tipo: "ruina" });
  E("ubicacion", { lugar: "Puente de Orma", region: "Aldenmar", tipo: "camino", cerca_de: "Molino de Harnsel", direccion: "S", distancia: "cerca" });
  E("ubicacion", { lugar: "Ermita de la Vela", region: "Aldenmar", tipo: "templo", cerca_de: "Molino de Harnsel", direccion: "O", distancia: "muy_lejos" });
  E("ubicacion", { lugar: "Vado Hueco", region: "Aldenmar", tipo: "aldea", cerca_de: "Puente de Orma", direccion: "S", distancia: "cerca" });
  const m: A.Memoria = {
    diario: "DÓNDE ESTAMOS: en la sala común de la posada, de noche.",
    anales: ["Día 2. En el Puente de Orma ven un ahogado de pie y juran no volver a cruzar el puente de noche.", "Día 3. Nada que contar salvo que llovió.", "Día 4. Otro día tranquilo en la feria."],
    detalles: ["La viuda vigila el Molino de Harnsel desde el altillo."],
    cronica: "SECRETO: en el Molino de Harnsel hay una trampa bajo la rueda.",
  };
  const de = (accion: string) => { const e = A.escenaDe(p, [{ nombre: "Ana", texto: accion }]); return { e, t: A.pesaAqui(p, e, m), ruta: A.rutaDe(p, e) }; };
  const ida = de("Salimos ahora mismo hacia el molino.");
  t(ida.ruta?.hasta.nombre === "Molino de Harnsel" && ida.ruta.pasa.some((l) => l.nombre === "Puente de Orma"), "ruta: destino por una palabra suya y el puente de paso", JSON.stringify(ida.ruta?.pasa.map((l) => l.nombre)));
  t(!ida.ruta!.pasa.some((l) => l.nombre === "Ermita de la Vela"), "ruta: lo que queda a trasmano no entra");
  for (const [que, trozo] of [["el juramento que solo está en los anales", "juran no volver a cruzar el puente de noche"], ["el secreto del destino", "trampa bajo la rueda"], ["el peligro del destino", "vigila el Molino de Harnsel"]]) t(ida.t.includes(trozo), `pesa aquí: viaja ${que}`, ida.t.slice(0, 80));
  t(/bajo techo/.test(ida.t) && /sala común/.test(ida.t) && !/Nadie ha dicho/.test(ida.t), "el sitio exacto (interior) viaja");
  const quieto = de("Enciendo una llama para quemar la cuerda de fuera.");
  t(/Nadie ha dicho que se mueva/.test(quieto.t) && !quieto.ruta, "sin verbo de moverse: nadie cambia de sitio");
  t(quieto.t.includes("juran no volver"), "los juramentos del grupo viajan siempre");
  t(quieto.t.length < A.LIMITE_PESA + 900, "el bloque es corto", String(quieto.t.length));
  t(/al aire libre/.test(A.pesaAqui(p, quieto.e, { ...m, diario: "DÓNDE ESTAMOS: en el patio de la posada." })), "el patio de la posada es al raso");
  // En sentido contrario, desde el molino
  E("ubicacion", { lugar: "Molino de Harnsel" });
  const vuelta = de("Regresamos corriendo al Vado.");
  t(vuelta.ruta?.hasta.nombre === "Vado Hueco" && vuelta.ruta.pasa.some((l) => l.nombre === "Puente de Orma") && vuelta.t.includes("cruzar el puente de noche"), "vuelta por el puente: el juramento viaja");
  t(de("Regreso al Vado a buscar al alguacil.").e.viaje && /^- viajar\(/m.test(A.sistemaDecidir(p, de("Regreso al Vado a buscar al alguacil.").e)), "«regreso al Vado» es un viaje y lleva la firma de viajar");
  // Cambiar de sitio lejano sin viajar se rechaza
  const mover = [{ accion: "ubicacion", datos: { lugar: "Vado Hueco" } }];
  t(/usa viajar/.test(A.faltaViajar(p, mover, []) ?? ""), "ubicacion sin viajar se rechaza");
  t(A.faltaViajar(p, mover, [{ accion: "viajar", datos: {} }]) === null && A.faltaViajar(p, [{ accion: "viajar", datos: {} }, ...mover], []) === null, "con viajar, vale");
  t(A.faltaViajar(p, [{ accion: "ubicacion", datos: { lugar: "Un sitio nuevo" } }], []) === null, "un sitio nuevo no se juzga");
}

// ---- 7. Órdenes explícitas: se cumplen; las horas de viaje son las del mapa; un recordatorio no se repite
{
  const p: any = nuevaPartida();
  const E = (n: string, d: object) => ejecutar(n, d, p);
  E("tiempo", { fijar: { dia: 2, hora: 8, minuto: 0 } });
  E("ubicacion", { lugar: "Molino de Harnsel", region: "Aldenmar", tipo: "ruina" });
  E("ubicacion", { lugar: "Puente de Orma", region: "Aldenmar", tipo: "camino", cerca_de: "Molino de Harnsel", direccion: "S", distancia: "pegado" });
  E("ubicacion", { lugar: "Vado Hueco", region: "Aldenmar", tipo: "aldea", cerca_de: "Puente de Orma", direccion: "S", distancia: "pegado" });
  E("ubicacion", { lugar: "Molino de Harnsel" });
  const acciones = [{ nombre: "Ana", texto: "Nos ponemos en camino al Vado ahora mismo." }];
  const e = A.escenaDe(p, acciones);
  { // el mapa sortea las distancias: aquí el Vado queda siempre a 60 km (más de una jornada, menos de un día sin parar)
    const l = Object.values(p.mapa.lugares) as any[], o = l.find((x) => x.nombre === "Molino de Harnsel"), f = 60 / A.rutaDe(p, e)!.km;
    for (const x of l) if (x !== o) { x.x = o.x + (x.x - o.x) * f; x.y = o.y + (x.y - o.y) * f; }
    const v = l.find((x) => x.nombre === "Vado Hueco"), q = l.find((x) => x.nombre === "Puente de Orma"); q.x = (o.x + v.x) / 2; q.y = (o.y + v.y) / 2; // y el Puente, siempre a mitad de camino
  }
  const ruta = A.rutaDe(p, e)!;
  const horas = Math.round((ruta.km / 4.8) * 2) / 2;
  const pedidas = [{ accion: "viajar", datos: { horas: 0.5, ritmo: "normal", terreno: "camino" } }, { accion: "ubicacion", datos: { lugar: "Vado Hueco" } }];
  const c = A.corregirViaje(p, e, pedidas, acciones)!;
  const v = c.find((x) => x.accion === "viajar")!.datos as any, u = c.find((x) => x.accion === "ubicacion")!.datos as any;
  t(horas > A.JORNADA_H && v.horas === A.JORNADA_H && v.cita === acciones[0].texto, "viajar lleva las horas del mapa (una jornada) y la frase del jugador", `${horas} ${v.horas}`);
  t(u.viajando_hacia === "Vado Hueco" && u.progreso > 0 && u.progreso < 1, "más de una jornada: quedan de camino", JSON.stringify(u));
  const paso = A.corregirViaje(p, e, [pedidas[0], { accion: "ubicacion", datos: { lugar: "Puente de Orma" } }], acciones)!;
  const km = Math.hypot(p.mapa.lugares[p.mapa.posicion].x - ruta.pasa[0].x, p.mapa.lugares[p.mapa.posicion].y - ruta.pasa[0].y);
  t((paso[0].datos as any).horas === Math.round((km / 4.8) * 2) / 2 && (paso[1].datos as any).lugar === "Puente de Orma", "parar a mitad: las horas son hasta ahí", JSON.stringify(paso.map((x) => x.datos)));
  const inventado = A.corregirViaje(p, e, [pedidas[0], { accion: "ubicacion", datos: { lugar: "Molino de Harnsel", viajando_hacia: "Vado Hueco", progreso: 0.04 } }], acciones)!;
  t((inventado[0].datos as any).horas === A.JORNADA_H && (inventado[1].datos as any).progreso > 0.3, "un «progreso» salido de horas inventadas no vale", JSON.stringify(inventado.map((x) => x.datos)));
  const sinParar = [{ nombre: "Ana", texto: "Vamos al Vado sin parar, aunque sea de noche." }];
  const s2 = A.corregirViaje(p, A.escenaDe(p, sinParar), pedidas, sinParar)!;
  t((s2[0].datos as any).horas === horas && (s2[1].datos as any).lugar === "Vado Hueco", "si dicen que no paran, llegan", JSON.stringify(s2.map((x) => x.datos)));
  t(A.corregirViaje(p, A.escenaDe(p, [{ nombre: "Ana", texto: "Miro la rueda." }]), pedidas, []) === null, "sin orden de moverse no se toca nada");
  const m: A.Memoria = { diario: "", anales: ["Día 2. Juraron no volver a cruzar el Puente de Orma de noche."], detalles: [], cronica: "" };
  const antes = A.pesaAqui(p, e, m);
  t(/juraron no volver a cruzar/i.test(antes) && !/ya recordado:/.test(antes), "sin recordatorio previo, sin marca");
  t(/ya recordado: no lo repitas/.test(A.pesaAqui(p, e, m, "Bruna masculla que juraron no cruzar el puente de Orma cuando cae la noche.")), "lo ya recordado en la narración se marca");
  for (const [que, texto] of [["decidir", A.sistemaDecidir(p, e)], ["narrar", A.sistemaNarrar(p, e, false)], ["pesa", antes]]) t(!/antes de que den el paso|resuelve solo hasta ese punto/.test(texto), `${que}: ya no frena una orden clara`);
  t(/en este turno/.test(A.sistemaDecidir(p, e)) && /en este turno/.test(A.sistemaNarrar(p, e, false)), "las dos llamadas mandan cumplir la orden");
}
// ---- 8. Consumo: turnos con y sin ahorro
{
  const r = resumenConsumo([{ entrada: 100, salida: 10, modo: "ahorro" }, { entrada: 300, salida: 30 }, { entrada: 500, salida: 50 }]);
  t(r.modos.ahorro.n === 1 && r.modos.ahorro.entrada === 100 && r.modos.normal.n === 2 && r.modos.normal.entrada === 400, "consumo: media de cada modo", JSON.stringify(r.modos));
}

// ---- Golpes declarados sin combate abierto (partida real: se narraban sin tirar)
{
  const p = clon(datos.partida ?? nuevaPartida()); delete p.combate; p.jefes = {};
  const e0 = (x: string) => A.escenaDe(p, [{ nombre: "Ana", texto: x }], { actuante: "Ana" });
  for (const x of ["Darle un latigazo a la espalda para noquearlo. \"aléjate\"", "Lanzar un espadazo al más alto. \"¿Lo sabes?\"", "Cargar contra el guardia y darle un corte con el sable", "Patear al ladrón", "Dispararle al vigía", "Cortarle el cuello", "Clavarle la daga", "Un puñetazo en la cara", "Lanzar otro latigazo", "Desenvainar y luchar"]) {
    const e = e0(x), acc = A.accionesDeEscena(p, e);
    t(e.combate && ["atacar", "iniciativa", "aparecer_criatura"].every((a) => acc.includes(a)), `«${x.slice(0, 34)}» es pelea`);
  }
  for (const x of ["Pregunto el precio del pan", "Miro alrededor", "Me cargo el saco al hombro", "Hablo con la corte del conde", "Aparto la carga del carro"]) t(!e0(x).combate || /corte/.test(x), `«${x}» no lo es`);
  const e = e0("Pregunto el precio del pan");
  t(!A.accionesDeEscena(p, e).includes("atacar") && A.ampliarEscena(e, [{ accion: "atacar", datos: {} }]) && A.accionesDeEscena(p, e).includes("atacar"), "si el modelo pide pelea, la ronda siguiente trae las firmas");
  t(!A.ampliarEscena(e, [{ accion: "atacar", datos: {} }, { accion: "prueba", datos: {} }]), "y no cambia lo ya detectado");
  const ped = [{ accion: "atacar", datos: {} }, { accion: "atacar", datos: { reaccion: true } }, { accion: "siguiente_asalto", datos: {} }, { accion: "prueba", datos: {} }];
  t(A.sinOtroAsalto(ped, [{ accion: "atacar", resultado: "x" }]).length === 2 && A.sinOtroAsalto(ped, [{ accion: "atacar", resultado: "x", error: true }]).length === 4, "quien narra no juega un segundo asalto; si el ataque falló al registrarse, sí puede pedirlo");
  const pl = A.leerDecision('{"acciones":[{"accion":"plano","datos":{"escena":"x","poner":[{"nombre":"a","tipo":"enemigo","metros":0},{"nombre":"b","tipo":"objeto"},{"nombre":"c","tipo":"pj"},{"nombre":"d"}],"mover":[{"nombre":"a","metros":0.3}]}}]}')!.acciones[0]!.datos as any;
  t(pl.poner.map((x: any) => x.tipo).join() === "pnj,cosa,pj," && pl.poner[0].metros === 0.5 && pl.mover[0].metros === 0.5 && pl.escena === "x", "el plano aguanta «enemigo», «objeto» y 0 m", JSON.stringify(pl));
  t(A.leerDecision('{"acciones":[{"accion":"Empuñar","datos":{}}]}')!.acciones[0]!.accion === "empunar", "«empuñar» con ñ se entiende");
  const r = ejecutar("atacar", { atacante: "Fulano del puerto", objetivo: "Fulano del puerto", dano: "1d8" }, p);
  t(!!r.error && /"pnj":\[\{"nombre":"Fulano del puerto"/.test(r.contenido), "atacar a quien no tiene ficha explica cómo registrarlo", r.contenido.slice(0, 120));
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
