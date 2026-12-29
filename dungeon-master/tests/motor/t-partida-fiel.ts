// Fallos vistos en una partida real: pilas de viales borradas enteras, registros del DM perdidos por un detalle de forma, reacciones
// preparadas que desaparecían al deshacer un turno, y golpes declarados que no se tiraban sin decir por qué. (Datos inventados.)
import * as A from "../../src/ahorro.js";
import { deducirPiezas } from "../../src/armadura.js";
import { ejecutar } from "../../src/herramientas.js";
import { nuevaPartida, type Partida } from "../../src/estado.js";
import { propiedades } from "../../src/manos.js";
import { BASES } from "../../src/equipo.js";
import { programarAccion, reaccionSobra, reaccionVigente, restoTrasEntregar } from "../../src/turnos.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const haz = (p: Partida, a: string, d: unknown) => { const r = ejecutar(a, d, p); if (r.error) throw new Error(`${a}: ${r.contenido}`); return r; };
const mesa = () => {
  const p = nuevaPartida();
  for (const jugador of ["Ana", "Beto"]) haz(p, "tirar_don_arcano", { jugador });
  const f = { raza: "Humano del Faro", nivel: 2, pv_max: 60, ca: 14, atributos: { fue: 12, des: 16, con: 14, int: 10, sab: 12, car: 10 }, personalidad: ["valiente"], veterania: "recluta" };
  haz(p, "guardar_personaje", { ...f, nombre: "Dora", jugador: "Ana", clase: "Degollador", inventario: ["Daga", "Espada corta", "Sangre de Santo (x3)"] });
  haz(p, "guardar_personaje", { ...f, nombre: "Aldo", jugador: "Beto", clase: "Mercenario del Cuervo", inventario: ["Espada larga", "Escudo", "Sangre de Santo"] });
  for (const x of Object.values(p.personajes)) x.pv = x.pv_max = 60;
  p.personajes.Dora!.inventario = ["Daga", "Espada corta", "Sangre de Santo (x3)"]; p.personajes.Aldo!.inventario = ["Espada larga", "Escudo", "Sangre de Santo"];
  return p;
};
const inv = (p: Partida, n: string) => p.personajes[n]!.inventario.join("|");

