// La cobertura que el motor recuerda (cobertura.ts): se pone, dura entre asaltos, cuenta a distancia y en salvaciones de DES, se pierde al moverse,
// y en modo ahorro se añade sola cuando el jugador lo escribe.
import * as A from "../../src/ahorro.js";
import { coberturaDicha } from "../../src/cobertura.js";
import { estadoParaDM } from "../../src/navegador.js";
import { ejecutar } from "../../src/herramientas.js";
import { nuevaPartida, type Partida } from "../../src/estado.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const haz = (p: Partida, a: string, d: unknown) => { const r = ejecutar(a, d, p); if (r.error) throw new Error(`${a}: ${r.contenido}`); return r; };
const mesa = () => {
  const p = nuevaPartida();
  for (const jugador of ["Ana", "Beto"]) haz(p, "tirar_don_arcano", { jugador });
  const f = { raza: "Humano del Faro", nivel: 2, pv_max: 60, ca: 14, atributos: { fue: 12, des: 16, con: 14, int: 10, sab: 12, car: 10 }, personalidad: ["valiente"], veterania: "curtido" };
  haz(p, "guardar_personaje", { ...f, nombre: "Dora", jugador: "Ana", clase: "Degollador", inventario: ["Daga", "Arco corto"] });
  haz(p, "guardar_personaje", { ...f, nombre: "Aldo", jugador: "Beto", clase: "Mercenario del Cuervo", inventario: ["Espada larga", "Escudo"] });
  for (const x of Object.values(p.personajes)) x.pv = x.pv_max = 500;
  haz(p, "iniciativa", { participantes: ["Dora", "Aldo"], pnj: [{ nombre: "Arquero", bono_ataque: 4, ca: 12, pv: 500 }, { nombre: "Matón", bono_ataque: 4, ca: 12, pv: 500 }] });
  p.combate!.sorprendidos = [];
  haz(p, "plano", { escena: "cubierta", poner: [{ nombre: "Dora", tipo: "pj" }, { nombre: "Matón", tipo: "pnj", ref: "Dora", direccion: "N", metros: 1.4 }, { nombre: "Arquero", tipo: "pnj", ref: "Dora", direccion: "S", metros: 15 }, { nombre: "Aldo", tipo: "pj", ref: "Dora", direccion: "E", metros: 5 }] });
  return p;
};
const cub = (p: Partida, x: object = {}) => haz(p, "accion_combate", { quien: "Dora", accion: "cubrirse", cobertura: "media", detalle: "tras el mástil", ...x });
const flecha = (p: Partida, x: object = {}) => ejecutar("atacar", { atacante: "Arquero", objetivo: "Dora", dano: "1d4", a_distancia: true, ...x }, p);
const caDe = (r: { aviso?: string | null }) => Number(/vs CA (\d+)/.exec(r.aviso ?? "")?.[1]);
const de = (p: Partida) => p.combate!.turnos?.Dora?.cubierto;

