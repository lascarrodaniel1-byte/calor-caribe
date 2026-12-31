// Cazador de Brujas de las partidas nuevas (`reglas_clases` 4): Marca del cazador que pasa de presa en presa, runas sobre el marcado, filos contra criaturas y táctica.
import { nuevaPartida, normalizarPartida } from "../../src/estado.js";
import { ejecutar, estadoParaDM } from "../../src/navegador.js";
import { BONO_MARCA, esPersona, filosValen, MARCA, marcaEnSalvacion, TACTICA, usosMarca } from "../../src/marca_caza_base.js";
import { rasgosNivelDe } from "../../src/progresion.js";
import { mitigacion } from "../../src/cazador.js";
import { potenciaDe } from "../../src/cazador_base.js";
import { salvacion } from "../../src/reglas.js";
import { equipoInicialDe } from "../../src/formulario.js";
import { vistaClase } from "../../src/vista_previa.js";
import { ayuda } from "../../src/ayuda.js";
import { buscarCriatura } from "../../src/bestiario.js";
let ok = 0, mal = 0;
const t = (c: unknown, n: string, x?: unknown) => { if (c) ok++; else { mal++; console.log("FALLA", n, x ?? ""); } };
const C = "Cazador de Brujas";
const mesa = (nivel = 1, version = 4, criaturas = ["Lobo A", "Lobo B"], plantilla = "Lobo de Ceniza") => {
  const p = nuevaPartida(); p.reglas_clases = version; delete p.reglas_dureza;
  p.personajes.Rosa = { nombre: "Rosa", clase: C, raza: "Humano del Faro", nivel, reglas_clases: version, atributos: { fue: 12, des: 16, con: 14, int: 10, sab: 14, car: 10 }, inventario: ["Cuero tachonado", "Shotel", "Frascos de sal (3)"], manos: { principal: "Shotel" }, condiciones: [], heridas: [], robado: {}, secuelas: [], ceniza: 0, notas: "", oro: 5, pv: 90, pv_max: 90, ca: 15 } as never;
  p.reloj = { segundos: 36000 } as never; normalizarPartida(p);
  const ej = (n: string, d: unknown) => ejecutar(n, d as never, p);
  for (const n of criaturas) ej("aparecer_criatura", { nombre: n, plantilla, repetir: true });
  for (const j of Object.values(p.jefes)) { j.pv = j.pv_max = 400; }
  if (criaturas.length) { ej("iniciativa", { participantes: ["Rosa", ...criaturas] }); ej("plano", { escena: "claro", poner: [{ nombre: "Rosa" }] }); criaturas.forEach((n, i) => ej("plano", { poner: [{ nombre: n, ref: "Rosa", direccion: i ? "S" : "N", metros: i > 1 ? 9 : 1.5 }] })); }
  return { p, a: p.personajes.Rosa!, ej, marcar: (o: string) => ej("usar_recurso", { quien: "Rosa", recurso: MARCA, objetivo: o }) };
};
const golpe = { atacante: "Rosa", arma: "Shotel", dano: "1d6+3" }, muerde = { atacante: "Lobo A", objetivo: "Rosa", dano: "1d6" };
const hasta = (f: () => string, re: RegExp, n = 60) => { for (let i = 0; i < n; i++) { const x = f(); if (re.test(x)) return x; } return ""; };

t(nuevaPartida().reglas_clases === 5, "las partidas nuevas lo traen");
t([1, 8, 9, 20].map((nivel) => usosMarca({ clase: C, nivel, reglas_clases: 4 })).join() === "1,1,2,2" && usosMarca({ clase: C, nivel: 9, reglas_clases: 3 }) === 0, "usos de la Marca");

