// Explosivos arrojadizos y otros fallos vistos en una partida real (datos inventados): turno cargado al asalto siguiente, botín que nadie recibe,
// muertes que no constan en los dos sitios, hora de la noche y nombres nuevos.
import { ejecutar, fijarAccionesDelTurno, turnoPorJugar, cerrarAsalto } from "../../src/herramientas.js";
import { nuevaPartida, type Partida } from "../../src/estado.js";
import { avisoExplosivos, esExplosivo, lanzaExplosivo } from "../../src/explosivos.js";
import { recogerBotin } from "../../src/botin.js";
import { acabarTurnoEnCurso, turnoDe } from "../../src/combate.js";
import { golpesSinTirar } from "../../src/ahorro.js";
import { pistasDeRepaso } from "../../src/repaso.js";
import { tablero } from "../../src/secuencia.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const haz = (p: Partida, n: string, d: unknown) => { const r = ejecutar(n, d, p); if (r.error) throw new Error(`${n}: ${r.contenido}`); return r; };
/** Dados fijos: cada tirada saca estas caras, en orden; después, la última. */
const original = globalThis.crypto.getRandomValues;
const dados = (...caras: number[]) => { let i = 0; (globalThis.crypto as unknown as { getRandomValues: unknown }).getRandomValues = (b: Uint32Array) => { b[0] = caras[Math.min(i++, caras.length - 1)]! - 1; return b; }; };
const libres = () => { (globalThis.crypto as unknown as { getRandomValues: unknown }).getRandomValues = original.bind(globalThis.crypto); };
const ficha = (nombre: string, jugador: string, x: object = {}) => ({ nombre, jugador, don_arcano: false, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 13, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 10, car: 10 }, ...x });
const mesa = (pelea = true) => {
  const p = nuevaPartida(); fijarAccionesDelTurno(null); libres();
  haz(p, "guardar_personaje", ficha("Aldo", "Ana")); haz(p, "guardar_personaje", ficha("Bruno", "Blas"));
  p.personajes.Aldo!.inventario.push("Explosivo de minero (x2)");
  haz(p, "tiempo", { fijar: { dia: 1, hora: 9 } });
  if (pelea) haz(p, "iniciativa", { participantes: ["Aldo", "Bruno"], pnj: [{ nombre: "Matón", pv: 30, ca: 12, bono_ataque: 3 }, { nombre: "Ballestero", pv: 4, ca: 12, bono_ataque: 3 }] });
  return p;
};
const lanza = (p: Partida, x: object = {}) => ejecutar("atacar", { atacante: "Aldo", objetivo: "Matón", arma: "Explosivo de minero", alcanza: ["Matón", "Ballestero"], ...x }, p);
const cuantos = (p: Partida) => p.personajes.Aldo!.inventario.filter((x) => esExplosivo(x)).join("|");