{
  const p = mesa(), base = caDe(flecha(p));
  haz(p, "siguiente_asalto", {});
  const r = cub(p);
  t(/🛡 Dora se pone a cubierto tras el mástil/.test(r.aviso ?? "") && !p.combate!.turnos!.Dora!.adicional, "se avisa a la mesa y no gasta acción adicional", r.aviso);
  t(!ejecutar("atacar", { atacante: "Dora", objetivo: "Matón", arma: "Daga", dano: "1d4+3" }, p).error && !!de(p), "puede atacar igual y sigue a cubierto");
  const f = flecha(p);
  t(caDe(f) === base + 2 && /cobertura media: CA \+2/.test(f.aviso ?? ""), "la flecha se topa con +2 sin que nadie lo pida", f.aviso);
  haz(p, "siguiente_asalto", {});
  t(caDe(flecha(p)) === base + 2, "sigue en el asalto siguiente");
  t(/Dora \([^)]*a cubierto tras el mástil/.test(estadoParaDM(p)), "el DM lo ve en el estado");
  haz(p, "siguiente_asalto", {});
  t(caDe(ejecutar("atacar", { atacante: "Matón", objetivo: "Dora", dano: "1d4" }, p)) === base, "a quien la golpea cuerpo a cuerpo no lo para");
  t(caDe(flecha(p, { cobertura: "ninguna" })) === base, "el DM puede decir que ese tirador la ve sin nada en medio");
  haz(p, "siguiente_asalto", {});
  t(caDe(flecha(p, { cobertura: "tres cuartos" })) === base + 5, "lo que diga en un ataque manda, aunque lo escriba con otras palabras");
  haz(p, "siguiente_asalto", {});
  haz(p, "plano", { mover: [{ nombre: "Dora", direccion: "E", metros: 1 }] });
  t(!!de(p), "acomodarse un paso no la saca");
  const m = haz(p, "plano", { mover: [{ nombre: "Dora", direccion: "E", metros: 4 }] });
  t(!de(p) && /deja la cobertura/.test(m.aviso ?? ""), "al moverse la pierde y se dice", m.aviso);
  t(caDe(flecha(p)) === base, "y ya no cuenta");
}
{
  const p = mesa();
  cub(p); haz(p, "plano", { mover: [{ nombre: "Dora", direccion: "E", metros: 4 }] });
  t(!!de(p), "el movimiento del mismo asalto es el que la lleva hasta allí");
  cub(p, { cobertura: "total", detalle: "la pared" });
  const f = flecha(p);
  t(!!f.error && /cobertura total/.test(f.contenido), "con cobertura total no se le apunta", f.contenido);
  haz(p, "atacar", { atacante: "Dora", objetivo: "Matón", arma: "Daga", dano: "1d4+3", a_distancia: true });
  t(de(p)?.tipo === "tres_cuartos" && !flecha(p).error, "al atacar se asoma y baja a tres cuartos");
  haz(p, "accion_combate", { quien: "Dora", accion: "esquivar" }); cub(p);
  t(!!p.combate!.turnos!.Dora!.esquiva, "cubrirse no borra la esquiva");
  haz(p, "accion_combate", { quien: "Dora", accion: "a cubierto", cobertura: "3/4" });
  t(de(p)?.tipo === "tres_cuartos", "«a cubierto, 3/4» se entiende");
  const con = [0, 1].map((i) => { if (i) haz(p, "accion_combate", { quien: "Dora", accion: "cubrirse", cobertura: "ninguna" }); return Number(/\]\s*([+-]\s*\d+)/.exec(haz(p, "prueba", { quien: "Dora", tipo: "salvacion", atributo: "des", cd: 10, motivo: "metralla" }).contenido)?.[1]?.replace(/\s/g, "")); });
  t(con[0] === con[1]! + 5, "la salvación de DES la suma sola", con);
  t(!de(p), "y puede salir de ella");
  cub(p); haz(p, "terminar_combate", {});
  t(!p.combate, "al acabar el combate no queda nada");
}
{ // lo que escribe el jugador
  const si: [string, string, string?][] = [
    ["ataco y me pongo a cubierto detras del mastil", "media", "mástil"], ["me cubro tras la esquina", "tres_cuartos", "la esquina"], ["disparo y vuelvo a cubierto", "media"],
    ["me escondo detras de unos barriles", "media", "unos barriles"], ["corro a ponerme a cubierto", "media"], ["me parapeto y disparo", "media"], ["busco cobertura", "media"], ["me agacho tras la borda", "media", "la borda"],
  ];
  for (const [x, tipo, tras] of si) { const c = coberturaDicha(x); t(c?.tipo === tipo && c?.tras === tras, `«${x}»`, JSON.stringify(c)); }
  for (const x of ["lanzar un tajo y cubrir a dionisio con el escudo", "me cubro con el escudo", "me pongo detras del hombre del hacha", "disparo al que esta a cubierto", "no me pongo a cubierto", "ataco al de detras de la mesa", "salgo de detras del barril", "miro detras de la puerta", "me pongo al lado de dario"])
    t(coberturaDicha(x) === null, `no es cubrirse: «${x}»`, JSON.stringify(coberturaDicha(x)));
}
{ // modo ahorro
  const p = mesa(), acc = [{ nombre: "Ana", texto: "Apuñalo al matón y me pongo a cubierto detrás del mástil" }];
  const suyo = { accion: "atacar", datos: { atacante: "Dora", objetivo: "Matón", arma: "Daga" } }, ajeno = { accion: "atacar", datos: { atacante: "Arquero", objetivo: "Dora", a_distancia: true } };
  const orden = (l: A.AccionPedida[]) => l.map((a) => a.accion === "atacar" ? a.datos.atacante : a.datos.accion ?? a.accion).join(",");
  t(orden(A.cubrirseATiempo(p, acc, [suyo, ajeno])) === "Dora,cubrirse,Arquero", "se cubre tras su golpe y antes de la flecha", orden(A.cubrirseATiempo(p, acc, [suyo, ajeno])));
  t(orden(A.cubrirseATiempo(p, acc, [ajeno])) === "cubrirse,Arquero", "si su golpe no se pidió, antes de que le disparen");
  t(orden(A.cubrirseATiempo(p, acc, [suyo, { accion: "siguiente_asalto", datos: {} }, suyo])) === "Dora,cubrirse,siguiente_asalto,Dora", "en su asalto, no en el siguiente");
  const no = { accion: "accion_combate", datos: { quien: "Dora", accion: "cubrirse", cobertura: "ninguna" } };
  t(A.cubrirseATiempo(p, acc, [suyo, no]).length === 2, "si el DM dice que no hay dónde, manda él");
  t(A.cubrirseATiempo(p, acc, [ajeno], [{ ...no, resultado: "" }]).length === 1, "y no se repite en el mismo turno");
  t(A.golpesSinTirar(p, acc, [{ ...no, resultado: "" }]).length === 1, "cubrirse no hace pasar por tirado su golpe");
  t(/Dora \(mástil\)/.test(A.textoCubrirse(p, acc)) && A.textoCubrirse(p, []) === "", "en el modo normal se le recuerda al DM");
  delete p.combate; t(A.cubrirseATiempo(p, acc, []).length === 0, "fuera de combate no hace nada");
}
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
