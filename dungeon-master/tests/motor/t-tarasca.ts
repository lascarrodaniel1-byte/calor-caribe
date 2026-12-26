// La Tarasca (src/tarasca.ts, docs/MUNDO.md): interruptor `reglas_tarasca`. Personajes sintéticos.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar, tiempoDeTurno } from "../../src/herramientas.ts";
import { estadoParaDM, bestiarioGrupo } from "../../src/navegador.ts";
import { catalogoCompacto, consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { BESTIARIO, textoBestiario } from "../../src/bestiario.ts";
import * as T from "../../src/tarasca.ts";
import * as A from "../../src/ahorro.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { console.log(c ? "ok   " : "FALLA", m, c ? "" : String(x).slice(0, 600)); c ? ok++ : mal++; };
const ATRS = { fue: 18, des: 14, con: 18, int: 12, sab: 14, car: 14 };

function mk(o: { nivel?: number; nueva?: boolean; reloj?: boolean; lugar?: string } = {}) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (o.nueva === false) delete p.reglas_tarasca;
  const avisos: string[] = [];
  const E = (n: string, d: object): { txt: string; error: boolean; aviso: string } => {
    const r = ejecutar(n, d, p);
    if (r.aviso) avisos.push(r.aviso);
    return { txt: r.contenido, error: !!r.error, aviso: r.aviso ?? "" };
  };
  for (const [n, clase] of [["Ayla", "Mercenario del Cuervo"], ["Bruno", "Hechicero"]]) E("guardar_personaje", { don_arcano: false, nombre: n, jugador: `J-${n}`, raza: "Humano del Faro", clase, nivel: o.nivel ?? 18, pv_max: 160, ca: 18, atributos: ATRS, inventario: ["Espada larga", "Martillo de guerra"], oro: 1000, dote: "Alerta", trasfondo: "De familia noble de Aldenmar.", linaje: "noble" });
  if (!p.personajes.Bruno) throw new Error("personajes sin crear");
  if (o.reloj !== false) E("tiempo", { fijar: { dia: 1, hora: 8 } });
  E("ubicacion", { lugar: o.lugar ?? "Puerto de Aldenmar", region: "Aldenmar", tipo: "puerto" });
  const tar = (accion: string, extra: object = {}) => E("encuentro", { tarasca: { accion, ...extra } });
  let n = 0;
  /** Un paso cualquiera del motor (el reloj ya está donde el test lo puso). */
  const paso = () => E("plano", { escena: `paso ${++n}` });
  const dias = (d: number) => { p.reloj!.segundos += d * 86400; return paso(); };
  return { p, E, tar, dias, paso, avisos };
}
const INTERNO = /coraz[oó]n|secreto|para ti|\{|consultar_reglas|escena \(accion/i;
const despierta = (m: ReturnType<typeof mk>, extra: object = {}) => m.tar("despertar", { origen: "La Marca Hueca", dias: 3, ...extra });
const lugar = (m: ReturnType<typeof mk>, nombre: string) => m.E("ubicacion", { lugar: nombre });
/** Hasta que ya ha brotado. */
const brota = (m: ReturnType<typeof mk>, extra: object = {}) => { despierta(m, extra); m.p.reloj!.segundos = m.p.tarasca!.llegada; m.paso(); };

// ---- interruptor y partida antigua
{
  t(nuevaPartida().reglas_tarasca === T.VERSION_REGLAS_TARASCA, "nuevaPartida escribe reglas_tarasca");
  const v = mk({ nueva: false });
  const antes = JSON.stringify(v.p);
  const r = v.tar("despertar");
  t(!v.p.tarasca, "antigua: encuentro con tarasca no la despierta", r.txt);
  const a = v.E("aparecer_criatura", { nombre: "La Tarasca" });
  t(a.error && /no está en el bestiario/.test(a.txt) && !v.p.tarasca, "antigua: aparecer_criatura responde como siempre", a.txt);
  t(estadoParaDM(v.p).indexOf("Tarasca") < 0 && !bestiarioGrupo(v.p).entradas.some((e) => e.nombre === "La Tarasca"), "antigua: ni estado ni bestiario");
  const sin = JSON.parse(antes); const con = JSON.parse(antes); con.reglas_tarasca = 1;
  t(estadoParaDM(sin) === estadoParaDM(con), "dormida: 0 caracteres en el estado del DM");
  t(JSON.stringify(bestiarioGrupo(sin)) === JSON.stringify(bestiarioGrupo(con)), "dormida: bestiario idéntico");
  t(!/[Tt]arasca/.test(catalogoCompacto()) && !/[Tt]arasca/.test(sistemaWeb()) && !/[Tt]arasca/.test(textoBestiario()), "ni en el catálogo, ni en el prompt fijo, ni en el bestiario de referencia");
  t(!BESTIARIO.some((c) => T.esNombreTarasca(c.nombre) || c.tarasca), "fuera de BESTIARIO: ni encuentros, ni rumores, ni buscados");
}
// ---- despertar
{
  const b = mk({ nivel: 14 });
  const r = despierta(b);
  t(r.error && /nivel 15/.test(r.txt) && !b.p.tarasca, "nivel insuficiente: rechazo claro", r.txt);
  const s = mk({ reloj: false });
  delete s.p.reloj;
  t(despierta(s).error && !s.p.tarasca, "sin reloj no despierta");
  const m = mk();
  const d = m.E("aparecer_criatura", { nombre: "Tarrasca" });
  t(!d.error && m.p.tarasca?.fase === "presagios" && !m.p.jefes["La Tarasca"], "aparecer_criatura la despierta en presagios, no la planta", d.txt);
  t(m.p.tarasca!.llegada - m.p.reloj!.segundos >= 3 * 86400, "presagios de al menos 3 días");
  t(!INTERNO.test(d.aviso) && /presagios/i.test(d.aviso), "aviso público sin notas internas", d.aviso);
  t(m.tar("despertar").error, "solo hay una");
  t(consultarReglas("tarasca").includes("corazón"), "guía del DM bajo demanda");
}
// ---- ruta
{
  const m = mk();
  despierta(m);
  const erup = m.p.tarasca!.llegada;
  m.p.reloj!.segundos = erup - 60; m.paso();
  t(m.p.tarasca!.fase === "presagios", "un minuto antes aún no ha brotado");
  m.p.reloj!.segundos = erup; m.paso();
  const u = m.p.tarasca!;
  t(u.fase === "marcha" && !!u.hacia && u.salida === erup, "brota a su hora exacta");
  const lleg = u.llegada, destino = u.hacia!.nombre;
  m.p.reloj!.segundos = lleg - 60; m.paso();
  t(!u.arrasados.length, "antes de llegar no arrasa");
  m.p.reloj!.segundos = lleg; const r = m.paso();
  t(u.arrasados[0] === destino && /arrasa/.test(r.aviso) && u.comidas === 1, "llegada exacta: arrasa", r.aviso);
  t(m.p.notas_mundo.some((n) => n.includes(destino)), "queda en las notas del mundo");
  // salto largo que cruza varias paradas = a pasitos
  const a = mk(), b = mk();
  brota(a); brota(b);
  for (const x of [a, b]) x.E("ubicacion", { lugar: "Puerto de Skandia", region: "Islas del norte (Skandia)", tipo: "puerto" }); // el grupo, al otro lado del mar
  a.dias(20);
  for (let i = 0; i < 160; i++) { b.p.reloj!.segundos += 3 * 3600; b.paso(); }
  t(a.p.tarasca!.arrasados.length >= 2 && JSON.stringify(a.p.tarasca!.arrasados) === JSON.stringify(b.p.tarasca!.arrasados) && a.p.tarasca!.fase === b.p.tarasca!.fase, "salto largo y a pasitos: mismo recorrido", a.p.tarasca!.arrasados + " | " + b.p.tarasca!.arrasados);
  a.dias(200);
  t(a.p.tarasca!.fase === "dormida" && a.p.tarasca!.comidas === T.COMIDAS_HASTA_DORMIR, "tras seis pueblos vuelve a dormir", a.p.tarasca!.comidas);
  t(!a.p.tarasca!.arrasados.some((n) => /catedral|Entrada de Karak|Fortaleza|amurallada/.test(n)), "no arrasa fortalezas ni sedes");
  t(Object.values(a.p.mapa.lugares).every((l) => !a.p.tarasca!.arrasados.includes(l.nombre) || l.descripcion.startsWith("Arrasado")), "los lugares no se borran: quedan marcados");
  // turno automático
  const c = mk(); despierta(c); c.p.reloj!.segundos = c.p.tarasca!.llegada - 60;
  const av = tiempoDeTurno(c.p, c.p.reloj!.segundos);
  t(c.p.tarasca!.fase === "marcha" && av.some((x) => /tierra se abre/.test(x)), "el turno automático también la mueve");
  t(T.defendido({ nombre: "Ciudad amurallada del Califato", x: 0, y: 0, region: "", tipo: "ciudad" }) && T.defendido({ nombre: "Entrada de Karak-Dûm", x: 0, y: 0, region: "", tipo: "fortaleza" }), "capitales y fortalezas defendidas");
}
// ---- el grupo donde llega: escena, no sorpresa
{
  const m = mk();
  brota(m);
  const u = m.p.tarasca!, destino = u.hacia!;
  m.E("ubicacion", { lugar: destino.nombre, region: destino.region, tipo: "aldea" });
  m.p.reloj!.segundos = u.llegada + 30 * 86400; const r = m.paso();
  t(u.pendiente === true && !u.arrasados.includes(destino.nombre) && /donde estáis/.test(r.aviso), "llega donde está el grupo: no arrasa en la misma pasada", r.aviso);
  t(/EL GRUPO ESTÁ AHÍ/.test(estadoParaDM(m.p)), "el DM lo ve en el estado");
  const esc = m.tar("escena");
  t(!esc.error && !!m.p.jefes["La Tarasca"], "escena: entra en juego", esc.txt);
  // se van: termina de arrasar
  delete m.p.jefes["La Tarasca"];
  m.E("ubicacion", { lugar: "Puerto de Aldenmar" });
  m.p.reloj!.segundos += 2 * 3600; m.paso();
  t(u.arrasados.includes(destino.nombre), "se van y lo arrasa");
  const v = mk(); brota(v);
  const h = v.p.tarasca!.hacia!;
  v.p.mapa.lugares.L9 = { id: "L9", nombre: "Venta del cruce", region: h.region, tipo: "posada", x: Math.round((v.p.tarasca!.en.x + h.x) / 2), y: Math.round((v.p.tarasca!.en.y + h.y) / 2), descripcion: "" };
  v.p.mapa.ruta = { desde: "L1", hasta: "L9", progreso: 1 };
  v.p.reloj!.segundos = Math.round((v.p.tarasca!.salida + v.p.tarasca!.llegada) / 2);
  const x = v.paso();
  t(/muy cerca/.test(x.aviso) && v.p.tarasca!.sabida === true, "el grupo se cruza con ella por el camino", x.aviso);
  t(!/muy cerca/.test(v.paso().aviso), "solo se avisa una vez");
}
// ---- opciones del grupo
{
  const m = mk(); brota(m);
  const u = m.p.tarasca!, h = u.hacia!;
  t(m.tar("evacuar", { quien: "Ayla" }).error, "evacuar exige estar allí");
  m.E("ubicacion", { lugar: h.nombre, region: h.region, tipo: "aldea" });
  const reloj = m.p.reloj!.segundos;
  const r = m.tar("evacuar", { quien: "Ayla" });
  t(!r.error && !!u.evacuados[h.nombre] && m.p.reloj!.segundos >= reloj + 4 * 3600, "evacuar: prueba y 4 horas", r.txt);
  lugar(m, "Puerto de Aldenmar");
  u.evacuados[h.nombre] = "todos";
  m.p.reloj!.segundos = u.llegada; const a = m.paso();
  t(/no las vidas/.test(a.aviso) && u.salvados.includes(h.nombre) && u.arrasados.includes(h.nombre), "evacuado: se salva la gente, no las casas", a.aviso);

  const c = mk(); brota(c);
  c.p.personajes.Ayla.oro = 50;
  t(c.tar("cebo", { quien: "Ayla", destino: "Karak-Dûm" }).error && c.p.personajes.Ayla.oro === 50, "cebo sin oro: error");
  let oro = 0, desvio = false;
  for (let i = 0; i < 40 && !desvio; i++) { c.p.personajes.Ayla.oro = 1000; delete c.p.tarasca!.cebo; const x = c.tar("cebo", { quien: "Ayla", destino: "Karak-Dûm" }); oro = 1000 - c.p.personajes.Ayla.oro; desvio = c.p.tarasca!.hacia?.region === "Karak-Dûm"; if (x.error) break; }
  t(desvio && oro === T.COSTE_CEBO, "cebo: cambia el destino y cuesta oro");
  t(c.tar("cebo", { quien: "Ayla", destino: "Aldenmar" }).error, "un cebo por tramo");

  const re = mk(); brota(re);
  const lleg = re.p.tarasca!.llegada;
  re.tar("retrasar", { quien: "Ayla" });
  t(re.p.tarasca!.llegada >= lleg + 2 * 3600, "retrasar: suma horas");
  re.tar("retrasar", { quien: "Ayla" });
  t(re.tar("retrasar", { quien: "Ayla" }).error, "dos intentos por tramo");

  const d = mk(); brota(d);
  lugar(d, "Puerto de Aldenmar");
  t(d.tar("dormir", { quien: "Bruno" }).error, "dormir sin pista: no");
  const pn = d.tar("pista", { via: "nana" });
  t(!pn.error && !pn.aviso, "la pista es para el DM, sin aviso", pn.aviso);
  const hz = d.p.tarasca!.hacia!;
  d.E("ubicacion", { lugar: hz.nombre, region: hz.region, tipo: "aldea" });
  d.p.reloj!.segundos = d.p.tarasca!.llegada; d.E("plano", { escena: "x" });
  const sano = () => { const b = d.p.personajes.Bruno; b.condiciones = []; b.pv = b.pv_max; };
  sano();
  const con = d.p.personajes.Bruno.atributos.con, pvm = d.p.personajes.Bruno.pv_max;
  const av = d.tar("dormir", { quien: "Bruno" });
  t(/AVISA/.test(av.txt) && d.p.personajes.Bruno.atributos.con === con, "el precio se avisa antes");
  for (let i = 0; i < 60 && d.p.tarasca!.fase !== "dormida"; i++) { sano(); d.tar("dormir", { quien: "Bruno", confirmar: true }); }
  t(d.p.tarasca!.fase === "dormida" && d.p.personajes.Bruno.atributos.con === con - 2 && d.p.personajes.Bruno.pv_max === pvm - 18, "dormirla: vuelve a dormir y cuesta 2 CON", d.p.personajes.Bruno.pv_max);
  t(estadoParaDM(d.p).indexOf("## La Tarasca") < 0, "dormida otra vez: sin línea de estado");
  const pi = mk(); brota(pi);
  for (const v of ["cicatriz", "testigo", "codice", "esqueleto"]) t(!pi.tar("pista", { via: v }).error, `pista por ${v}`);
}
// ---- combate
const enCombate = () => {
  const m = mk(); brota(m);
  const h = m.p.tarasca!.hacia!;
  m.E("ubicacion", { lugar: h.nombre, region: h.region, tipo: "aldea" });
  m.p.reloj!.segundos = m.p.tarasca!.llegada; m.paso();
  m.tar("escena");
  for (const x of Object.values(m.p.personajes)) { x.condiciones = []; x.pv = x.pv_max; x.sustento = undefined; }
  const ini = m.E("iniciativa", { participantes: ["Ayla", "Bruno", "La Tarasca"] });
  if (!m.p.combate) console.log(ini.txt);
  return m;
};
{
  const m = enCombate();
  const j = () => m.p.jefes["La Tarasca"];
  t(estadoParaDM(m.p).split("\n\n").find((x) => x.startsWith("## La Tarasca"))!.length <= 350, "estado del DM ≤ 350 caracteres");
  t(j().pv === 380 && !m.p.combate!.orden.some((o) => /Coraz/.test(o.nombre)), "ficha en escena y el corazón fuera de la iniciativa");
  // rebote
  let seis = false, nada = false;
  for (let i = 0; i < 80 && !(seis && nada); i++) {
    delete m.p.tarasca!.rebote; m.p.personajes.Bruno.pv = 160;
    const x = m.E("lanzar_hechizo", { lanzador: "Bruno", hechizo_nuevo: { nombre: "Saeta de prueba", escuela: "elemental", circulo: 0, efecto: "Ataque de hechizo a distancia: 2d10", dados: "2d10" }, objetivo: "La Tarasca" });
    if (/d6 = 6/.test(x.txt)) seis = m.p.personajes.Bruno.pv < 160; else if (/no hace nada/.test(x.txt)) nada = m.p.personajes.Bruno.pv === 160;
    if (x.error) { t(false, "lanzar contra ella", x.txt); break; }
  }
  t(seis && nada, "rebote: con 6 vuelve, con 1-5 no hace nada");
  const antesDn = j().pv;
  const dn = m.E("danar_criatura", { nombre: "La Tarasca", cantidad: 20, por: "Bruno" });
  t(dn.error && j().pv === antesDn, "el daño de un conjuro rebotado se rechaza", dn.txt);
  t(T.esProyectil("Rayo") && T.esProyectil("Descarga sobrenatural") && !T.esProyectil("Bola de fuego"), "proyectiles sí, áreas no");
  const at = m.E("atacar", { atacante: "Ayla", objetivo: "La Tarasca", arma: "Descarga sobrenatural", dano: "1d10", a_distancia: true });
  t(/caparazón/.test(at.txt) && j().pv === antesDn, "atacar con un proyectil mágico también rebota", at.txt);
  // corazón protegido
  t(m.E("atacar", { atacante: "Ayla", objetivo: T.NOMBRE_CORAZON, arma: "Martillo de guerra", dano: "1d8" }).error, "desde fuera no se llega al corazón");
  const dt = m.tar("dejarse_tragar", { quien: "Ayla" });
  t(/AVISA/.test(dt.txt) && !m.p.personajes.Ayla.condiciones.some((c) => /tragado/.test(c)), "entrar avisa antes");
  m.tar("dejarse_tragar", { quien: "Ayla", confirmar: true });
  m.p.personajes.Ayla.manos = { principal: "Martillo de guerra" };
  t(m.p.personajes.Ayla.condiciones.some((c) => /tragado \(por La Tarasca\)/.test(c)), "dentro");
  const cerr = m.E("atacar", { atacante: "Ayla", objetivo: "corazón", arma: "Martillo de guerra", dano: "1d8" });
  t(cerr.error && /cerrado/.test(cerr.txt), "con la bestia entera el corazón está cerrado", cerr.txt);
  j().pv = 300; const sr = m.E("siguiente_asalto", {});
  t(j().pv === 310 && /regenera/.test(sr.aviso), "regenera 10 por asalto");
  // umbral: a un tercio se puede; el daño del tragado no la hace escupir por la mitad
  j().pv = 110;
  const golpe = () => m.E("atacar", { atacante: "Ayla", objetivo: T.NOMBRE_CORAZON, arma: "Martillo de guerra", dano: "1d8+4", ventaja: true, bono: 30 });
  let go = golpe();
  for (let i = 0; i < 20 && !go.error && m.p.tarasca!.corazon!.pv >= 150; i++) { m.p.combate!.turnos = {}; go = golpe(); } // un 1 natural falla siempre: se repite
  t(!go.error && m.p.tarasca!.corazon!.pv < 150, "a un tercio, un golpe contundente desde dentro lo hiere", go.txt);
  t(m.E("danar_criatura", { nombre: T.NOMBRE_CORAZON, cantidad: 10 }).error, "danar_criatura al corazón exige «por»");
  t(!m.E("danar_criatura", { nombre: T.NOMBRE_CORAZON, cantidad: 10, por: "Ayla", tipo_dano: "radiante", magico: true }).error, "un conjuro desde dentro lo daña");
  // caída
  j().pv = 30;
  const caida = m.E("danar_criatura", { nombre: "La Tarasca", cantidad: 100 });
  t(m.p.tarasca!.fase === "caida" && !!j() && j().pv === 0 && /desploma/.test(caida.aviso), "a 0 PV cae, no muere", caida.txt);
  t(m.p.personajes.Ayla.condiciones.some((c) => /tragado/.test(c)), "quien está dentro sigue dentro");
  const pv = m.p.personajes.Ayla.pv; m.E("siguiente_asalto", {});
  t(m.p.personajes.Ayla.pv === pv && j().pv === 0, "caída no digiere ni regenera");
  const antesPX = m.p.px_pendiente?.total ?? 0;
  const muerte = m.E("danar_criatura", { nombre: T.NOMBRE_CORAZON, cantidad: 500, por: "Ayla" });
  t(m.p.tarasca!.fase === "muerta" && !m.p.jefes["La Tarasca"] && /muerta de verdad/.test(muerte.aviso), "corazón destruido: muere de verdad", muerte.txt);
  t(!m.p.personajes.Ayla.condiciones.some((c) => /tragado/.test(c)), "quienes estaban dentro salen");
  t((m.p.px_pendiente?.total ?? 0) - antesPX === T.PX_TARASCA && !!m.p.botinPendiente?.objetos.some((o) => /caparazón/.test(o)), "experiencia y botín");
  t(!!m.p.personajes.Bruno.leyenda?.hazanas.some((x) => x.magnitud === 5), "la hazaña cuenta en la fama");
  m.dias(30);
  t(m.p.tarasca!.fase === "muerta" && m.tar("despertar").error && m.E("aparecer_criatura", { nombre: "La Tarasca" }).error, "muerta del todo: no vuelve");
}
{ // caída y vuelta; el héroe que muere dentro
  const m = enCombate();
  const j = () => m.p.jefes["La Tarasca"];
  m.tar("dejarse_tragar", { quien: "Ayla", confirmar: true });
  m.tar("dejarse_tragar", { quien: "Bruno", confirmar: true });
  m.p.personajes.Ayla.condiciones.push("muerto");
  j().pv = 100;
  m.E("danar_criatura", { nombre: T.NOMBRE_CORAZON, cantidad: 500, por: "Bruno" });
  t(m.p.tarasca!.fase === "muerta" && !m.p.personajes.Ayla.condiciones.some((c) => /tragado/.test(c)) && !m.p.personajes.Bruno.condiciones.some((c) => /tragado/.test(c)), "con un muerto y un vivo dentro: salen los dos");
  const v = enCombate();
  v.E("danar_criatura", { nombre: "La Tarasca", cantidad: 9999 });
  v.E("terminar_combate", {});
  const c = v.p.tarasca!;
  t(c.fase === "caida" && c.llegada - v.p.reloj!.segundos <= T.DIAS_CAIDA * 86400, "caída tres días");
  v.tar("dejarse_tragar", { quien: "Bruno", confirmar: true });
  t(!v.E("danar_criatura", { nombre: T.NOMBRE_CORAZON, cantidad: 10, por: "Bruno" }).error, "tras el combate, aún se puede entrar y rematar");
  lugar(v, "Puerto de Aldenmar");
  const r = v.dias(4);
  t(c.fase === "marcha" && !v.p.jefes["La Tarasca"] && !c.corazon && /se levanta/.test(r.aviso) && !v.p.personajes.Bruno.condiciones.some((x) => /tragado/.test(x)), "se levanta, sale de escena y el corazón se rehace", r.aviso);
}
{ // modo ahorro y grupo sin posición
  const m = enCombate();
  const e = A.escenaDe(m.p, [{ nombre: "Ayla", texto: "ataco a la bestia" }]);
  t(A.accionesDeEscena(m.p, e).includes("encuentro"), "ahorro: la acción está a mano mientras anda");
  delete m.p.combate; delete m.p.mapa.posicion; m.paso();
  t(!!m.p.jefes["La Tarasca"], "sin posición del grupo no desaparece de la escena");
}
// ---- exportar, códice, avisos
{
  const m = enCombate();
  m.tar("dejarse_tragar", { quien: "Ayla", confirmar: true });
  const q: Partida = normalizarPartida(JSON.parse(JSON.stringify(m.p)));
  t(JSON.stringify(q.tarasca) === JSON.stringify(m.p.tarasca) && q.jefes["La Tarasca"].definicion.tarasca === "bestia", "exportar e importar");
  const e = bestiarioGrupo(m.p).entradas.find((x) => x.nombre === "La Tarasca")!;
  t(!!e && !/coraz|dentro|caparazón: los conjuros|REGENERA/i.test(JSON.stringify(e)), "bestiario: solo la leyenda", JSON.stringify(e));
  m.E("danar_criatura", { nombre: "La Tarasca", cantidad: 9999 });
  t(!/SOLO MUERE|coraz/i.test(JSON.stringify(bestiarioGrupo(m.p).entradas.find((x) => x.nombre === "La Tarasca"))), "ni caída enseña rasgos");
  const publicos = m.avisos.filter((a) => a.includes("🐢"));
  t(publicos.length > 0 && publicos.every((a) => !INTERNO.test(a.split("\n").filter((l) => l.includes("🐢")).join(" ").replace(/El corazón se para[^.]*\./, ""))), "avisos públicos sin notas internas", publicos.join("\n"));
}
// ---- las sedes de los regentes existen para ella (un DM de verdad dijo «Vel Morhal no figura en el mapa»)
for (const [dicho, sede] of [["Vel Morhal", "Vel Morhal"], ["el castillo de Vel Morhal", "Vel Morhal"], ["la catedral de Aldenmar", "La catedral de Aldenmar"], ["Las fosas de la Madre", "Las fosas de la Madre"]]) {
  const m = mk(); brota(m, { origen: "Aldenmar" });
  lugar(m, "Puerto de Aldenmar"); const g = m.p.mapa.lugares[m.p.mapa.posicion!]; m.p.tarasca!.en = { ...m.p.tarasca!.en, x: g.x, y: g.y };
  const r = m.tar("evacuar", { quien: "Ayla", lugar: dicho });
  t(!/No sé dónde/.test(r.txt) && r.txt.includes(sede), `sede «${dicho}» reconocida`, r.txt);
}

console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
