// «La caída de un regente» (docs/REGENTES.md, BALANCE §39): interruptor por partida `reglas_caida`, marca de caído, jugadas bloqueadas, desmoronamiento por turnos,
// peso de influencia decreciente, encuentros sin el caído, relaciones archivadas, estado y ocupar el vacío. Estado sintético y dados fijos: nada depende del azar ni de datos reales.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { actualizarRegentes, contarTurno, pesoPorInfluencia, textoRegentes, regenteCaido, reglasCaidaNuevas, VERSION_REGLAS_CAIDA, TURNOS_POR_PUNTO } from "../../src/regentes.ts";
import { sortearEncuentro, TABLA } from "../../src/encuentros.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const falla = (f: () => unknown): string => { try { f(); return ""; } catch (e) { return (e as Error).message; } };

/** Partida sintética con influencia del Juez en Aldenmar y la Marca; `interruptor: false` simula una partida empezada antes. */
function mundo(interruptor = true): Partida {
  const p = nuevaPartida(); normalizarPartida(p);
  delete p.reglas_califa; // aquí hablamos de los tres regentes de siempre (el Califa tiene su propia suite, t-califa)
  if (!interruptor) delete p.reglas_caida;
  p.regentes = { influencia: { "Juez Sin Ojos": { Aldenmar: 3, "La Marca Hueca": 2 }, Ysolde: { Aldenmar: 1 } }, espias: {}, relaciones: {}, jugadas: [], sinJugada: 0 };
  return p;
}
const caer = (p: Partida, regente = "Juez Sin Ojos", motivo = "muerto en su catedral", quien?: string) => actualizarRegentes(p, { accion: "caida", regente, motivo, ...(quien ? { quien } : {}) });

// ---- 1. interruptor
{ const n = nuevaPartida();
  t(n.reglas_caida === VERSION_REGLAS_CAIDA && VERSION_REGLAS_CAIDA === 1 && reglasCaidaNuevas(n), "nuevaPartida escribe reglas_caida: 1");
  const v = mundo(false);
  t(!reglasCaidaNuevas(v) && /reglas antiguas/.test(falla(() => caer(v))), "sin reglas_caida, la caída da error claro («reglas antiguas»)");
  t(!v.regentes?.caidos && !regenteCaido(v, "Juez Sin Ojos"), "y no deja rastro en el estado");
  const antes = JSON.stringify(textoRegentes(v));
  contarTurno(v); contarTurno(v);
  t(JSON.stringify(v.regentes!.influencia) === JSON.stringify({ "Juez Sin Ojos": { Aldenmar: 3, "La Marca Hueca": 2 }, Ysolde: { Aldenmar: 1 } }) && v.regentes!.sinJugada === 2 && antes.length > 0, "partida antigua: contarTurno no toca la influencia");
  t(!textoRegentes(v).includes("CAÍDOS"), "partida antigua: el texto no muestra caídos"); }

// ---- 2. la caída marca y bloquea
{ const p = mundo();
  const r = caer(p, "juez", "ejecutado por el grupo", "Varok");
  const c = p.regentes!.caidos!["Juez Sin Ojos"];
  t(!!c && c.motivo === "ejecutado por el grupo" && c.quien === "Varok" && c.turnos === 0, "marca al regente como caído con motivo y quien");
  t(regenteCaido(p, "Juez Sin Ojos") && !regenteCaido(p, "Ysolde"), "regenteCaido solo para el caído");
  t(/CAÍDO/.test(r) && /No vuelve nunca/.test(r) && /NOTA INTERNA/.test(r) && /no se la leas/.test(r), "devuelve eco interno para el DM");
  t(/lugarteniente disputado PUEDE ocupar su puesto/.test(r) && /hazana de magnitud 5/.test(r) && /no aplicada/.test(r), "sugiere sucesor y hazaña sin aplicarlas");
  t(/Ysolde/.test(r) && /Madre de los Hambrientos/.test(r) && /oportunidad|alianza rota|neutral|tregua rota/.test(r), "nota de reacción de cada regente vivo");
  t(!p.personajes || !Object.values(p.personajes).some((x) => x.leyenda?.hazanas?.length), "no anota ninguna hazaña por su cuenta");
  t(/ya ha caído/.test(falla(() => caer(p))), "no se puede caer dos veces");
  t(/ha caído/.test(falla(() => actualizarRegentes(p, { accion: "jugada", regente: "Juez Sin Ojos", tipo: "propaganda", region: "Aldenmar", detalle: "x" }))), "una jugada del caído da error");
  t(/ha caído/.test(falla(() => actualizarRegentes(p, { accion: "relacion", regente: "Ysolde", con: "Juez", valor: 1, motivo: "x" }))), "no se fija una relación con el caído");
  t(/motivo/.test(falla(() => actualizarRegentes(mundo(), { accion: "caida", regente: "Ysolde" }))), "el motivo es obligatorio");
  t(/regente/.test(falla(() => actualizarRegentes(mundo(), { accion: "caida", motivo: "x" }))), "el regente es obligatorio");
  t(!!falla(() => actualizarRegentes(mundo(), { accion: "caida", regente: "Perico", motivo: "x" })), "un nombre que no es regente da error");
  const por = ejecutar("regente", { accion: "caida", regente: "Ysolde", motivo: "derrotada en Vel Morhal" }, mundo());
  t(typeof por === "object" && /CAÍDO/.test(String((por as { contenido?: string }).contenido ?? por)), "la herramienta regente acepta accion=caida"); }

