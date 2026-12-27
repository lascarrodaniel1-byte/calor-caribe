// Ataduras y secuelas (src/ataduras.ts, docs/TRAMAS.md): interruptor `reglas_ataduras`. Cada regla con y sin él; partida antigua idéntica;
// secuelas (cierre, cobro, tope, 6 ganchos), modo ahorro, y nada interno en los avisos de la mesa. Personajes sintéticos.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { estadoParaDM, consultaDeEstado, mesaParaPrompt } from "../../src/navegador.ts";
import { catalogoCompacto, sistemaWeb } from "../../src/prompt-web.ts";
import { VERSION_REGLAS_ATADURAS } from "../../src/ataduras.ts";
import * as A from "../../src/ahorro.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, c ? "" : x); c ? ok++ : mal++; };
const ATRS = { fue: 14, des: 12, con: 14, int: 10, sab: 12, car: 10 };
const AMENAZA = "El prestamista Orlo compra las deudas del puerto para quedarse el astillero";

function mk(nombres = ["Ayla", "Bruno", "Cira"], nuevas = true) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (!nuevas) delete p.reglas_ataduras;
  const avisos: string[] = [];
  const E = (n: string, d: object): { txt: string; error: boolean } => {
    try {
      const r: any = ejecutar(n, d as any, p);
      if (r.aviso) avisos.push(r.aviso);
      return { txt: String(r.contenido), error: !!r.error };
    } catch (e) { return { txt: (e as Error).message, error: true }; }
  };
  for (const n of nombres) E("guardar_personaje", { don_arcano: false, nombre: n, jugador: `J-${n}`, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 30, ca: 14, atributos: ATRS, inventario: [`Farol de ${n}`], dote: "Alerta", ...(n === "Ayla" ? { trasfondo: "Su hermano Ivo se alistó en la Compañía y debe dinero al prestamista Orlo.", ganchos: [{ tipo: "persona", texto: "Su hermano Ivo se alistó en la Compañía" }] } : {}) });
  let n = 0;
  const abrir = (extra: object) => E("trama", { amenaza: AMENAZA, abrir_arco: `Arco ${++n}`, premisa: "Deudas que ahogan al puerto", quien: "El prestamista Orlo", quiere: "quedarse con el astillero", porque: "venganza: lo arruinaron", si_nadie_lo_frena: "40 familias pierden el trabajo", ...extra });
  const cerrar = (extra: object = {}, nombre = p.trama!.arcos![0].nombre) => E("trama", { cerrar_arco: nombre, conseguido: "El grupo recuperó el pagaré", costo: "Perdieron el bote del barquero", ...extra });
  return { p, E, abrir, cerrar, avisos };
}
const at = (pj: string, tipo: string, pierde = `Orlo se queda con el farol de ${pj} y su casa`, extra: object = {}) => ({ pj, tipo, pierde, ...extra });
/** Abre y cierra de golpe (para acumular historia). */
const ciclo = (m: ReturnType<typeof mk>, extra: object, cierre: object = { lo_suyo: "salvado" }) => { const r = m.abrir(extra); if (!r.error) { const c = m.cerrar(cierre, m.p.trama!.arcos!.at(-1)!.nombre); if (c.error) throw new Error(c.txt); } return r; };
const INTERNO = /⛓|↪|secuela|pierde|Ata a|atar|gancho/i;

// ---- interruptor
{
  t(nuevaPartida().reglas_ataduras === VERSION_REGLAS_ATADURAS, "nuevaPartida escribe reglas_ataduras");
  const v = mk(["Ayla"], false);
  const c = JSON.parse(JSON.stringify(v.p)); normalizarPartida(c);
  t(c.reglas_ataduras === undefined, "normalizarPartida no lo activa");
}

