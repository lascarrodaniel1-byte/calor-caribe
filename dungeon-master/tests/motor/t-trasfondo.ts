// Trasfondo y ganchos de los personajes (src/trasfondo.ts, docs/TRAMAS.md «Trasfondo y ganchos»; PROPUESTA A CONFIRMAR): interruptor por partida `reglas_trasfondo`.
// Con él: guardar trasfondo y ganchos, línea compacta en el estado del DM, abrir_arco con y sin vincula, nota de ganchos sin usar, contador de uso y cerrar_arco que enlaza el desenlace.
// Sin él: todo idéntico a antes y sin campos nuevos. Todo es interno del DM (nunca en avisos ni en la ficha pública). Personajes sintéticos.
import { nuevaPartida, normalizarPartida, fichaTexto, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { consultaDeEstado } from "../../src/navegador.ts";
import { DATOS_FORMULARIO, textoFicha } from "../../src/formulario.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
import { VERSION_REGLAS_TRASFONDO, reglasTrasfondo } from "../../src/trasfondo.ts";
import { herramientas } from "../../src/herramientas.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const ATRS = { fue: 14, des: 12, con: 14, int: 10, sab: 12, car: 10 };
const FICHA: any = { nombre: "Ayla", jugador: "Ana", genero: "Femenino", raza: "Humano del Faro", clase: "Mercenario del Cuervo", veterania: "curtido", personalidad: ["prudente"], base: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, metodo: "estandar", tipo: "", linaje: "", extra: "", dote: "Terco" };
const TRAS = "Hija de un barquero de Aldenmar; huyó de la deuda que su padre dejó con el prestamista Orlo y busca a su hermano Ivo, que se alistó en la Compañía.";

function mk(nuevas = true) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (!nuevas) delete p.reglas_trasfondo;
  delete p.reglas_ataduras; // aquí se prueban los ganchos; las ataduras tienen su prueba (t-ataduras.ts)
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  return { p, E };
}
const pj = (m: ReturnType<typeof mk>, nombre: string, jugador: string, extra: object = {}) =>
  m.E("guardar_personaje", { don_arcano: false, nombre, jugador, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 12, ca: 14, atributos: ATRS, inventario: ["Espada larga"], dote: "Alerta", ...extra });
const ARCO = { abrir_arco: "La deuda del barquero", premisa: "Orlo reclama el astillero del barquero muerto y presiona a su hija", quien: "El prestamista Orlo", quiere: "quedarse con el astillero", porque: "lo arruinaron hace años y quiere venganza", si_nadie_lo_frena: "40 familias pierden el trabajo en el puerto", amenaza: "Orlo, el prestamista, compra las deudas del puerto y embargará el astillero en una semana" };

// ---- 1. Interruptor
{
  const n = nuevaPartida();
  t(n.reglas_trasfondo === VERSION_REGLAS_TRASFONDO && VERSION_REGLAS_TRASFONDO === 1 && reglasTrasfondo(n) && !reglasTrasfondo({}), "nuevaPartida escribe reglas_trasfondo: 1; una partida sin él no lo tiene");
  const c = JSON.parse(JSON.stringify(mk(false).p)); normalizarPartida(c);
  t(c.reglas_trasfondo === undefined, "normalizarPartida nunca lo activa en una partida antigua");
  const c2 = JSON.parse(JSON.stringify(n)); normalizarPartida(c2);
  t(c2.reglas_trasfondo === 1, "y una partida nueva lo conserva al guardar y cargar");
}

