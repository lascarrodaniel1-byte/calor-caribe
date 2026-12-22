// El cuarto regente, el Califa Khosrau I (docs/REGENTES.md, docs/JEFES.md, BALANCE §40): interruptor por partida `reglas_califa`, alias, las tres relaciones nuevas,
// política e influencia (base en el Califato), sale como jefe/emisario solo con interruptor (y sus servidores del Califato donde toca), caída, ficha y trato, y el
// bestiario del grupo (filtro de secretos). Estado sintético y dados fijos: nada depende del azar ni de datos reales.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { actualizarRegentes, afinidad, contarTurno, notaSinAmo, regenteCaido, resolverRegente, reglasCalifaNuevas, textoRegentes, CALIFA_ID, VERSION_REGLAS_CALIFA } from "../../src/regentes.ts";
import { sortearEncuentro, jefesFuera, JEFES_FUERA } from "../../src/encuentros.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { BESTIARIO, buscarCriatura, fichaCriatura } from "../../src/bestiario.ts";
import { legendariasDe } from "../../src/combate.ts";
import { reconocer } from "../../src/condiciones.ts";
import { bestiarioGrupo, descubrirCodice } from "../../src/codice.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
import { estadoParaDM } from "../../src/navegador.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const falla = (f: () => unknown): string => { try { f(); return ""; } catch (e) { return (e as Error).message; } };

/** Partida nueva (con `reglas_califa`) o una empezada antes (sin él). */
function mundo(califa = true): Partida {
  const p = nuevaPartida(); normalizarPartida(p);
  if (!califa) delete p.reglas_califa;
  return p;
}
const KH = "Khosrau I";

// ---- 1. interruptor
{ const n = nuevaPartida();
  t(n.reglas_califa === VERSION_REGLAS_CALIFA && VERSION_REGLAS_CALIFA === 1 && reglasCalifaNuevas(n) && !reglasCalifaNuevas({}), "nuevaPartida escribe reglas_califa: 1; una partida sin él no lo tiene");
  t(JSON.stringify(Object.keys(n).filter((k) => k.startsWith("reglas_")).sort()) === JSON.stringify(["reglas_armadura", "reglas_caida", "reglas_califa", "reglas_dureza", "reglas_fama", "reglas_razas", "reglas_subclases", "reglas_trasfondo"]), "los interruptores de partida son los de siempre más reglas_califa, reglas_dureza, reglas_razas, reglas_trasfondo y reglas_subclases");
  t(JEFES_FUERA.length === 7 && jefesFuera({}).length === 7 && jefesFuera({ reglas_califa: 1 }).length === 8 && !JEFES_FUERA.some((j) => j.bestiario === KH), "sin interruptor la lista de jefes fuera de zona sigue con 7; con él, 8"); }

