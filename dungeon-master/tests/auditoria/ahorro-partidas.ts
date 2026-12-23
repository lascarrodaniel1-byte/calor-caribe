// Partidas SINTÉTICAS para medir el modo ahorro (nada de datos reales): una larga (100 turnos, partidaLarga) con la memoria de una mesa que lleva
// tiempo jugando, y sus variantes por escena. Las usan tests/auditoria/ahorro.mjs (medición) y tests/motor/t-ahorro.ts (imprescindibles).
// Uso: tsx tests/auditoria/ahorro-partidas.ts <salida.json>
import { writeFileSync } from "node:fs";
import { partidaLarga } from "../fixtures/generadores/mk-larga.ts";
import { ejecutar } from "../../src/herramientas.ts";
import type { Partida } from "../../src/estado.ts";

const PAL = "ceniza faro llama vela sebo hueso diente puerta calle plaza lavadero osario mendigo alguacil boticaria contratista fuego sombra rumor deuda encargo moneda plata cuerda frasco venda daga muralla puente mercado taberna cripta torre campana ronda guardia sospecha pacto rito sello".split(" ");
let s = 11;
const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
export const frase = (n: number) => { const w: string[] = []; while (w.join(" ").length < n) w.push(PAL[Math.floor(rnd() * PAL.length)]); const t = w.join(" "); return t[0].toUpperCase() + t.slice(1, n); };

export interface Memoria { diario: string; anales: string[]; detalles: string[]; cronica: string }
/** Memoria del tamaño de una mesa larga (≈ 25.000 car. entre anales, situación, detalles y crónica). */
export function memoriaLarga(): Memoria {
  return {
    diario: `DÓNDE ESTAMOS: ${frase(300)}\nMISIÓN Y OBJETIVOS: ${frase(500)}\nPERSONAJES Y PNJ: ${frase(1000)}\nPROMESAS, DEUDAS Y ENEMIGOS: ${frase(600)}\nHILOS ABIERTOS: ${frase(500)}`,
    anales: Array.from({ length: 7 }, (_, i) => `Capítulo de los días ${i * 3 + 1}-${i * 3 + 3}. ${frase(880)}`),
    detalles: Array.from({ length: 72 }, () => frase(150)),
    cronica: frase(2400),
  };
}

export const turnosRecientes = () => Array.from({ length: 7 }, (_, i) => ({ ts: 1000 + i, acciones: [{ nombre: "Ana", texto: frase(90) }], texto: `${frase(420)}\n\n—${frase(90)} —dice ${frase(8)}—. ${frase(230)}`, avisos: [{ pos: 0, texto: `🎲 ${frase(60)} → 14 vs CD 12: éxito` }] }));

export interface Escena { nombre: string; partida: Partida; accion: string }

const clon = (p: Partida): Partida => JSON.parse(JSON.stringify(p));

export function escenas(): { escenas: Escena[]; memoria: Memoria; turnos: ReturnType<typeof turnosRecientes> } {
  s = 11;
  const base = partidaLarga(100);
  // Los sitios del generador se llaman con palabras comunes («Daga frasco 10»), y la selección por nombres los confundiría con cualquier frase: nombres propios.
  const SIL = ["Bel", "Mor", "Tan", "Vil", "Dun", "Ras", "Gor", "Nim", "Zar", "Pol", "Ker", "Ful"];
  Object.values(base.mapa.lugares).forEach((l, i) => { l.nombre = `${SIL[i % 12]}${SIL[(i * 5 + 3) % 12].toLowerCase()}${i >= 12 ? SIL[Math.floor(i / 12)].toLowerCase() : ""}`; });
  const pnj = Object.values(base.pnjs!)[0].nombre;
  const lugar = Object.values(base.mapa.lugares)[3].nombre;
  const combate = clon(base);
  ejecutar("aparecer_criatura", { nombre: "Ghul", repetir: true }, combate);
  ejecutar("aparecer_criatura", { nombre: "Ogro", repetir: true }, combate);
  ejecutar("iniciativa", { participantes: ["Aldo", "Bruna", "Cato", ...Object.values(combate.jefes).map((j) => j.nombre)] }, combate);
  const magia = clon(base);
  delete magia.personajes.Aldo;
  ejecutar("guardar_personaje", { don_arcano: "magico", nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Hechicero", tipos_magia: ["fuego"], linaje: "noble", nivel: 4, pv_max: 24, ca: 12, atributos: { fue: 10, des: 12, con: 12, int: 16, sab: 12, car: 10 }, inventario: ["Bastón", "Daga"], dote: "Terco" }, magia);
  const creacion = clon(base);
  delete creacion.personajes.Aldo;
  return {
    memoria: memoriaLarga(), turnos: turnosRecientes(),
    escenas: [
      { nombre: "dialogo", partida: base, accion: `Le pregunto a ${pnj}: «¿qué sabes del encargo y quién nos paga?»` },
      { nombre: "exploracion", partida: base, accion: "Reviso el lugar buscando huellas y escucho detrás de la puerta." },
      { nombre: "combate", partida: combate, accion: "Ataco al ghul con mi daga y me cubro tras el carro." },
      { nombre: "magia", partida: magia, accion: "Lanzo un hechizo de fuego contra las cuerdas del puente." },
      { nombre: "viaje", partida: base, accion: `Partimos hacia ${lugar} por el camino viejo, a paso normal.` },
      { nombre: "creacion", partida: creacion, accion: "Quiero un varg mercenario que perdió a su manada, ¿qué opciones tengo?" },
    ],
  };
}

if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(escenas()));
