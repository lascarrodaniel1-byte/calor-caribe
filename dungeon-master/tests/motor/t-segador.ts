// Segador de Neter (src/segador*.ts, docs/SEGADOR.md): guadaña, Descarga (fuerza, en todas las partidas), sellado, Deuda y cobro, invocaciones viejas y nuevas,
// almas segadas, Quemar un alma, Guadaña hambrienta, Avatar y el interruptor `reglas_segador`. Datos sintéticos; criatura del bestiario público.
import { nuevaPartida, normalizarPartida, fichaTexto, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { salvacion } from "../../src/reglas.ts";
import { nvl } from "../../src/niveles.ts";
import { recursosDe } from "../../src/recursos.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { ayuda, fichaClicable } from "../../src/ayuda.ts";
import { AYUDA_SEGADOR, INVOCACIONES, INVOCACIONES_NUEVAS, multiplicadorDeuda, pagoPorMuerte } from "../../src/segador_base.ts";
import { rasgosNivelDe } from "../../src/progresion.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const fijar = (...v: [number, number][]) => iniciarRegistroDados(v.map(([caras, valor]) => ({ caras, valor })));
/** Muchos d20 de `v` (los demás dados salen al azar). */
const d20 = (v: number, n = 12) => iniciarRegistroDados(Array.from({ length: n }, () => ({ caras: 20, valor: v })));

function mk(o: { nivel?: number; nuevas?: boolean; combate?: boolean; lobos?: number; pv?: number; blindaje?: boolean } = {}) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (o.nuevas === false) delete p.reglas_segador;
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Nix", jugador: "Ana", raza: "Humano del Faro", clase: "Segador", nivel: o.nivel ?? 5, pv_max: 60, ca: 12, dote: "Alerta", atributos: { fue: 10, des: 12, con: 14, int: 10, sab: 12, car: 18 }, inventario: ["Armadura de cuero"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Bea", raza: "Humano del Faro", clase: "Berserker de Ceniza", nivel: o.nivel ?? 5, pv_max: 40, ca: 14, atributos: { fue: 16, des: 12, con: 14, int: 10, sab: 10, car: 8 }, inventario: ["Espada larga"] });
  const lobos: string[] = [];
  for (let i = 0; i < (o.lobos ?? 1); i++) { E("aparecer_criatura", { nombre: i ? `Lobo ${i + 1}` : "Lobo", plantilla: "Lobo de Ceniza", repetir: true }); lobos.push(i ? `Lobo ${i + 1}` : "Lobo"); }
  for (const l of lobos) { const j = p.jefes[l]; if (j) { j.pv_max = 500; j.pv = o.pv ?? 500; } }
  if (o.combate !== false) {
    E("iniciativa", { participantes: ["Nix", "Aldo", ...lobos] });
    E("plano", { escena: "sala", poner: [{ nombre: "Nix" }] });
    E("plano", { poner: [{ nombre: "Aldo", ref: "Nix", direccion: "O", metros: 6 }, ...lobos.map((l, i) => ({ nombre: l, ref: "Nix", direccion: i ? "E" : "N", metros: 1.5 }))] });
  }
  const nix = () => p.personajes["Nix"];
  const lobo = (n = "Lobo") => p.jefes[n];
  const invocar = () => E("guadana", { quien: "Nix", accion: "invocar" });
  const golpe = (obj = "Lobo", extra: object = {}) => E("atacar", { atacante: "Nix", objetivo: obj, arma: "Guadaña de Neter", dano: "1d10", ...extra });
  const asalto = () => E("siguiente_asalto", {});
  return { p, E, nix, lobo, invocar, golpe, asalto };
}

// ---- interruptor
{ const m = mk();
  t(m.p.reglas_segador === 4 && m.nix().reglas_segador === 4, "una partida nueva trae reglas_segador y el PJ lo hereda");
  const v = mk({ nuevas: false });
  t(v.p.reglas_segador === undefined && v.nix().reglas_segador === undefined, "sin interruptor no lo recibe");
  const ida = normalizarPartida(JSON.parse(JSON.stringify(v.p)));
  t(ida.reglas_segador === undefined && ida.personajes["Nix"].reglas_segador === undefined, "normalizarPartida no lo activa tras ida y vuelta por JSON");
  t(!/Rasgos del Segador|Invocaciones /.test(fichaTexto(v.nix())), "la ficha antigua del Segador no cambia"); }

