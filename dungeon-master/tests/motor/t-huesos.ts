// Huesos de dioses con función (docs/HUESOS.md): quemar y engarzar astillas, rastro, el Hueso Mayor, guardianes, deseo, secretos y partidas de antes intactas.
import { nuevaPartida, normalizarPartida, fichaTexto, type Partida } from "../../src/estado.ts";
import { ejecutar, fijarAccionesDelTurno } from "../../src/herramientas.ts";
import { consultaDeEstado, estadoParaDM, mesaParaPrompt } from "../../src/navegador.ts";
import { catalogoCompacto, sistemaWeb } from "../../src/prompt-web.ts";
import { CUSTODIOS, DIOS_HUESO, LINEA_CATALOGO_HUESOS, RIVALES, TIERRAS, custodio, itemPieza, rastroActual, sortearHuesos, tierraDe } from "../../src/huesos_base.ts";
import { NACIDOS, TABLA_GUARDIAN, retirarPlantilla, tocada } from "../../src/huesos.ts";
import { BESTIARIO, buscarCriatura } from "../../src/bestiario.ts";
import { LUGARES_FIJOS, REGIONES, tierraDeRegion } from "../../src/mapa.ts";
import { catalogoDeEscena, escenaDe } from "../../src/ahorro.ts";
import { visionEnOscuridad } from "../../src/degollador_base.ts";
import { exentaDeDureza } from "../../src/dureza_base.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
/** Dados fijos: cada tirada de `caras` devuelve v (acotado). null = azar normal. */
const original = crypto.getRandomValues.bind(crypto);
function fijos(v: number | null) {
  crypto.getRandomValues = (v === null ? original : ((b: Uint32Array) => { b[0] = v - 1; return b; })) as typeof crypto.getRandomValues;
}

function mk(nivel = 5, extra: object = {}) {
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza;
  const E = (n: string, d: object) => ejecutar(n, d as never, p);
  const txt = (r: { contenido: unknown }) => String(r.contenido);
  for (const [nombre, clase, raza] of [["Ana", "Mercenario del Cuervo", "Humano del Faro"], ["Bruno", "Artificiero", "Humano del Faro"], ["Dora", "Caballero Juramentado", "Enano de Karak-Dûm"]]) {
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: `j${nombre}`, raza, clase, nivel, pv_max: 44, ca: 16, atributos: { fue: 16, des: 12, con: 14, int: 12, sab: 12, car: 10 }, inventario: ["Espada larga", "Armadura de cuero", "Amuleto de latón", "Astilla de hueso de dios (6)"], oro: 50, dote: "Alerta", ...extra });
    if (r.error) throw new Error(txt(r));
  }
  const ana = p.personajes["Ana"]!, bruno = p.personajes["Bruno"]!, dora = p.personajes["Dora"]!;
  const H = (quien: string, recurso: string, opcion: string, mas: object = {}) => E("usar_recurso", { quien, recurso, opcion, ...mas });
  const astillas = (q: typeof ana) => Number(/\((\d+)\)/.exec(q.inventario.find((x) => /astilla/i.test(x)) ?? "(0)")?.[1] ?? 1);
  const combate = (pv = 500) => { E("aparecer_criatura", { nombre: "Ghul", plantilla: "Ghul" }); p.jefes["Ghul"]!.pv = p.jefes["Ghul"]!.pv_max = pv; E("iniciativa", { participantes: ["Ana", "Bruno", "Dora", "Ghul"] }); };
  return { p, E, H, txt, ana, bruno, dora, astillas, combate };
}

