// Cazador de Brujas: competente en Trato con animales con `reglas_clases` 2 (partidas nuevas); en las empezadas antes, no.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
for (const [v, clase, si] of [[2, "Cazador de Brujas", true], [1, "Cazador de Brujas", false], [0, "Cazador de Brujas", false], [2, "Segador", false]] as [number, string, boolean][]) {
  const p = nuevaPartida(); if (v) p.reglas_clases = v; else delete p.reglas_clases; normalizarPartida(p);
  ejecutar("guardar_personaje", { don_arcano: false, nombre: "Hal", jugador: "Ana", raza: "Cenizo", clase, nivel: 1, pv_max: 12, ca: 14, atributos: { fue: 10, des: 14, con: 12, int: 10, sab: 14, car: 10 }, inventario: ["Látigo"], dote: "Alerta" } as never, p);
  normalizarPartida(p);
  const r = String(ejecutar("prueba", { quien: "Hal", habilidad: "trato_con_animales", cd: 10, motivo: "calmar a un perro" } as never, p).contenido);
  t(/competencia \+2/.test(r) === si, `${clase}, versión ${v}: ${si ? "competente" : "sin competencia"}`, r);
}
t(nuevaPartida().reglas_clases === 4, "la partida nueva trae la versión 4");
console.log(`${ok} ok, ${mal} fallas`); if (mal) process.exit(1);
