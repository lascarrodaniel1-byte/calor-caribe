// Los treinta hechizos nuevos (reglas_hechizos): cada uno en juego, sus límites y que las partidas empezadas no los ven.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { consultaDeEstado, estadoParaDM } from "../../src/navegador.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
import { catalogoDeEscena, escenaDe } from "../../src/ahorro.ts";
import { HECHIZOS, buscarHechizo } from "../../src/magia.ts";
import { HECHIZOS_NUEVOS, LINEA_CATALOGO_HECHIZOS, volando } from "../../src/hechizos_base.ts";
import { caEfectiva } from "../../src/manos.ts";
import { validarFicha } from "../../src/formulario.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const original = crypto.getRandomValues.bind(crypto);
/** Los primeros dados sacan `valores` (acotados a sus caras); los demás, `resto`; null = azar. */
const dados = (resto: number | null, ...valores: number[]) => {
  const cola = [...valores];
  crypto.getRandomValues = (resto === null && !cola.length ? original : ((b: Uint32Array) => { const v = cola.length ? cola.shift()! : resto ?? 3; b[0] = v - 1; return b; })) as typeof crypto.getRandomValues;
};

function mk(vieja = false) {
  dados(null);
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza; delete p.reglas_dureza;
  if (vieja) delete p.reglas_hechizos;
  const E = (n: string, d: object) => { const r = ejecutar(n, d as never, p); return { ...r, t: String(r.contenido) }; };
  for (const [nombre, clase] of [["Mago", "Hechicero"], ["Durin", "Mercenario del Cuervo"], ["Ana", "Mercenario del Cuervo"]]) {
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: `j${nombre}`, raza: "Humano del Faro", clase, nivel: 9, pv_max: 60, ca: 12, atributos: { fue: 16, des: 12, con: 14, int: 16, sab: 12, car: 10 }, inventario: ["Espada larga", "Odre vacío"], ...(clase === "Hechicero" ? { tipos_magia: ["mente"], linaje: "noble" } : {}) });
    if (r.error) throw new Error(r.t);
  }
  const mago = p.personajes["Mago"]!, durin = p.personajes["Durin"]!, ana = p.personajes["Ana"]!;
  Object.assign(mago.magia!, { maestria: "ascendido", don: true, escuelas: ["elemental", "curacion", "necromancia", "mente", "proteccion", "sombra", "adivinacion"], hechizos: HECHIZOS_NUEVOS.map((h) => h.nombre) });
  /** Lanza con éxito (20 natural) y las salvaciones siguientes sacan `salv`. */
  const L = (hechizo: string, objetivo?: string, salv = 1, mas: object = {}) => {
    const c = HECHIZOS_NUEVOS.find((h) => h.nombre === hechizo)?.circulo ?? 2;
    Object.assign(mago.magia!, { calor: 0, aliento: 0, cordura: 0, anios_perdidos: 0 }); mago.pv = mago.pv_max;
    mago.condiciones = mago.condiciones.filter((x) => /volando|trepa|agrandado|reducido/.test(x));
    if (c > 0) dados(salv, 20); else dados(salv);
    const r = E("lanzar_hechizo", { lanzador: "Mago", hechizo, ...(objetivo ? { objetivo } : {}), ...mas });
    dados(null);
    return r;
  };
  const enemigos = (plantillas: string[]) => {
    for (const x of plantillas) E("aparecer_criatura", { nombre: x, plantilla: x.replace(/ \d+$/, "") });
    dados(10);
    const r = E("iniciativa", { participantes: ["Mago", "Durin", "Ana", ...plantillas], pnj: [] });
    dados(null);
    if (r.error) throw new Error(r.t);
  };
  const golpe = (atacante: string, objetivo: string, mas: object = {}) => { dados(15); const r = E("atacar", { atacante, objetivo, dano: "1d8+3", ...mas }); dados(null); return r; };
  const conds = (n: string) => (p.personajes[n]?.condiciones ?? p.jefes[n]?.condiciones ?? []).join("|");
  return { p, E, L, mago, durin, ana, enemigos, golpe, conds };
}