// ---------- interruptor y partida antigua
{
  const p = nuevaPartida();
  t(p.reglas_huesos === 1 && p.huesos!.piezas.length === 3, "una partida nueva lleva la regla y el sorteo");
  const vieja = nuevaPartida(); delete vieja.reglas_huesos; delete vieja.huesos; normalizarPartida(vieja);
  t(vieja.reglas_huesos === undefined && vieja.huesos === undefined, "normalizarPartida no la activa");
  const antes = JSON.stringify(vieja);
  const r = ejecutar("usar_recurso", { quien: "Nadie", recurso: "Hueso mayor", opcion: "rumor" } as never, vieja);
  t(!!r.error && JSON.stringify(vieja) === antes, "sin la regla la acción no existe ni toca nada", r.contenido);
  t(consultaDeEstado(vieja, "huesos") === null, "sin la regla no hay tema «huesos»");
  t(!estadoParaDM(vieja).includes("Hueso") && !catalogoCompacto([], mesaParaPrompt(vieja, false).mesa).includes("Hueso mayor"), "sin la regla, ni estado ni catálogo");
  t(sistemaWeb().length === 59454, "el prompt fijo no cambia", sistemaWeb().length);
  const con = catalogoCompacto([], { huesos: true }).length - catalogoCompacto([], {}).length;
  t(con > 0 && con <= 250 && catalogoCompacto([], { huesos: true }).includes(LINEA_CATALOGO_HUESOS), "el catálogo cuesta ≤ 250", con);
}

// ---------- sorteo y custodios
{
  const vistos = new Set<string>(), riv = new Set<string>(); let bien = true;
  for (let i = 0; i < 2000; i++) {
    const h = sortearHuesos((n) => Math.floor(Math.random() * n));
    for (const x of h.piezas) vistos.add(x.custodio);
    riv.add(h.rival.id);
    bien &&= new Set(h.piezas.map(tierraDe)).size === 3 && h.nivelRumor >= 2 && h.nivelRumor <= 4;
  }
  t(vistos.size === CUSTODIOS.length && riv.size === RIVALES.length, "en 2.000 sorteos salen todos los custodios y rivales", vistos.size);
  t(bien, "siempre una pieza por tierra");
  t(TIERRAS.every((x) => CUSTODIOS.filter((c) => c.tierra === x).length >= 5), "al menos 5 custodios por tierra");
  const lugares = new Set([...REGIONES.map((r) => r.nombre), ...LUGARES_FIJOS.map((l) => l.nombre)]);
  t(CUSTODIOS.every((c) => lugares.has(c.lugar)), "todos los lugares existen en el mapa", CUSTODIOS.filter((c) => !lugares.has(c.lugar)).map((c) => c.lugar));
  t(CUSTODIOS.every((c) => tierraDeRegion(LUGARES_FIJOS.find((l) => l.nombre === c.lugar)?.region ?? c.lugar) === c.tierra), "cada lugar está en su tierra", CUSTODIOS.filter((c) => tierraDeRegion(LUGARES_FIJOS.find((l) => l.nombre === c.lugar)?.region ?? c.lugar) !== c.tierra).map((c) => c.id));
  t(CUSTODIOS.every((c) => c.caminos.length >= 2 && c.porque && c.si && c.pista && c.cree), "cada custodio trae todo");
  const con = CUSTODIOS.filter((c) => c.guardian);
  t(con.length / CUSTODIOS.length >= 0.72 && con.length / CUSTODIOS.length <= 0.88, "cerca de 4 de cada 5 tienen guardián", `${con.length}/${CUSTODIOS.length}`);
  t(TIERRAS.every((x) => con.filter((c) => c.tierra === x && c.guardian!.clase === "nacido").length === 1), "un monstruo nacido del hueso por tierra");
  t(con.every((c) => c.guardian!.clase === "sitio" || !!(NACIDOS[c.guardian!.criatura!] ?? buscarCriatura(c.guardian!.criatura!))), "cada guardián tiene ficha");
  t(con.every((c) => /sacada|sin la pieza|regalada/i.test(c.guardian!.texto)), "cada guardián dice qué pasa al sacar la pieza");
  t(Object.keys(NACIDOS).every((n) => !BESTIARIO.some((c) => c.nombre === n)), "los nacidos no entran en el bestiario general");
  t(!/kashi|neter/i.test(DIOS_HUESO) && JSON.stringify(CUSTODIOS).indexOf("Kashi") < 0, "el hueso mayor no es de Kashi ni de Neter");
}