{ const { p, a, ej, marcar } = mesa();
  t(/Marca del cazador 1\/1/.test(estadoParaDM(p)), "la ficha enseña el uso");
  t(/1 minuto/.test(JSON.stringify(ayuda(p, "Rosa", "recurso", MARCA))), "la ayuda de la ficha explica la Marca");
  t(ej("usar_recurso", { quien: "Rosa", recurso: MARCA }).error && marcar("Rosa").error && !a.gastados?.[MARCA], "sin objetivo o a un compañero, ni marca ni gasta");
  const r = marcar("Lobo A");
  t(!r.error && a.marca_caza?.objetivo === "Lobo A" && p.combate!.turnos!.Rosa!.adicional === MARCA, "marca y gasta la acción adicional", r.contenido);
  t(/🎯 Marca del cazador: Lobo A/.test(estadoParaDM(p)), "la ficha dice a quién");
  t(/vs CA 17/.test(ej("atacar", muerde).contenido), "el marcado ataca contra CA +2");
  t(/vs CA 15/.test(ej("atacar", { ...muerde, atacante: "Lobo B" }).contenido), "los demás, contra la de siempre");
  t(marcaEnSalvacion(a, "el aullido de Lobo A") === BONO_MARCA && marcaEnSalvacion(a, "el aullido de Lobo B") === 0 && marcaEnSalvacion(a) === 0, "salvaciones: solo contra el marcado");
  t(/\+6 |\+6 =|\+6\)/.test(salvacion(a, "des", 10, { de: "Lobo A" }).texto) || salvacion(a, "des", 10, { de: "Lobo A" }).texto.includes("+7"), "el +2 entra en la tirada", salvacion(a, "des", 10, { de: "Lobo A" }).texto);
  p.jefes["Lobo A"]!.pv = 1;
  const m = ej("danar_criatura", { nombre: "Lobo A", cantidad: 500 });
  t(a.marca_caza?.objetivo === "Lobo B" && /pasa a Lobo B/.test(m.contenido) && /pasa a Lobo B/.test(m.aviso ?? "") && a.gastados?.[MARCA] === 1, "al caer pasa sola al siguiente, sin gastar otro uso", m.contenido);
  ej("danar_criatura", { nombre: "Lobo B", cantidad: 900 });
  t(!a.marca_caza || a.marca_caza.objetivo === "", "sin enemigos, espera", a.marca_caza);
  if (p.combate) { ej("aparecer_criatura", { nombre: "Lobo C", plantilla: "Lobo de Ceniza", repetir: true }); t(a.marca_caza?.objetivo === "Lobo C", "y va al siguiente que aparece"); }
  if (p.combate) ej("terminar_combate", {});
  t(!a.marca_caza, "acaba con la pelea"); }
{ const { p, a, ej, marcar } = mesa(1, 4, ["Lobo A", "Lobo B", "Lobo C"]); // al más cercano
  ej("plano", { poner: [{ nombre: "Lobo C", ref: "Rosa", direccion: "E", metros: 1.5 }, { nombre: "Lobo B", ref: "Rosa", direccion: "S", metros: 9 }] });
  marcar("Lobo A"); ej("danar_criatura", { nombre: "Lobo A", cantidad: 900 });
  t(a.marca_caza?.objetivo === "Lobo C", "pasa al más cercano", a.marca_caza);
  p.combate!.ronda += 10; ej("tiempo", { accion: "ver" }); ej("siguiente_asalto", {}); t(!a.marca_caza, "dura un minuto"); }
{ const { p, ej, marcar } = mesa(3); // runas
  t(!/runas/.test(ej("atacar", { ...golpe, objetivo: "Lobo A" }).contenido), "sin marca, las runas no cambian nada");
  p.papeles; const col = ej("papeles", { quien: "Rosa", accion: "colocar", escenario: "cerrado" }); t(!col.error, "coloca", col.contenido);
  t(!/marcado entre las runas/.test(ej("atacar", muerde).contenido), "sin marca, el enemigo ataca normal");
  marcar("Lobo A"); p.combate!.turnos = {};
  const r = ej("atacar", { ...golpe, objetivo: "Lobo A" }).contenido;
  t(/\(ventaja\)/.test(r) && /las runas pesan sobre el marcado/.test(r), "ataca al marcado con ventaja", r);
  t(/\(desventaja\)/.test(ej("atacar", muerde).contenido), "el marcado ataca con desventaja");
  t(!/desventaja/.test(ej("atacar", { ...muerde, atacante: "Lobo B" }).contenido), "los no marcados, no");
  p.combate!.turnos = {}; t(!/\(ventaja\)/.test(ej("atacar", { ...golpe, objetivo: "Lobo B" }).contenido), "ni él tiene ventaja contra otro"); }
{ const { p, ej, marcar } = mesa(); marcar("Lobo A"); // papel clavado, sin runas en la sala
  p.jefes["Lobo A"]!.condiciones = ["marcado por runas (potencia 1)"]; t(/\(desventaja\)/.test(ej("atacar", muerde).contenido), "el papel clavado en el marcado también vale"); }
{ const { p, ej, marcar } = mesa(3); marcar("Lobo A"); // Presa marcada contra el marcado ileso
  const x = hasta(() => { p.combate!.turnos = {}; p.jefes["Lobo A"]!.pv = 400; return ej("atacar", { ...golpe, objetivo: "Lobo A" }).contenido; }, /Presa marcada/);
  t(/contra el marcado/.test(x), "la Presa marcada entra contra el marcado sin heridas", x); }