// ---- guadaña
{ const m = mk();
  t(/invoca la guadaña/.test(txt(m.invocar())), "invoca la guadaña");
  d20(15); const r = txt(m.golpe()); liberarDados();
  t(m.lobo().pv < 500 && /impacto/i.test(r), "la guadaña hiere", r.slice(0, 80));
  t(/despide la guadaña/.test(txt(m.E("guadana", { quien: "Nix", accion: "despedir" }))), "la despide"); }

// ---- Descarga: fuerza (en todas las partidas), usos, dos rayos
for (const nuevas of [true, false]) {
  const m = mk({ nivel: nvl(5), nuevas });
  m.lobo().definicion.blindaje = ["cota de mallas"];
  d20(15); const r = txt(m.E("descarga", { quien: "Nix", objetivo: "Lobo" })); liberarDados();
  t((r.match(/Daño: 1d10/g)?.length ?? 0) === 2 && !/contundente|derribad|frena|penetra/i.test(r), `Descarga de fuerza, dos rayos a nivel 7, sin armadura ni derribo (${nuevas ? "nueva" : "antigua"})`, r.slice(0, 200));
  t(m.nix().deuda === 2, "la descarga suma 1 ×2 a nivel 7", String(m.nix().deuda));
  m.asalto(); d20(15); m.E("descarga", { quien: "Nix", objetivo: "Lobo" }); liberarDados();
  m.asalto();
  t(/ya gastó la descarga/.test(txt(m.E("descarga", { quien: "Nix", objetivo: "Lobo" }))), "dos usos por descanso corto");
}
{ const m = mk({ nivel: 1 }); d20(15); m.E("descarga", { quien: "Nix", objetivo: "Lobo" }); liberarDados(); m.asalto();
  t(m.nix().deuda === 1 && /ya gastó/.test(txt(m.E("descarga", { quien: "Nix", objetivo: "Lobo" }))), "nivel 1: un uso, Deuda 1"); }

// ---- multiplicador y pago
t(multiplicadorDeuda(nvl(9), true) === 2 && multiplicadorDeuda(nvl(9), false) === 3 && multiplicadorDeuda(6, true) === 1 && multiplicadorDeuda(nvl(5), true) === 2, "Deuda ×1/×2 en las nuevas; ×3 solo en las antiguas");
t(pagoPorMuerte(6, 3) === 3 && pagoPorMuerte(7, 3) === 4 && pagoPorMuerte(10, 3) === 4 && pagoPorMuerte(11, 3) === 5, "pago por muerte: peligro, +1 desde el 7, +2 desde el 11");
for (const [nivel, nuevas] of [[nvl(9), true], [nvl(9), false]] as const) {
  const m = mk({ nivel, nuevas }); m.invocar(); m.nix().deuda = 10; m.lobo().pv = 1;
  const peligro = m.lobo().definicion.peligro;
  d20(15); const r = txt(m.golpe()); liberarDados();
  t(m.nix().deuda === 10 - (nuevas ? peligro + 2 : peligro), `una muerte con la guadaña paga (${nuevas ? "nueva: peligro+2" : "antigua: peligro"})`, `${m.nix().deuda} ${r.slice(-120)}`);
}
{ const m = mk(); m.invocar(); m.nix().deuda = 10; m.lobo().pv = 0; d20(15); m.golpe(); liberarDados();
  const antes = m.nix().deuda!; m.asalto(); d20(15); m.golpe(); liberarDados();
  t(m.nix().deuda === antes, "un cadáver no paga dos veces", String(m.nix().deuda)); }

// ---- etapas y cobro
{ const m = mk({ combate: false }); m.nix().deuda = 4;
  t(/huesos que crujen/.test(txt(m.E("hablar_con_muertos", { quien: "Nix", objetivo: "un cadáver" }))), "etapa 5");
  m.nix().deuda = 9; t(/voz del dios/.test(txt(m.E("hablar_con_muertos", { quien: "Nix", objetivo: "un cadáver" }))), "etapa 10");
  m.nix().deuda = 14; t(/NETER COBRA/.test(txt(m.E("hablar_con_muertos", { quien: "Nix", objetivo: "un cadáver" }))) && m.nix().deuda === 10, "a 15 Neter cobra y baja 5", String(m.nix().deuda)); }