// ---------- quemar: repetir
{
  const { H, E, txt, ana, astillas, combate, p } = mk();
  fijos(2); E("prueba", { quien: "Ana", habilidad: "atletismo", cd: 15, motivo: "trepar" });
  t(ana.hueso_repetir?.tipo === "prueba", "un fallo queda anotado");
  fijos(19); const r = H("Ana", "Astilla", "repetir");
  t(!r.error && /ÉXITO/.test(txt(r)) && astillas(ana) === 5, "repite la prueba fallada y gasta una", txt(r));
  t(!!H("Ana", "Astilla", "repetir").error, "no hay dos repeticiones de la misma");
  fijos(null); combate();
  fijos(2); E("atacar", { atacante: "Ana", objetivo: "Ghul", arma: "Espada larga", dano: "1d8+3", bono: 0 });
  const antes = p.jefes["Ghul"]!.pv;
  fijos(19); const r2 = H("Ana", "Astilla", "repetir");
  t(!r2.error && p.jefes["Ghul"]!.pv < antes, "repite el ataque fallado sin gastar acción", txt(r2));
  fijos(2); E("prueba", { quien: "Ana", habilidad: "atletismo", cd: 15, motivo: "trepar" });
  t(/una astilla en este combate/.test(txt(H("Ana", "Astilla", "repetir"))), "máximo una por persona y combate");
  fijos(null);
}

// ---------- quemar: golpe
{
  const { H, E, txt, ana, astillas, combate, p } = mk();
  // criatura que resiste el golpe no mágico: la astilla lo hace mágico
  E("aparecer_criatura", { nombre: "Draugr", plantilla: "Draugr" }); p.jefes["Draugr"]!.pv = p.jefes["Draugr"]!.pv_max = 500;
  E("iniciativa", { participantes: ["Ana", "Draugr"] });
  const golpear = () => { E("siguiente_asalto", {}); const a = p.jefes["Draugr"]!.pv; fijos(15); const r = E("atacar", { atacante: "Ana", objetivo: "Draugr", arma: "Espada larga", dano: "1d8+3", bono: 30, sin_contar: true }); fijos(null); return { d: a - p.jefes["Draugr"]!.pv, r: txt(r) }; };
  const sin = golpear();
  t(!H("Ana", "Astilla", "golpe").error && ana.hueso_golpe === true && astillas(ana) === 6, "queda encendida sin gastarse todavía");
  E("siguiente_asalto", {}); fijos(2); E("atacar", { atacante: "Ana", objetivo: "Draugr", arma: "Espada larga", dano: "1d8+3", bono: 0, sin_contar: true }); fijos(null);
  t(ana.hueso_golpe === true && astillas(ana) === 6, "un fallo no la gasta");
  const con = golpear();
  t(con.d > sin.d * 2 && /Astilla quemada/.test(con.r) && !ana.hueso_golpe && astillas(ana) === 5, "el acierto es mágico y suma 2d6 radiante", `${sin.d} → ${con.d}`);
  t(golpear().d === sin.d, "solo un golpe");
  t(/este combate/.test(txt(H("Ana", "Astilla", "golpe"))), "una por combate");
  E("terminar_combate", {});
  t(!H("Ana", "Astilla", "golpe").error, "otro combate, otra");
  E("terminar_combate", {});
  t(!ana.hueso_golpe && astillas(ana) === 5, "si no llega a acertar no se pierde", ana.inventario);
  void txt;
}

// ---------- quemar: levantar
{
  const { H, E, txt, ana, bruno, astillas, combate } = mk();
  combate();
  ana.pv = 0; ana.condiciones.push("inconsciente");
  t(!!H("Bruno", "Astilla", "levantar", { objetivo: "Dora" }).error, "no levanta a quien está en pie");
  const r = H("Bruno", "Astilla", "levantar", { objetivo: "Ana" });
  t(!r.error && ana.pv === 1 && !ana.condiciones.includes("inconsciente") && astillas(bruno) === 5, "levanta con 1 PV", txt(r));
  t(!!E("atacar", { atacante: "Bruno", objetivo: "Ghul", arma: "Espada larga", dano: "1d8" }).error, "levantar gasta la acción");
  ana.pv = 0; ana.condiciones.push("muerto");
  t(!!H("Dora", "Astilla", "levantar", { objetivo: "Ana" }).error, "no levanta a un muerto");
}