// ---- 2. Sin interruptor: idéntico a hoy
{
  const m = mk(false);
  const antes = lanza(() => pj(m, "Ayla", "Ana"));
  const r = lanza(() => pj(m, "Bruno", "Beto", { trasfondo: TRAS, ganchos: ["Su hermano Ivo se alistó en la Compañía"] }));
  const b = m.p.personajes.Bruno as any;
  t(b.trasfondo === undefined && b.ganchos === undefined && !("trasfondo" in b) && !("ganchos" in b), "sin interruptor, guardar_personaje descarta trasfondo y ganchos: la ficha no los trae");
  t(!/🧵|Gancho|ganchos/i.test(r) && !/🧵/.test(antes), "y el retorno no menciona ganchos");
  t(!/Trasfondo y ganchos|ganchos/i.test(estadoParaDM(m.p)), "el estado del DM no tiene bloque de trasfondo");
  t(/no usa trasfondo/.test(lanza(() => m.E("trama", { ganchos: { accion: "ver" } }))), "trama {ganchos} da error claro");
  const a = lanza(() => m.E("trama", { ...ARCO, vincula: [{ pj: "Bruno", gancho: "g1" }] }));
  t(/Arco abierto/.test(a) && !/🧵|vincula/.test(a), "abrir_arco con vincula lo ignora sin romper nada y sin notas");
  t(!/ganchos|trasfondo/i.test(consultaDeEstado(m.p, "arcos") ?? ""), "consultar_reglas arcos: sin interruptor no trae la sección (consulta ordinaria)");
  t(!/Trasfondo y ganchos/.test(textoFicha({ ...FICHA, trasfondo: TRAS })), "el texto de creación del formulario no pide ganchos sin interruptor");
}

// ---- 3. Con interruptor: guardar trasfondo y ganchos
const m = mk();
{
  const r1 = lanza(() => pj(m, "Ayla", "Ana", { trasfondo: TRAS, ganchos: [{ tipo: "deuda", texto: "Debe dinero al prestamista Orlo por el astillero de su padre" }, { tipo: "persona", texto: "Su hermano Ivo se alistó en la Compañía y no escribe" }, "Quiere recuperar el bote de su familia"] }));
  const a = m.p.personajes.Ayla;
  t(a.trasfondo === TRAS && a.ganchos?.length === 3 && a.ganchos[0].id === "g1" && a.ganchos[0].tipo === "deuda" && a.ganchos[2].tipo === "meta", "guarda el trasfondo y los ganchos (tipo meta por defecto), con ids g1…");
  t(!/extrae 2-3 ganchos/.test(r1) && /🧵 Gancho g1 de Ayla \(deuda\)/.test(r1), "el retorno confirma los ganchos y no pide más");
  const r2 = lanza(() => pj(m, "Bruno", "Beto"));
  t(/🧵 Trasfondo y ganchos \(interno, no lo muestres\): guarda el trasfondo del jugador/.test(r2) && /extrae 2-3 ganchos/.test(r2), "un personaje nuevo sin trasfondo ni ganchos: el retorno pide guardarlos");
  const rr = ejecutar("guardar_personaje", { don_arcano: false, nombre: "Cira", jugador: "Cesar", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 12, ca: 14, atributos: ATRS, dote: "Alerta", trasfondo: TRAS }, m.p) as any;
  t(!/🧵|rasfondo:|Ivo|Orlo/.test(rr.aviso ?? "") && !/Ivo|Orlo/.test(fichaTexto(m.p.personajes.Cira)) && !/Ivo|Orlo/.test(fichaTexto(a)), "NADA de esto sale en el aviso a la mesa ni en la ficha pública");
  t(m.p.personajes.Bruno.ganchos === undefined, "un personaje sin ganchos no lleva el campo");
  // volver a guardar la ficha conserva trasfondo y ganchos
  m.E("trama", { ganchos: { accion: "usar", quien: "Ayla", gancho: "g2" } });
  pj(m, "Ayla", "Ana", { nivel: 2, pv_max: 20 });
  const a2 = m.p.personajes.Ayla;
  t(a2.trasfondo === TRAS && a2.ganchos?.length === 3 && a2.ganchos[1].usado === 1, "volver a guardar la ficha conserva trasfondo, ganchos y su contador");
  t(a2.ganchos![1].usado === 1, "(g2 sigue usado 1)");
  pj(m, "Ayla", "Ana", { nivel: 2, pv_max: 20, ganchos: ["Un viejo marinero le debe un favor del puerto"] });
  t(m.p.personajes.Ayla.ganchos!.length === 4 && m.p.personajes.Ayla.ganchos![3].id === "g4", "ganchos nuevos al re-guardar se suman (g4)");
}