// ---- sellar, entregar, almas segadas
const sella = (m: ReturnType<typeof mk>, obj: string) => { m.invocar(); m.asalto(); d20(15); m.golpe(obj); liberarDados(); d20(1); const r = txt(m.E("sellar_alma", { quien: "Nix", objetivo: obj })); liberarDados(); return r; };
for (const nuevas of [true, false]) {
  const m = mk({ nivel: nvl(5), nuevas });
  t(/ALMA SELLADA/.test(sella(m, "Lobo")) && m.nix().almas?.length === 1 && m.lobo().sellos?.length === 1, `sella un alma (${nuevas ? "nueva" : "antigua"})`);
  m.asalto(); m.lobo().pv = 1; d20(15); const r = txt(m.golpe()); liberarDados();
  if (nuevas) {
    t(m.nix().almas?.[0]?.segada === true && /alma segada/.test(r), "el dueño muere: queda como alma segada");
    const ida = normalizarPartida(JSON.parse(JSON.stringify(m.p)));
    t(ida.personajes["Nix"].almas?.[0]?.segada === true && ida.personajes["Nix"].reglas_segador === 4, "el alma segada y el interruptor sobreviven a JSON");
    t(/Lobo: segada/.test(fichaTexto(m.nix())), "la ficha la marca");
    m.nix().deuda = 14;
    t(/alma segada/.test(txt(m.E("entregar_almas", { quien: "Nix", en_tumba: true }))) && m.nix().almas!.length === 0 && m.nix().deuda! < 14, "se entrega en la tumba");
  } else t(m.nix().almas?.length === 0 && /se pierde con su muerte/.test(r), "antigua: el alma sellada se pierde, como antes");
}
{ const m = mk({ nivel: 4, lobos: 2 }); sella(m, "Lobo"); m.lobo().pv = 0; m.asalto(); m.nix().almas!.push({ nombre: "X", habilidad: "y", valor: 2, segada: true });
  d20(15); m.golpe("Lobo 2"); liberarDados(); m.asalto();
  d20(15); m.golpe("Lobo 2"); liberarDados(); d20(1); const r = txt(m.E("sellar_alma", { quien: "Nix", objetivo: "Lobo 2" })); liberarDados();
  t(/límite/.test(r), "las almas segadas ocupan sitio en la capacidad", r.slice(0, 100));
  m.nix().pv = 0; m.nix().condiciones.push("muerto"); m.E("condicion", { objetivo: "Aldo", accion: "ver" });
  t(!m.nix().almas?.length, "si muere el Segador, se liberan todas"); }

// ---- invocaciones: cupo y disponibles
{ for (const [nivel, max] of [[4, 2], [7, 3], [11, 4], [15, 5]] as const) {
    const m = mk({ nivel, combate: false });
    const todas = [...INVOCACIONES, ...INVOCACIONES_NUEVAS];
    let elegidas = 0; for (const x of todas) if (!m.E("invocacion", { quien: "Nix", accion: "elegir", nombre: x }).error) elegidas++;
    t(elegidas === max, `nivel ${nivel}: ${max} invocaciones`, String(elegidas));
  }
  const v = mk({ nivel: 15, nuevas: false, combate: false });
  t(!!v.E("invocacion", { quien: "Nix", accion: "elegir", nombre: "Siega ancha" }).error, "antigua: las nuevas no existen");
  let n = 0; for (const x of INVOCACIONES) if (!v.E("invocacion", { quien: "Nix", accion: "elegir", nombre: x }).error) n++;
  t(n === 4 && !/Siega/.test(txt(v.E("invocacion", { quien: "Nix", accion: "ver" }))), "antigua: las cuatro de siempre");
  const u = mk({ nivel: 7, combate: false }); for (const x of INVOCACIONES.slice(0, 3)) u.E("invocacion", { quien: "Nix", accion: "elegir", nombre: x });
  u.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Ojos" }); u.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Presencia" });
  t(u.nix().deuda === 4, "las viejas cuestan igual (×2 desde el 7)", String(u.nix().deuda)); }