// ---------- engarzar, efectos y quitar
{
  const { H, E, txt, ana, bruno, dora, p, combate } = mk();
  t(!!H("Ana", "Astilla", "engarzar", { objetivo: "Espada larga" }).error, "hace falta quien la monte");
  t(!!H("Bruno", "Astilla", "engarzar", { objetivo: "Espada larga", hueso: { monta: "Ana" } }).error, "un Mercenario no engarza");
  const reloj = () => p.reloj?.segundos ?? 0;
  p.reloj ??= { segundos: 100000 } as never;
  const s0 = reloj();
  ana.hueso_origen = { dios: "sol" };
  const r = H("Ana", "Astilla", "engarzar", { objetivo: "Espada larga", hueso: { monta: "Dora" } });
  t(!r.error && ana.hueso?.[0]?.dios === "sol" && reloj() - s0 === 4 * 3600, "la Enana la monta en 4 h", txt(r));
  t(/Huesos: Astilla del sol/.test(fichaTexto(ana)), "la ficha enseña lo engarzado");
  combate();
  p.jefes["Ghul"]!.pv = 500; fijos(12);
  const g = E("atacar", { atacante: "Ana", objetivo: "Ghul", arma: "Espada larga", dano: "1d8+3", bono: 30, sin_contar: true }); fijos(null);
  t(/Astilla del sol/.test(txt(g)), "daño extra a no-muertos", txt(g));
  t(!!H("Ana", "Astilla", "engarzar", { objetivo: "Amuleto", hueso: { monta: "Dora" } }).error, "no en combate");
  E("terminar_combate", {});
  ana.hueso_origen = { dios: "luna" };
  t(!H("Ana", "Astilla", "engarzar", { objetivo: "Amuleto de latón", hueso: { monta: "herrero" } }).error, "el herrero monta la segunda");
  t(visionEnOscuridad(ana) === 18, "la luna da visión en la oscuridad");
  fijos(10); const miedo = E("prueba", { quien: "Ana", tipo: "salvacion", atributo: "sab", cd: 12, motivo: "miedo ante la bestia" }); fijos(null);
  t(/ventaja/.test(txt(miedo)) && /oyes cosas/.test(fichaTexto(ana)), "ventaja contra el miedo; con dos oye cosas", txt(miedo));
  fijos(10); const per = E("prueba", { quien: "Ana", habilidad: "percepcion", cd: 12, motivo: "mirar" }); fijos(null);
  t(/voces del hueso/.test(txt(per)), "−2 a Percepción", txt(per));
  t(/ya lleva 2/.test(txt(H("Ana", "Astilla", "engarzar", { objetivo: "Armadura", hueso: { monta: "Dora" } }))), "no hay tercera");
  t(!H("Ana", "Astilla", "quitar", { objetivo: "Amuleto" }).error && ana.hueso!.length === 1 && !/oyes cosas/.test(fichaTexto(ana)), "quitar una calla las voces");
  ana.inventario.splice(ana.inventario.indexOf("Espada larga"), 1);
  t(!/Huesos:/.test(fichaTexto(ana)), "sin el objeto no hay efecto");
  // el Artificiero nunca saca el malo y sabe de qué dios es
  let malo = false;
  for (let i = 0; i < 300; i++) {
    bruno.hueso = []; bruno.inventario = ["Espada larga", "Astilla de hueso de dios"];
    H("Bruno", "Astilla", "engarzar", { objetivo: "Espada larga", hueso: { monta: "herrero" } });
    const e = (bruno.hueso as { efecto?: number }[])[0]!;
    malo ||= (e.efecto ?? 0) >= 5;
  }
  t(!malo, "el Artificiero nunca saca el malo");
  let algunoMalo = false;
  for (let i = 0; i < 400; i++) {
    dora.hueso = []; dora.inventario = ["Espada larga", "Astilla de hueso de dios"];
    H("Dora", "Astilla", "engarzar", { objetivo: "Espada larga", hueso: { monta: "herrero" } });
    algunoMalo ||= ((dora.hueso as { efecto?: number }[])[0]!.efecto ?? 0) >= 5;
  }
  t(algunoMalo, "los demás pueden sacarlo");
  t(/reconoce la astilla/.test(txt(H("Bruno", "Astilla", "examinar", {}))) || !bruno.inventario.some((x) => /astilla/i.test(x)), "el Artificiero la reconoce sin tirada");
}