t(HECHIZOS_NUEVOS.length === 30 && new Set(HECHIZOS_NUEVOS.map((h) => h.nombre)).size === 30, "treinta", HECHIZOS_NUEVOS.length);
t(HECHIZOS.length === 99 && HECHIZOS_NUEVOS.every((h) => !HECHIZOS.some((x) => x.nombre.toLowerCase() === h.nombre.toLowerCase())), "los 99 siguen y no hay nombres repetidos");
t(sistemaWeb().length === 59454, "el prompt fijo no cambia", sistemaWeb().length);

// ---------- cada hechizo se lanza y hace algo
{
  const m = mk();
  m.enemigos(["Ghul", "Ghul 2", "Ghul 3", "Ogro", "Lobo de Ceniza"]);
  let r = m.L("Confundir", "Ogro");
  t(!r.error && /confundido/.test(m.conds("Ogro")), "Confundir", r.t);
  m.E("plano", { puntos: {} });
  m.p.plano = { ...(m.p.plano ?? { puntos: {} }), puntos: { Ogro: { x: 0, y: 0 }, "Ghul": { x: 1.2, y: 0 }, Durin: { x: -1.9, y: 0 } } } as never;
  dados(15); r = m.E("atacar", { atacante: "Ogro", objetivo: "Durin", dano: "2d8+4" }); dados(null);
  t(/Confundir/.test(r.t) && /Ghul/.test(r.t), "Confundir: ataca al más cercano", r.t);
  delete m.p.plano;

  r = m.L("Sueño pesado", "Ghul 3");
  t(!r.error && (/dormido/.test(m.conds("Ghul 3")) || /inmune/.test(r.t)), "Sueño pesado (o inmune)", r.t);
  r = m.L("Sueño pesado", "Lobo de Ceniza");
  t(/dormido/.test(m.conds("Lobo de Ceniza")), "Sueño pesado duerme", r.t);
  m.E("danar_criatura", { nombre: "Lobo de Ceniza", cantidad: 1 });
  t(!/dormido/.test(m.conds("Lobo de Ceniza")), "el golpe despierta", m.conds("Lobo de Ceniza"));

  r = m.L("Pesadilla compartida", "Ghul 2, Ghul 3");
  const g2 = m.p.jefes["Ghul 2"];
  t(!r.error && /psíquico/.test(r.t) && (!g2 || g2.pv < g2.pv_max), "Pesadilla compartida daña", r.t);
  t(!!m.L("Pesadilla compartida", "Durin").error, "la pesadilla es contra enemigos");
  t(!!m.L("Voz de tumba", "Ogro").error, "Voz de tumba: el Ogro no es débil");
}
{
  const m = mk();
  m.enemigos(["Ghul", "Ghul 2", "Ogro", "Lobo de Ceniza"]);
  let r = m.L("Voz de tumba", "Lobo de Ceniza");
  t(!r.error && (/asustado/.test(m.conds("Lobo de Ceniza")) || /inmune/.test(r.t)), "Voz de tumba", r.t);
  r = m.L("Telaraña", "Ghul, Ghul 2, Ogro");
  t(!r.error && /retenido/.test(m.conds("Ogro")), "Telaraña retiene", r.t);
  dados(20); r = m.E("siguiente_asalto", {}); dados(null);
  t(!/retenido/.test(m.conds("Ogro")) && /se suelta/.test(r.t), "de la telaraña se sale con FUE", r.t);
  r = m.L("Manos bajo la tierra", "Ogro");
  t(/retenido \(Manos/.test(m.conds("Ogro")), "Manos bajo la tierra", r.t);
  r = m.L("Silencio sagrado", "Mago");
  t(!r.error && !/retenido/.test(m.conds("Ogro")), "Silencio suelta la concentración anterior", r.t);
  r = m.L("Mano de mago");
  t(!!r.error && /Silencio sagrado/.test(r.t), "en el silencio nadie lanza", r.t);
  r = m.E("lanzar_hechizo", { lanzador: "Mago", hechizo: "Soltar" });
  t(!r.error && !m.p.conjuros?.some((k) => k.conc), "Soltar acaba la concentración", r.t);
  r = m.L("Convertir en bestia", "Ogro");
  t(!r.error && /animal inofensivo/.test(m.conds("Ogro")), "Convertir en bestia", r.t);
  r = m.golpe("Ogro", "Durin");
  t(!!r.error, "la bestia inofensiva no ataca", r.t);
  m.E("danar_criatura", { nombre: "Ogro", cantidad: 1 });
  t(!/animal/.test(m.conds("Ogro")), "al herirla vuelve", m.conds("Ogro"));
  r = m.L("Cambio de deuda", "Ogro");
  t(!!r.error, "sin heridas no hay deuda que pasar", r.t);
  const antes = m.p.jefes["Ogro"]!.pv;
  Object.assign(m.mago.magia!, { calor: 0, aliento: 0, cordura: 0, anios_perdidos: 0 }); m.mago.pv = 20;
  dados(1, 20, 8, 8, 8, 8); r = m.E("lanzar_hechizo", { lanzador: "Mago", hechizo: "Cambio de deuda", objetivo: "Ogro" }); dados(null);
  t(!r.error && m.mago.pv > 20 && m.p.jefes["Ogro"]!.pv < antes, "Cambio de deuda", r.t);
}
{
  const m = mk();
  const boss = m.E("aparecer_criatura", { nombre: "Jefe", plantilla: "Ogro" });
  m.p.jefes["Jefe"]!.definicion = { ...m.p.jefes["Jefe"]!.definicion, categoria: "jefe" };
  t(!boss.error && !!m.L("Convertir en bestia", "Jefe").error, "a un jefe no se le convierte");
}
// ---------- protección
{
  const m = mk();
  m.enemigos(["Ogro"]);
  let r = m.L("Cadena de guardia", "Durin");
  t(!r.error, "Cadena de guardia", r.t);
  const pvD = m.durin.pv, pvM = m.mago.pv;
  r = m.golpe("Ogro", "Durin");
  t(/Cadena de guardia/.test(r.t) && m.durin.pv === pvD && m.mago.pv < pvM, "el golpe va al que lanzó", r.t);
  m.L("Volar", "Durin");
  t(volando(m.p, "Durin"), "Volar");
  r = m.L("Romper el hechizo", "Durin");
  t(!r.error && !volando(m.p, "Durin") && /cae/.test(r.t), "Romper el hechizo: deshace y el que volaba cae", r.t);
}
{
  const m = mk();
  m.E("tiempo", { fijar: { dia: 1, hora: 12 } });
  let r = m.L("Umbral cerrado", "la puerta de la bodega");
  t(!r.error && /bodega/.test(estadoParaDM(m.p)), "Umbral cerrado queda en el estado", r.t);
  m.E("aparecer_criatura", { nombre: "Ghul", plantilla: "Ghul" });
  dados(1, 20); r = m.E("iniciativa", { participantes: ["Mago", "Durin", "Ana", "Ghul"], pnj: [], alerta: "distraidos" }); dados(null);
  t(!r.error && !(m.p.combate!.sorprendidos ?? []).some((n) => ["Mago", "Durin", "Ana"].includes(n)), "con la guarda no sorprenden al grupo", r.t);
}
// ---------- necromancia: Ancla de alma
{
  const m = mk();
  m.enemigos(["Ogro"]);
  m.E("tiempo", { fijar: { dia: 1, hora: 12 } });
  m.E("modificar_personaje", { nombre: "Durin", pv_cambio: -500 });
  if (!m.durin.condiciones.includes("muerto")) m.durin.condiciones.push("muerto");
  m.p.muertes = { Durin: m.p.reloj!.segundos };
  const pv = m.p.jefes["Ogro"]!.pv;
  dados(15, 20); let r = m.E("lanzar_hechizo", { lanzador: "Mago", hechizo: "Ancla de alma", objetivo: "Durin, Ogro", forzar: true }); dados(null);
  t(!r.error && m.p.jefes["Ogro"]!.pv < pv && m.durin.condiciones.includes("muerto") && !m.p.muertes?.["Durin"], "Ancla de alma: un último golpe y sigue muerto", r.t);
  t(!!m.L("Ancla de alma", "Ana").error, "solo sobre un aliado muerto");
  m.p.muertes = { Durin: m.p.reloj!.segundos - 7200 };
  t(!!m.L("Ancla de alma", "Durin").error, "más de una hora: ya no");
}
// ---------- clásicos
{
  const m = mk();
  m.E("tiempo", { fijar: { dia: 1, hora: 12 } });
  for (const n of ["Mano de mago", "Prestidigitación", "Abrir cerraduras"]) t(!m.L(n).error, n);
  m.durin.condiciones.push("corroído"); m.durin.inventario.push("Escudo (roto)");
  let r = m.L("Reparar", "Durin");
  t(!r.error && !/corro/.test(m.conds("Durin")) && m.durin.inventario.includes("Escudo"), "Reparar", r.t);
  const cordura = m.mago.magia!.calor;
  dados(1, 20); r = m.E("lanzar_hechizo", { lanzador: "Mago", hechizo: "Conjurar agua" }); dados(null);
  t(!r.error && m.durin.inventario.includes("Odre de agua") && m.mago.magia!.calor > cordura, "Conjurar agua llena odres y cuesta aun siendo de círculo bajo", r.t);
  m.durin.inventario = ["Odre vacío"];
  r = m.L("Conjurar agua", "Mago, Durin, Ana");
  t(m.durin.inventario.includes("Odre de agua") && !/se apaga/.test(r.t), "nombrando al grupo sin fuego, llena los odres", r.t);
  m.durin.condiciones.push("quemado");
  r = m.L("Conjurar agua", "Durin");
  t(!/quemado/.test(m.conds("Durin")), "el agua apaga", r.t);
  m.durin.inventario = ["Odre vacío"];
  r = m.L("Conjurar agua", "el abrevadero seco");
  t(!r.error && /abrevadero seco: llena/.test(r.t) && !/se apaga/.test(r.t) && m.durin.inventario.includes("Odre vacío"), "agua para cualquier cosa, sin llamarla fuego", r.t);
  r = m.L("Conjurar agua", "la hoguera del campamento, Durin");
  t(/hoguera del campamento: se apaga/.test(r.t) && m.durin.inventario.includes("Odre de agua"), "varios usos a la vez", r.t);
  r = m.L("Conjurar comida");
  t(!r.error && /come \(/.test(r.t) && /Precio en sangre/.test(r.t), "Conjurar comida cuesta y da de comer", r.t);
  r = m.L("Caída de pluma");
  const pv = m.ana.pv;
  m.E("caida", { quien: "Ana", metros: 30 });
  t(!r.error && m.ana.pv === pv, "Caída de pluma", r.t);
  r = m.L("Disfrazarse");
  dados(2); const pr = m.E("prueba", { quien: "Mago", habilidad: "engano", cd: 15, motivo: "hacerse pasar por guardia" }); dados(null);
  t(!r.error && /ventaja/.test(pr.t), "Disfrazarse da ventaja", pr.t);
  m.ana.inventario = ["Espada larga"];
  const ca = caEfectiva(m.ana);
  r = m.L("Armadura de mago", "Ana");
  t(!r.error && caEfectiva(m.ana) === Math.max(ca, 14), "Armadura de mago: CA 13 + DES", [ca, caEfectiva(m.ana)]);
  r = m.L("Trepar como araña", "Ana");
  dados(2); const tr = m.E("prueba", { quien: "Ana", habilidad: "atletismo", cd: 15, motivo: "trepar la pared" }); dados(null);
  t(!r.error && /ventaja/.test(tr.t), "Trepar como araña", tr.t);
  r = m.L("Respirar bajo el agua");
  const agua = m.E("agua", { accion: "entrar", quienes: ["Ana"] });
  m.E("agua", { accion: "sumergir", quienes: ["Ana"] });
  const hundida = !!m.ana.sumergido, aire = m.ana.sumergido?.aire;
  m.E("avanzar_asaltos", { asaltos: 40 });
  t(!r.error && !agua.error && hundida && m.ana.sumergido?.aire === aire && m.ana.pv === m.ana.pv_max, "Respirar bajo el agua", [r.t, m.ana.pv]);
  r = m.L("Hablar lenguas", "Ana");
  t(!r.error && (m.ana.idiomas?.length ?? 0) >= 8, "Hablar lenguas", m.ana.idiomas);
  m.E("tiempo", { avanzar: { horas: 2 } });
  t((m.ana.idiomas?.length ?? 0) <= 4 && !m.ana.respira_conjuro, "a la hora se acaban", [m.ana.idiomas, m.p.conjuros]);
}
{
  const m = mk();
  m.enemigos(["Ogro", "Lobo de Ceniza"]);
  m.E("modificar_personaje", { nombre: "Durin", agregar_condiciones: ["agarrado"] });
  let r = m.L("Puerta dimensional", "Durin");
  t(!r.error && !/agarrado/.test(m.conds("Durin")) && m.p.combate!.turnos!["Mago"]!.salto === 150, "Puerta dimensional", r.t);
  m.p.plano = { puntos: { Mago: { x: 0, y: 0 }, Ogro: { x: 3, y: 0 } } } as never;
  r = m.E("plano", { mover: [{ nombre: "Mago", direccion: "E", metros: 100 }] });
  t(m.p.plano!.puntos["Mago"]!.x === 100, "salta lejos sin que lo recorten", r.t);
  delete m.p.plano;

  r = m.L("Volar", "Durin");
  t(!r.error && volando(m.p, "Durin") && /volando/.test(m.conds("Durin")), "Volar", r.t);
  r = m.golpe("Ogro", "Durin");
  t(!!r.error && /volando/.test(r.t), "en el suelo no llegan", r.t);
  r = m.golpe("Ogro", "Durin", { a_distancia: true, arma: "roca" });
  t(!r.error, "a distancia sí", r.t);
  dados(1); r = m.E("modificar_personaje", { nombre: "Durin", pv_cambio: -10 }); dados(null);
  t(!volando(m.p, "Durin") && /cae/.test(r.t), "el daño puede hacerle caer", r.t);
  m.L("Volar", "Ana");
  dados(1); r = m.E("modificar_personaje", { nombre: "Mago", pv_cambio: -10 }); dados(null);
  t(!volando(m.p, "Ana") && /cae/.test(r.t), "si el que lanza pierde la concentración, cae", r.t);

  m.p.jefes["Ogro"]!.pv = m.p.jefes["Ogro"]!.pv_max = 500; // que no muera antes del último golpe
  r = m.L("Agrandar", "Durin");
  r = m.golpe("Durin", "Ogro");
  t(/Agrandado/.test(r.t), "Agrandar: +1d4", r.t);
  r = m.L("Reducir", "Ana");
  r = m.golpe("Ana", "Ogro");
  t(/Reducido/.test(r.t) && !/agrandado/.test(m.conds("Durin")), "Reducir: −1d4 y suelta el anterior", r.t);
  m.E("siguiente_asalto", {});
  r = m.L("Acelerar", "Durin");
  dados(9); // sin pifias: una torpeza lo dejaría derribado o sin turno
  const a = [m.golpe("Durin", "Ogro"), m.golpe("Durin", "Ogro"), m.golpe("Durin", "Ogro")];
  t(!r.error && a.every((x) => !x.error) && !!m.golpe("Durin", "Ogro").error, "Acelerar: un ataque más (2+1) y no cuatro", a.map((x) => x.error ? x.t : "ok"));
  m.E("lanzar_hechizo", { lanzador: "Mago", hechizo: "Soltar" });
  t(!!m.golpe("Durin", "Ogro").error && /agotado por Acelerar/.test(m.conds("Durin")), "al acabar pierde un asalto", m.conds("Durin"));
  m.E("siguiente_asalto", {});
  t(!/Acelerar/.test(m.conds("Durin")) && !m.golpe("Durin", "Ogro").error, "y luego se recupera", m.conds("Durin"));
  dados(null);
}
// ---------- clases de lista cerrada, DM y formulario
{
  const m = mk();
  for (const [nombre, clase, hz] of [["Dru", "Druida", "Volar"], ["Ari", "Artificiero", "Armadura de mago"], ["Cid", "Cantor de Pira", "Disfrazarse"]]) {
    m.E("guardar_personaje", { don_arcano: false, nombre, jugador: `j${nombre}`, raza: "Humano del Faro", clase, nivel: 11, pv_max: 50, ca: 14, atributos: { fue: 10, des: 14, con: 14, int: 14, sab: 14, car: 14 }, inventario: ["Daga"] });
    const r = m.E("modificar_personaje", { nombre, agregar_hechizos: [hz] });
    t(!r.error && m.p.personajes[nombre]!.magia!.hechizos.includes(hz), `${clase} aprende ${hz}`, r.t);
  }
  const g = consultaDeEstado(m.p, "magia")!;
  t(HECHIZOS_NUEVOS.every((h) => g.includes(h.nombre)), "consultar_reglas magia los lista");
  const cat = catalogoDeEscena(m.p, escenaDe(m.p, [{ quien: "jDru", texto: "lanzo un hechizo" }]));
  t(cat.includes(LINEA_CATALOGO_HECHIZOS), "línea de catálogo");
}
{
  const m = mk();
  const r = m.E("guardar_personaje", { don_arcano: false, nombre: "Vera", jugador: "jv", raza: "Humano del Faro", clase: "Hechicero", nivel: 9, pv_max: 40, ca: 12, atributos: { fue: 10, des: 14, con: 14, int: 16, sab: 12, car: 10 }, inventario: [], tipos_magia: ["mente"], linaje: "noble" });
  const h = m.p.personajes["Vera"]!.magia!.hechizos;
  t(!r.error && h.includes("Confundir") && h.includes("Disfrazarse") && !h.includes("Volar"), "el Hechicero sabe los de su tipo", h);
}
// ---------- pergaminos
for (const vieja of [false, true]) {
  const m = mk(vieja);
  const vera = m.E("guardar_personaje", { don_arcano: false, nombre: "Vera", jugador: "jv", raza: "Humano del Faro", clase: "Hechicero", nivel: 11, pv_max: 40, ca: 12, atributos: { fue: 10, des: 14, con: 14, int: 18, sab: 12, car: 10 }, inventario: ["Pergamino de Volar"], tipos_magia: ["mente"], linaje: "noble" });
  dados(20); const r = m.E("comprender_magia", { quien: "Vera", pergamino: "Pergamino de Volar" }); dados(null);
  const sabe = m.p.personajes["Vera"]!.magia!.hechizos.includes("Volar");
  t(!vera.error && (vieja ? !!r.error && !sabe : !r.error && sabe), `pergamino de Volar (${vieja ? "empezada: no" : "nueva: sí"})`, r.t);
}
// ---------- las empezadas no los ven
{
  const m = mk(true);
  t(!m.mago.reglas_hechizos, "sin interruptor");
  normalizarPartida(m.p);
  t(m.p.reglas_hechizos === undefined, "normalizar no lo enciende");
  const r = m.L("Volar", "Durin");
  t(!!r.error && /No conozco/.test(r.t), "no se pueden lanzar", r.t);
  const v = m.E("guardar_personaje", { don_arcano: false, nombre: "Vera", jugador: "jv", raza: "Humano del Faro", clase: "Hechicero", nivel: 9, pv_max: 40, ca: 12, atributos: { fue: 10, des: 14, con: 14, int: 16, sab: 12, car: 10 }, inventario: [], tipos_magia: ["mente"], linaje: "noble" });
  t(!v.error && !m.p.personajes["Vera"]!.magia!.hechizos.some((x) => HECHIZOS_NUEVOS.some((h) => h.nombre === x)), "ni salen en la ficha", m.p.personajes["Vera"]!.magia!.hechizos);
  m.E("guardar_personaje", { don_arcano: false, nombre: "Dru", jugador: "jd", raza: "Humano del Faro", clase: "Druida", nivel: 11, pv_max: 50, ca: 14, atributos: { fue: 10, des: 14, con: 14, int: 14, sab: 16, car: 10 }, inventario: [] });
  t(!!m.E("modificar_personaje", { nombre: "Dru", agregar_hechizos: ["Volar"] }).error, "ni se aprenden");
  t(!/Volar \(/.test(consultaDeEstado(m.p, "magia") ?? "") && !catalogoDeEscena(m.p, escenaDe(m.p, [{ quien: "jVera", texto: "lanzo un hechizo de magia" }])).includes(LINEA_CATALOGO_HECHIZOS), "ni en la guía ni en el catálogo");
  t(buscarHechizo("Volar") === undefined || HECHIZOS.includes(buscarHechizo("Volar")!), "la búsqueda de siempre no cambia");
}
{
  const f = { nombre: "Dru", genero: "f", raza: "Humano del Faro", clase: "Druida", veterania: "novato", personalidad: ["valiente"], base: { fue: 10, des: 14, con: 13, int: 12, sab: 15, car: 8 }, metodo: "estandar", trasfondo: "Creció entre las dunas y busca su nombre perdido.", extra: "", equipo: "", hechizos: ["Reparar", "Caída de pluma"] };
  const sin = validarFicha(f as never).some((e) => /Druida/.test(e)), con = validarFicha({ ...f, hechizosNuevos: true } as never).some((e) => /Druida/.test(e));
  t(sin && !con, "el formulario solo admite los nuevos en partidas nuevas", [sin, con]);
}

crypto.getRandomValues = original;
{
  // El Druida puede elegir los nuevos al CREARSE, por la misma vía que el formulario; en una partida empezada, no.
  const crea = (vieja: boolean) => { const q = nuevaPartida(); if (vieja) delete q.reglas_hechizos; const r = ejecutar("guardar_personaje", { don_arcano: false, nombre: "Brisa", jugador: "Leo", clase: "Druida", raza: "Humano del Faro", nivel: 1, pv_max: 12, ca: 12, oro: 10, atributos: { fue: 10, des: 12, con: 12, int: 10, sab: 15, car: 10 }, inventario: ["Bastón"], hechizos: ["Conjurar agua", "Látigo de agua"], dote: "Alerta" } as never, q) as { error?: boolean; contenido: string }; return { r, q }; };
  const n = crea(false), v = crea(true);
  t(!n.r.error && !!n.q.personajes.Brisa?.magia?.hechizos.includes("Conjurar agua"), "el Druida nuevo elige Conjurar agua al crearse", n.r.contenido);
  t(!!v.r.error && /no está/.test(v.r.contenido), "en una partida empezada no se ofrece", v.r.contenido);
}

console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
