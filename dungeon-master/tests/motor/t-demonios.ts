// Los demonios (reglas_demonios): reliquias falsas, poseídos y exorcismo, la Máscara, posesión de un personaje, almas devoradas, el Coro, el Apóstol y partidas empezadas.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { consultaDeEstado, estadoParaDM, mesaParaPrompt } from "../../src/navegador.ts";
import { catalogoCompacto, sistemaWeb } from "../../src/prompt-web.ts";
import { CARGOS, CORO, LINEA_CATALOGO_DEMONIOS, PISTAS, type ClaseMascara, type Mascara } from "../../src/demonios_base.ts";
import { POSEIDO, estadoDemoniosDM, mascaraCriatura, revisarDemonios, senorCriatura, sortearMascara } from "../../src/demonios.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
type D = Record<string, unknown>;
// Dados fijos: con v = 20 todo d20 sale alto (se supera); con v = 1, bajo.
const original = crypto.getRandomValues.bind(crypto);
const dado = (v: number | null) => { crypto.getRandomValues = (v === null ? original : ((b: Uint32Array) => { b.fill(v - 1); return b; })) as typeof crypto.getRandomValues; };
function mk(nivel = 9, vieja = false) {
  dado(null);
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza; delete p.reglas_dureza;
  if (vieja) { delete p.reglas_demonios; delete p.demonios; }
  const avisos: string[] = [];
  const E = (n: string, d: D) => { const r = ejecutar(n, d as never, p); if (r.aviso) avisos.push(r.aviso); return { e: !!r.error, t: String(r.contenido), a: r.aviso ?? "" }; };
  for (const [nombre, clase, raza] of [["Jura", "Caballero Juramentado", "Humano del Faro"], ["Cata", "Cazador de Brujas", "Humano del Faro"], ["Sego", "Segador", "Cenizo"]]) {
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: `j${nombre}`, raza, clase, nivel, pv_max: 90, ca: 15, atributos: { fue: 16, des: 12, con: 14, int: 12, sab: 12, car: 12 }, inventario: ["Espada larga", "Sal bendita (x3)"], trasfondo: "x" });
    if (r.e) throw new Error(r.t);
  }
  const M = (opcion: string, objetivo?: string, demonio?: D, quien = "Jura") => E("usar_recurso", { quien, recurso: "Demonios", opcion, objetivo, demonio });
  const bien = (...a: Parameters<typeof M>) => { const r = M(...a); if (r.e) throw new Error(`${a[0]}: ${r.t}`); return r; };
  E("ubicacion", { lugar: "Tres Hornos", region: "Aldenmar", tipo: "aldea" }); avisos.length = 0;
  return { p, E, M, bien, avisos, pj: (n: string) => p.personajes[n]!, d: () => p.demonios! };
}
type Mesa = ReturnType<typeof mk>;
const mascara = (m: Mesa, clase: ClaseMascara, x: Partial<Mascara> = {}): Mascara => { const y = { ...sortearMascara(m.p), tierra: "Velmora" as const, cargo: "baron", nombre: "Aldric Vossen", clase, pistas: 0, almas: 2, ...x }; m.d().mascara = y; return y; };
const matar = (m: Mesa, nombre: string) => m.E("danar_criatura", { nombre, cantidad: 9999, tipo: "radiante" });
const pelea = (m: Mesa, ...enemigos: string[]) => { const r = m.E("iniciativa", { participantes: ["Jura", "Cata", "Sego", ...enemigos] }); if (r.e) throw new Error(r.t); };