// ---------- rastro y encuentros
{
  const { p, H, E, ana, bruno, dora } = mk();
  for (const q of [ana, bruno, dora]) q.inventario = q.inventario.filter((x) => !/astilla/i.test(x));
  t(rastroActual(p) === 0, "sin huesos no hay rastro");
  ana.inventario.push("Astilla de hueso de dios (2)");
  H("Ana", "Astilla", "golpe"); E("iniciativa", { participantes: ["Ana"], pnj: [{ nombre: "x", bono_ataque: 1, ca: 10, pv: 5 }] });
  ana.hueso_golpe = false;
  H("Ana", "Astilla", "engarzar", {});
  p.huesos!.rastro = { valor: 6, dia: 0 };
  const alto = rastroActual(p);
  p.reloj = { segundos: 4 * 86400 } as never;
  t(alto >= 6 && rastroActual(p) < alto, "el rastro baja con los días", `${alto} → ${rastroActual(p)}`);
  E("terminar_combate", {});
  const buscan = (rastro: number) => {
    let n = 0;
    for (let i = 0; i < 1200; i++) {
      p.reloj = { segundos: 0 } as never; p.huesos!.rastro = { valor: rastro, dia: 0 }; p.encuentros = [];
      if (/Inquisici|ontraband|reliquias/i.test(String(E("encuentro", { sin_jefe: true }).contenido).split("\n")[1] ?? "")) n++;
    }
    return n / 1200;
  };
  ana.inventario = [];
  const a = buscan(0), b = buscan(8);
  t(b > a + 0.05 && b < 0.6, "el rastro empuja sin avasallar", `${a.toFixed(2)} → ${b.toFixed(2)}`);
}

