// Lo que sacó la mezcla de las 89 acciones (tests/auditoria/todo.ts), fijado: acciones rechazadas que no dejan nada a medias, datos del DM
// incompletos, quien sigue a 0 PV, y avisos sin nombres internos.
import { ejecutar, herramientas } from "../../src/herramientas.js";
import { fichaTexto, nuevaPartida, type Partida } from "../../src/estado.js";
import { estadoParaDM } from "../../src/navegador.js";
import { avisoLegible } from "../../src/legible.js";
import { usarHabilidad } from "../../src/bestiario.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const ficha = (nombre: string, jugador: string, x: object = {}) => ({ nombre, jugador, don_arcano: false, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 13, atributos: { fue: 14, des: 12, con: 12, int: 10, sab: 10, car: 10 }, oro: 10, inventario: ["Espada larga"], ...x });
const mesa = (): Partida => { const p = nuevaPartida(); for (const f of [ficha("Bren", "ana"), ficha("Cira", "leo")]) { const r = ejecutar("guardar_personaje", f, p); if (r.error) throw new Error(r.contenido); } return p; };
const foto = (p: Partida) => JSON.stringify({ ...p, accionesUsadas: 0, situacionesVistas: 0 });
const bicho = (pv: string, habilidades: object[] = []) => ({ nombre: "Cosa", categoria: "monstruo", peligro: 2, region: "r", descripcion: "d", ca: 12, pv, velocidad: "9 m", atributos: "FUE 12", ataques: ["Garra +4, 1d6+2"], rasgos: [], habilidades });