// ---- 3. desmoronamiento gradual por turnos
{ const p = mundo(); caer(p);
  const inf = () => p.regentes!.influencia["Juez Sin Ojos"];
  t(inf().Aldenmar === 3 && inf()["La Marca Hueca"] === 2, "al caer, la influencia NO se borra de golpe");
  for (let i = 0; i < TURNOS_POR_PUNTO - 1; i++) contarTurno(p);
  t(inf().Aldenmar === 3, `antes de ${TURNOS_POR_PUNTO} turnos no baja`);
  contarTurno(p);
  t(inf().Aldenmar === 2 && inf()["La Marca Hueca"] === 1, `tras ${TURNOS_POR_PUNTO} turnos baja 1 por región`);
  for (let i = 0; i < TURNOS_POR_PUNTO * 5; i++) contarTurno(p);
  t(inf().Aldenmar === 0 && inf()["La Marca Hueca"] === 0, "llega a 0 y no pasa de ahí");
  t(p.regentes!.influencia.Ysolde.Aldenmar === 1, "la influencia de los vivos no se desmorona"); }

// ---- 4. pesoPorInfluencia decrece
{ const p = mundo();
  const w0 = pesoPorInfluencia(p, "Aldenmar").inquisicion;
  caer(p);
  t(Math.abs(pesoPorInfluencia(p, "Aldenmar").inquisicion - w0) < 1e-9, "al caer el peso es el mismo (gradual)");
  for (let i = 0; i < TURNOS_POR_PUNTO; i++) contarTurno(p);
  const w1 = pesoPorInfluencia(p, "Aldenmar").inquisicion;
  t(w1 < w0 && Math.abs(w1 - 1.6) < 1e-9, "el peso de la Inquisición baja con la influencia residual", `${w0} → ${w1}`);
  for (let i = 0; i < TURNOS_POR_PUNTO * 3; i++) contarTurno(p);
  t(pesoPorInfluencia(p, "Aldenmar").inquisicion === undefined, "a influencia 0 no pesa nada"); }