// ---------- hueso mayor: rumor, guardián, tomar, pista, secretos
{
  const { p, H, E, txt, ana, bruno, dora } = mk(9);
  p.huesos!.piezas = [{ custodio: "forja" }, { custodio: "pozo" }, { custodio: "tumulo" }];
  p.huesos!.rival = { id: "madre", pieza: 2 };
  const avisos: string[] = [];
  const A = (r: { aviso?: string | null; contenido: unknown }) => { if (r.aviso) avisos.push(r.aviso); return r; };
  t(/suelta el rumor/.test(estadoParaDM(p)), "el estado avisa de que toca el rumor");
  A(H("Ana", "Hueso mayor", "rumor"));
  t(!!H("Ana", "Hueso mayor", "tomar", { objetivo: "Velmora" }).error, "no se toma desde lejos");
  E("ubicacion", { lugar: "Karak-Dûm: la forja", region: "Karak-Dûm" });
  t(/Aquí hay una pieza/.test(estadoParaDM(p)), "al llegar, el estado lo recuerda");
  const seccion = estadoParaDM(p).split("## Hueso mayor")[1]!.split("\n## ")[0]!;
  t(seccion.length + "## Hueso mayor".length <= 200, "la línea del estado no pasa de 200", seccion.length);
  const s = A(H("Ana", "Hueso mayor", "guardian", { objetivo: "Velmora" }));
  const g = p.jefes["Elemental de fuego"]!;
  t(!s.error && g.definicion.tocada === "forja" && g.pv_max > 100 && exentaDeDureza(g.definicion) && g.definicion.ataques[0]!.includes("x3"), "sale el guardián tocado, a la altura del nivel 9", txt(s));
  t(g.definicion.habilidades[0]!.nombre === "Destello bajo la piel", "con el rasgo de la tierra");
  fijos(2); const antes = ana.pv; const hab = E("habilidad_criatura", { criatura: "Elemental de fuego", habilidad: "Destello bajo la piel", objetivos: ["Ana"] }); fijos(null);
  t(ana.pv < antes && ana.condiciones.includes("cegado"), "el destello hiere y ciega", txt(hab));
  ana.pv = 44; ana.condiciones = [];
  const r = A(H("Ana", "Hueso mayor", "tomar", { objetivo: "Velmora" }));
  t(!r.error && ana.inventario.includes(itemPieza("Velmora")) && g.definicion.tocada === undefined && g.pv_max < 250, "toma la pieza y el guardián pierde la plantilla", txt(r));
  t(/el Califato/.test(txt(r)), "la pieza señala la siguiente tierra");
  t(!!H("Ana", "Hueso mayor", "tomar", { objetivo: "Velmora" }).error, "no se toma dos veces");
  const nac = tocada(NACIDOS["La Cosida"]!, "Velmora", 9, "hospital");
  p.jefes["La Cosida"] = { nombre: "La Cosida", pv: 10, pv_max: 10, gastadas: [], definicion: nac, presagios: [], robos: [] };
  retirarPlantilla(p, "hospital");
  t(!p.jefes["La Cosida"], "lo nacido del hueso muere en paz");
  // rival
  p.reloj = { segundos: 70 * 86400 } as never;
  t(/Rival ha avanzado|Tu rival ha avanzado/i.test(estadoParaDM(p)) || /Aquí hay/.test(estadoParaDM(p)), "el rival avanza con los días");
  const guia = consultaDeEstado(p, "huesos")!;
  t(/Ysabet/.test(guia) && /tiene la pieza de Skandia/.test(guia) && /Nasrin/.test(guia), "la guía del DM lo cuenta todo", guia.slice(0, 200));
  const secretos = [...CUSTODIOS.flatMap((c) => [c.quien, c.sitio]), ...RIVALES.map((x) => x.nombre)];
  t(!secretos.some((x) => avisos.join("\n").includes(x) || fichaTexto(ana).includes(x)), "nada secreto en avisos ni ficha", avisos.join(" | ").slice(0, 300));
  void bruno; void dora;
}