{ // rechazada: nada a medias, y los objetos siguen siendo los mismos
  const p = mesa(), bren = p.personajes.Bren!, antes = foto(p);
  const r = ejecutar("modificar_personaje", { nombre: "Bren", pv_cambio: -5, oro_cambio: 7, agregar_objetos: ["Cuerda"], subclase: "Ninguna que exista" }, p);
  t(!!r.error, "se rechaza", r.contenido);
  t(foto(p) === antes, "y no queda nada a medias", `${bren.pv} PV, ${bren.oro} po, ${bren.inventario}`);
  t(p.personajes.Bren === bren, "la ficha sigue siendo el mismo objeto");
  const s = ejecutar("siguiente_asalto", {}, p);
  t(!!s.error && foto(p) === antes, "un asalto sin combate no mueve el reloj", s.contenido);
}
{ // habilidad extra mal escrita: se avisa al guardar, y si ya estaba guardada no rompe nada
  const p = mesa();
  t(!!ejecutar("guardar_personaje", ficha("Dax", "sol", { habilidad_extra: "volar muy alto" }), p).error && !p.personajes.Dax, "habilidad extra inventada: rechazada entera");
  (p.personajes.Bren as { habilidad_extra?: string }).habilidad_extra = "volar muy alto";
  t(/Bren/.test(fichaTexto(p.personajes.Bren!)) && /Bren/.test(estadoParaDM(p)), "ya guardada: la partida se sigue viendo");
}
for (const [pv, vale] of [["45", 1], ["6d8+18", 1], ["45 (6d8+18)", 1], ["muchos", 0], ["0", 0], ["", 0]] as const) {
  const p = mesa(), r = ejecutar("aparecer_criatura", { nombre: "Cosa", definicion: bicho(pv) }, p), c = p.jefes.Cosa;
  t(vale ? !!c && c.pv > 0 && c.pv === c.pv_max : !!r.error && !c, `PV «${pv}»`, `${r.contenido.slice(0, 90)} ${c?.pv}`);
  if (pv.startsWith("45")) t(c?.pv_max === 45, `«${pv}» son 45`, c?.pv_max);
}
{ // salvación sin CD: se tira igual (antes todos fallaban sin tirar)
  const p = mesa(), h = { nombre: "Bramido", descripcion: "Retumba", salvacion: "con", dano: "1d4" };
  const r = ejecutar("aparecer_criatura", { nombre: "Cosa", definicion: bicho("30", [h]) }, p);
  t(!r.error && /CON CD 12/.test(r.contenido) && !/undefined/.test(r.contenido), "CD por el peligro", r.contenido.slice(-300));
  const u = usarHabilidad(p.jefes.Cosa, h as never, [p.personajes.Bren!]);
  t(/CD 12/.test(u), "y se salva contra ella", u);
}
{ // a 0 PV no se despierta quitando el estado
  const p = mesa();
  ejecutar("modificar_personaje", { nombre: "Bren", pv_cambio: -20, sin_estado: true }, p);
  t(p.personajes.Bren!.pv === 0 && p.personajes.Bren!.condiciones.includes("inconsciente"), "cae inconsciente", p.personajes.Bren!.condiciones);
  ejecutar("condicion", { objetivo: "Bren", accion: "quitar", condicion: "inconsciente" }, p);
  t(p.personajes.Bren!.condiciones.includes("inconsciente"), "sigue inconsciente a 0 PV", p.personajes.Bren!.condiciones);
  ejecutar("modificar_personaje", { nombre: "Bren", pv_cambio: 5 }, p);
  t(!p.personajes.Bren!.condiciones.includes("inconsciente"), "con 5 PV despierta", p.personajes.Bren!.condiciones);
}
{ // lo que falta se dice en claro
  const p = mesa();
  for (const [n, d] of [["buscados", { accion: "detalle" }], ["buscados", { accion: "cartel", datos: {} }], ["iniciativa", { participantes: ["Bren"], pnj: [{}] }]] as const) { const r = ejecutar(n, d, p); t(!!r.error && !/undefined/.test(r.contenido), `${n}: dice qué falta`, r.contenido); }
}
{ // avisos a la mesa
  const N = new Set(herramientas.map((h) => h.name)), v = (a: string, b: string) => t(avisoLegible(a, N) === b, a.slice(0, 50), avisoLegible(a, N));
  v("Aprende los hechizos con solo verlos (comprender_magia con visto=true).", "Aprende los hechizos con solo verlos.");
  v("P sangra: 1 PV por asalto hasta detenerla (detener_hemorragia, un vendaje o magia).", "P sangra: 1 PV por asalto hasta detenerla (un vendaje o magia).");
  v("Objetivo: Ogro. Aplica tú el efecto con esa tirada: danar_criatura, y condicion si deja algún estado.", "Objetivo: Ogro.");
  v("Es competente (sigilo, juego_de_manos). prueba, atacar y lanzar ya la aplican: no la sumes a mano.", "Es competente (sigilo, juego de manos).");
  v("Se detiene. (Si corre, accion_combate correr, mueve el doble.)", "Se detiene. (Si corre, mueve el doble.)");
  v("Lo aprende el Druida con comprender_magia {quien, pergamino}.", "Lo aprende el Druida.");
  v("Le falta la dote (dote {accion: lista}).\nSigue en pie", "Le falta la dote.\nSigue en pie");
  v("Guarda un voto. Se sella con modificar_personaje {voto: {accion: sellar, medio: pergamino}}.", "Guarda un voto. Se sella.");
  v("🎲 1d20 [7]+3 = 10 (nervios -2 (golpea después)) vs CA 12 → fallo", "🎲 1d20 [7]+3 = 10 (nervios -2 (golpea después)) vs CA 12 → fallo");
}
{ // con la pelea abierta no se descansa, ni se viaja, ni pasan horas; con ella resuelta, sí
  const p = mesa(); ejecutar("tiempo", { fijar: { dia: 1, hora: 9 } }, p); ejecutar("iniciativa", { participantes: ["Bren", "Cira"], pnj: [{ nombre: "Matón", bono_ataque: 3, ca: 12, pv: 14, clase: "Degollador", rango: "tropa" }] }, p);
  t(!!p.combate, "hay pelea"); const antes = foto(p);
  for (const [n, d] of [["descanso", { tipo: "corto" }], ["viajar", { horas: 2, ritmo: "normal", terreno: "camino" }], ["tiempo", { avanzar: { minutos: 45 } }], ["avanzar_asaltos", { asaltos: 300 }]] as const) { const r = ejecutar(n, d, p); t(!!r.error && foto(p) === antes, `${n} en plena pelea: no`, r.contenido.slice(0, 160)); }
  t(!ejecutar("tiempo", { avanzar: { minutos: 2 } }, p).error, "dos minutos sí");
  for (const n of Object.values(p.combate!.pnj)) n.pv = 0;
  const r = ejecutar("tiempo", { avanzar: { minutos: 45 } }, p); t(!r.error, "sin rivales en pie, sí", r.contenido);
}
{ // los muertos no recuperan PV; al revivir no arrastran las salvaciones que los mataron
  const p = mesa(), b = p.personajes.Bren!;
  ejecutar("modificar_personaje", { nombre: "Bren", pv_cambio: -20, sin_estado: true }, p); ejecutar("modificar_personaje", { nombre: "Bren", agregar_condiciones: ["muerto"] }, p);
  const r = ejecutar("modificar_personaje", { nombre: "Bren", pv_cambio: 9 }, p); t(b.pv === 0 && !b.muerte && /está muerto/.test(r.contenido), "curar a un muerto no le da PV", `${b.pv} ${b.condiciones}`);
  ejecutar("modificar_personaje", { nombre: "Bren", quitar_condiciones: ["muerto"], pv_cambio: 5 }, p); t(b.pv === 5 && !b.muerte && !b.condiciones.includes("inconsciente"), "revivido y despierto", `${b.pv} ${b.condiciones}`);
}
{ // una criatura a 0 PV sale de la iniciativa aunque nadie la retirase
  const p = mesa(); ejecutar("aparecer_criatura", { nombre: "Ogro" }, p); ejecutar("iniciativa", { participantes: ["Bren", "Cira", "Ogro"] }, p);
  p.jefes.Ogro!.pv = 0; const r = ejecutar("siguiente_asalto", {}, p);
  t(!p.jefes.Ogro && !p.combate!.orden.some((o) => o.nombre === "Ogro") && /Ogro cae/.test(r.aviso ?? ""), "sale de escena", r.aviso);
}
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