// 1. Falla: cae desviado, no se tira nada más y se gasta uno
{
  const p = mesa(); dados(2); const r = lanza(p); libres();
  t(!r.error && /cae desviado/.test(r.aviso ?? "") && !/salvaci|metralla/i.test(r.aviso ?? ""), "falla: ni daño ni salvaciones", r.contenido);
  t(p.combate!.pnj!["Matón"]!.pv === 30 && p.combate!.pnj!["Ballestero"]!.pv === 4, "falla: nadie pierde PV");
  t(!/x2/.test(cuantos(p)) && cuantos(p).length > 0, "gasta uno", cuantos(p));
  const otra = lanza(p); t(!!otra.error && !!cuantos(p), "con un ataque por asalto no lanza dos", otra.contenido);
}
// 2. Acierta: una tirada de daño para todos, salvación de cada uno y PV restados
{
  const p = mesa(); dados(15); const r = lanza(p); libres(); // 15 en todo: los d6 dan 15 % 6
  const m = 30 - p.combate!.pnj!["Matón"]!.pv!;
  t(!r.error && /da en el punto/.test(r.aviso ?? "") && /salvación/i.test(r.aviso ?? ""), "acierta: salvan", r.contenido);
  t(m >= 1 && m <= 12 && p.combate!.pnj!["Ballestero"]!.pv! < 4, "resta los PV solo", [m, p.combate!.pnj!["Ballestero"]!.pv]);
  t((r.contenido.match(/Daño de fuego/g) ?? []).length === 1, "una sola tirada de daño");
}
// 3. Alcanza a aliados, no a quien no está; sin ficha avisa sin gastar y, si insiste, sigue
{
  const p = mesa(); dados(18, 3, 3, 1); const antes = p.personajes.Bruno!.pv, r = lanza(p, { alcanza: ["Bruno"] }); libres();
  t(!r.error && p.personajes.Bruno!.pv < antes, "también a un aliado", r.contenido);
  const q = mesa(); fijarAccionesDelTurno(["Ana: lanzo un explosivo al grupo"]);
  const a = lanza(q, { alcanza: ["Matón", "Encapuchado"] });
  t(!!a.error && /Encapuchado/.test(a.contenido) && /x2/.test(cuantos(q)) && !turnoDe(q, "Aldo").ataques, "sin ficha: no gasta ni tira", a.contenido);
  t(!lanza(q, { alcanza: ["Matón", "Encapuchado"] }).error, "si insiste, se resuelve");
  t(!!lanza(q).error, "un explosivo por turno");
  haz(q, "modificar_personaje", { nombre: "Aldo", quitar_objetos: ["Explosivo de minero (x2)"] });
  t(!!cuantos(q), "el registro no lo descuenta otra vez", cuantos(q));
  fijarAccionesDelTurno(null);
}
// 4. Dificultad: 10 como poco; más si hay humo. Bajo el agua no prende. Sin explosivos, no se puede.
{
  const p = mesa(false); dados(6); const r = lanza(p, { objetivo: "la puerta del almacén", alcanza: [] }); libres();
  t(!r.error && /dificultad 10/.test(r.contenido), "a una cosa, dificultad 10 y fuera de combate", r.contenido);
  dados(6); const h = lanza(p, { objetivo: "la puerta del almacén", alcanza: [], ca: 18 }); libres();
  t(/dificultad 18/.test(h.contenido) && /desviado/.test(h.contenido) && !cuantos(p), "con humo, más difícil; gasta el último", h.contenido);
  t(!!lanza(p).error, "ya no le quedan");
  const q = mesa(); q.personajes.Aldo!.condiciones.push("sumergido"); const s = lanza(q);
  t(!!s.error && /x2/.test(cuantos(q)), "bajo el agua no prende ni se gasta", s.contenido);
}
// 5. Los dados sueltos del explosivo remiten a atacar; los de otra cosa, no
{
  const p = mesa(); fijarAccionesDelTurno(["Ana: Aldo enciende la mecha y lanza un explosivo a la puerta"]);
  t(!!ejecutar("tirar_dados", { expresion: "2d6", motivo: "Daño del explosivo" }, p).error, "daño suelto: no");
  t(!ejecutar("tirar_dados", { expresion: "1d6", motivo: "Cuántos guardias hay" }, p).error, "otros dados: sí");
  t(golpesSinTirar(p, [{ nombre: "Ana", texto: "Aldo enciende la mecha y lanza un explosivo a la puerta" }], []).some((x) => /explosivo/.test(JSON.stringify(x))), "declarado y sin tirar: se reclama");
  fijarAccionesDelTurno(["Ana: Aldo mira el mar"]);
  t(!ejecutar("tirar_dados", { expresion: "2d6", motivo: "Explosión de gas en la mina" }, p).error, "una explosión ajena se tira suelta");
  fijarAccionesDelTurno(null);
  t(/Aldo/.test(avisoExplosivos(p)) && !/Bruno/.test(avisoExplosivos(p)), "el DM lo sabe solo por quien los lleva");
  p.personajes.Aldo!.inventario = []; t(avisoExplosivos(p) === "", "nadie lleva: sin aviso");
  t(lanzaExplosivo("le tiro la bomba al grupo") && !lanzaExplosivo("guardo el explosivo en la mochila") && !lanzaExplosivo("lanzo un dardo"), "se reconoce lanzar");
}
// 6. El DM abre el asalto antes de mover a quien actúa: lo que gasta es de su turno, no del siguiente
{
  const p = mesa(); fijarAccionesDelTurno(["Ana: corro hacia la puerta"], turnoPorJugar(p, "Aldo"));
  haz(p, "siguiente_asalto", {});
  turnoDe(p, "Aldo").movido = 9; turnoDe(p, "Aldo").ataques = 1; turnoDe(p, "Bruno").movido = 3;
  t(p.combate!.ronda === 2, "el asalto avanza"); acabarTurnoEnCurso(p);
  t(!turnoDe(p, "Aldo").movido && !turnoDe(p, "Aldo").ataques && !p.combate!.sigue && turnoDe(p, "Bruno").movido === 3, "su turno siguiente empieza limpio", p.combate!.turnos);
  // Quien ya había gastado su acción antes del mensaje sí la recupera
  turnoDe(p, "Aldo").ataques = 1; fijarAccionesDelTurno(["Ana: ataco"], turnoPorJugar(p, "Aldo")); haz(p, "siguiente_asalto", {});
  t(!turnoDe(p, "Aldo").ataques && !p.combate!.sigue, "asalto nuevo de verdad");
  // No hay acciones dobles dentro del mismo mensaje
  fijarAccionesDelTurno(["Ana: ataco"], turnoPorJugar(p, "Aldo")); turnoDe(p, "Aldo").ataques = 1; haz(p, "siguiente_asalto", {});
  t(turnoDe(p, "Aldo").ataques === 1, "no ataca dos veces en un mensaje"); acabarTurnoEnCurso(p);
  // El cierre automático no deja nada a medias
  turnoDe(p, "Aldo").movido = 9; cerrarAsalto(p, p.combate!.ronda); t(!turnoDe(p, "Aldo").movido && !p.combate!.sigue, "cierre automático limpio");
  fijarAccionesDelTurno(null);
}
// 7. Botín: lo recoge quien saquea
{
  const p = mesa(false), pend = () => { p.botinPendiente = { oro: 5, objetos: ["Cota vieja [O90]", "Arco largo [O91]"], avisos: 0 }; }, oro = p.personajes.Aldo!.oro;
  pend(); t(recogerBotin(p, [{ nombre: "Ana", texto: "Me voy a dormir" }], false) === "" && !!p.botinPendiente, "si nadie saquea, no");
  t(recogerBotin(p, [{ nombre: "Ana", texto: "Registro los cuerpos pero solo me llevo el arco" }], false) === "", "si elige, decide el DM");
  t(/Cota vieja/.test(recogerBotin(p, [{ nombre: "Ana", texto: "Aldo va a lootear los cuerpos" }], true)) && p.personajes.Aldo!.inventario.includes("Arco largo [O91]") && p.personajes.Aldo!.oro === oro && !p.botinPendiente, "se lo lleva, sin sumar dos veces el oro");
  pend(); recogerBotin(p, [{ nombre: "Blas", texto: "Registro a los muertos" }], false);
  t(p.personajes.Bruno!.oro >= 5 && !p.personajes.Bruno!.inventario.includes("Arco largo [O91]"), "sin duplicar lo que ya lleva otro");
}
// 8. Muertes: constan en la pelea y en la lista de gente
{
  const p = mesa(); haz(p, "pnj", { nombre: "Matón", rol: "matón", voz: "ronca", quiere: "cobrar", funcion: "rival", estado: "vivo" }); haz(p, "pnj", { nombre: "Ballestero", rol: "vigía", voz: "aguda", quiere: "cobrar", funcion: "rival", estado: "vivo" });
  haz(p, "pnj", { nombre: "Matón", estado: "medio muerto de miedo" }); t(p.combate!.pnj!["Matón"]!.pv === 30, "«medio muerto» no mata");
  t(pistasDeRepaso(p, { texto: "El ballestero cae muerto sobre la cubierta.", llamadas: [] }).some((x) => /Ballestero/.test(x) && /muerto/.test(x)), "el relato lo mata y el motor no: pista");
  haz(p, "pnj", { nombre: "Ballestero", estado: "muerto, sobre la cubierta" }); t(p.combate!.pnj!["Ballestero"]!.pv === 0, "el relato lo mata: cae en la pelea");
  p.combate!.pnj!["Matón"]!.pv = 1; dados(15); lanza(p, { alcanza: [] }); libres();
  t(p.combate!.pnj!["Matón"]!.pv === 0 && /ca[ií]do/.test(Object.values(p.pnjs!).find((x) => x.nombre === "Matón")!.estado ?? ""), "cae en la pelea: consta en su ficha", p.pnjs);
}
// 9. De madrugada el DM sabe cuánto falta para que clareé; y los nombres dichos en voz alta
{
  const p = mesa(false); p.reloj!.segundos = 86400 + 2 * 3600;
  t(!p.calendario || /NOCHE CERRADA: faltan \d/.test(tablero(p)), "noche cerrada a las dos", tablero(p).slice(0, 300));
  p.reloj!.segundos = 86400 + 12 * 3600; t(!/NOCHE CERRADA/.test(tablero(p)), "a mediodía, no");
  t(pistasDeRepaso(p, { texto: "—Me llamo Irune —dice la chica—. Ella es Selva, mi hermana.", llamadas: [] }).some((x) => /Irune/.test(x)), "«me llamo» cuenta como nombre nuevo");
  t(pistasDeRepaso(p, { texto: "Él es Torvo, el patrón.", llamadas: [] }).some((x) => /Torvo/.test(x)), "«él es», también");
}
// 10. Con la lista de PNJ llena se olvida a los muertos y a los más lejanos, no a los primeros
{
  const p = mesa(false), base = { rol: "", voz: "v", quiere: "algo", actitud: "", dicho: [] }; p.pnjs = {};
  for (let i = 0; i < 40; i++) p.pnjs[`N${i}`] = { ...base, nombre: `N${i}`, en_escena: false, visto: i === 0 ? 99 : 10 + i, estado: i === 30 ? "muerto en la lonja" : "vivo" } as never;
  haz(p, "pnj", { nombre: "Nuevo", voz: "v", quiere: "algo" }); t(!p.pnjs!.N30 && !!p.pnjs!.N0 && !!p.pnjs!.Nuevo, "sale el muerto");
  haz(p, "pnj", { nombre: "Otra", voz: "v", quiere: "algo" }); t(!p.pnjs!.N1 && !!p.pnjs!.N0, "luego, quien lleva más sin salir");
}
libres();
console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