// Filos
t(!esPersona(buscarCriatura("Grifo")!) && !esPersona(buscarCriatura("Ogro")!) && !esPersona(buscarCriatura("Lich")!) && !esPersona(buscarCriatura("Kharoth")!) && !esPersona(buscarCriatura("Golem de piedra")!), "criaturas");
t(["Hugin", "Munin", "Kuru", "Khosrau", "Ilvara", "El Juez Sin Ojos"].every((n) => esPersona(buscarCriatura(n)!)) && esPersona({ nombre: "Bandido del vado" }) && esPersona({ nombre: "Bruja del pozo" }), "personas");
t(!filosValen({ clase: C, reglas_clases: 4 } as never, "Ballesta", buscarCriatura("Grifo")!) && !filosValen({ clase: "Degollador", reglas_clases: 4 } as never, "Shotel", buscarCriatura("Grifo")!), "ni con otra arma ni otra clase");
{ const con = (v: number, criatura: string) => { const { p, ej } = mesa(1, v, ["X"], criatura); return hasta(() => { p.combate!.turnos = {}; p.jefes.X!.pv = 300; return ej("atacar", { ...golpe, objetivo: "X", apuntar: "hueco" }).contenido; }, /IMPACTO|CRÍTICO/, 200); };
  t(/Filos de cazador: \+2/.test(con(4, "Lobo de Ceniza")), "+2 a una criatura");
  t(!/Filos/.test(con(3, "Lobo de Ceniza")), "en una partida empezada, no");
  t(!/Filos/.test(con(4, "Hugin, el Pensamiento")), "a una persona, no");
  t(/ignoran la resistencia/.test(con(4, "Elemental de aire")), "ignora la resistencia", con(4, "Elemental de aire"));
  t(/ignoran la resistencia/.test(con(3, "Banshee del Velo")) && !/ignoran/.test(con(3, "Elemental de aire")), "el Cazador de siempre, solo la de los no-muertos", con(3, "Banshee del Velo")); }
{ const { p, ej } = mesa(4); // una vez por asalto
  let n = 0; for (let i = 0; i < 2; i++) for (let k = 0; k < 40; k++) { (p.combate!.turnos ??= {}).Rosa = { ...p.combate!.turnos.Rosa, ataques: 0 }; if (/Filos de cazador/.test(ej("atacar", { ...golpe, objetivo: "Lobo A" }).contenido)) n++; }
  t(n === 1, "+2 una vez por asalto", n); }

// Táctica
{ const { p, a, ej } = mesa(7); const el = (opcion?: string) => ej("usar_recurso", { quien: "Rosa", recurso: TACTICA, opcion });
  t(/Falta elegir/.test(estadoParaDM(p)) && el().error && el("nada").error && !a.tactica, "pide elegir una");
  const r = el("Guardia cerrada"); t(!r.error && a.tactica === "guardia" && !!el("temple").error, "se elige una vez", r.contenido);
  p.combate!.turnos!.Rosa = { golpeado_por: ["Lobo A"] }; t(/vs CA 19/.test(ej("atacar", muerde).contenido) && /vs CA 15/.test(ej("atacar", { ...muerde, atacante: "Lobo B" }).contenido), "Guardia cerrada: +4 solo contra quien ya lo golpeó");
  a.tactica = "horda"; p.combate!.turnos = {}; t(/Contra la horda/.test(ej("atacar", { ...muerde, reaccion: true }).contenido), "Contra la horda");
  a.tactica = "temple"; a.raza = "Enano de Karak-Dûm"; t(/ventaja: Temple/.test(salvacion(a, "sab", 12, { contra: "miedo al lobo" }).texto) && !/ventaja/.test(salvacion(a, "sab", 12, { contra: "una trampa" }).texto), "Temple"); }
