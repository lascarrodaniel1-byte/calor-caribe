// Indómito del Mercenario (partidas nuevas): repite la salvación recién fallada, o la próxima si está preparado; 1/2/3 usos en los niveles 9, 13 y 17.
import { nuevaPartida, normalizarPartida } from "../../src/estado.js";
import { ejecutar, estadoParaDM } from "../../src/navegador.js";
import { usosIndomito, quedanIndomito } from "../../src/indomito_base.js";
import { rasgosNivelDe } from "../../src/progresion.js";
import { salvacion } from "../../src/reglas.js";
let ok = 0, mal = 0;
const t = (c: unknown, n: string, x?: unknown) => { if (c) ok++; else { mal++; console.log("FALLA", n, x ?? ""); } };
const C = "Mercenario del Cuervo";
const mesa = (nivel = 9, version = 3) => {
  const p = nuevaPartida(); p.reglas_clases = version;
  p.personajes.Aldo = { nombre: "Aldo", clase: C, raza: "Humano del Faro", nivel, reglas_clases: version, atributos: { fue: 16, des: 12, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"], condiciones: [], heridas: [], robado: {}, secuelas: [], ceniza: 0, notas: "", oro: 0, pv: 60, pv_max: 80 } as never;
  p.reloj = { segundos: 36000 } as never;
  return { p, a: p.personajes.Aldo!, ej: (n: string, d: unknown) => ejecutar(n, d as never, p) };
};
const salv = (cd: number, atributo = "sab") => ({ quien: "Aldo", tipo: "salvacion", atributo, cd, motivo: "un grito helado" });
const IND = { quien: "Aldo", recurso: "Indómito" };

t(nuevaPartida().reglas_clases === 3, "las partidas nuevas lo traen");
t([8, 9, 12, 13, 16, 17, 20].map((n) => usosIndomito({ clase: C, nivel: n, reglas_clases: 3 })).join() === "0,1,1,2,2,3,3", "usos por nivel");
t(usosIndomito({ clase: C, nivel: 20, reglas_clases: 2 }) === 0 && usosIndomito({ clase: C, nivel: 20 }) === 0 && usosIndomito({ clase: "Berserker de Ceniza", nivel: 20, reglas_clases: 3 }) === 0, "ni partidas empezadas ni otras clases");
t(/^Indómito/.test(rasgosNivelDe({ clase: C, reglas_clases: 3 })[9]?.[0] ?? "") && !rasgosNivelDe({ clase: C })[9] && !!rasgosNivelDe({ clase: C, reglas_clases: 3 })[4], "tabla de niveles");

{ const { p, a, ej } = mesa(); // justo al fallar
  const f = ej("prueba", salv(35));
  t(/Puede repetirla con Indómito.*1\/1/.test(f.contenido) && !!a.salv_fallida, "al fallar, avisa", f.contenido);
  a.salv_fallida!.datos = { ...(a.salv_fallida!.datos as object), cd: 1 } as never;
  const r = ej("usar_recurso", IND);
  t(!r.error && /repite la salvación.*ÉXITO/s.test(r.contenido) && /Deshaz/.test(r.contenido) && quedanIndomito(a) === 0, "repite y vale la segunda", r.contenido);
  const f2 = ej("prueba", salv(35));
  t(!/Indómito/.test(f2.contenido) && !!ej("usar_recurso", IND).error, "sin usos, ni avisa ni deja");
  ej("descanso", { tipo: "corto" }); t(quedanIndomito(a) === 0, "el descanso corto no lo devuelve");
  ej("descanso", { tipo: "largo" }); t(quedanIndomito(a) === 1, "el largo sí");
  void p; }
{ const { a, ej } = mesa(13); // la repetición fallida no se encadena
  ej("prueba", salv(35)); const r = ej("usar_recurso", IND);
  t(/FALLO/.test(r.contenido) && quedanIndomito(a) === 1 && !a.salv_fallida, "si vuelve a fallar, no se repite otra vez la misma", r.contenido); }
{ const { a, ej } = mesa(); // preparado
  const r = ej("usar_recurso", IND);
  t(/preparado/.test(r.contenido) && quedanIndomito(a) === 1, "sin salvación reciente queda preparado sin gastar", r.contenido);
  t(!!ej("usar_recurso", IND).error, "no se prepara dos veces");
  t(salvacion(a, "sab", -20).exito && a.indomito_listo && quedanIndomito(a) === 1, "si la supera, sigue guardado");
  const s = salvacion(a, "sab", 40);
  t(s.repetida && /Indómito: repite/.test(s.texto) && quedanIndomito(a) === 0 && !a.indomito_listo, "las del motor se repiten solas al fallar", s.texto);
  t(!salvacion(a, "sab", 40).repetida, "una sola vez"); }
{ const { a, ej } = mesa(); ej("usar_recurso", IND); const r = ej("usar_recurso", { ...IND, accion: "terminar" }); t(!r.error && !a.indomito_listo && quedanIndomito(a) === 1, "se puede guardar sin gastar", r.contenido); }
{ const { p, a, ej } = mesa(); // tarde, y condición que haría fallar siempre
  ej("prueba", salv(35)); p.reloj!.segundos += 3600; ej("usar_recurso", IND);
  t(a.indomito_listo && quedanIndomito(a) === 1, "una hora después ya no se repite aquella");
  delete a.indomito_listo; ej("prueba", salv(35, "des")); a.condiciones.push("paralizado");
  const r = ej("usar_recurso", IND); t(r.error && /fallo automático/.test(r.contenido) && quedanIndomito(a) === 1, "fallo automático: no se gasta", r.contenido);
  a.condiciones = []; t(!ej("usar_recurso", IND).error && quedanIndomito(a) === 0, "quitada la condición, sí"); }
{ const { p, a, ej } = mesa(9, 2); // empezada antes
  const f = ej("prueba", salv(35)); t(!/Indómito/.test(f.contenido) && !a.salv_fallida && !!ej("usar_recurso", IND).error && !/Indómito/.test(estadoParaDM(normalizarPartida(p), "Aldo", [], null)), "una partida empezada sigue igual"); }
{ const { p } = mesa(); t(/Indómito 1\/1 \(descanso largo\)/.test(estadoParaDM(p, "Aldo", [], null)), "se ve en la ficha"); }
{ const S = { quien: "Aldo", recurso: "Acción súbita" }; // segundo uso en el 17, uno por turno
  const u = (n: number, v = 3) => { const { p, a, ej } = mesa(n, v); p.combate = { ronda: 1, orden: [], turnos: {} } as never; const r1 = ej("usar_recurso", S), r2 = ej("usar_recurso", S); const g = a.gastados?.["Acción súbita"]; p.combate!.turnos = {}; const r3 = ej("usar_recurso", S); return { r1, r2, r3, g }; };
  const x = u(17), y = u(16), z = u(17, 2);
  t(!x.r1.error && x.r2.error && /una por turno/.test(x.r2.contenido) && x.g === 1 && !x.r3.error, "nivel 17: dos usos, uno por turno y el rechazo no gasta", x);
  t(!y.r1.error && y.r3.error && !z.r1.error && z.r3.error, "nivel 16 o partida empezada: uno", [y.r3, z.r3]);
  t(/Acción súbita: 2 usos/.test((rasgosNivelDe({ clase: C, reglas_clases: 3 })[17] ?? []).join()), "en la tabla"); }
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