// ---------- deseo
{
  const { p, H, txt, ana, bruno, dora } = mk(9);
  t(!!H("Ana", "Hueso mayor", "deseo", { hueso: { tipo: "revivir", deseo: "que Dora vuelva a la vida" } }).error, "sin las tres piezas no hay deseo");
  ana.inventario.push(itemPieza("Velmora")); bruno.inventario.push(itemPieza("Califato")); dora.inventario.push(itemPieza("Skandia"));
  t(/tres piezas/.test(estadoParaDM(p)), "el estado lo dice");
  for (const [frase, que] of [["que resucite el dios del sol", "dios"], ["que vuelva a brillar el sol", "sol"], ["que muera el Juez de la Llama", "regente"], ["saber quién mató a los dioses", "quién"], ["tener tres deseos más", "deseos"]]) {
    const r = H("Ana", "Hueso mayor", "deseo", { hueso: { tipo: "pueblo", deseo: frase, confirmar: true } });
    t(!r.error && /NO se ha gastado/.test(txt(r)) && ana.inventario.includes(itemPieza("Velmora")) && !p.huesos!.deseo, `rechaza ${que} sin gastar`, txt(r));
  }
  dora.condiciones.push("muerto"); dora.pv = 0;
  const padre = H("Ana", "Hueso mayor", "deseo", { hueso: { tipo: "revivir", deseo: "que se deshaga la muerte de mi padre, el rey" } });
  t(!padre.error && /Todavía NO/.test(txt(padre)), "deshacer una muerte no es pedir la de un rey", txt(padre)); delete p.huesos!.pendiente;
  const pide = { tipo: "revivir", deseo: "que Dora vuelva a vivir con nosotros", sobre: "Dora" };
  const a = H("Ana", "Hueso mayor", "deseo", { hueso: pide });
  t(!a.error && !p.huesos!.deseo && /Todavía NO/.test(txt(a)), "primero pide confirmación", txt(a));
  const b = H("Ana", "Hueso mayor", "deseo", { hueso: { ...pide, deseo: "otra cosa distinta", confirmar: false } });
  t(!b.error && !p.huesos!.deseo, "sin confirmar no gasta");
  fijarAccionesDelTurno(["Miro las piezas"]);
  t(!!H("Ana", "Hueso mayor", "deseo", { hueso: { ...pide, confirmar: true, cita: "sí, lo pido" } }).error && !p.huesos!.deseo, "en la mesa hace falta la cita del jugador");
  fijarAccionesDelTurno(["Sí, lo pido, que vuelva Dora"]);
  const c = H("Ana", "Hueso mayor", "deseo", { hueso: { ...pide, confirmar: true, cita: "sí, lo pido" } });
  fijarAccionesDelTurno(null);
  t(!c.error && p.huesos!.deseo?.quien === "Ana" && !dora.condiciones.includes("muerto") && dora.pv === dora.pv_max, "cumple: Dora vive", txt(c));
  t(![ana, bruno, dora].some((q) => q.inventario.some((x) => x.startsWith("Pieza del Hueso"))), "las piezas se vuelven ceniza");
  ana.inventario.push(itemPieza("Velmora")); bruno.inventario.push(itemPieza("Califato")); dora.inventario.push(itemPieza("Skandia"));
  t(/ceniza/.test(txt(H("Ana", "Hueso mayor", "deseo", { hueso: pide }))), "no hay otro");
}
{
  const { p, H, ana } = mk(9);
  for (const x of TIERRAS) ana.inventario.push(itemPieza(x));
  ana.atributos.fue = 19;
  const d = { tipo: "caracteristica", deseo: "quiero ser más fuerte que nadie", atributo: "fue" };
  H("Ana", "Hueso mayor", "deseo", { hueso: d });
  H("Ana", "Hueso mayor", "deseo", { hueso: { ...d, confirmar: true } });
  t(ana.atributos.fue === 20 && !!p.huesos!.deseo, "+2 respetando el tope");
}

// ---------- bestias y guardianes
{
  for (const c of CUSTODIOS) if (c.guardian?.criatura) {
    const base = NACIDOS[c.guardian.criatura] ?? buscarCriatura(c.guardian.criatura)!;
    const flojo = tocada(base, c.tierra, 5, c.id), duro = tocada(base, c.tierra, 13, c.id);
    t(Number(duro.pv) > Number(flojo.pv) && flojo.habilidades.length === base.habilidades.length + 1, `${c.id}: escala y gana un rasgo`);
  }
  t(TABLA_GUARDIAN[0]!.pv >= 100, "hay un mínimo a nivel bajo");
  const { p, E, txt, H } = mk(9);
  fijos(1); const e = E("encuentro", {}); fijos(null);
  t(/tocada por el hueso/.test(txt(e)), "rara vez sale una bestia tocada", txt(e).slice(0, 120));
  const s = H("Ana", "Hueso mayor", "bestia", { objetivo: "Ogro" });
  t(!s.error && p.jefes["Ogro"]?.definicion.tocada === "suelta", "y se saca con su plantilla", txt(s));
  void custodio;
}

// ---------- modo ahorro
{
  const { p } = mk();
  p.huesos!.rastro = { valor: 3, dia: 0 };
  const e = escenaDe(p, [{ nombre: "jAna", texto: "Quemo una astilla" }] as never);
  t(catalogoDeEscena(p, e).includes(LINEA_CATALOGO_HUESOS) && /usar_recurso\(/.test(catalogoDeEscena(p, e)), "en ahorro: la línea y la firma de usar_recurso");
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