for (const version of [3, 4]) for (const escenario of ["cerrado", "abierto"]) { // las runas nuevas no debilitan a los no-muertos; las de siempre, sí
  const { p, a, ej } = mesa(12, version, ["Banshee"], "Banshee del Velo"); const j = p.jefes.Banshee!; a.papeles = { hojas: 40, estacas: 40 };
  const col = ej("papeles", { quien: "Rosa", accion: "colocar", escenario }); t(!col.error && !!mitigacion(p, j) === (version === 3) && /regeneración/.test(col.contenido) === (version === 3), `runas v${version} ${escenario}`, col.contenido);
  t(/RUNAS:/.test(estadoParaDM(p)) === (version === 3), `el estado v${version}`);
  delete p.runas; a.muestras = ["Banshee"]; const m = ej("papeles", { quien: "Rosa", accion: "marcar_sangre", objetivo: "Banshee" });
  t(!m.error && j.condiciones?.some((x) => /marcado por runas/.test(x)) && !!mitigacion(p, j) === (version === 3), `con su sangre v${version}`, m.contenido ?? m.error); }
t(mesa(6).ej("usar_recurso", { quien: "Rosa", recurso: TACTICA, opcion: "horda" }).error, "antes del 7, no hay táctica");

// Sal, equipo, tablas y textos
{ const n = mesa(1, 4, []), v = mesa(1, 3, []); n.ej("sal", { quien: "Rosa", accion: "circulo" }); v.ej("sal", { quien: "Rosa", accion: "circulo" });
  t(n.p.sal!.cd === v.p.sal!.cd - 1 && n.a.inventario.some((x) => /sal \(1\)|^Frascos? de sal$/i.test(x)) && v.a.inventario.some((x) => /sal \(2\)/.test(x)), "la sal: como cualquier otro", [n.a.inventario, v.a.inventario]); }
t(!/sal/i.test(equipoInicialDe(C, true, 4)) && /sal \(5\)/.test(equipoInicialDe(C, true, 3)) && /sal \(5\)/.test(equipoInicialDe(C)), "equipo: sin sal solo en las partidas nuevas");
{ const tb = rasgosNivelDe({ clase: C, reglas_clases: 4 }), v = rasgosNivelDe({ clase: C, reglas_clases: 3 }); const de = (x: Record<number, string[]>, re: RegExp) => Object.keys(x).filter((n) => x[Number(n)]!.some((r) => re.test(r))).map(Number);
  t(de(tb, /^Táctica/).join() === "7" && de(tb, /^Marca/).join() === "9" && !de(v, /^Táctica|^Marca/).length, "tabla nueva y tabla de siempre");
  t(!de(tb, /^Runas de potencia/).length && de(tb, /^Runas que curan/).join() === "10", "las runas nuevas no tienen potencia, pero curan");
  t(de(v, /^Runas de potencia/).every((n) => potenciaDe({ nivel: n } as never) === potenciaDe({ nivel: n - 1 } as never) + 1) && de(v, /^Runas de potencia/).length === 4 && de(v, /^Urumi/).join() === "5", "la tabla dice los niveles en que el motor lo da"); }
{ const v = JSON.stringify(vistaClase(C, { reglas_clases: 4, reglas_armadura: 1 })), a = JSON.stringify(vistaClase(C, { reglas_clases: 3, reglas_armadura: 1 }));
  t(/Marca del cazador/.test(v) && /Filos de cazador/.test(v) && !/Apagan la regeneración|más fuertes son los seres/.test(v) && /Apagan la regeneración/.test(a) && !/Frascos de sal \(5\)/.test(v) && !/Marca del cazador/.test(a) && /Filos de sal/.test(a), "la vista previa enseña el suyo a cada partida"); }
{ const n = mesa(1, 4), v = mesa(1, 3); t(/la pasa al más cercano/.test(estadoParaDM(n.p)) && !/la pasa al más cercano/.test(estadoParaDM(v.p)), "las reglas llegan al DM solo si hacen falta"); }
{ const { a, marcar } = mesa(1, 3); t(marcar("Lobo A").error && !a.marca_caza, "en una partida empezada no hay Marca"); }
console.log(`${ok} ok, ${mal} fallas`); if (mal) process.exit(1);
