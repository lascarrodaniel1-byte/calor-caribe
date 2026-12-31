// Repaso de una partida real (datos inventados): el diario se cortaba por el final y arrastraba heridas curadas; odres, nombres de lugar y PNJ que no se iban.
import { ejecutar, fijarAccionesDelTurno } from "../../src/herramientas.js";
import { nuevaPartida, type Partida } from "../../src/estado.js";
import { hechosDelMotor, MAX_DIARIO, recortarSituacion } from "../../src/memoria.js";
import { dejarAtras } from "../../src/narrativa.js";
import { pistasDeRepaso, sinDoblarSustento } from "../../src/repaso.js";
import { prepararSoplo } from "../../src/degollador.js";
import { comidaDelRato, sustentoVisible } from "../../src/sustento.js";
import { esAgua } from "../../src/mapa_agua.js";
import { textoCuradas } from "../../src/pasado.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const haz = (p: Partida, n: string, d: unknown) => { const r = ejecutar(n, d, p); if (r.error) throw new Error(`${n}: ${r.contenido}`); return r; };
const mesa = () => {
  const p = nuevaPartida(); fijarAccionesDelTurno(null);
  haz(p, "tirar_don_arcano", { jugador: "Ana" });
  haz(p, "guardar_personaje", { nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 12, ca: 13, atributos: { fue: 16, des: 12, con: 14, int: 10, sab: 12, car: 10 }, inventario: ["Espada larga", "Odre de agua (2)", "Raciones de viaje (5)"] });
  haz(p, "tiempo", { fijar: { dia: 1, hora: 9 } });
  return p;
};
// 1. El recorte no se come apartados
{
  const cabezas = ["DÓNDE ESTAMOS:", "MISIÓN Y OBJETIVOS:", "PERSONAJES Y PNJ:", "PROMESAS, DEUDAS Y ENEMIGOS:", "OBJETOS Y RECURSOS CLAVE:", "HILOS ABIERTOS:"];
  const largo = cabezas.map((c, i) => `${c}\n${Array.from({ length: i === 2 ? 40 : 5 }, (_, k) => `- Línea ${k} del apartado ${i}, con algo que contar de verdad y bastante texto.`).join("\n")}`).join("\n\n");
  const r = recortarSituacion(largo);
  t(largo.length > MAX_DIARIO && r.length <= MAX_DIARIO && cabezas.every((c) => r.includes(c)), "los seis apartados siguen", r.length);
  t(r.includes("Línea 4 del apartado 5") && !r.includes("Línea 39 del apartado 2") && r.length > MAX_DIARIO - 200, "solo adelgaza el más largo");
  t(recortarSituacion("Corto.") === "Corto." && recortarSituacion("x".repeat(9000)).length <= MAX_DIARIO, "corto igual; sin apartados, también cabe");
}
// 2. El cronista recibe las heridas de verdad
{
  const p = mesa(), a = Object.values(p.personajes)[0];
  a.curadas = [{ texto: "Mordisco en el muslo", dia: 0 }]; a.heridas = [];
  t(/Aldo: sin heridas abiertas .*ya curado: Mordisco en el muslo/.test(hechosDelMotor(p)), "hechos: curado", hechosDelMotor(p));
  p.trama = { ...(p.trama ?? {}), amenaza: "SECRETO del usurero" } as never;
  t(!/SECRETO/.test(hechosDelMotor(p)), "nada secreto: el diario lo ven los jugadores");
  t(/aunque la memoria o los turnos recientes/.test(textoCuradas(a)), "y la ficha manda sobre la memoria");
}
// 3. Odres
{
  const p = mesa(), a = Object.values(p.personajes)[0], odres = () => a.inventario.filter((x) => /odre/i.test(x)).join(" | ");
  haz(p, "sustento", { accion: "beber" });
  t(odres() === "Odre de agua (1) | Odre vacío", "beber deja el odre vacío", odres());
  fijarAccionesDelTurno(["Preparar odres de agua y buscar explosivos"]);
  haz(p, "sustento", { accion: "beber" }); t(odres() === "Odre de agua (2)", "preparar odres los llena, no los gasta", odres());
  fijarAccionesDelTurno(["Bebo del odre"]); haz(p, "sustento", { accion: "beber" }); haz(p, "sustento", { accion: "beber" });
  t(odres() === "Odre vacío | Odre vacío", "vacíos los dos", odres());
  haz(p, "sustento", { accion: "beber", libre: true }); t(odres() === "Odre de agua (2)", "en una fuente se llenan", odres());
  fijarAccionesDelTurno(null);
}
// 4. Lugares con nombre de frase
{
  const p = mesa(), nombre = () => p.mapa.lugares[p.mapa.posicion!];
  haz(p, "ubicacion", { lugar: "Taller del zapatero", tipo: "otro" });
  const L = "Barca sin farol en el canal, saliendo de la bajada del muelle hacia la boca, bajo el puente";
  haz(p, "ubicacion", { lugar: L, tipo: "otro" });
  t(nombre().nombre === "Barca sin farol en el canal" && nombre().descripcion === L, "nombre corto, resto en la descripción", nombre());
  const n = Object.keys(p.mapa.lugares).length; haz(p, "ubicacion", { lugar: "Barca sin farol en el canal, ya cerca de la desembocadura y con la marea a favor", tipo: "otro" });
  t(Object.keys(p.mapa.lugares).length === n, "y no se duplica");
}
// 5. El plano del sitio anterior no retiene a nadie
{
  const p = mesa();
  haz(p, "pnj", { nombre: "Ludo Parr", rol: "zapatero", voz: "cascada y seca", quiere: "que lo dejen en paz", en_escena: true });
  p.pnjs!["Ludo Parr"].visto = 1; p.secuencia = { ...(p.secuencia ?? {}), pasos: [], pendientes: [], total: 40 } as never;
  p.plano = { escena: "Callejón", puntos: { "taller de Ludo Parr": { tipo: "cosa", x: 0, y: 0 }, "Ludo Parr": { tipo: "pnj", x: 1, y: 0 } } } as never;
  t(dejarAtras(p).join() === "Ludo Parr" && !p.pnjs!["Ludo Parr"].en_escena, "se queda atrás");
}
// 6. «Pasa media hora» sin mover el reloj
{
  const p = mesa(), r = (x: string) => pistasDeRepaso(p, { texto: x, llamadas: [], relojAntes: p.reloj!.segundos }).some((y) => /hace pasar tiempo/.test(y));
  t(r("Pasa media hora entre trapos y correas.") && r("Pasan dos horas.") && !r("Quedan dos horas para el ocaso."), "se avisa");
}
// 7. En el mar no se está dentro de la ciudad
{
  const p = mesa(), aqui = () => p.mapa.lugares[p.mapa.posicion!];
  haz(p, "ubicacion", { lugar: "Muelle Alto", tipo: "puerto", region: "Aldenmar", dentro: true }); t(aqui().ciudad === "Aldenmar", "el muelle sí");
  haz(p, "ubicacion", { lugar: "Aguas abiertas frente a Aldenmar", cerca_de: "Muelle Alto", dentro: true, tipo: "otro" });
  t(!aqui().ciudad && esAgua(aqui().x, aqui().y), "aguas abiertas: fuera y en el agua", aqui());
  haz(p, "ubicacion", { lugar: "Casco grande fondeado fuera del muelle de un puerto desconocido al sur", cerca_de: "Aguas abiertas frente a Aldenmar", direccion: "S", distancia: "lejos", tipo: "otro" });
  t(!aqui().ciudad && esAgua(aqui().x, aqui().y), "y el barco fondeado, también", aqui());
}
// 8. La comida no se descuenta dos veces
{
  const q = (quitar_objetos: string[], mas = {}) => sinDoblarSustento("modificar_personaje", { nombre: "Aldo", quitar_objetos, ...mas }, ["sustento"]) as { quitar_objetos?: string[] } | null;
  t(q(["Raciones de viaje", "Raciones de viaje"]) === null, "nada que quitar");
  t(q(["Raciones de viaje (1)", "Daga"])?.quitar_objetos?.join() === "Daga" && !!q(["Odre de agua"], { oro: -2 }), "lo demás sí");
  const d = { nombre: "Aldo", quitar_objetos: ["Raciones de viaje"] };
  t(sinDoblarSustento("modificar_personaje", d, ["prueba"]) === d, "sin sustento en el turno, se quita como siempre");
}
// 9. Nombre de un sitio cuando van metidos en algo
{
  const p = mesa(), aqui = () => p.mapa.lugares[p.mapa.posicion!];
  haz(p, "ubicacion", { lugar: "En su tonel, dentro del bote atracado junto al muelle de un puerto desconocido al sur (de madrugada, con lluvia)", tipo: "otro" });
  t(/^Bote atracado junto al muelle/.test(aqui().nombre) && !aqui().ciudad, "el bote, no «En su tonel»", aqui());
}
// 10. Comer y beber en un viaje cuenta al llegar
{
  const p = mesa(), a = Object.values(p.personajes)[0]; a.raza = "Tritón de las Mareas"; a.inventario.push("Raciones de viaje (5)", "Odre de agua (2)");
  haz(p, "tiempo", { fijar: { dia: 1, hora: 12, minuto: 0 } });
  const comer = () => { for (const accion of ["comer", "beber"]) haz(p, "sustento", { accion, quienes: [a.nombre] }); };
  const antes = p.reloj!.segundos; comer(); haz(p, "tiempo", { avanzar: { horas: 6 } });
  t(sustentoVisible(p, a)!.sed.horas >= 11, "sin el arreglo, el tritón llega con más sed", sustentoVisible(p, a));
  t(comidaDelRato(p, antes, ["prueba"]).length === 0, "sin comer en el turno, nada cambia");
  t(comidaDelRato(p, antes, ["sustento", "tiempo"]).length === 1 && sustentoVisible(p, a)!.sed.horas === 0 && sustentoVisible(p, a)!.hambre.horas === 0, "las dos barras a cero", sustentoVisible(p, a));
  t(!a.condiciones.some((c) => /sed|hambre/.test(c)), "y sin «con sed»");
  comer(); const d2 = p.reloj!.segundos; haz(p, "tiempo", { avanzar: { horas: 72 } });
  t(comidaDelRato(p, d2, ["sustento"]).length === 0, "una ración no cubre tres días");
}
// 11. El dardo que sale es el que pide el jugador
{
  const p = mesa(), a = Object.values(p.personajes)[0]; a.clase = "Degollador"; a.inventario.push("Cerbatana");
  const poner = () => { a.dardos = { sanos: 5, impregnados: [{ sustancia: "Leche de Amapola Negra", n: 2 }, { sustancia: "Hiel de Víbora Gris", n: 3 }] }; a.manos = undefined; };
  const sale = (dicho: string, dardo?: "sano" | "impregnado" | "hiel" | "amapola") => { poner(); const s = prepararSoplo(p, { atacante: a.nombre, objetivo: "x", arma: "Cerbatana", ...(dardo ? { dardo } : {}) } as never, dicho); return s?.sustancia ?? s?.dardo; };
  const H = "Hiel de Víbora Gris", A = "Leche de Amapola Negra";
  t(sale("Dispararle un dardo de veneno de vibora gris para matarlo") === H && sale("un dardo de víbora", "impregnado") === H, "víbora: la hiel");
  t(sale("Disparar un dardo para dormir al marinero") === A && sale("le soplo la amapola", "hiel") === A, "dormir: la amapola, aunque el DM pida otra");
  t(sale("disparo un dardo envenenado") === H && sale("disparo otro dardo", "hiel") === H && sale("disparo otro dardo") === A, "sin nombrarla: veneno, o lo que diga el DM");
  t(sale("un dardo que no sea para matarlo, sin matarlo") === A && sale("disparo la amapola, no la hiel") === A && sale("soplo un dardo", "sano") === "sano", "negaciones y dardo sin untar");
  poner(); a.dardos!.impregnados = [{ sustancia: A, n: 1 }];
  let e = ""; try { prepararSoplo(p, { atacante: a.nombre, objetivo: "x", arma: "Cerbatana" } as never, "el dardo de víbora"); } catch (x) { e = String(x); }
  t(/no tiene dardos con Hiel/.test(e) && a.dardos!.impregnados[0].n === 1, "si no le queda, se dice y no se gasta otro", e);
  t(prepararSoplo(p, { atacante: a.nombre, objetivo: "x", arma: "Cerbatana" } as never, "un dardo envenenado")?.sustancia === A, "genérico: lo que haya");
}
// 12. Lejos de la ciudad, un sitio urbano no es de ella; y el nombre sin «dentro de»
{
  const p = mesa(), aqui = () => p.mapa.lugares[p.mapa.posicion!];
  haz(p, "ubicacion", { lugar: "Muelle Alto", tipo: "puerto", region: "Aldenmar", dentro: true });
  haz(p, "ubicacion", { lugar: "Aguas abiertas frente a Aldenmar", tipo: "otro" });
  haz(p, "ubicacion", { lugar: "Muelle de un puerto desconocido", tipo: "puerto", cerca_de: "Aguas abiertas frente a Aldenmar", direccion: "S", distancia: "lejos" });
  haz(p, "ubicacion", { lugar: "dentro del bote atracado, junto a los caídos atados", tipo: "otro" });
  t(aqui().nombre === "Bote atracado, junto a los caídos atados" && !aqui().ciudad, "sin «dentro de»", aqui());
  haz(p, "ubicacion", { lugar: "Patio tras el almacén de Puerto Sarna", tipo: "otro" }); t(!aqui().ciudad, "Puerto Sarna no es Aldenmar", aqui());
  haz(p, "ubicacion", { lugar: "Taberna del Farol, en Aldenmar", tipo: "otro" }); t(aqui().ciudad === "Aldenmar", "volver a la ciudad, sí", aqui());
}
// 13. El cronista no confunde al jugador con un PNJ
{ const p = mesa(), a = Object.values(p.personajes)[0]; a.jugador = "Zoilo"; t(hechosDelMotor(p).includes(`«Zoilo» es la persona que juega y su personaje es ${a.nombre}`), "jugador y personaje, aclarados"); }
console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