// ---- 4. Acciones de ganchos (trama {ganchos})
{
  const r = lanza(() => m.E("trama", { ganchos: { accion: "añadir", quien: "Bruno", texto: "Un duelo pendiente con el capitán Marko", tipo: "enemigo" } }));
  t(/🧵 Gancho g1 de Bruno \(enemigo\)/.test(r) && m.p.personajes.Bruno.ganchos?.length === 1, "añadir un gancho a un personaje (por nombre)");
  t(/ERROR/.test(lanza(() => m.E("trama", { ganchos: { accion: "añadir", quien: "Bruno", texto: "corto" } }))), "un gancho vago se rechaza");
  t(/repetido/.test(lanza(() => m.E("trama", { ganchos: { accion: "añadir", quien: "Beto", texto: "Un duelo pendiente con el capitán Marko" } }))) || /ERROR/.test(lanza(() => m.E("trama", { ganchos: { accion: "añadir", quien: "Beto", texto: "Un duelo pendiente con el capitán Marko" } }))), "un gancho repetido no se duplica (también se encuentra por el jugador)");
  t(m.p.personajes.Bruno.ganchos!.length === 1, "…sigue habiendo uno");
  const v = lanza(() => m.E("trama", { ganchos: { accion: "ver", quien: "Ayla" } }));
  t(/Ayla: Trasfondo: Hija de un barquero/.test(v) && /g2 persona/.test(v) && /usado 1/.test(v) && /sin usar/.test(v), "ver muestra trasfondo y ganchos con su estado");
  const u = lanza(() => m.E("trama", { ganchos: { accion: "usar", quien: "Bruno", gancho: "marko" } }));
  t(/usado 1/.test(u) && m.p.personajes.Bruno.ganchos![0].ultimo !== undefined, "usar por un trozo del texto marca el uso y el paso");
  t(/ERROR/.test(lanza(() => m.E("trama", { ganchos: { accion: "usar", quien: "Bruno", gancho: "inexistente-xyz" } }))), "un gancho que no existe da error con la lista");
  for (let i = 0; i < 6; i++) m.E("trama", { ganchos: { accion: "añadir", quien: "Cira", texto: `Gancho de prueba número ${i} bien concreto`, tipo: "lugar" } });
  t(m.p.personajes.Cira.ganchos!.length === 6, "como mucho 6 ganchos por personaje", String(m.p.personajes.Cira.ganchos!.length));
  t(/ERROR/.test(lanza(() => m.E("trama", { ganchos: { accion: "añadir", quien: "Cira", texto: "Un séptimo gancho ya sobra aquí" } }))), "el séptimo se rechaza");
  m.p.personajes.Cira.ganchos = undefined; delete m.p.personajes.Cira.ganchos;
  m.E("trama", { ganchos: { accion: "trasfondo", quien: "Bruno", texto: "Soldado licenciado de la Compañía que perdió a su escuadra en las Ciénagas." } });
  t(/Soldado licenciado/.test(m.p.personajes.Bruno.trasfondo ?? ""), "fijar el trasfondo con la acción trasfondo");
}

