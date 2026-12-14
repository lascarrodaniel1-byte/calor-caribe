// 20 y 1 naturales: SOLO automáticos en ataques y salvaciones de muerte (5e). En pruebas y salvaciones normales el total se compara con la CD tal cual.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { salvacion } from "../../src/reglas.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, c ? "" : x); c ? ok++ : mal++; };
const txt = (r: any): string => (typeof r === "string" ? r : (r?.contenido ?? r?.texto ?? JSON.stringify(r)));
const ATRS = { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };

const p = nuevaPartida(); normalizarPartida(p);
const E = (n: string, d: object): string => { try { return txt(ejecutar(n, d, p)); } catch (e) { return "ERROR: " + (e as Error).message; } };
E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 13, atributos: ATRS, inventario: ["Espada larga"] });
const con = (d20: number, f: () => string): string => { iniciarRegistroDados([{ caras: 20, valor: d20 }, { caras: 20, valor: d20 }]); const r = f(); liberarDados(); return r; };
const prueba = (d20: number, cd: number) => con(d20, () => E("prueba", { quien: "Hugo", habilidad: "atletismo", cd, motivo: "trepar" }));
const salv = (d20: number, cd: number) => con(d20, () => E("prueba", { quien: "Hugo", tipo: "salvacion", atributo: "sab", cd, motivo: "un susurro" }));

t(/FALLO/.test(prueba(20, 25)) && !/ÉXITO/.test(prueba(20, 25)), "prueba: un 20 natural que no llega a la CD FALLA (sin éxito automático)", prueba(20, 25));
t(/ÉXITO/.test(prueba(1, 1)), "prueba: un 1 natural que llega a la CD (CD 1) ACIERTA (sin fallo automático)", prueba(1, 1));
t(/ÉXITO/.test(prueba(20, 15)) && /FALLO/.test(prueba(2, 15)), "prueba: el resultado normal se compara con la CD");
t(/FALLO/.test(salv(20, 25)), "salvación: un 20 natural que no llega a la CD falla", salv(20, 25));
t(/éxito|ÉXITO/.test(salv(1, 1)) && !/FALLO/.test(salv(1, 1)), "salvación: un 1 natural que llega a la CD tiene éxito", salv(1, 1));
// Función de reglas, y PNJ (bono del DM) en prueba.
const h = p.personajes.Hugo as any;
iniciarRegistroDados([{ caras: 20, valor: 20 }]); const s1 = salvacion(h, "sab", 40); liberarDados();
iniciarRegistroDados([{ caras: 20, valor: 1 }]); const s2 = salvacion(h, "sab", 1); liberarDados();
t(!s1.exito && s1.natural === 20, "salvacion(): 20 natural no es automático (y el natural se sigue informando)");
t(s2.exito && s2.natural === 1, "salvacion(): 1 natural no es fallo automático");
const pnj = (d20: number, cd: number) => con(d20, () => E("prueba", { quien: "Guardia", pnj: true, bono: 0, habilidad: "percepcion", cd, motivo: "oír" }));
t(/FALLO/.test(pnj(20, 30)) && /ÉXITO/.test(pnj(1, 1)), "prueba de PNJ: tampoco hay 20/1 automáticos", pnj(20, 30));
// Lo que se conserva: salvaciones de muerte.
(p.personajes.Hugo as any).pv = 0;
const m1 = con(1, () => E("salvacion_muerte", { quien: "Hugo" }));
t(/DOS fallos/.test(m1), "salvación de muerte: 1 natural sigue siendo DOS fallos", m1);
const m2 = con(20, () => E("salvacion_muerte", { quien: "Hugo" }));
t(/20 natural/.test(m2) && (p.personajes.Hugo as any).pv === 1, "salvación de muerte: 20 natural sigue recuperando 1 PV", m2);
console.log(`${ok} ok, ${mal} fallas`);