// ---- 2. SIN interruptor: todo idéntico a hoy
{ const v = mundo(false);
  t(/no es un regente/.test(falla(() => resolverRegente("califa", v))) && /no es un regente/.test(falla(() => resolverRegente("khosrau"))) && /Regentes: Juez Sin Ojos, Ysolde, Madre de los Hambrientos\./.test(falla(() => resolverRegente("perico", v))), "sin reglas_califa «califa» y «khosrau» no son regentes (siguen siendo tres)");
  const est = actualizarRegentes(v, { accion: "estado" });
  t(!/Khosrau|Califa|califato/i.test(est) && (est.match(/↔/g) ?? []).length === 3, "regente estado: solo tres relaciones y ni rastro del Califa", String((est.match(/↔/g) ?? []).length));
  t(!v.regentes!.influencia[KH] && !textoRegentes(v).includes("Khosrau"), "no siembra su influencia ni lo muestra en el estado del DM");
  t(/no es un regente/.test(falla(() => actualizarRegentes(v, { accion: "jugada", regente: "califa", tipo: "espiar", region: "Aldenmar", detalle: "x" }))), "una jugada del Califa da error");
  t(/no es un regente/.test(falla(() => actualizarRegentes(v, { accion: "relacion", regente: "Juez", con: "Khosrau", valor: 1, motivo: "x" }))), "no se fija una relación con él");
  t(/no es un regente/.test(falla(() => actualizarRegentes(v, { accion: "caida", regente: "califa", motivo: "x" }))), "tampoco puede «caer»");
  t(!estadoParaDM(v, "Aldo").includes("Khosrau") && !regenteCaido(v, KH), "el estado completo del DM tampoco lo nombra");
  // jefes fuera de zona: ni por azar ni forzado
  const salidos = new Set<string>(); let forzado = "";
  for (let d = 1; d <= 100; d += 3) {
    iniciarRegistroDados([{ caras: 100, valor: 1 }, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((c) => ({ caras: c, valor: (d % c) + 1 })), { caras: 100, valor: d }]);
    try { const s = sortearEncuentro(v, { region: "Aldenmar", jefe: "azar" }); const m = /Jefe: (.+?) \(/.exec(s); if (m) salidos.add(m[1]); } catch { /* sin candidatos */ }
    liberarDados(); v.encuentros = [];
  }
  iniciarRegistroDados([{ caras: 100, valor: 1 }, { caras: 100, valor: 50 }]);
  try { forzado = sortearEncuentro(v, { region: "Aldenmar", jefe: "califa" }); } catch { /* ignore */ }
  liberarDados(); v.encuentros = [];
  t(salidos.size > 0 && !salidos.has("El Califa") && ![...salidos].some((x) => /Califa|Khosrau/.test(x)), "sin interruptor, el barrido de jefes fuera de zona nunca saca al Califa", [...salidos].join(", "));
  t(!/Khosrau|El Califa/.test(forzado), "sin interruptor, forzar jefe «califa» no lo saca");
  // códice: no cuenta al Califa
  const g = bestiarioGrupo(v), g1 = bestiarioGrupo(mundo());
  t(g.entradas.length + g.ocultos === BESTIARIO.length - 1 && g1.entradas.length + g1.ocultos === BESTIARIO.length, "el bestiario del grupo no cuenta al Califa sin interruptor (y con él, sí)"); }

// ---- 3. CON interruptor: existe, se resuelve por alias
{ const p = mundo();
  const alias = ["califa", "Califa", "el califa", "khosrau", "Khosrau I", "Califa Khosrau", "el alma inmortal", "Alma Inmortal"].map((a) => resolverRegente(a, p));
  t(alias.every((a) => a === CALIFA_ID) && CALIFA_ID === KH, "resuelve «califa», «khosrau», «Khosrau I», «Califa Khosrau» y «alma inmortal»", alias.join("|"));
  t(resolverRegente("juez", p) === "Juez Sin Ojos" && resolverRegente("Reina pálida", p) === "Ysolde" && resolverRegente("madre", p) === "Madre de los Hambrientos", "los tres regentes siguen resolviéndose igual");
  t(["califa", "khosrau", "Khosrau I", "El Califa", "El Alma Inmortal"].every((n) => buscarCriatura(n)?.nombre === "Khosrau I, el Alma Inmortal"), "el bestiario lo encuentra por todos esos nombres");
  const est = actualizarRegentes(p, { accion: "estado" });
  t((est.match(/↔/g) ?? []).length === 6 && /Khosrau I ↔|↔ Khosrau I/.test(est), "regente estado: 6 relaciones (3 nuevas con el Califa)", String((est.match(/↔/g) ?? []).length));
  t(/Khosrau I: Califato zhalsemenida 5\/5 \(su base\)/.test(est) && p.regentes!.influencia[KH]["Califato zhalsemenida"] === 5, "su base es el Califato: influencia 5 desde el principio");
  const antes = textoRegentes(mundo());
  t(/Khosrau I: Califato zhalsemenida 5\/5/.test(antes), "y se ve en el estado del DM aunque aún no haya movido ficha (sin crear estado)"); }

{ const p = mundo(); const q = mundo();
  t(["salah ad-din", "Ṣalāḥ ad-Dīn", "Salah ad-Din"].every((a) => resolverRegente(a, p) === CALIFA_ID), "con interruptor «Ṣalāḥ ad-Dīn» es alias de Khosrau (título dinámico)".replace("dinámico", "dinástico"));
  t(/Ṣalāḥ ad-Dīn \(título dinástico/.test(actualizarRegentes(q, { accion: "estado" })), "regente estado lo recuerda con interruptor");
  const v = mundo(false);
  t(/no es un regente/.test(falla(() => resolverRegente("salah ad-din", v))) && /no es un regente/.test(falla(() => resolverRegente("Ṣalāḥ ad-Dīn"))), "sin interruptor «Ṣalāḥ ad-Dīn» sigue sin ser un regente");
  t(!/Ṣalāḥ/.test(actualizarRegentes(v, { accion: "estado" })), "sin interruptor, el estado no lo menciona"); }

// ---- 4. las tres relaciones nuevas
{ const p = mundo();
  const j = afinidad(p, KH, "Juez Sin Ojos"), m = afinidad(p, KH, "Madre de los Hambrientos"), y = afinidad(p, KH, "Ysolde");
  t(j.valor === 1 && j.etiqueta === "tregua" && /sal/.test(j.razones.join(" ")) && /necesidad mutua/.test(j.razones.join(" ")), "Califa ↔ Juez: tregua +1 por necesidad mutua (la sal)", `${j.valor} ${j.etiqueta}`);
  t(m.valor === -2 && m.etiqueta === "rivalidad" && /odia el imperio/.test(m.razones.join(" ")) && /no le hace la guerra/.test(m.razones.join(" ")), "Califa ↔ Madre: rivalidad −2 (ella lo detesta, él no le hace la guerra)", `${m.valor} ${m.etiqueta}`);
  t(y.valor === 0 && y.etiqueta === "neutral" && /respeta las habilidades de los cazadores de brujas/.test(y.razones.join(" ")), "Califa ↔ Ysolde: neutral 0 con respeto por los cazadores de brujas", `${y.valor} ${y.etiqueta}`);
  t(afinidad(p, "Juez Sin Ojos", KH).valor === 1 && afinidad(p, "Madre de los Hambrientos", KH).valor === -2 && afinidad(p, "Ysolde", KH).valor === 0, "la relación es simétrica (no importa el orden)");
  const completo = textoRegentes(p, true);
  t((completo.match(/Puede cambiar/g) ?? []).length === 6 && /colaboración si el Califa asegura el suministro de sal/.test(completo), "el estado completo trae «qué la cambia» en las 6 parejas");
  t(afinidad(p, "Juez Sin Ojos", "Ysolde").valor === -2 && afinidad(p, "Juez Sin Ojos", "Madre de los Hambrientos").valor === -3 && afinidad(p, "Madre de los Hambrientos", "Ysolde").valor === 0, "las tres de siempre no cambian (−2, −3 y 0)");
  const q = mundo(false);
  t(afinidad(q, "Juez Sin Ojos", "Ysolde").valor === -2 && afinidad(q, "Juez Sin Ojos", "Madre de los Hambrientos").valor === -3, "y sin interruptor tampoco");
  // una amenaza grande (reloj ≥ 4) empuja a todos a la tregua, también al Califa
  p.trama = { ...(p.trama ?? {}), reloj: 4 } as never;
  t(afinidad(p, KH, "Madre de los Hambrientos").valor === -1, "con una amenaza grande (reloj ≥ 4) la rivalidad con la Madre se enfría a recelo"); }

// ---- 5. jugadas, relaciones fijadas e influencia
{ const p = mundo();
  const r = actualizarRegentes(p, { accion: "jugada", regente: "califa", tipo: "comprar_voluntades", region: "Aldenmar", detalle: "licencias de sal y rebajas de tasas a los capitanes del puerto" });
  t(/Khosrau I mueve ficha en Aldenmar/.test(r) && p.regentes!.influencia[KH].Aldenmar === 1 && !/No es lo habitual/.test(r), "comprar voluntades por la sal en Aldenmar: influencia 1/5 y es lo habitual en él", r.slice(0, 60));
  for (const tipo of ["espiar", "chantaje"] as const) {
    const q = mundo(); const x = actualizarRegentes(q, { accion: "jugada", regente: "Khosrau", tipo, region: "Las Ciénagas de Hollín", detalle: "factores de sal" });
    t(!/No es lo habitual/.test(x), `${tipo} es lo habitual en él (la sal como palanca y los factores)`);
  }
  const s = mundo(); const sab = actualizarRegentes(s, { accion: "jugada", regente: "califa", tipo: "sabotaje", region: "Aldenmar", detalle: "x" });
  t(/No es lo habitual/.test(sab), "el sabotaje no es lo suyo: lo avisa");
  const a = mundo();
  const al = actualizarRegentes(a, { accion: "jugada", regente: "califa", tipo: "alianza", region: "Aldenmar", objetivo: "Juez", detalle: "suministro de sal a cambio de licencias" });
  t(afinidad(a, KH, "Juez Sin Ojos").valor === 2 && /tregua → colaboración/.test(al), "una alianza con el Juez sube la tregua a colaboración", al.split("\\n").find((l) => /Relación/.test(l)) ?? "");
  const f = mundo();
  actualizarRegentes(f, { accion: "relacion", regente: "Madre", con: "califa", valor: -3, motivo: "su marea llegó a una caravana de sal" });
  t(afinidad(f, KH, "Madre de los Hambrientos").valor === -3 && /fijada por el DM/.test(afinidad(f, KH, "Madre de los Hambrientos").razones.join(" ")), "regente accion=relacion lo fija (y la guerra abierta con la Madre es posible)");
  const h = mundo(); h.regentes = { influencia: {}, espias: {}, relaciones: {}, jugadas: [], sinJugada: 0 };
  let quinta = "";
  for (let i = 0; i < 5; i++) quinta = actualizarRegentes(h, { accion: "jugada", regente: "califa", tipo: "comprar_voluntades", region: "Aldenmar", detalle: "x" });
  t(h.regentes.influencia[KH].Aldenmar === 5 && /manda en la sombra/.test(quinta) && h.regentes.influencia[KH]["Califato zhalsemenida"] === 5, "la influencia por la sal llega a 5 en una región (y su base no se toca)"); }

// ---- 6. encuentros: jefe fuera de zona y emisarios, solo con interruptor
{ const p = mundo();
  const salidos = new Set<string>();
  for (let d = 1; d <= 100; d += 3) {
    iniciarRegistroDados([{ caras: 100, valor: 1 }, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((c) => ({ caras: c, valor: (d % c) + 1 })), { caras: 100, valor: d }]);
    try { const s = sortearEncuentro(p, { region: "Aldenmar", jefe: "azar" }); const m = /Jefe: (.+?) \(/.exec(s); if (m) salidos.add(m[1]); } catch { /* sin candidatos */ }
    liberarDados(); p.encuentros = [];
  }
  // el barrido por azar es muy fino: forzado, sí sale
  const por = (region: string, tirada: number, servidor: number, k: { jefe?: string } = { jefe: "califa" }): string => {
    iniciarRegistroDados([{ caras: 100, valor: 1 }, { caras: 2, valor: 1 }, { caras: 100, valor: tirada }, { caras: Math.max(2, servidor >= 100 ? 5 : 4), valor: servidor % 100 }]);
    let s = ""; try { s = sortearEncuentro(p, { region, ...k }); } catch { /* ignore */ }
    liberarDados(); p.encuentros = []; return s;
  };
  const fuera = por("Aldenmar", 50, 1);
  t(/Jefe: El Califa \(Khosrau I; su sitio: Califato\)\. Presencia: EMISARIO/.test(fuera) && /Es un REGENTE \(califa del Califato zhalsemenida\)/.test(fuera), "con interruptor y d100 = 50: «El Califa» sale como EMISARIO y es un REGENTE", fuera.slice(0, 120));
  t(/Lo envía a cumplir su voluntad, sin estar presente: Cazadores de brujas del oficio original/.test(fuera), "su emisario puede ser un cazador de brujas del oficio original");
  t(/Su plan: Vender sal a todos/.test(fuera) && /REGÍSTRALO/.test(fuera) && !/Su enemigo/.test(fuera), "lleva su plan (la sal), no tiene enemigo y pide registrarlo");
  const indicios = por("Aldenmar", 90, 1);
  t(/Presencia: INDICIOS/.test(indicios) && /sello del Califato/.test(indicios), "con d100 alto, solo indicios (un sello del Califato, un factor de sal…)");
  const persona = (() => { const q = mundo(); q.personajes = {}; return q; })();
  void persona;
  // los servidores: a Zhal se le añade el gusano; fuera de Zhal, nunca
  const nombresFuera = new Set<string>(), nombresZhal = new Set<string>();
  for (let k = 1; k <= 4; k++) { const s = por("Aldenmar", 50, k); const m = /sin estar presente: (.+?) \(/.exec(s); if (m) nombresFuera.add(m[1]); }
  for (let k = 1; k <= 5; k++) { const s = por("Califato zhalsemenida", 50, 100 + k); const m = /sin estar presente: (.+?) \(/.exec(s); if (m) nombresZhal.add(m[1]); }
  t(!nombresFuera.has("Gusano de arena") && nombresFuera.size === 4 && ["Cazadores de brujas del oficio original", "Esclavistas de caravana", "Djinn atado", "Golem de piedra"].every((n) => nombresFuera.has(n)), "fuera de Zhal sus servidores son cazadores, esclavistas, un djinn atado y un golem (nunca el gusano de arena)", [...nombresFuera].join(" | "));
  t(nombresZhal.has("Gusano de arena") && nombresZhal.size === 5, "en Zhal también sale el gusano de arena (solo vive allí)", [...nombresZhal].join(" | "));
  const r = buscarCriatura(KH)!.regente!;
  t(r.servidores.every((s) => !s.plantilla || !!buscarCriatura(s.plantilla)) && r.servidores.some((s) => /cazadores de brujas/i.test(s.nombre)) && r.servidores.some((s) => /esclavistas/i.test(s.nombre)) && r.servidores.some((s) => s.plantilla === "Djinn") && r.servidores.some((s) => s.plantilla === "Gusano de arena"), "sus servidores enlazan cazadores de brujas, esclavistas, djinn, golem y gusano (plantillas que existen)");
  void salidos; }

// ---- 7. la caída del Califa funciona con el interruptor
{ const p = mundo();
  const c = actualizarRegentes(p, { accion: "caida", regente: "califa", motivo: "derrotado en su palacio", quien: "el grupo" });
  t(/Khosrau I ha CAÍDO a manos de el grupo/.test(c) && regenteCaido(p, KH) && /alma inmortal/.test(c) && /por definir/.test(c), "la caída lo marca, y recuerda que su inmortalidad está por definir");
  t(/Califato zhalsemenida 5\/5/.test(c) && /aduanas que cobran por su cuenta/.test(c) && /no se la leas/.test(c), "con su base de influencia 5 y un eco interno para el DM");
  t(/Madre de los Hambrientos: oportunidad/.test(c) && /Juez Sin Ojos: tregua rota/.test(c) && /Ysolde: neutral/.test(c), "reacciones: la Madre ve una oportunidad, el Juez pierde su tregua y Ysolde espera");
  t(/ha caído/.test(falla(() => actualizarRegentes(p, { accion: "jugada", regente: "califa", tipo: "espiar", region: "Aldenmar", detalle: "x" }))), "el caído no mueve ficha");
  for (let i = 0; i < 6; i++) contarTurno(p);
  t(p.regentes!.influencia[KH]["Califato zhalsemenida"] === 4, "su influencia se desmorona 1 punto cada 6 turnos");
  const txt = textoRegentes(p);
  t(/CAÍDOS/.test(txt) && /Khosrau I: caído/.test(txt) && !/Khosrau I ↔|↔ Khosrau I/.test(txt) && (txt.match(/↔/g) ?? []).length === 3, "el estado lo da por caído y quedan las 3 relaciones de los demás");
  t(notaSinAmo(p, "humanos", "cazadores_brujas_califato").includes("Su amo ha caído (Khosrau I)") && notaSinAmo(p, "humanos", "esclavistas_caravana").includes("no vienen de su parte") && notaSinAmo(p, "humanos", "bandidos_dunas") === "" && notaSinAmo(p, "humanos") === "", "sus cazadores y esclavistas vienen sin amo; los bandidos corrientes, no");
  t(notaSinAmo(mundo(), "humanos", "cazadores_brujas_califato") === "", "sin caída, los cazadores del Califato salen igual que siempre");
  iniciarRegistroDados([{ caras: 100, valor: 1 }, { caras: 2, valor: 1 }, { caras: 100, valor: 50 }]);
  let forzado = ""; try { forzado = sortearEncuentro(p, { region: "Aldenmar", jefe: "califa" }); } catch { /* ignore */ }
  liberarDados();
  t(!/Jefe: El Califa/.test(forzado), "caído, ya no sale como jefe ni emisario fuera de zona"); }

// ---- 8. ficha: stat block de regente, números sensatos y acciones del motor
{ const c = buscarCriatura(KH)!;
  t(c.categoria === "jefe" && c.peligro === 5 && c.vd === "15" && c.ca === 18 && c.pv === "230" && c.soloConCalifa === true && !!c.regente && !!c.trato && !c.blindaje, "jefe de peligro 5, VD 15, CA 18, 230 PV; regente con trato; sin blindaje (no toca armaduras)");
  t(legendariasDe(c) === 2 && c.ataques.length === 1 && /\(x2\)/.test(c.ataques[0]), "2 acciones legendarias y una línea de ataque (alfanje ×2)");
  const leg = /\((.*?)\)/.exec(c.rasgos.find((r) => /acciones legendarias/.test(r))!)![1].split(", ");
  t(leg.length === 2 && leg.every((n) => c.habilidades.some((h) => h.nombre === n && /acción legendaria/i.test(h.descripcion))), "cada legendaria nombrada existe como habilidad", leg.join(" | "));
  const nombres = c.habilidades.map((h) => h.nombre);
  t(["Invocar golem elemental", "Atar a un djinn", "Ordenar al djinn", "Remolino de acero", "Látigo del oficio", "Segundo golem"].every((n) => nombres.includes(n)) && c.rasgos.some((r) => /^Réplica del alfanje \(reacción/.test(r)), "golpes de espada, golem elemental (varía el elemento), atar y ordenar al djinn, técnica del oficio y una reacción");
  const golem = c.habilidades.find((h) => h.nombre === "Invocar golem elemental")!;
  t(["Elemental de fuego", "Elemental de agua", "Elemental de aire", "Golem de piedra"].every((e) => golem.descripcion.includes(e) && !!buscarCriatura(e)) && /varíalo/.test(golem.descripcion) && golem.recarga === 5, "el golem varía de elemento (fuego, agua, aire, tierra) con plantillas del bestiario y recarga 5-6");
  const cds = c.habilidades.filter((h) => h.cd).map((h) => h.cd!);
  t(cds.length >= 2 && cds.every((x) => x >= 16 && x <= 19), "las CD están entre 16 y 19", cds.join(","));
  t(c.habilidades.filter((h) => h.condicion).every((h) => !!reconocer(h.condicion!)), "las condiciones que ponen son del catálogo (nada de texto libre)");
  t(c.habilidades.every((h) => !h.ceniza && !h.robo && h.muerte_si_falla_por === undefined), "sin Ceniza, robo de esencia ni muerte instantánea (decisión conservadora)");
  // el motor las resuelve
  const p = mundo(); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "A", jugador: "A", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 9, pv_max: 900, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: [] });
  const ap = E("aparecer_criatura", { nombre: c.nombre });
  t(!ap.error && /SECRETO DEL DM/.test(ap.contenido) && /PELDAÑOS/.test(ap.contenido) && /Trato — fase|SEMILLAS DE FRASES/.test(ap.contenido), "aparecer_criatura (por nombre de catálogo): ficha con trato completo y secreto del DM");
  E("iniciativa", { participantes: ["A", c.nombre] });
  for (const [h, leg] of [["Remolino de acero", false], ["Látigo del oficio", false], ["Tajo del califa", true], ["Orden muda", true]] as const) {
    const r = E("habilidad_criatura", { criatura: c.nombre, habilidad: h, objetivos: ["A"], ...(leg ? { legendaria: true } : {}) });
    t(!r.error, `${h} se resuelve con habilidad_criatura`, r.error ? r.contenido.slice(0, 80) : "");
  }
  const e3 = E("habilidad_criatura", { criatura: c.nombre, habilidad: "Orden muda", objetivos: ["A"], legendaria: true });
  t(!!e3.error && /2 acciones legendarias/.test(e3.contenido), "la 3.ª acción legendaria se rechaza");
  p.combate!.ronda = 2;
  const dm = estadoParaDM(p, "A"), b = dm.slice(dm.indexOf("## Criaturas en escena"));
  t(!/TRASFONDO|POLÍTICA|Botín:|PELDAÑOS|SEMILLAS DE FRASES/.test(b) && /SÉQUITO/.test(b) && /Trato — fase/.test(b), "ficha compacta en escena: sin trasfondo, política ni botín; con séquito y su fase de trato", String(b.length));
  const fi = fichaCriatura(c, true);
  t(/TRASFONDO/.test(fi) && /POLÍTICA/.test(fi) && /Botín:/.test(fi) && /PROPUESTO/.test(fi), "la ficha completa trae trasfondo, política, botín y lo propuesto a confirmar"); }

// ---- 9. lore público y filtro de secretos
{ const c = buscarCriatura(KH)!, tr = c.trato!, p = mundo(); const E = (n: string, d: object): any => ejecutar(n, d, p);
  t(tr.peldanos.length >= 3 && tr.fases.length === 2 && tr.fases[0].hasta === 100 && "idiomas" in tr.habla && tr.habla.idiomas.join() === "comun", "trato: peldaños, 2 fases y solo Común (no añade idiomas)");
  t(/sereno y cortés/i.test(tr.voz) && tr.voz.length <= 350 && tr.quiere.length <= 150, "voz de monarca sereno y cortés, dentro de los límites");
  t(/PROPUESTA a confirmar/.test(tr.secreto ?? "") && /inmortalidad/.test(tr.secreto ?? "") && (tr.secreto ?? "").length < 320, "el secreto del DM es una sola línea prudente marcada como propuesta");
  const { secreto, ...resto } = tr; void secreto;
  t(!/inmortalidad|esclav|avala/i.test(JSON.stringify(resto)), "nada de lo que el DM puede decir en voz alta (todo menos «secreto») revela la inmortalidad ni cuenta lo del DM");
  E("aparecer_criatura", { nombre: KH }); E("danar_criatura", { nombre: KH, cantidad: 9999 });
  const g = JSON.stringify(bestiarioGrupo(p));
  t(g.includes("Khosrau I, el Alma Inmortal") && !g.includes(tr.voz.slice(0, 40)) && !g.includes(tr.quiere) && !/avala|inmortalidad|por definir|PROPUESTA/.test(g), "derrotado, el bestiario del grupo no enseña su trato, su política ni sus propuestas");
  const antes = JSON.stringify(bestiarioGrupo(p));
  descubrirCodice(p, { tema: KH, capa: "secreto" });
  const despues = JSON.stringify(bestiarioGrupo(p));
  t(despues.includes("La verdad") && !antes.includes("La verdad") && !/PROPUESTA/.test(despues), "solo si el DM da la verdad, sale la capa secreta, y aun así sin las propuestas a confirmar");
  const oculto = mundo(); const og = bestiarioGrupo(oculto);
  t(!og.entradas.some((e) => /Khosrau/.test(e.nombre)) && og.ocultos >= 1, "mientras no lo conozcan, el Califa no aparece en el bestiario del grupo (como los demás jefes)");
  t(!sistemaWeb().includes("Khosrau") && !sistemaWeb().includes("alfanje"), "el prompt fijo no lleva su ficha"); }

// ---- 10. el prompt fijo no crece
t(sistemaWeb().length === 59454, "el prompt fijo sigue en 59.454 caracteres (≤ 67.600)", String(sistemaWeb().length));

console.log(`\n${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
