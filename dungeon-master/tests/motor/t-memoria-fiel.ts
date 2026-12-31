// Repaso de una partida real (datos inventados): el diario se cortaba por el final y arrastraba heridas curadas; odres, nombres de lugar y PNJ que no se iban.
import { ejecutar, fijarAccionesDelTurno } from "../../src/herramientas.js";
import { nuevaPartida, type Partida } from "../../src/estado.js";
import { hechosDelMotor, MAX_DIARIO, recortarSituacion } from "../../src/memoria.js";
import { dejarAtras } from "../../src/narrativa.js";
import { pistasDeRepaso } from "../../src/repaso.js";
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
console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