const con = (m: ReturnType<typeof mk>, ...invs: string[]) => { m.nix().invocaciones = invs; };
// Siega ancha
{ const m = mk({ lobos: 2 }); con(m, "Siega ancha"); m.invocar(); m.asalto();
  m.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Siega ancha" });
  d20(15); const r = txt(m.golpe("Lobo")); liberarDados();
  t(m.lobo().pv < 500 && m.lobo("Lobo 2").pv < 500 && /Siega ancha/.test(r), "la siega alcanza a un segundo enemigo cercano", r.slice(-200));
  t(m.nix().deuda === 1 && m.nix().gastados?.["Siega ancha"] === 1, "gasta su uso y suma Deuda", String(m.nix().deuda));
  t(/ya gastó/.test(txt(m.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Siega ancha" }))), "una vez por descanso corto");
  m.E("terminar_combate", {}); m.E("descanso", { tipo: "corto" }); t(!m.nix().gastados?.["Siega ancha"], "el descanso corto la recupera"); }
{ const m = mk(); con(m, "Siega ancha"); m.invocar(); m.asalto(); m.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Siega ancha" }); d20(15); m.golpe(); liberarDados();
  t(!m.nix().gastados?.["Siega ancha"] && m.nix().siega !== undefined, "sin segundo enemigo no se gasta"); }
// Cosecha amarga y PV temporales
{ const m = mk(); con(m, "Cosecha amarga"); m.invocar(); m.asalto(); m.lobo().pv = 1; const peligro = m.lobo().definicion.peligro; d20(15); m.golpe(); liberarDados();
  t(m.nix().pv_temp === 4 + peligro, "PV temporales = CAR + peligro", String(m.nix().pv_temp));
  const antes = m.nix().pv; m.E("modificar_personaje", { nombre: "Nix", pv_cambio: -3 });
  t(m.nix().pv === antes && m.nix().pv_temp === 4 + peligro - 3, "absorben el daño antes que los PV", `${m.nix().pv} ${m.nix().pv_temp}`);
  m.E("aparecer_criatura", { nombre: "Lobo 9", plantilla: "Lobo de Ceniza" }); m.asalto();
  d20(19); m.E("atacar", { atacante: "Lobo 9", objetivo: "Nix", dano: "1d1", bono: 40 }); liberarDados();
  t(m.nix().pv === antes, "también contra un golpe de atacar", String(m.nix().pv));
  m.E("terminar_combate", {}); m.E("descanso", { tipo: "largo" }); t(!m.nix().pv_temp, "el descanso largo los quita"); }
// Paso entre tumbas
{ const m = mk(); con(m, "Paso entre tumbas"); const r = txt(m.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Paso", objetivo: "Aldo" }));
  const a = m.p.plano!.puntos["Aldo"], n = m.p.plano!.puntos["Nix"];
  t(/sin provocar ataques de oportunidad/.test(r) && Math.abs(Math.hypot(a.x - n.x, a.y - n.y) - 1.5) < 0.2 && m.nix().deuda === 1, "aparece junto a Aldo", r);
  t(/acción adicional/.test(txt(m.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Paso", objetivo: "Lobo" }))), "es su acción adicional");
  m.asalto(); m.p.plano!.puntos["Lobo"] = { ...m.p.plano!.puntos["Lobo"], x: 50 };
  t(/demasiado lejos/.test(txt(m.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Paso", objetivo: "Lobo" }))), "9 m como mucho"); }
// Guardia de hueso
{ const m = mk(); con(m, "Guardia de hueso"); m.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Guardia" });
  t(!m.nix().deuda, "declararla no cuesta Deuda");
  d20(19); const r = txt(m.E("atacar", { atacante: "Lobo", objetivo: "Nix", dano: "32", bono: 40, tipo_dano: "fuego" })); liberarDados();
  t(/Guardia de hueso/.test(r) && m.nix().deuda === 1 && !m.nix().guardia && m.p.combate!.turnos!["Nix"].reaccion === true && m.nix().pv > 60 - 37, "reacciona, reduce y paga", `${m.nix().pv} ${m.nix().deuda}`);
  m.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Guardia" }); const pv = m.nix().pv;
  d20(19); m.p.plano!.puntos["Aldo"] = { ...m.p.plano!.puntos["Nix"], x: m.p.plano!.puntos["Nix"].x + 1 }; const q = txt(m.E("atacar", { atacante: "Aldo", objetivo: "Nix", arma: "Espada larga", dano: "1d8", bono: 40 })); liberarDados();
  t(m.nix().guardia === true && !/Guardia de hueso/.test(q) && m.nix().pv < pv, "una sola reacción por asalto", `${m.nix().pv} ${pv}`); }

// ---- Quemar un alma
const conAlma = (m: ReturnType<typeof mk>) => { sella(m, "Lobo"); m.asalto(); };
{ const m = mk({ nivel: 6, combate: false }); m.nix().almas = [{ nombre: "X", habilidad: "y", valor: 2, segada: true }];
  t(!!m.E("usar_recurso", { quien: "Nix", recurso: "Quemar un alma", opcion: "curar" }).error, "antes del nivel 7 no se queman"); }
{ const m = mk({ nivel: 7 }); conAlma(m); m.nix().pv = 20;
  fijar([8, 5], [8, 5]); const r = txt(m.E("usar_recurso", { quien: "Nix", recurso: "Quemar un alma", opcion: "curar" })); liberarDados();
  t(m.nix().pv === 34 && m.nix().almas!.length === 0 && !m.lobo().sellos!.length && /recupera su/.test(r), "cura 2d8+CAR y el dueño recupera su habilidad", `${m.nix().pv}`);
  m.nix().almas = [{ nombre: "X", habilidad: "y", valor: 2, segada: true }];
  t(/una por asalto/.test(txt(m.E("usar_recurso", { quien: "Nix", recurso: "Quemar un alma", opcion: "curar" }))), "una vez por asalto"); }
{ const m = mk({ nivel: 7 }); conAlma(m);
  m.E("usar_recurso", { quien: "Nix", recurso: "Quemar un alma", opcion: "golpe" });
  d20(1); m.golpe(); liberarDados();
  t(m.nix().almas!.length === 1, "si falla el golpe el alma no se gasta");
  d20(15); const r = txt(m.golpe()); liberarDados();
  t(/Alma de Lobo quemada/.test(r) && /necrótico/.test(r) && m.nix().almas!.length === 0, "+2d8 necrótico al acertar", r.slice(-200)); }
{ const m = mk({ nivel: 7 }); conAlma(m);
  m.E("usar_recurso", { quien: "Nix", recurso: "Quemar un alma", opcion: "salvacion" });
  iniciarRegistroDados([{ caras: 20, valor: 2 }, { caras: 20, valor: 19 }, { caras: 20, valor: 2 }, { caras: 20, valor: 19 }]);
  const s = salvacion(m.nix(), "des", 15); liberarDados();
  t(s.exito && /quema el alma/.test(s.texto), "repite la salvación fallida", s.texto);
  m.E("condicion", { objetivo: "Aldo", accion: "ver" });
  t(m.nix().almas!.length === 0, "y el alma se consume"); }

// ---- Guadaña hambrienta
{ const m = mk({ nivel: 13 }); m.invocar(); m.asalto(); m.lobo().pv = 200; d20(15); const r = txt(m.golpe()); liberarDados();
  t(/Guadaña hambrienta/.test(r), "+1d6 por debajo de la mitad");
  m.asalto(); m.lobo().pv = 400; d20(15); const s = txt(m.golpe()); liberarDados();
  t(!/Guadaña hambrienta/.test(s), "por encima de la mitad no");
  const v = mk({ nivel: 13, nuevas: false }); v.invocar(); v.asalto(); v.lobo().pv = 200; d20(15); const q = txt(v.golpe()); liberarDados();
  t(!/hambrienta/.test(q), "antigua: no existe"); }

// ---- Avatar
{ const m = mk({ nivel: 17 }); m.invocar(); m.asalto();
  m.E("usar_recurso", { quien: "Nix", recurso: "Avatar de la cosecha" });
  t(m.nix().avatar?.asaltos === 10 && m.nix().deuda === 10, "avatar: 10 asaltos, Deuda 5 ×2", String(m.nix().deuda));
  d20(15); const r = txt(m.golpe()); liberarDados();
  t(/Avatar de la cosecha/.test(r), "ataca con ventaja");
  m.nix().almas = [{ nombre: "X", habilidad: "y", valor: 2, segada: true }]; m.nix().pv = 3; m.asalto();
  d20(19); const g = txt(m.E("atacar", { atacante: "Lobo", objetivo: "Nix", dano: "10", bono: 40, tipo_dano: "fuego" })); liberarDados();
  t(m.nix().pv === 1 && !m.nix().condiciones.includes("inconsciente") && m.nix().almas!.length === 0 && /quema el alma/.test(g), "quema un alma y queda en 1", g.slice(-200));
  for (let i = 0; i < 10; i++) m.asalto(); t(!m.nix().avatar, "dura un minuto");
  t(/ya gastó/.test(txt(m.E("usar_recurso", { quien: "Nix", recurso: "Avatar de la cosecha" }))), "una vez por descanso largo");
  t(!recursosDe(mk({ nivel: 16 }).nix()).some((x) => x.def.nombre === "Avatar de la cosecha"), "antes del 17 no"); }

// ---- aliados y jefes
{ const m = mk({ nivel: 7 }); m.invocar(); m.p.plano!.puntos["Aldo"] = { ...m.p.plano!.puntos["Nix"], x: 1 }; m.asalto();
  d20(15); m.golpe("Aldo"); liberarDados(); d20(1); const r = txt(m.E("sellar_alma", { quien: "Nix", objetivo: "Aldo" })); liberarDados();
  t(/ALMA SELLADA/.test(r) && m.p.personajes["Aldo"].sellos?.[0]?.habilidad === "Furia", "sella la furia de un aliado");
  m.asalto(); m.E("usar_recurso", { quien: "Nix", recurso: "Quemar un alma", opcion: "curar" });
  t(!m.p.personajes["Aldo"].sellos?.length, "al quemarla la recupera"); }

// ---- sin interruptor: todo como antes, con ida y vuelta por JSON
{ const v = mk({ nivel: 13, nuevas: false }); const ida = normalizarPartida(JSON.parse(JSON.stringify(v.p))); const n = ida.personajes["Nix"];
  t(!recursosDe(n).some((x) => ["Siega ancha", "Quemar un alma", "Avatar de la cosecha"].includes(x.def.nombre)), "sin interruptor no hay recursos nuevos");
  t(rasgosNivelDe(n)[13] === undefined && /×3/.test((rasgosNivelDe(n)[11] ?? []).join()), "sin interruptor, la tabla de siempre");
  t(!fichaClicable(n).flat().some((s) => s.k?.tipo === "rasgo"), "sin interruptor la ficha no añade rasgos pulsables"); }

// ---- ficha, ayuda y textos
{ const m = mk({ nivel: 17, combate: false }); con(m, ...INVOCACIONES_NUEVAS); m.nix().deuda = 6; m.nix().almas = [{ nombre: "Ogro", habilidad: "Aplastar", valor: 4 }];
  const f = fichaTexto(m.nix());
  t(/Deuda de Neter: 6 de 15 · etapa «huesos que crujen»/.test(f) && /Almas: 1\/8 \(Ogro: sellada su Aplastar\)/.test(f) && /Invocaciones 4\/5/.test(f), "la ficha enseña Deuda, etapa, almas e invocaciones", f);
  const k = fichaClicable(m.nix()).flat().filter((s) => s.k);
  for (const nombre of ["Guadaña de Neter", "Descarga sobrenatural", "Sellar almas", "Almas segadas", "Quemar un alma", "Guadaña hambrienta", "Avatar de la cosecha", "Deuda de Neter", ...INVOCACIONES_NUEVAS]) {
    const s = k.find((x) => x.t === nombre);
    const a = s ? ayuda(m.p, "Nix", s.k!.tipo, s.k!.nombre) : undefined;
    t(!!a && a.cuerpo.join(" ").includes(AYUDA_SEGADOR[nombre].slice(0, 30)), `«${nombre}» se puede pulsar y se explica`, s?.k?.tipo ?? "no está");
  }
  t(ayuda(m.p, "Nix", "nivel", "").tabla!.filas[12][3].includes("Guadaña hambrienta"), "la tablita de niveles trae los rasgos nuevos");
  t(/almas segadas/i.test(consultarReglas("clase", "Segador")) && /×2 desde el 7/.test(consultarReglas("clase", "Segador")), "consultar_reglas trae el detalle");
  t(sistemaWeb().length === 59454, "el prompt fijo sigue en 59.454 caracteres", String(sistemaWeb().length)); }

liberarDados();
console.log(`\n${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