// ---- sin interruptor: como siempre
{
  const v = mk(["Ayla", "Bruno"], false);
  const r = v.abrir({ ata: [at("Bruno", "suyo", "morirá gente inocente")], libre: true, secuela: "algo", lo_suyo: "perdido" });
  t(!r.error && !/⛓|secuela/i.test(r.txt), "se abre sin exigir ni anotar nada", r.txt);
  t(!v.abrir({}).error && !v.abrir({}).error, "sin ata ni libre se abren arcos");
  const a: any = v.p.trama!.arcos![0];
  t(!("ata" in a) && !("libre" in a) && !v.p.trama!.ataduras && !v.p.trama!.secuelas, "ni campos nuevos en la partida");
  t(!v.cerrar().error, "y se cierran sin secuela ni lo_suyo");
  v.E("experiencia", { accion: "mision", secuela: "Orlo te cuenta como suyo" });
  t(!v.p.trama!.secuelas && !v.p.trama!.cobros, "cobrar no deja huella");
  const estado = estadoParaDM(v.p);
  t(!/⛓|↪|Libre|Ata:/.test(estado), "el estado del DM no tiene líneas nuevas");
  t(!/Ataduras/.test(consultaDeEstado(v.p, "arcos") ?? ""), "ni las reglas");
  const m = mesaParaPrompt(v.p, false);
  const cat = catalogoCompacto(m.clases, m.mesa);
  t(!/\bata\?|libre\?|lo_suyo|secuela/.test(cat.split("\n").filter((l) => /^- (trama|experiencia)\(/.test(l)).join("\n")) && !("ataduras" in m.mesa), "ni las firmas en el catálogo");
  // byte a byte: el mismo estado que una partida a la que nunca se le pasó nada de esto
  const g = mk(["Ayla", "Bruno"], false), h = mk(["Ayla", "Bruno"], false);
  g.abrir({ ata: [at("Bruno", "busca")] }); h.abrir({});
  h.p.creada = g.p.creada; h.p.huesos = structuredClone(g.p.huesos); // el sorteo del hueso es al azar en cada partida
  t(estadoParaDM(g.p) === estadoParaDM(h.p), "partida antigua: estado idéntico byte a byte con o sin los campos en la llamada");
  t(sistemaWeb().length === 59454, "el prompt fijo sigue en 59.454");
}

// ---- declarar, primer arco, pierde
{
  const m = mk();
  let r = m.abrir({});
  t(r.error && /declara si ATA/.test(r.txt) && /libre: true/.test(r.txt) && m.p.trama!.arcos!.length === 0, "sin ata ni libre se rechaza y no cambia nada", r.txt);
  r = m.abrir({ libre: true });
  t(r.error && /primer arco siempre ata/.test(r.txt), "el primer arco siempre ata", r.txt);
  r = m.abrir({ quien: "", ata: [at("Nadie", "busca")] });
  t(r.error && /para qué/.test(r.txt) && /ningún personaje vivo/.test(r.txt), "todos los fallos llegan juntos", r.txt);
  r = m.abrir({ ata: [at("Ayla", "suyo"), at("Ayla", "busca")], libre: true });
  t(r.error && /no las dos/.test(r.txt), "ata y libre a la vez, no");
  for (const pierde of ["morirá gente inocente", "el pueblo sufrirá", "el mundo caerá en la oscuridad", "morirán muchas personas", "algo"]) {
    const x = m.abrir({ ata: [at("Bruno", "busca", pierde)] });
    t(x.error && /pierde/.test(x.txt) && /hermano Ivo|licencia|paga su deuda/.test(x.txt), `rechaza «${pierde}» con ejemplo`, x.txt);
  }
  r = m.abrir({ ata: [at("Ayla", "suyo", "su hermano Ivo morirá con la gente inocente del puerto")] });
  t(!r.error && !/no se apoya/.test(r.txt), "genérico pero apoyado en lo suyo: vale", r.txt);
  const n = mk();
  r = n.abrir({ ata: [at("Bruno", "busca", "el cuaderno verde que perdió en invierno")] });
  t(!r.error && /no se apoya en nada suyo/.test(r.txt), "sin apoyo: avisa sin bloquear", r.txt);
  t(n.p.trama!.arcos![0].ata![0].pj === "Bruno" && /Ata: Bruno \(busca\) pierde «el cuaderno/.test(estadoParaDM(n.p)), "queda guardado y en el estado");
  const sin = mk([]);
  t(!sin.abrir({}).error, "sin fichas no se exige nada");
}

// ---- mezcla
{
  const m = mk(["Ayla"]);
  ciclo(m, { ata: [at("Ayla", "busca")] });
  t(m.abrir({ libre: true }).error, "el segundo no puede ser libre (uno de cada tres)");
  ciclo(m, { ata: [at("Ayla", "deuda")] });
  t(/o libre: true/.test(estadoParaDM(m.p)), "el estado dice que cabe uno libre");
  const p = m.abrir({ libre: true, objetivo: "Salvar el astillero antes del embargo" });
  t(p.error && /trama principal/.test(p.txt), "la que fija el objetivo siempre ata", p.txt);
  t(!ciclo(m, { libre: true }).error, "el tercero puede ser libre");
  t(m.abrir({ libre: true }).error, "no dos libres seguidos");
  ciclo(m, { ata: [at("Ayla", "cuerpo")] });
  t(m.abrir({ libre: true }).error, "ni con un solo atado en medio");
  ciclo(m, { ata: [at("Ayla", "culpa")] });
  t(!m.abrir({ libre: true }).error, "tras dos atados, sí");
  t(/\| Libre/.test(estadoParaDM(m.p)) && /sin ellos/.test(m.p.trama!.arcos!.length ? "sin ellos" : ""), "el arco libre se marca en el estado");
}

// ---- turnos
{
  const m = mk();
  ciclo(m, { ata: [at("Ayla", "busca")] });
  t(/ata a Bruno o Cira/.test(estadoParaDM(m.p)), "el estado dice a quién toca", estadoParaDM(m.p).split("\n").find((l) => l.startsWith("⛓")) ?? "");
  let r = ciclo(m, { ata: [at("Ayla", "deuda")] });
  t(!r.error && /Tocaba atar a Bruno o Cira/.test(r.txt), "elegir a otro: avisa");
  r = ciclo(m, { ata: [at("Ayla", "cuerpo")] });
  t(!r.error, "segunda vez: todavía avisa", r.txt);
  r = m.abrir({ ata: [at("Ayla", "culpa")] });
  t(r.error && /saltó dos veces/.test(r.txt), "tercera: rechaza", r.txt);
  t(!ciclo(m, { ata: [at("Bruno", "culpa"), at("Cira", "busca")] }).error, "un arco puede atar a varios");
  // muerte: deja de contar
  const d = mk(["Ayla", "Bruno"]);
  ciclo(d, { ata: [at("Ayla", "busca")] });
  d.p.personajes.Bruno.condiciones.push("muerto");
  r = d.abrir({ ata: [at("Ayla", "deuda")] });
  t(!r.error && !/Tocaba/.test(r.txt), "un muerto no cuenta para el turno", r.txt);
  t(d.abrir({ ata: [at("Bruno", "busca")] }).error, "ni se le puede atar");
  const u = mk(["Ayla"]);
  for (const tipo of ["busca", "deuda", "cuerpo", "culpa"]) t(!/Tocaba|saltó/.test(ciclo(u, { ata: [at("Ayla", tipo)] }).txt), `un solo jugador: sin turnos (${tipo})`);
}

// ---- no repetir
{
  const m = mk(["Ayla"]);
  ciclo(m, { ata: [at("Ayla", "suyo")] });
  let r = m.abrir({ ata: [at("Ayla", "suyo")] });
  t(r.error && /la última vez/.test(r.txt) && /culpa/.test(r.txt), "mismo tipo dos veces seguidas: rechazo con alternativas", r.txt);
  ciclo(m, { ata: [at("Ayla", "busca")] });
  r = m.abrir({ ata: [at("Ayla", "suyo")] });
  t(r.error && /una de cada cuatro/.test(r.txt), "«suyo» otra vez antes de tiempo", r.txt);
  ciclo(m, { ata: [at("Ayla", "deuda")] });
  ciclo(m, { ata: [at("Ayla", "busca")] });
  t(!m.abrir({ ata: [at("Ayla", "suyo")] }).error, "tras tres arcos, vuelve a valer");
}

// ---- ganchos, cierre y lo_suyo
{
  const m = mk(["Ayla"]);
  let r = m.abrir({ ata: [at("Ayla", "suyo", "Ivo acaba en la horca", { gancho: "g1" })], vincula: [{ pj: "Ayla", gancho: "g1" }] });
  t(!r.error && m.p.personajes.Ayla.ganchos![0].usado === 1 && m.p.trama!.arcos![0].vinculos!.length === 1, "ata.gancho cuenta como vincula, una sola vez", r.txt);
  r = m.cerrar({});
  t(!r.error && /lo_suyo/.test(r.txt), "falta lo_suyo en un arco atado: avisa", r.txt);
  const n = mk(["Ayla"]);
  n.abrir({ ata: [at("Ayla", "suyo", "Ivo acaba en la horca", { gancho: "g1" })] });
  r = n.cerrar({ lo_suyo: "perdido" });
  t(!/lo_suyo/.test(r.txt) && n.p.trama!.ataduras![0].lo_suyo === "perdido" && /perdido/.test(n.p.personajes.Ayla.ganchos![0].resuelto ?? ""), "lo_suyo queda anotado en la historia y en el gancho");
  t(n.avisos.every((a) => !INTERNO.test(a) && !/Ivo/.test(a)), "nada interno en los avisos de la mesa", n.avisos.join(" / "));
}

// ---- paga y secuelas
{
  const m = mk(["Ayla", "Bruno"]);
  let r = m.abrir({ ata: [at("Ayla", "paga", "40 po para saldar su deuda")] });
  t(r.error && /secuela/.test(r.txt), "solo con paga hay que declarar secuela", r.txt);
  r = m.abrir({ ata: [at("Ayla", "paga", "40 po para saldar su deuda")], secuela: "El patrón Orlo ya la presenta como mujer suya" });
  t(!r.error && /Secuela prevista: El patrón Orlo/.test(estadoParaDM(m.p)), "con secuela prevista, se abre", r.txt);
  r = m.cerrar({ lo_suyo: "salvado" });
  t(r.error && /secuela \{texto, tipo/.test(r.txt) && /preveías/.test(r.txt) && m.p.trama!.arcos!.length === 1, "cerrar un arco con paga exige la secuela real", r.txt);
  for (const texto of ["algo se pondrá en marcha", "una sombra los observa desde lejos", "¿quién pagó de verdad a Orlo?"]) t(m.cerrar({ secuela: { pj: "Ayla", tipo: "testigo", texto } }).error, `rechaza la secuela «${texto}»`);
  r = m.cerrar({ lo_suyo: "salvado", secuela: { pj: "Ayla", tipo: "fichado", texto: "Orlo cuenta a Ayla como mujer suya ante el gremio" } });
  const s = m.p.trama!.secuelas![0];
  t(!r.error && s.viva === true && s.pj === "Ayla" && s.gancho === "g2" && /Secuela: Orlo/.test(m.p.personajes.Ayla.ganchos![1].texto), "queda pendiente y como gancho de su dueña", r.txt);
  t(/↪ Secuelas pendientes: s1 Ayla «Orlo cuenta/.test(estadoParaDM(m.p)), "el estado la muestra como pendiente");
  r = m.abrir({ ata: [at("Bruno", "busca")] });
  t(!r.error && /apoyarse en ella/.test(r.txt), "atar sin apoyarse en la pendiente: aviso, no bloqueo", r.txt);
  r = m.cerrar({ lo_suyo: "salvado", secuela: { pj: "Bruno", tipo: "fichado", texto: "El gremio de Orlo ya cuenta con Bruno" } });
  t(r.error && /ya fue «fichado»/.test(r.txt), "no se repite el tipo de secuela dos veces seguidas", r.txt);
  m.cerrar({ lo_suyo: "salvado" });
  r = m.abrir({ ata: [at("Ayla", "deuda", "Orlo le cobra hoy su deuda con la casa", { gancho: "s1" })] });
  t(!r.error && !m.p.trama!.secuelas![0].viva && !/apoyarse en ella/.test(r.txt) && m.p.trama!.arcos![0].vinculos![0].gancho === "g2", "apoyarse en ella (s1) la gasta y vincula su gancho", r.txt);
  t(m.avisos.every((a) => !INTERNO.test(a)), "sin nada interno en los avisos", m.avisos.join(" / "));
  // libre: opcional
  const l = mk(["Ayla"]);
  ciclo(l, { ata: [at("Ayla", "busca")] }); ciclo(l, { ata: [at("Ayla", "deuda")] }); l.abrir({ libre: true });
  t(!l.cerrar().error && !l.p.trama!.secuelas, "un arco libre se cierra sin secuela");
}

// ---- tope, descarte y 6 ganchos llenos
{
  const m = mk(["Ayla"]);
  const g = m.p.personajes.Ayla;
  for (let i = 0; i < 5; i++) m.E("trama", { ganchos: { accion: "añadir", quien: "Ayla", texto: `Un gancho de relleno número ${i}`, tipo: "lugar" } });
  t(g.ganchos!.length === 6, "seis ganchos llenos");
  const textos = ["Orlo usa el pagaré contra el barquero Tiz", "Los primos de Tiz ya saben que fue Ayla", "La plata de Orlo lleva el sello robado de la Casa", "El capataz Rulo vio a Ayla en el muelle"];
  textos.forEach((x, i) => m.E("trama", { secuela: { pj: "Ayla", tipo: ["usado", "venganza", "paga", "testigo"][i], texto: x } }));
  t(m.p.trama!.secuelas!.filter((s) => s.viva).length === 4 && g.ganchos!.length === 6, "con 6 ganchos la secuela vive en la lista: no se pierde");
  let r = m.abrir({ ata: [at("Ayla", "busca")] });
  t(r.error && /tope 3/.test(r.txt) && /cerrar_secuela/.test(r.txt), "pasado el tope, no se abre hasta cerrar una", r.txt);
  r = m.abrir({ ata: [at("Ayla", "busca")], cerrar_secuela: "s1" });
  t(!r.error && m.p.trama!.secuelas!.filter((s) => s.viva).length === 3, "se descarta en la misma llamada", r.txt);
  t(m.E("trama", { cerrar_secuela: "s9" }).error, "una que no existe da error con la lista");
}

// ---- cobros: contratos y encargos sueltos
{
  const m = mk(["Ayla", "Bruno"]);
  const x = () => m.E("experiencia", { accion: "mision", importancia: "menor" });
  const r1 = x(), r2 = x(), r3 = x();
  t(!r1.error && /CON PESO/.test(r1.txt) && /LEVE/.test(r2.txt) && /CON PESO/.test(r3.txt), "uno de cada dos con peso, sin azar", r2.txt);
  t(m.p.trama!.cobros === 3 && !m.p.trama!.ataduras, "los encargos no cuentan en la mezcla");
  x(); // 4.º: leve
  m.E("trama", { secuela: { pj: "Ayla", tipo: "testigo", texto: "La posadera Ofelia vio a Ayla cobrar de Orlo" } });
  t(!m.p.trama!.secuelas![0].viva, "en un cobro leve la secuela se anota pero no queda pendiente");
  const r5 = m.E("experiencia", { accion: "mision", secuela: "algo" });
  t(!r5.error && /El pago está hecho/.test(r5.txt) && /Experiencia/.test(r5.txt), "una secuela mala no bloquea el cobro", r5.txt);
  t(m.avisos.every((a) => !INTERNO.test(a)), "sin nada interno en los avisos", m.avisos.join(" / "));

  const b = mk(["Ayla"]);
  const entrega = (extra: object) => {
    const c = b.E("buscados", { accion: "cartel", datos: { nombre: "Rulo el Tuerto", delito: "contrabando", descripcion: "Contrabandista de sal del puerto, con un ojo de cristal", viva: 80, firma: "Fray Domo", peligro: 1, visible: true } });
    const id = /Cartel (P\d+)/.exec(c.txt)?.[1] ?? "";
    b.E("buscados", { accion: "aceptar", id, quien: "Ayla" });
    return b.E("buscados", { accion: "entregar", id, estado: "vivo", ...extra });
  };
  const e1 = entrega({});
  t(!e1.error && /Pago: \d+ po/.test(e1.txt) && /trama \{secuela/.test(e1.txt), "cobrar un contrato sin secuela paga igual y la pide", e1.txt);
  const e2 = entrega({ datos: { secuela: { tipo: "rencor", texto: "La hermana de Rulo escupe al ver a Ayla" } } });
  t(!e2.error && /Pago/.test(e2.txt) && b.p.trama!.secuelas?.length === 1, "con secuela en la entrega queda anotada", e2.txt);
  const e3 = entrega({ datos: { secuela: 7 } });
  t(!e3.error && /Pago/.test(e3.txt), "una secuela rara no bloquea el pago", e3.txt);
  t(b.avisos.every((a) => !INTERNO.test(a)), "avisos del tablón sin nada interno", b.avisos.join(" / "));
}

// ---- exportar/importar, arcos sin campos nuevos, alias antiguo
{
  const m = mk(["Ayla"]);
  m.abrir({ ata: [at("Ayla", "busca")] });
  const c: Partida = JSON.parse(JSON.stringify(m.p)); normalizarPartida(c);
  t(c.reglas_ataduras === 1 && c.trama!.ataduras!.length === 1 && c.trama!.arcos![0].ata![0].tipo === "busca" && estadoParaDM(c) === estadoParaDM(m.p), "exportar e importar lo conserva todo");
  c.trama!.arcos!.push({ nombre: "Viejo", premisa: "Sin campos nuevos", fase: "nudo", pnjs: [], turnos: 0, turnos_fase: 0 });
  c.trama!.hilos.push("Viejo");
  const r: any = ejecutar("trama", { cerrar_arco: "Viejo", conseguido: "El asunto quedó resuelto", costo: "Se perdió un día entero" }, c);
  t(!r.error && !/lo_suyo|secuela/.test(r.contenido), "un arco sin campos nuevos se cierra sin exigir nada", r.contenido);
  const h = mk(["Ayla"]);
  const x = h.E("trama", { amenaza: AMENAZA, abrir_hilo: "Orlo compra las deudas del puerto", quien: "El prestamista Orlo", quiere: "quedarse con el astillero", porque: "venganza: lo arruinaron", si_nadie_lo_frena: "40 familias pierden el trabajo", ata: [at("Ayla", "busca")] });
  t(!x.error, "el alias abrir_hilo vale con ata", x.txt);
}

// ---- firmas, reglas y modo ahorro
{
  const m = mk(["Ayla", "Bruno"]);
  const mesa = mesaParaPrompt(m.p, false);
  const cat = catalogoCompacto(mesa.clases, mesa.mesa);
  t(/ata\?: \[\{pj, tipo, pierde/.test(cat) && /libre\?/.test(cat) && /secuela\?/.test(cat), "la firma de trama lleva los campos");
  const reglas = consultaDeEstado(m.p, "arcos") ?? "";
  t(["suyo", "culpa", "acusado", "deuda", "busca", "cuerpo", "paga"].every((x) => reglas.includes(`tipo: "${x}"`)) && /Ejemplos malos/.test(reglas) && /Buena:.*Mala:/.test(reglas), "consultar_reglas arcos trae ejemplos buenos y malos");
  const acciones = [{ nombre: "J-Ayla", texto: "Miro el muelle" }];
  let e = A.escenaDe(m.p, acciones);
  const r = A.partidaRelevante(m.p, e);
  let d = A.estadoDecidir(estadoParaDM(r.partida), m.p, e, r);
  t(/⛓ Al abrir arco: ata a .*pierde/.test(d) && /## Trasfondo y ganchos/.test(d), "decidir, sin arcos: qué toca, los campos y los ganchos");
  const n = A.sistemaNarrar(m.p, e);
  t(/ata\?: \[\{pj, tipo, pierde/.test(n) && /lo_suyo\?/.test(n) && /secuela\?: \{pj/.test(n), "narrar lleva las firmas nuevas");
  // abrir y cerrar con secuela por el registro del modo ahorro
  const abre = A.leerNarracion('El muelle huele a brea.\n<<registro [{"accion":"trama","datos":{"amenaza":"' + AMENAZA + '","abrir_arco":"La paga","premisa":"Orlo paga por un pagaré","quien":"El prestamista Orlo","quiere":"quedarse con el astillero","porque":"venganza: lo arruinaron","si_nadie_lo_frena":"40 familias pierden el trabajo","ata":[{"pj":"Ayla","tipo":"paga","pierde":"40 po para saldar su deuda","secuela":"Orlo la presenta como mujer suya"}]}}]>>');
  for (const a of abre.registro) t(!m.E(a.accion, a.datos).error, "el registro abre un arco atado");
  d = A.estadoDecidir(estadoParaDM(m.p), m.p, e, r);
  t(!/⛓|Trasfondo y ganchos/.test(d) && /⛓ Próximo arco: ata a Bruno/.test(estadoParaDM(m.p)), "con un arco recién abierto, decidir no lleva nada de esto (quien narra sí)");
  const cierra = A.leerNarracion('Cobran.\n<<registro [{"accion":"trama","datos":{"cerrar_arco":"La paga","conseguido":"Cobraron las 40 po","costo":"El barquero perdió el bote","lo_suyo":"salvado","secuela":{"pj":"Ayla","tipo":"usado","texto":"Orlo usa el pagaré para echar al barquero Tiz"}}}]>>');
  for (const a of cierra.registro) t(!m.E(a.accion, a.datos).error, "el modo ahorro cierra el arco con secuela");
  t(m.p.trama!.secuelas!.length === 1, "y queda anotada");
  e = A.escenaDe(m.p, acciones);
  t(/↪ Secuelas pendientes/.test(A.estadoNarrar(estadoParaDM(m.p), m.p, e, A.partidaRelevante(m.p, e))), "quien narra la ve");
  const s = mk(["Ayla"], false);
  t(!/ata\?|secuela\?|lo_suyo/.test(A.sistemaNarrar(s.p, A.escenaDe(s.p, acciones))), "partida antigua: firmas de siempre");
}

// ---- «quien»: un nombre propio corto vale (también en partidas antiguas); lo vago sigue fuera
{
  const abre = (quien: string, nueva: boolean) => {
    const p = nuevaPartida(); normalizarPartida(p);
    if (!nueva) delete p.reglas_ataduras;
    try { return String(ejecutar("trama", { amenaza: "Hugón compra las deudas del barrio para echar a todos", abrir_arco: "Las deudas", premisa: "Deudas que ahogan al barrio", quien, quiere: "quedarse con las casas", porque: "dinero para comprar su plaza", si_nadie_lo_frena: "echan a la posadera Dorla" }, p)) + (p.trama?.arcos?.length ? " ABIERTO" : ""); } catch (e) { return (e as Error).message; }
  };
  for (const nueva of [true, false]) {
    t(/ABIERTO/.test(abre("Maese Hugón", nueva)), `«Maese Hugón» (11 letras) vale como quien (nueva: ${nueva})`);
    for (const x of ["Alguien", "un señor", "Hugón"]) t(!/ABIERTO/.test(abre(x, nueva)), `«${x}» sigue rechazado (nueva: ${nueva})`);
  }
}

console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