{ // interruptor y prompt
  t(sistemaWeb().length === 59454, "el prompt fijo no cambia", sistemaWeb().length);
  const v = mk(9, true); t(v.M("larva").e && v.p.demonios === undefined, "una partida empezada no los tiene"); normalizarPartida(v.p); v.E("tiempo", { avanzar: { dias: 20 } }); t(v.p.reglas_demonios === undefined && v.p.demonios === undefined, "ni los gana al cargar o al pasar los días");
  t(consultaDeEstado(v.p, "demonios") === null && !catalogoCompacto(undefined, mesaParaPrompt(v.p).mesa).includes("Demonios"), "ni los ve el DM"); const m = mk(); t(catalogoCompacto(undefined, mesaParaPrompt(m.p).mesa).includes(LINEA_CATALOGO_DEMONIOS), "las nuevas llevan su línea");
  const g = consultaDeEstado(m.p, "demonios")!; t(/NO LO SABE/.test(g) && CORO.every((c) => g.includes(c.nombre)), "guía completa"); t(/susurran/.test(consultaDeEstado(m.p, "mano")!), "la guía de la Mano lo cuenta"); t(m.M("volar").e, "opción inventada");
}
{ // reliquia falsa
  const m = mk(), r = m.bien("larva"), o = Object.values(m.p.objetos).at(-1)!; t(!r.a && o.calidad === "reliquia" && !/demonio|larva/i.test(o.nombre + o.apariencia), "nace sin avisar y parece una reliquia", r.a);
  t(m.M("larva").e, "no dos seguidas"); t(m.M("favor", o.id).e, "sin llevarla no concede"); m.pj("Jura").inventario.push(o.nombre); m.pj("Jura").pv = 10;
  t(/FALSA/.test(estadoDemoniosDM(m.p)), "el DM lo ve en el estado"); const f = m.bien("favor", o.id); t(m.pj("Jura").pv === 55 && m.pj("Jura").robado.sab === 1 && !/demonio|larva/i.test(f.a), "cura de verdad y cobra", f.a);
  t(m.M("poseer", "Jura").e, "con un favor aún no puede poseer"); m.bien("favor", o.id); m.bien("favor", o.id);
  m.bien("mostrar", o.id); t(!!m.p.jefes["Larva de reliquia"] && m.M("favor", o.id).e, "sale y ya no concede"); const x = matar(m, "Larva de reliquia");
  t(!m.pj("Jura").robado.sab && !m.pj("Jura").inventario.some((i) => i.includes(o.id)) && !m.d().larvas.length && /polvo/.test(x.a), "al morir devuelve todo", x.t);
}
{ // poseído y exorcismo
  let m = mk(); m.E("pnj", { nombre: "Berta", rol: "panadera", voz: "ronca", quiere: "vender", en_escena: true }); m.bien("huesped", "Berta"); const h = m.d().huespedes[0]!;
  t(m.M("huesped", "Jura").e && m.M("huesped", "Otro").e, "ni a un jugador ni dos seguidos"); t(/Berta/.test(estadoDemoniosDM(m.p)) && !m.avisos.join().includes(h.verdadero), "solo lo sabe el DM");
  for (const d of [{}, { prueba: "gritos" }, { prueba: "vinculo" }]) t(m.M("exorcizar", "Berta", d).e, `no vale ${JSON.stringify(d)}`); t(m.M("exorcizar", "Nadie", { prueba: "sal" }).e, "a quien no lo está, no");
  dado(20); let r = m.bien("exorcizar", "Berta", { prueba: "nombre" }); t(r.a.includes(h.verdadero), "sale su nombre"); t(m.M("exorcizar", "Berta", { prueba: "nombre" }).e, "cada prueba una vez"); m.bien("exorcizar", "Berta", { prueba: "sal" }); r = m.bien("exorcizar", "Berta", { prueba: "vinculo", como: "su hija la llama por su mote" });
  const j = m.p.jefes["Demonio de Berta"]!; t(!!j && j.pv === Math.round(j.pv_max * 0.5), "libre, y el demonio sale a la mitad", r.t); r = matar(m, "Demonio de Berta"); t(m.p.pnjs!.Berta!.estado !== "muerto" && !m.d().huespedes.length, "Berta vive", r.t);
  m = mk(); m.E("pnj", { nombre: "Berta", rol: "panadera", voz: "ronca", quiere: "vender", en_escena: true }); m.bien("huesped", "Berta"); dado(1); for (let i = 0; i < 3; i++) m.bien("exorcizar", "Berta", { prueba: "sal" }); t(!!m.p.jefes.Berta, "tres fallos: toma el cuerpo"); dado(null); r = matar(m, "Berta"); t(m.p.pnjs!.Berta!.estado === "muerto" && /inocente/.test(r.t), "matarlo mata a la persona", r.t);
}
{ // la Máscara
  for (const clase of ["suplanta", "posee", "apostol"] as const) {
    const m = mk(), x = mascara(m, clase), lista = PISTAS[clase === "apostol" ? "apostol" : "demonio"]; t(!m.bien("mascara").a, "su ficha es secreta");
    t(m.M("desenmascarar").e && m.M("desenmascarar", undefined, { prueba: "sal" }).e, "hace falta ante quién, o una pista"); let r = m.bien("desenmascarar", undefined, { ante: "la heredera" }); t(m.d().proscrito?.tierra === "Velmora" && !x.vista && /PROSCRITO/.test(r.t), "sin pruebas, proscritos");
    for (let i = 0; i < 3; i++) { r = m.bien("pista"); t(r.a.includes(lista[i]!.publico) && !/demonio|ap[oó]stol/i.test(r.a), `pista ${i + 1}`, r.a); } t(r.a.includes(x.verdadero) && m.M("pista").e, "la tercera da el nombre");
    if (clase !== "posee") t(m.M("exorcizar", x.nombre, { prueba: "sal" }).e, "no hay a quién salvar");
    r = m.bien("desenmascarar", undefined, { ante: "la heredera" }); t(!!m.p.jefes[x.nombre] && !m.d().proscrito, "con las tres, se muestra", r.t); t(m.M("mostrar").e && m.M("desenmascarar", undefined, { ante: "el consejo" }).e, "una vez");
    pelea(m, x.nombre); const j = m.p.jefes[x.nombre]!; t(m.M("nombrar", x.nombre, { nombre: "Pepe" }).a.includes("No es el suyo") && !j.nombrado, "un nombre cualquiera no vale"); m.bien("nombrar", x.nombre, { nombre: x.verdadero }, "Cata"); t(!!j.nombrado && !j.definicion.regenera && !j.definicion.resistencias!.length, "el verdadero sí");
    t(m.M("segar", x.nombre).e, "solo el Segador"); dado(20); const pv = j.pv; m.bien("segar", x.nombre, undefined, "Sego"); t(j.pv < pv && j.segadas === 1, "arranca un alma"); t(m.M("segar", x.nombre, undefined, "Sego").e, "una acción por asalto"); dado(null);
    r = matar(m, x.nombre); t(!m.d().mascara && m.d().proxima! >= 31 && /HUECO DE PODER/.test(r.t) && /cargo queda vac/.test(r.a), "cae: almas libres y cargo vacío", r.t);
  }
  const m = mk(), x = mascara(m, "posee", { pistas: 3 }); dado(20); m.bien("exorcizar", x.nombre, { prueba: "nombre" }); m.bien("exorcizar", x.nombre, { prueba: "sal" }); m.bien("exorcizar", x.nombre, { prueba: "vinculo", como: "su heredera le coge la mano" }); dado(null);
  const j = m.p.jefes[x.nombre]!; t(!!j && j.pv <= j.pv_max / 2 + 1, "la Máscara que posee se exorciza"); t(/vive, con el cargo roto/.test(matar(m, x.nombre).t), "y la persona vive");
  const s = mk(), y = mascara(s, "suplanta", { pistas: 1 }); dado(1); s.bien("desenmascarar", undefined, { prueba: "sal" }); t(!y.vista && y.sospecha === 1, "aguanta la sal"); dado(20); s.bien("desenmascarar", undefined, { prueba: "sal" }, "Cata"); t(!!y.vista, "o no"); dado(null);
  const o = mk(); mascara(o, "apostol"); dado(null); t(/no hay ning/.test(o.bien("oler", "Berta", undefined, "Cata").t) && o.M("oler", "Aldric Vossen", undefined, "Cata").e && o.M("oler", "Aldric Vossen").e, "el olfato: el Cazador, una vez al día"); o.E("tiempo", { avanzar: { dias: 1 } }); o.p.personajes.Cata!.condiciones = []; t(o.bien("oler", "Aldric Vossen", undefined, "Cata").t.startsWith("SÍ") && o.d().mascara!.pistas === 1, "y cuenta como pista");
}
{ // los días
  const m = mk(); const seg = (d: number) => { m.p.reloj!.segundos += d * 86400; m.avisos.push(...revisarDemonios(m.p, {}, false).publico); };
  seg(0); m.d().proxima = 5; t(m.d().proxima! >= 4 && !m.d().mascara, "se espera unos días"); seg(9); const x = m.d().mascara!; t(!!x && x.almas < 3 && !m.avisos.join().includes(x.nombre), "llega en secreto"); const antes = x.almas; seg(6); t(x.almas > antes, "come con los días"); seg(60); t(!!x.saciada && x.almas === 7, "a las siete deja de esconderse"); t(CARGOS[x.tierra].some((c) => c.id === x.cargo), "cargo de su tierra");
  const b = mk(2); b.p.reloj!.segundos += 40 * 86400; revisarDemonios(b.p, {}, false); t(!b.d().mascara && !b.d().proxima, "no antes del nivel 3");
}
{ // posesión de un personaje
  const m = mk(); mascara(m, "suplanta"); t(m.M("poseer", "Cata").e, "sin demonio en escena no"); m.bien("mostrar"); pelea(m, "Aldric Vossen"); dado(1); const r = m.bien("poseer", "Cata"); t(/PRIMER AVISO/.test(r.t) && !m.pj("Cata").condiciones.length, "primero avisa"); t(m.M("poseer", "Jura").e, "uno a la vez");
  m.bien("poseer", "Cata"); t(m.pj("Cata").condiciones.includes(POSEIDO) && /POSEÍDO/.test(estadoParaDM(m.p)), "al segundo fallo, un turno"); t(m.M("poseer", "Cata").e, "no se alarga"); dado(null); m.E("siguiente_asalto", {}); t(m.pj("Cata").condiciones.includes(POSEIDO), "le dura su próximo turno"); m.E("siguiente_asalto", {}); t(!m.pj("Cata").condiciones.includes(POSEIDO) && !m.d().posesion, "y vuelve solo"); t(m.M("poseer", "Cata").e, "una vez al día"); dado(20); m.bien("poseer", "Sego"); t(!m.d().posesion, "quien lo resiste queda en paz");
}
{ // almas devoradas
  const m = mk(); mascara(m, "suplanta"); m.bien("mostrar"); pelea(m, "Aldric Vossen"); m.E("condicion", { objetivo: "Cata", accion: "aplicar", condicion: "muerto" }); t(m.d().almas.some((a) => a.nombre === "Cata"), "quien muere ante él pierde el alma", m.d().almas);
  t(m.E("condicion", { objetivo: "Cata", accion: "quitar", condicion: "muerto" }).e && m.pj("Cata").condiciones.includes("muerto"), "no se le puede revivir"); t(m.E("hablar_con_muertos", { quien: "Sego", objetivo: "el cuerpo de Cata" }).e, "ni responde"); matar(m, "Aldric Vossen"); t(!m.d().almas.length && !m.E("condicion", { objetivo: "Cata", accion: "quitar", condicion: "muerto" }).e, "al caer el demonio, sí");
}
{ // el Coro y los behelits
  const b = mk(9); t(b.M("coro", "nhazar").e, "no antes del nivel 13"); const m = mk(15); t(m.M("coro", "pepe").e, "hay que decir cuál"); for (const c of CORO) { const r = m.bien("coro", c.id); t(!r.a.includes(c.verdadero), "el nombre es secreto"); t(/asiento queda vac/.test(matar(m, c.nombre).t) && m.M("coro", c.id).e, `cae ${c.id}`); }
  m.pj("Jura").inventario.push("Behelit"); t(/no queda nadie en el Coro/.test(m.E("behelit", { accion: "despertar", portador: "Jura", razones: ["al borde de la muerte", "perdió a un ser querido"] }).t), "sin Coro, los behelits callan");
}
{ // la forma del Apóstol
  const m = mk(), F = (x: D = {}) => m.E("usar_recurso", { quien: "Jura", recurso: "Forma demoníaca", ...x }); t(F().e, "solo un Apóstol"); m.pj("Jura").secuelas.push("Apóstol: puede adoptar una forma demoníaca"); m.E("iniciativa", { participantes: ["Jura", "Cata"], pnj: [{ nombre: "Matón", bono_ataque: 1, ca: 2, pv: 500 }] }); t(!F().e && F().e, "acción adicional, una vez"); m.pj("Jura").pv = 40;
  let r = { t: "" }; for (let i = 0; i < 8 && !/Forma demoníaca: \+2d8/.test(r.t); i++) { r = m.E("atacar", { atacante: "Jura", objetivo: "Matón", arma: "Espada larga", dano: "1d8+3" }); m.E("siguiente_asalto", {}); } t(/Forma demoníaca: \+2d8/.test(r.t), "suma daño", r.t); t(m.pj("Jura").pv >= 50, "se regenera", m.pj("Jura").pv);
  m.E("condicion", { objetivo: "Jura", accion: "aplicar", condicion: "asustado" }); t(!m.pj("Jura").condiciones.includes("asustado"), "no siente miedo"); t(/FORMA DEMON/.test(estadoParaDM(m.p)), "consta en la ficha"); t(!F({ accion: "terminar" }).e && !m.pj("Jura").forma_demoniaca, "y vuelve");
  F(); m.E("modificar_personaje", { nombre: "Jura", pv_cambio: -500 }); t(!m.pj("Jura").forma_demoniaca, "caer la termina"); m.E("aparecer_criatura", { nombre: "Conde", plantilla: "Apóstol" }); t(m.p.jefes.Conde?.definicion.regenera === 10, "un Apóstol del bestiario se regenera solo");
}
for (const n of [3, 9, 15, 20]) for (const g of [1, 3, 6]) { const c = [mascaraCriatura({ ...sortearMascara(mk().p) }, g, n), ...CORO.map((s) => senorCriatura(s, g, n))]; t(c.every((x) => Number(x.pv) > 0 && x.habilidades.every((h) => !h.salvacion || h.cd! >= 12)), `fichas ${n}/${g}`); }
dado(null);
console.log(`${ok} ok, ${mal} fallas`); if (mal) process.exit(1);