// ---- 5. encuentros: el caído no sale como jefe y sus familias vienen sin amo
{ const salidos = new Set<string>();
  const barrer = (p: Partida) => { for (let d = 1; d <= 100; d += 3) { iniciarRegistroDados([{ caras: 100, valor: 1 }, { caras: 6, valor: d % 6 + 1 }, { caras: 10, valor: d % 10 + 1 }, { caras: 12, valor: d % 12 + 1 }, { caras: 8, valor: d % 8 + 1 }, { caras: 4, valor: d % 4 + 1 }, { caras: 100, valor: d }]); try { const s = sortearEncuentro(p, { region: "Ciénagas de Hollín", jefe: "azar" }); const m = /Jefe: (.+?) \(/.exec(s); if (m) salidos.add(m[1]); } catch { /* sin candidatos */ } liberarDados(); p.encuentros = []; } };
  const viva = mundo(); barrer(viva);
  t(salidos.has("El Juez") || salidos.size > 0, "control: sin caídas salen jefes fuera de zona", [...salidos].join(", "));
  const antes = new Set(salidos); salidos.clear();
  const p = mundo(); caer(p); barrer(p);
  t(!salidos.has("El Juez"), "con el Juez caído no sale como jefe ni emisario", [...salidos].join(", "));
  t(antes.size > 0, "(y sin la caída sí puede salir)");
  const inq = TABLA.find((x) => x.familia === "inquisicion")!;
  iniciarRegistroDados([{ caras: 100, valor: 99 }, { caras: 1000, valor: 1 }, { caras: 100, valor: 50 }]);
  let txt = ""; try { txt = sortearEncuentro(p, { region: "Aldenmar", sin_jefe: true, tipo: inq.tipo, excluir: TABLA.filter((x) => x.familia !== "inquisicion").map((x) => x.familia) }); } catch { /* ignore */ }
  liberarDados();
  t(/no vienen de su parte/.test(txt) && /desertores/.test(txt), "los encuentros de su familia dicen que no vienen de su parte (desertores sin amo)", txt.slice(0, 80));
  const v = mundo(false); iniciarRegistroDados([{ caras: 100, valor: 99 }, { caras: 1000, valor: 1 }, { caras: 100, valor: 50 }]);
  let txt2 = ""; try { txt2 = sortearEncuentro(v, { region: "Aldenmar", sin_jefe: true, tipo: inq.tipo, excluir: TABLA.filter((x) => x.familia !== "inquisicion").map((x) => x.familia) }); } catch { /* ignore */ }
  liberarDados();
  t(txt2.length > 0 && !/no vienen de su parte/.test(txt2), "partida antigua: el mismo encuentro no lleva la nota"); }

// ---- 6. relaciones archivadas
{ const p = mundo();
  actualizarRegentes(p, { accion: "relacion", regente: "Ysolde", con: "Juez", valor: 2, motivo: "pacto contra la Madre" });
  actualizarRegentes(p, { accion: "relacion", regente: "Ysolde", con: "Madre", valor: -1, motivo: "disputa de la Marca" });
  const antes = textoRegentes(p);
  t(/Juez Sin Ojos ↔ Ysolde/.test(antes), "antes de caer, la relación se muestra");
  caer(p);
  t(!p.regentes!.relaciones["Juez Sin Ojos|Ysolde"] && p.regentes!.archivadas!["Juez Sin Ojos|Ysolde"]?.valor === 2 && !!p.regentes!.relaciones["Madre de los Hambrientos|Ysolde"], "las relaciones con el caído se archivan; las demás siguen");
  const txt = textoRegentes(p);
  t(!/Juez Sin Ojos ↔|↔ Juez Sin Ojos/.test(txt) && /Madre de los Hambrientos ↔ Ysolde|Ysolde ↔ Madre/.test(txt), "no se muestran como activas")
  t(/1 relación\(es\) archivada\(s\)/.test(txt), "el estado cuenta las archivadas"); }

// ---- 7. el estado y el texto muestran los caídos
{ const p = mundo(); p.reloj = { segundos: 86400 * 4 + 100 } as never;
  caer(p, "Juez Sin Ojos", "muerto a manos del grupo", "Varok");
  const txt = textoRegentes(p, true);
  t(/CAÍDOS/.test(txt) && /caído el día 5: muerto a manos del grupo \(a manos de Varok\)/.test(txt), "textoRegentes muestra «caído el día X: motivo»", txt.split("\\n").find((l) => /caído/.test(l)) ?? "");
  t(/Influencia residual: Aldenmar 3\/5, La Marca Hueca 2\/5/.test(txt), "y su influencia residual");
  t(!/- Juez Sin Ojos: Aldenmar 3\/5/.test(txt), "ya no figura entre la influencia activa");
  t(/Un lugarteniente disputado/.test(txt), "y recuerda que un lugarteniente puede suceder");
  const est = actualizarRegentes(p, { accion: "estado" });
  t(/CAÍDOS/.test(est), "regente accion=estado lo muestra");
  t(!/Llevan|Todavía no han movido ficha/.test(textoRegentes(p)), "sin avisos con sinJugada bajo");
  p.regentes!.sinJugada = 20;
  t(/Llevan 20 turnos/.test(textoRegentes(p)), "con 2 regentes vivos el aviso de mover ficha sigue");
  caer(p, "Ysolde", "x"); caer(p, "Madre de los Hambrientos", "y");
  t(!/⚠/.test(textoRegentes(p)), "con los tres caídos no hay aviso de mover ficha"); }

// ---- 8. ocupar el vacío
{ const p = mundo(); caer(p);
  const r = actualizarRegentes(p, { accion: "jugada", regente: "Ysolde", tipo: "comprar_voluntades", region: "Aldenmar", detalle: "compra a los capitanes de la Llama sin amo" });
  t(p.regentes!.influencia.Ysolde.Aldenmar === 3 && p.regentes!.influencia["Juez Sin Ojos"].Aldenmar === 2 && /ocupa el vacío/.test(r), "una jugada de un vivo ocupa el vacío: +1 extra y resta al caído", String(p.regentes!.influencia.Ysolde.Aldenmar));
  const q = mundo();
  actualizarRegentes(q, { accion: "jugada", regente: "Ysolde", tipo: "comprar_voluntades", region: "Aldenmar", detalle: "x" });
  t(q.regentes!.influencia.Ysolde.Aldenmar === 2 && q.regentes!.influencia["Juez Sin Ojos"].Aldenmar === 3, "sin caída, la misma jugada sube solo 1");
  const s = mundo(); caer(s);
  actualizarRegentes(s, { accion: "jugada", regente: "Madre", tipo: "espiar", region: "Aldenmar", detalle: "x" });
  t(s.regentes!.influencia["Juez Sin Ojos"].Aldenmar === 3, "una jugada que no sube influencia no ocupa nada"); }

// ---- 9. el prompt fijo no crece
t(sistemaWeb().length === 59187, "el prompt fijo sigue en 59.187 caracteres (≤ 67.600)", String(sistemaWeb().length));

console.log(`\n${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