// 1. Las pilas del inventario
{
  const p = mesa();
  haz(p, "usar_vial", { vial: "Sangre de Santo", portador: "Dora", receptor: "Dora" });
  t(/Sangre de Santo \(x2\)/.test(inv(p, "Dora")), "beber un vial de tres deja dos", inv(p, "Dora"));
  const r = haz(p, "modificar_personaje", { nombre: "Aldo", quitar_objetos: ["Sangre de Santo"] });
  t(/Sangre de Santo/.test(inv(p, "Aldo")) && /ya la descontó/.test(r.contenido), "el mismo vial no se quita dos veces en el turno", inv(p, "Aldo"));
  haz(p, "modificar_personaje", { nombre: "Aldo", quitar_objetos: ["Sangre de Santo"] });
  t(!/Sangre/.test(inv(p, "Aldo")), "pero después sí se puede quitar");
  haz(p, "modificar_personaje", { nombre: "Dora", quitar_objetos: ["Sangre de Santo"] });
  t(/Sangre de Santo( \(x?1\))?(\||$)/.test(inv(p, "Dora")) && !/x2/.test(inv(p, "Dora")), "por el nombre sin cantidad se gasta una", inv(p, "Dora"));
  p.personajes.Dora!.inventario = ["Bengala (x5)"];
  const v = haz(p, "modificar_personaje", { nombre: "Dora", quitar_objetos: ["Bengala (x2)"] });
  t(inv(p, "Dora") === "Bengala (x3)" && /- Bengala \(x2\)/.test(v.aviso ?? ""), "quitar dos de cinco deja tres", `${inv(p, "Dora")} ${v.aviso}`);
  haz(p, "modificar_personaje", { nombre: "Dora", quitar_objetos: ["Bengala (x3)"] });
  t(inv(p, "Dora") === "", "con la línea exacta se va entera");
  t(/no lleva «Cuerda»/.test(haz(p, "modificar_personaje", { nombre: "Dora", quitar_objetos: ["Cuerda"] }).contenido), "lo que no lleva se le dice al DM");
}
// 2. Registros con una sola lectura
{
  const p = mesa();
  t(!ejecutar("ubicacion", { lugar: "Lonja vieja", region: "Aldenmar", tipo: "mercado" }, p).error, "un tipo de lugar fuera de la lista no pierde la ubicación");
  t(!ejecutar("ubicacion", { lugar: "Patio de armas", region: "Aldenmar", tipo: "Cuartel" }, p).error && Object.values(p.mapa.lugares).some((l) => l.nombre === "Patio de armas" && l.tipo === "fortaleza"), "un cuartel es una fortaleza");
  haz(p, "crear_objeto", { nombre: "Daga fina", calidad: "de calidad", apariencia: "Hoja fina", precio: "unas 15 po" });
  t(Object.values(p.objetos).some((o) => /Daga fina/.test(o.nombre) && o.precio === 15), "«unas 15 po» son 15");
  haz(p, "modificar_personaje", { nombre: "Aldo", armadura: ["coraza de escamas"] });
  t(JSON.stringify(p.personajes.Aldo!.armadura) === '["escamas"]', "la coraza de escamas es la armadura de escamas", p.personajes.Aldo!.armadura);
  t(!deducirPiezas("Coraza de escamas").includes("coraza") && deducirPiezas("Coraza").includes("coraza"), "y no cuenta además como coraza de placas");
  t(!!ejecutar("modificar_personaje", { nombre: "Aldo", armadura: ["bufanda"] }, p).error, "lo que no se entiende se sigue rechazando");
  const reg = A.prepararRegistro(p, [{ accion: "pnj", datos: { nombre: "Nilo", estado: "herido" } }, { accion: "pnj", datos: { nombre: "Nilo", dijo: "Se llama Nilo" } }, { accion: "anotar_mundo", datos: {} }]);
  t(reg.length === 2 && reg.every((a) => !ejecutar(a.accion, a.datos, p).error) && p.pnjs!.Nilo!.estado === "herido" && /por definir/.test(p.pnjs!.Nilo!.voz), "un PNJ nuevo sin voz se registra con el hueco marcado", JSON.stringify(reg));
  t(!A.prepararRegistro(p, [{ accion: "pnj", datos: { nombre: "Nilo", estado: "sano" } }])[0]!.datos.voz, "y al que ya existe no se le pisa la voz");
  t(!!ejecutar("pnj", { nombre: "Otra", rol: "x" }, p).error, "fuera del registro final, la voz se sigue exigiendo");
}
// 3. Arcos: avanzar sin decir la fase
{
  const p = mesa();
  haz(p, "trama", { amenaza: "Un usurero quiere la aldea y compra deudas" });
  haz(p, "trama", { abrir_arco: "Las deudas", premisa: "Alguien compra deudas", quien: "Gaspar Roldán, el usurero", quiere: "quedarse con todas las casas de la aldea", porque: "dinero: debe una fortuna al regente", si_nadie_lo_frena: "la aldea se vacía antes del invierno", ata: [{ pj: "Dora", tipo: "suyo", pierde: "la casa de su madre, que está en la lista" }] });
  const arco = () => p.trama!.arcos!.find((a) => a.nombre === "Las deudas")!;
  haz(p, "trama", { avanzar_arco: "Las deudas", hito: "Queman el molino" });
  t(arco().fase === "nudo", "del inicio pasa al nudo", arco().fase);
  arco().turnos_fase = 7;
  const r = haz(p, "trama", { avanzar_arco: "Las deudas", hito: "El notario confiesa", proximo_paso: "Ir a por el usurero" });
  t(arco().fase === "nudo" && arco().hito === "El notario confiesa" && arco().turnos_fase === 7 && p.trama!.paso === "Ir a por el usurero", "en el nudo se anota el giro y no se pierde el resto", r.contenido);
  t(!/avanzar_arco/.test(r.aviso ?? ""), "la mesa no ve la instrucción del DM", r.aviso);
  haz(p, "trama", { avanzar_arco: "Las deudas", fase: "desenlace", hito: "Lo acorralan" });
  t(arco().fase === "desenlace", "con la fase dicha, avanza");
}
// 4. La reacción preparada sobrevive a deshacer un turno
{
  const r = programarAccion(null, { reaccion: "Me cubro" }, { ronda: 1, asalto: 4, combate: "c1" });
  const q = r.ok ? r.programada : null!;
  t(reaccionVigente(q, { ronda: 1, asalto: 3, combate: "c1" }) && !reaccionSobra(q, { ronda: 1, asalto: 3, combate: "c1" }), "el asalto baja en el mismo combate: sigue");
  t(!!restoTrasEntregar({ ...q, texto: "Ataco" }, { ronda: 1, asalto: 3, combate: "c1" })?.reaccion, "y no se pierde al enviar una acción");
  t(!reaccionVigente(q, { ronda: 1, asalto: 5, combate: "c2" }) && reaccionSobra(q, { ronda: 1, asalto: 5, combate: "c2" }), "en otro combate no vale, y se borra");
  t(!reaccionVigente(q, { ronda: 1 }) && !reaccionSobra(q, { ronda: 1 }), "sin combate no se entrega, pero no se borra");
  const p = mesa(); haz(p, "iniciativa", { participantes: ["Dora", "Aldo"], pnj: [{ nombre: "Matón", bono_ataque: 3, ca: 5, pv: 90 }] });
  const id = p.combate!.id; haz(p, "siguiente_asalto", {});
  t(!!id && p.combate!.id === id, "cada combate tiene su identidad y el asalto no la cambia");
}
// 5. Dos golpes, y lo declarado que no se tira
{
  const p = mesa(); haz(p, "iniciativa", { participantes: ["Dora", "Aldo"], pnj: [{ nombre: "Matón", bono_ataque: 3, ca: 5, pv: 900 }] });
  haz(p, "empunar", { quien: "Dora", principal: "Espada corta", secundaria: "Daga" });
  p.combate!.turnos = {};
  const uno = { accion: "atacar", datos: { atacante: "Dora", objetivo: "Matón", arma: "Espada corta" }, resultado: "impacto" };
  const falta = (texto: string) => A.golpesSinTirar(p, [{ nombre: "Ana", texto }], [uno]).length;
  for (const s of ["Lanzar dos golpes furtivos al hombre del hacha", "Lanzar una puñalada al abdomen del herido y otra al cuello", "Le doy un tajo y luego otro al brazo", "Clavarle una segunda puñalada"]) t(falta(s) === 1, `son dos golpes: «${s}»`);
  for (const s of ["Le doy un tajo y abro la otra puerta", "Un golpe y otra vez a cubierto", "Esquivar y, si no se puede, una segunda puñalada", "Doy un tajo y digo otra cosa"]) t(falta(s) === 0, `no son dos golpes: «${s}»`);
  t(/su ataque/.test(A.golpesSinTirar(p, [{ nombre: "Ana", texto: "Lanzar dos golpes furtivos al del hacha" }], []).flatMap((y) => y.que).join()), "«dos golpes» pide también el primero");
  const tarde = { accion: "atacar", datos: { atacante: "Aldo", objetivo: "Matón" }, resultado: "Aldo ya hizo 1 ataque(s) este asalto (sin Ataque adicional…)", error: true };
  const av = A.avisosSinHacer(p, [{ nombre: "Beto", texto: "Lanzo un tajo al matón" }], [tarde]);
  t(av.length === 1 && /Aldo: su ataque no se ha tirado \(ya había gastado su acción de este asalto\)/.test(av[0]!), "se dice qué no se hizo y por qué", av);
  const raro = A.avisosSinHacer(p, [{ nombre: "Beto", texto: "Lanzo un tajo al matón" }], [{ ...tarde, resultado: "Aldo está bajo el canto: no percibe a la sirena" }]);
  t(raro.length === 1 && !/canto|sirena/.test(raro[0]!), "un motivo secreto del DM no se enseña", raro);
  const escudo = { accion: "empunar", datos: { quien: "Aldo" }, resultado: "Aldo empuña Espada larga y Escudo (gasta su acción (el escudo))" };
  t(/le costó la acción/.test(A.avisosSinHacer(p, [{ nombre: "Beto", texto: "Me pongo el escudo y lanzo un corte" }], [escudo])[0] ?? ""), "embrazar el escudo explica el golpe perdido");
  haz(p, "empunar", { quien: "Aldo", principal: "Espada larga", secundaria: "Escudo" });
  t(A.avisosSinHacer(p, [{ nombre: "Ana", texto: "Un tajo" }], [uno]).length === 0, "lo tirado no avisa");
  // El malus de apuntar se ve en el aviso
  p.combate!.turnos = {};
  const tiro = haz(p, "atacar", { atacante: "Dora", objetivo: "Matón", arma: "Espada corta", dano: "1d6+3", apuntar: "cuello" });
  t(/apunta a cuello [-−]4/.test(tiro.aviso ?? ""), "el aviso dice cuánto resta apuntar", tiro.aviso);
}
// 6. Un enemigo con ficha no pega más de lo que dice su ficha
{
  const p = mesa(); haz(p, "iniciativa", { participantes: ["Aldo"], pnj: [{ nombre: "Matón", clase: "Mercenario del Cuervo", raza: "Humano del Faro", nivel: 2 }] });
  const f = Object.values(p.combate!.pnj)[0]!.ficha;
  t(!!f, "el matón tiene ficha");
  let vistos = 0;
  if (f) for (let i = 0; i < 30; i++) { p.combate!.turnos = {}; p.personajes.Aldo!.pv = 60; const r = ejecutar("atacar", { atacante: "Matón", objetivo: "Aldo", arma: f.arma, dano: "9d8+9" }, p); if (/según su ficha/.test(r.contenido)) vistos++; }
  t(!f || vistos === 30, "el daño inflado se cambia por el de su ficha", vistos);
}
// 7. Catálogo: lo que dice el texto del arma y lo que aplica el motor coinciden
for (const b of BASES.filter((x) => x.clase === "arma")) {
  const q = propiedades(b.nombre), d = b.detalle;
  t(!!q, `${b.nombre} tiene propiedades`);
  if (!q) continue;
  if (/\bligera\b/.test(d)) t(!!q.ligera, `${b.nombre}: ligera`);
  if (/\bsutil\b/.test(d)) t(!!q.sutil, `${b.nombre}: sutil`);
  if (/arrojadiza/.test(d)) t(!!q.arrojadiza, `${b.nombre}: arrojadiza`);
  if (/\balcance\b/.test(d)) t(!!q.alcance, `${b.nombre}: alcance`);
  if (/\d+\/\d+ m/.test(d)) t(!!q.municion, `${b.nombre}: munición`);
  if (/a dos manos\)/.test(d)) t(!!q.versatil, `${b.nombre}: versátil`);
}
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