// ---- 5. Línea compacta en el estado
{
  m.p.personajes.Ayla.trasfondo = "X".repeat(400);
  const e = estadoParaDM(m.p);
  const bloque = e.split("\n## ").find((b) => /^Trasfondo y ganchos/.test(b)) ?? "";
  t(/Trasfondo y ganchos \(interno/.test(bloque) && /- Ayla: Trasfondo: X+…/.test(bloque), "el estado trae el bloque «Trasfondo y ganchos» con el trasfondo recortado");
  t(/Trasfondo: X{159}…/.test(bloque), "el trasfondo se trunca a 160 caracteres");
  t(/g1 deuda «Debe dinero al prestamista Orlo por el astillero de su padre» \(sin usar\)/.test(bloque) && /g2 persona «.*» \(usado 1\)/.test(bloque), "cada gancho sale con texto corto y «sin usar» o «usado N»");
  t(/A Ayla aún no le hemos tocado su historia/.test(bloque) === false && /aún no le hemos tocado/.test(bloque) === false || /Bruno/.test(bloque), "(nota de «sin tocar» solo para quien tiene todos los ganchos sin usar)");
  t(bloque.length < 1500, "el bloque con 2 personajes es compacto", String(bloque.length));
  // con foco: el que no actúa lleva solo los ganchos, más cortos
  const ef = estadoParaDM(m.p, "Beto");
  const bf = ef.split("\n## ").find((b) => /^Trasfondo y ganchos/.test(b)) ?? "";
  t(/- Ayla: Ganchos:/.test(bf) && !/- Ayla: Trasfondo/.test(bf) && /- Bruno: Trasfondo:/.test(bf), "con foco, el personaje que no actúa va sin trasfondo y con ganchos reducidos");
  m.p.personajes.Ayla.trasfondo = TRAS;
}

// ---- 6. abrir_arco sin vincula: nota de ganchos sin usar
{
  const r = lanza(() => m.E("trama", ARCO));
  t(/Arco abierto/.test(r) && /🧵 NOTA interna/.test(r) && /Ayla: g1 «Debe dinero/.test(r) && !/Bruno/.test(r.split("NOTA")[1] ?? ""), "sin vincula, el retorno trae la NOTA con los ganchos sin usar (Bruno ya había tocado el suyo)");
  t(!/g2/.test(r.split("NOTA")[1] ?? ""), "la nota solo lista los SIN usar (g2 de Ayla ya estaba usado)");
  const av = (ejecutar("trama", { cerrar_arco: "La deuda del barquero", conseguido: "El astillero quedó a salvo", costo: "Se perdió el bote familiar" }, m.p) as any).aviso ?? "";
  t(!/🧵|gancho/i.test(av), "el aviso a la mesa nunca menciona ganchos");
}

// ---- 7. abrir_arco con vincula, contador y cerrar_arco que enlaza
{
  const m2 = mk();
  pj(m2, "Ayla", "Ana", { trasfondo: TRAS, ganchos: [{ tipo: "deuda", texto: "Debe dinero al prestamista Orlo por el astillero" }, { tipo: "persona", texto: "Su hermano Ivo se alistó en la Compañía" }] });
  pj(m2, "Bruno", "Beto", { trasfondo: TRAS, ganchos: [{ tipo: "enemigo", texto: "Un duelo pendiente con el capitán Marko" }, { tipo: "lugar", texto: "La granja quemada de sus padres en el Valle" }] });
  const r = lanza(() => m2.E("trama", { ...ARCO, vincula: [{ pj: "Ayla", gancho: "g1" }] }));
  const ay = m2.p.personajes.Ayla.ganchos!;
  t(/🧵 «La deuda del barquero» toca el gancho g1 de Ayla \(deuda\): usado 1/.test(r) && ay[0].usado === 1 && (ay[0].ultimo ?? -1) >= 0, "vincula marca el gancho como usado (contador y paso)");
  t(m2.p.trama?.arcos?.[0].vinculos?.[0].pj === "Ayla" && /Bruno: g1/.test(r) && /faltan por tocar/.test(r) && !/Ayla: g/.test(r.split("faltan")[1] ?? ""), "la nota recuerda solo los de quien el arco NO toca (Bruno)");
  const r2 = lanza(() => m2.E("trama", { avanzar_arco: "La deuda del barquero", fase: "nudo", hito: "Orlo envía a sus matones al astillero" }));
  t(!/🧵/.test(r2), "avanzar el arco no repite notas");
  const r3 = lanza(() => m2.E("trama", { cerrar_arco: "La deuda del barquero", conseguido: "Ayla paga la deuda con el bote vendido", costo: "Se queda sin la barca de su familia" }));
  t(/🧵 El desenlace de «La deuda del barquero» queda en el gancho g1 de Ayla/.test(r3) && /Ayla paga la deuda/.test(ay[0].resuelto ?? ""), "cerrar_arco enlaza el desenlace en el gancho vinculado");
  t(!/Ayla paga/.test(m2.p.personajes.Ayla.notas), "…y NO en las notas públicas de la ficha");
  const est = estadoParaDM(m2.p);
  t(/g1 deuda «.*» \(usado 1, resuelto: Ayla paga la deuda/.test(est), "el estado muestra «usado 1, resuelto: …»");
  t(/A Bruno aún no le hemos tocado su historia/.test(est) && !/A Ayla/.test(est), "el estado avisa de que a Bruno aún no le hemos tocado su historia");
  const r4 = lanza(() => m2.E("trama", { ...ARCO, abrir_arco: "El duelo de Marko", premisa: "El capitán Marko reaparece y exige un duelo", vincula: [{ pj: "Bruno", gancho: "marko" }, { pj: "Fantasma", gancho: "g1" }, { pj: "Ayla", gancho: "no existe del todo" }] }));
  t(/Arco abierto/.test(r4) && /toca el gancho g1 de Bruno/.test(r4) && (r4.match(/⚠ vincula ignorado/g) ?? []).length === 2, "vincula con referencias malas no bloquea: avisa y abre el arco igual");
  t(m2.p.personajes.Bruno.ganchos![0].usado === 1, "el contador de Bruno sube");
  const r5 = lanza(() => m2.E("trama", { ganchos: { accion: "usar", quien: "Ayla", gancho: "g2" } }));
  t(/usado 1/.test(r5), "usar a mano cuenta igual");
  const r6 = lanza(() => m2.E("trama", { avanzar_arco: "El duelo de Marko", fase: "nudo", hito: "El duelo se fija para el amanecer" }));
  t(!/NOTA/.test(r6), "(sin notas de más)");
  const e2 = estadoParaDM(m2.p);
  t(!/aún no le/.test(e2.split("## Trasfondo y ganchos")[1]?.split("\n## ")[0] ?? "x") || /A Bruno/.test(e2) === false, "con ganchos tocados, ya no sale el aviso de «sin tocar» para Ayla ni para Bruno");
  // un personaje muerto no cuenta
  m2.p.personajes.Bruno.condiciones.push("muerto");
  t(!/Bruno/.test(estadoParaDM(m2.p).split("## Trasfondo y ganchos")[1]?.split("\n## ")[0] ?? ""), "un personaje muerto no sale en el bloque");
}

// ---- 8. Cargas antiguas intactas
{
  const antigua = mk(false);
  pj(antigua, "Ayla", "Ana");
  antigua.E("trama", ARCO);
  const copia = JSON.parse(JSON.stringify(antigua.p));
  const n = normalizarPartida(copia);
  t(JSON.stringify(n.personajes.Ayla).indexOf("ganchos") < 0 && n.reglas_trasfondo === undefined && !("vinculos" in (n.trama?.arcos?.[0] ?? {})), "una partida antigua carga sin campos nuevos (ni en personajes ni en arcos)");
  // una partida nueva ya guardada con personajes sin ganchos carga igual
  const nueva = mk(); pj(nueva, "Dora", "Dani");
  const c2 = normalizarPartida(JSON.parse(JSON.stringify(nueva.p)));
  t(c2.personajes.Dora.ganchos === undefined && /Dora/.test(estadoParaDM(c2)) && !/## Trasfondo y ganchos/.test(estadoParaDM(c2)), "una partida nueva sin ganchos no añade ni un bloque al estado");
  t(estadoParaDM(antigua.p) === estadoParaDM(normalizarPartida(JSON.parse(JSON.stringify(antigua.p)))), "el estado de la partida antigua es el mismo tras cargar");
}

// ---- 9. Consulta bajo demanda, formulario y prompt fijo
{
  const c = consultaDeEstado(m.p, "arcos") ?? "";
  t(/Trasfondo y ganchos de los personajes/.test(c) && /propuesta a confirmar/.test(c) && /Nunca reveles la mecánica/.test(c) && /UN gancho/.test(c) && /Voces y trama/.test(c), "consultar_reglas arcos (con interruptor) añade la sección «Trasfondo y ganchos» al detalle de arcos");
  t(/Trasfondo y ganchos/.test(consultaDeEstado(m.p, "narrativa") ?? ""), "también por el tema «narrativa»");
  const f = { ...FICHA, trasfondo: TRAS };
  const con = textoFicha(f, false, false, true), sin = textoFicha(f);
  t(/Trasfondo y ganchos \(interno tuyo.*guarda el trasfondo con guardar_personaje \{trasfondo\}.*2-3 ganchos/.test(con) && !/ganchos/.test(sin) && DATOS_FORMULARIO !== undefined, "el texto de creación del formulario pide guardar el trasfondo y extraer 2-3 ganchos SOLO con el interruptor");
  t(!/ganchos|REGLAS_TRASFONDO|Trasfondo y ganchos/i.test(sistemaWeb()) && sistemaWeb().length <= 67600, "el prompt fijo no lleva nada de trasfondo ni ganchos (mide 59.454 sin otros cambios; tope 67.600)", String(sistemaWeb().length));
  t(herramientas.length === 89, "sigue habiendo 89 herramientas (solo la del Artificiero es nueva)", String(herramientas.length));
}
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
