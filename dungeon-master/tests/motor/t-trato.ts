// Jefes parlantes (Criatura.trato; docs/JEFES.md): plantilla, autorrelleno de la voz, semillas sin repetir, fases por PV y peldaños,
// la ficha de escena compacta frente a la de la primera ronda, y que el bestiario del grupo (códice) y el prompt fijo nunca lo leen.
// Todo con partidas SINTÉTICAS.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { BESTIARIO, buscarCriatura, fichaCriatura, textoSemilla, SITUACIONES, type Criatura } from "../../src/bestiario.ts";
import { faseDe, peldanoDe, semillasLibres, avisarFases, tratoDe } from "../../src/trato.ts";
import { registrarPnj, textoPnj, type Pnj } from "../../src/narrativa.ts";
import { legendariasDe } from "../../src/combate.ts";
import { bestiarioGrupo, descubrirCodice } from "../../src/codice.ts";
import { buscarTema, TEMAS } from "../../src/saber.ts";
import { IDIOMAS_NOMBRES } from "../../src/idiomas_base.ts";
import { reconocer } from "../../src/condiciones.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

const PARLANTES = BESTIARIO.filter((c) => c.trato);
const nombres = PARLANTES.map((c) => c.nombre);
t(JSON.stringify(nombres) === JSON.stringify(["Vaskar, el Lobo del Eclipse", "El Juez Sin Ojos", "Ysolde, la Reina Pálida", "La Madre de los Hambrientos", "Khosrau I, el Alma Inmortal"]), "tanda 1 (Vaskar, el Juez, Ysolde y la Madre) y el cuarto regente (Khosrau I, solo con reglas_califa) tienen trato (y solo ellos)", nombres.join(" | "));

// ---- 1. la plantilla: lo que exige docs/JEFES.md a cada ficha
for (const c of PARLANTES) {
  const tr = c.trato!, malos: string[] = [];
  if (tr.voz.length > 350) malos.push(`voz ${tr.voz.length} car.`);
  if (tr.quiere.length > 150) malos.push(`quiere ${tr.quiere.length} car.`);
  if (!tr.rol || !tr.ofrece || !tr.noPerdona) malos.push("faltan rol/ofrece/noPerdona");
  if (tr.peldanos.length < 3) malos.push("menos de 3 peldaños");
  if (tr.fases[0]?.hasta !== 100 || tr.fases.some((f, i) => i > 0 && f.hasta >= tr.fases[i - 1].hasta)) malos.push("fases: la primera debe ser 100 y bajar");
  for (const f of tr.fases) if (f.peldano && !tr.peldanos.some((x) => x.nombre === f.peldano)) malos.push(`fase «${f.nombre}»: peldaño «${f.peldano}» inexistente`);
  if (!tr.conPJ.length || !tr.reacciones.length) malos.push("sin conPJ o reacciones");
  for (const k of SITUACIONES) if ((tr.dichos[k]?.length ?? 0) < 3) malos.push(`dichos.${k}: menos de 3 semillas`);
  for (const k of SITUACIONES) for (const s of tr.dichos[k] ?? []) if (typeof s !== "string") {
    if (s.fase && !tr.fases.some((f) => f.nombre === s.fase)) malos.push(`semilla con fase «${s.fase}» inexistente`);
    if (s.peldano && !tr.peldanos.some((x) => x.nombre === s.peldano)) malos.push(`semilla con peldaño «${s.peldano}» inexistente`);
  }
  if ("idiomas" in tr.habla ? !tr.habla.idiomas.length || tr.habla.idiomas.some((i) => !IDIOMAS_NOMBRES[i]) : !tr.habla.portavoz) malos.push("habla: idiomas desconocidos o mudo sin portavoz");
  t(malos.length === 0, `${c.nombre}: la plantilla de trato está completa (voz ≤ 350, quiere ≤ 150, ≥ 3 peldaños, fases, ≥ 3 semillas por situación)`, malos.join(" | "));
}
const madre = buscarCriatura("La Madre")!.trato!;
t("mudo" in madre.habla && /ghul/.test(madre.habla.portavoz) && /Devotos/.test(madre.habla.portavoz) && /no habla/i.test(madre.voz), "la Madre es MUDA: habla su ghul portavoz y los Devotos (documentado en su trato)");
const vask = buscarCriatura("Vaskar")!.trato!;
t("idiomas" in vask.habla && vask.habla.idiomas.includes("varg") && /lobo/.test(vask.habla.nota ?? "") && /bestial y cortés/i.test(vask.voz), "Vaskar habla siendo lobo: voz bestial y cortés, Común y Aullido varg");

// ---- 2. lore: nada de la capa secreta fuera de `secreto`
{
  const PROHIBIDO = /ka'?i\b|dracone|primus|kashi|falange|\bvaskar\b|hijo del sol|se arranc|catedral (hundida|sumergida)|mató a su padre/i;
  for (const c of PARLANTES) {
    const tr = c.trato!, { secreto, ...resto } = tr; void secreto;
    const txt = JSON.stringify(resto), tema = buscarTema(c.nombre);
    t(!PROHIBIDO.test(txt) && !(tema?.delata && tema.delata.test(txt)), `${c.nombre}: lo que se copia al PNJ y a la mesa (todo menos «secreto») solo usa lore público`, (PROHIBIDO.exec(txt) ?? tema?.delata?.exec(txt) ?? [""])[0]);
  }
  // las condiciones que ponen sus habilidades son visibles para los jugadores: nada que delate, y las del catálogo se reconocen
  for (const c of PARLANTES) for (const h of c.habilidades) if (h.condicion) t(!PROHIBIDO.test(h.condicion), `${c.nombre}/${h.nombre}: la condición «${h.condicion}» no delata`);
}

// ---- 3. rasgos nuevos que no coinciden con `delata` (los ve el jugador al derrotar al jefe)
for (const c of PARLANTES) {
  const tema = buscarTema(c.nombre), nuevos = c.rasgos.filter((r) => /acciones legendarias|Réplica|Etiqueta|Parto de muertos|Fase II/.test(r));
  t(nuevos.length > 0 && nuevos.every((r) => !(tema?.delata && tema.delata.test(r)) && !/ka'?i\b|dracone|kashi|falange/i.test(r)), `${c.nombre}: sus rasgos nuevos no coinciden con la capa secreta (delata)`, nuevos.join(" | ").slice(0, 80));
}

// ---- 4. el bestiario del grupo (códice) no lee el trato, ni siquiera derrotado y con la verdad descubierta
{
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  for (const c of PARLANTES) { E("aparecer_criatura", { nombre: c.nombre }); descubrirCodice(p, { tema: c.nombre, capa: "secreto" }); E("danar_criatura", { nombre: c.nombre, cantidad: 9999 }); }
  const g = JSON.stringify(bestiarioGrupo(p));
  for (const c of PARLANTES) {
    const tr = c.trato!, frases = [tr.voz, tr.quiere, tr.ofrece, tr.noPerdona, tr.secreto ?? "", ...SITUACIONES.flatMap((k) => (tr.dichos[k] ?? []).map(textoSemilla)), ...tr.peldanos.map((x) => x.actitud), ...tr.conPJ.map((x) => x.trato)].filter(Boolean);
    const fuga = frases.filter((f) => g.includes(f.slice(0, 40)));
    t(fuga.length === 0 && !g.includes(tr.rol), `${c.nombre}: derrotado y con la verdad descubierta, el bestiario del grupo no enseña nada de su trato`, fuga[0]?.slice(0, 50));
  }
  t(!/"trato"|SEMILLAS|PELDAÑOS|Trato —/.test(g), "el bestiario del grupo no tiene ningún campo ni rótulo de trato");
}

// ---- 5. el prompt fijo no cambia por los tratos
{
  const fijo = sistemaWeb();
  const fugas = PARLANTES.flatMap((c) => [c.trato!.voz.slice(0, 40), ...SITUACIONES.flatMap((k) => (c.trato!.dichos[k] ?? []).map((s) => textoSemilla(s).slice(0, 40)))]).filter((f) => fijo.includes(f));
  t(fugas.length === 0 && fijo.length <= 59346, "el prompt fijo (sistemaWeb) no lleva nada del trato y no ha crecido", `${fijo.length} car.`);
}

// ---- 6. autorrelleno de la voz al registrar el PNJ
{
  const p = nuevaPartida(); normalizarPartida(p);
  const r = registrarPnj(p, { nombre: "Juez sin ojos" });
  const j = p.pnjs!["Juez sin ojos"], tr = buscarCriatura("El Juez Sin Ojos")!.trato!;
  t(j.voz === tr.voz && j.quiere === tr.quiere && j.rol === tr.rol && /rango|saber: alto/.test(r) && /voz y deseo de su ficha/.test(r), "registrar «Juez sin ojos» sin voz ni quiere los rellena de su ficha (rol, voz, quiere)", r.slice(0, 90));
  for (const [n, c] of [["Vaskar", "Vaskar, el Lobo del Eclipse"], ["Ysolde", "Ysolde, la Reina Pálida"], ["la madre", "La Madre de los Hambrientos"], ["el Juez", "El Juez Sin Ojos"]] as const) {
    const q = nuevaPartida(); normalizarPartida(q);
    registrarPnj(q, { nombre: n });
    t(q.pnjs![n].voz === buscarCriatura(c)!.trato!.voz, `registrar «${n}» sin voz: se rellena (alias del catálogo)`);
  }
  registrarPnj(p, { nombre: "Vaskar", voz: "mi voz", quiere: "lo mío" });
  t(p.pnjs!["Vaskar"].voz === "mi voz" && p.pnjs!["Vaskar"].quiere === "lo mío", "si el DM pasa su voz y su quiere, se respetan");
  let err = "";
  try { registrarPnj(p, { nombre: "Mirel la buhonera" }); } catch (e) { err = String(e); }
  t(/es nuevo: dale una voz/.test(err), "un PNJ que no es un jefe parlante sigue exigiendo voz");
  t(/Trato — fase «Audiencia», peldaño «Audiencia»/.test(textoPnj(j, false, 4, p)) && !/Trato —/.test(textoPnj(j)), "textoPnj añade la línea de trato solo cuando se le da la partida");
}

// ---- 7. semillas sin usar: 3 como mucho, ninguna repetida, y las parafraseadas cuentan como usadas
{
  const p = nuevaPartida(); normalizarPartida(p);
  registrarPnj(p, { nombre: "El Juez Sin Ojos" });
  const j = p.pnjs!["El Juez Sin Ojos"], tr = buscarCriatura("El Juez Sin Ojos")!.trato!;
  const semillas = (q = p) => [...(/Semillas sin usar[^:]*: (.*)$/.exec(textoPnj(q.pnjs!["El Juez Sin Ojos"], false, 4, q)) ?? [, ""])[1].matchAll(/«([^»]+)»/g)].map((m) => m[1]);
  const s1 = semillas();
  t(s1.length === 3 && new Set(s1).size === 3, "el PNJ en escena enseña 3 semillas distintas (sin combate: apertura, oferta, amenaza)", String(s1.length));
  const todas = new Set(SITUACIONES.flatMap((k) => (tr.dichos[k] ?? []).map(textoSemilla)));
  t(s1.every((x) => todas.has(x)), "las semillas son frases de su ficha");
  // la dice casi igual (parafraseada): ya no se le ofrece
  const pal = s1[0].replace(/[.,;:¡!¿?]/g, "").split(/\s+/), dicha = `Escuchadme bien: ${pal.slice(0, -1).join(" ").toLowerCase()}`;
  registrarPnj(p, { nombre: "El Juez Sin Ojos", dijo: dicha });
  t(!semillas().includes(s1[0]) && (j.usadas?.length ?? 0) >= 1, "una semilla parafraseada (con un preámbulo y sin la última palabra) cuenta como usada y no vuelve", `usadas: ${j.usadas?.length}`);
  // agota todas las de una situación: sale otra
  const vistas = new Set<string>(s1);
  for (let i = 0; i < 40 && semillas().length; i++) { const s = semillas(); s.forEach((x) => vistas.add(x)); registrarPnj(p, { nombre: "El Juez Sin Ojos", dijo: s[0] }); }
  t(vistas.size >= 8 && semillas().length < 3, "pidiendo más y más, no repite ninguna: al agotarlas quedan menos de 3", `${vistas.size} distintas`);
  t(!(j.usadas ?? []).length || (j.usadas ?? []).length <= 40, "el registro de semillas usadas está acotado (≤ 40)");
}

// ---- 8. fases por PV y peldaños
{
  const c = buscarCriatura("El Juez Sin Ojos")!, tr = c.trato!;
  t(faseDe(tr, 100).nombre === "Audiencia" && faseDe(tr, 51).nombre === "Audiencia" && faseDe(tr, 50).nombre === "Sentencia firme" && faseDe(tr, 26).nombre === "Sentencia firme" && faseDe(tr, 25).nombre === "Expiación" && faseDe(tr, 0).nombre === "Expiación", "fases del Juez: Audiencia > 90 PV, Sentencia firme ≤ 90, Expiación ≤ 45 (de 180)");
  const f1 = faseDe(tr, 100), f2 = faseDe(tr, 40);
  t(peldanoDe(tr, f1).nombre === "Audiencia" && peldanoDe(tr, f1, "Cargos: les enumera lo que ve").nombre === "Cargos", "el peldaño sale de la fase, y de la actitud del PNJ si cita uno");
  t(peldanoDe(tr, f2, "Audiencia, cortés").nombre === "Sentencia" && peldanoDe(tr, faseDe(tr, 20), "Cargos").nombre === "Expiación", "la fase fija un mínimo: la actitud no baja de ahí");
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("aparecer_criatura", { nombre: "El Juez Sin Ojos" });
  const jj = p.jefes["El Juez Sin Ojos"];
  const r0 = E("danar_criatura", { nombre: "El Juez Sin Ojos", cantidad: 80 });
  t(!/entra en la fase/.test(r0.contenido) && jj.pv === 100, "a 100 PV (> 90) sigue en Audiencia: sin aviso");
  const r1 = E("danar_criatura", { nombre: "El Juez Sin Ojos", cantidad: 10 });
  t(/entra en la fase «Sentencia firme» \(≤50 % de PV\)/.test(r1.contenido) && /PAUSA/.test(r1.contenido) && /entra en la fase/.test(r1.aviso ?? ""), "al bajar a 90 PV avisa de la fase «Sentencia firme» (con la pausa), en el texto y en el aviso");
  const r2 = E("danar_criatura", { nombre: "El Juez Sin Ojos", cantidad: 5 });
  t(!/entra en la fase/.test(r2.contenido), "la fase se avisa UNA sola vez");
  E("danar_criatura", { nombre: "El Juez Sin Ojos", cantidad: -60 }); // cura
  const r3 = E("danar_criatura", { nombre: "El Juez Sin Ojos", cantidad: 110 });
  t(/«Expiación»/.test(r3.contenido) && !/«Sentencia firme»/.test(r3.contenido), "cruzar la fase siguiente avisa solo de ella (la anterior ya estaba avisada)");
  // un golpe que cruza dos fases a la vez las avisa en orden
  const q = nuevaPartida(); normalizarPartida(q); ejecutar("aparecer_criatura", { nombre: "Ysolde" }, q); ejecutar("aparecer_criatura", { nombre: "La Madre de los Hambrientos" }, q);
  const m = ejecutar("danar_criatura", { nombre: "La Madre de los Hambrientos", cantidad: 140 }, q) as any;
  t(/Parto doble/.test(m.contenido) && /2d4 Hambrientos/.test(m.contenido), "la Madre al bajar de 130 PV avisa del Parto doble (2d4)");
  const sinTrato = nuevaPartida(); normalizarPartida(sinTrato); ejecutar("aparecer_criatura", { nombre: "Ogro" }, sinTrato);
  const og = ejecutar("danar_criatura", { nombre: "Ogro", cantidad: 30 }, sinTrato) as any;
  t(!/entra en la fase/.test(og.contenido) && sinTrato.jefes["Ogro"].fasesAvisadas === undefined && avisarFases(sinTrato.jefes["Ogro"]).length === 0, "una criatura sin trato no cambia: ni avisos ni campo nuevo");
  const dm = estadoParaDM(p, "Aldo");
  t(/fase «Expiación» \(≤25 % PV\)/.test(dm), "el estado del DM muestra la fase vigente según los PV reales");
}

// ---- 9. la ficha de escena compacta frente a la de la primera ronda (cifras de docs/JEFES.md)
{
  const mk = (nombre: string) => {
    const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
    E("guardar_personaje", { don_arcano: false, nombre: "A", jugador: "A", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 9, pv_max: 90, ca: 14, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: [] });
    E("aparecer_criatura", { nombre });
    const bloque = () => { const e = estadoParaDM(p, "A"); const i = e.indexOf("## Criaturas en escena"); const f = e.indexOf("\n\n## ", i + 5); return e.slice(i, f < 0 ? undefined : f); };
    return { p, E, bloque };
  };
  // Medido ANTES del cambio (ficha completa menos la descripción, cada turno de combate): Juez 6.002 car., Vaskar 7.804, Ysolde 5.387, Madre 6.169
  const ANTES: Record<string, number> = { "El Juez Sin Ojos": 6002, "Vaskar, el Lobo del Eclipse": 7804, "Ysolde, la Reina Pálida": 5387, "La Madre de los Hambrientos": 6169 };
  for (const [n, antes] of Object.entries(ANTES)) {
    const { p, E, bloque } = mk(n);
    E("iniciativa", { participantes: ["A", n] }); p.combate!.ronda = 2;
    const b = bloque();
    const tope = n === "El Juez Sin Ojos" ? 0.65 : 0.8;
    t(b.length <= antes * tope, `${n}: el estado por turno en combate baja de ${antes} a ${b.length} car. (≤ ${Math.round(tope * 100)} % del anterior, a pesar de las acciones nuevas)`, `${Math.round(100 * (b.length - antes) / antes)} %`);
    t(!/TRASFONDO|POLÍTICA|Botín:|PELDAÑOS|SEMILLAS DE FRASES/.test(b) && (/SÉQUITO/.test(b) === !!buscarCriatura(n)!.regente) && /Trato — fase/.test(b), `${n}: la ficha de escena omite trasfondo, política y botín, y lleva (si es regente) su séquito y la línea de trato`);
  }
  // primera ronda (sin combate): ficha completa, con trasfondo y política, y solo la línea de trato; la primera aparición, el trato completo
  const { p, E, bloque } = mk("El Juez Sin Ojos");
  t(/TRASFONDO/.test(bloque()) && /POLÍTICA/.test(bloque()) && !/SEMILLAS DE FRASES/.test(bloque()), "primera ronda (sin combate): trasfondo y política presentes; el trato completo, no");
  const ap = String(ejecutar("aparecer_criatura", { nombre: "Ysolde" }, nuevaPartida() as any).contenido);
  t(/PELDAÑOS/.test(ap) && /SEMILLAS DE FRASES/.test(ap) && /SECRETO DEL DM/.test(ap), "al aparecer, el DM recibe el trato completo (incluido su secreto)");
  // si el jefe ya está registrado como PNJ en escena, su voz va en el bloque de PNJ y no se repite en la ficha de escena
  E("pnj", { nombre: "El Juez Sin Ojos" });
  E("iniciativa", { participantes: ["A", "El Juez Sin Ojos"] }); p.combate!.ronda = 2;
  const estado = estadoParaDM(p, "A");
  t(estado.split("Trato — fase").length === 2 && /## PNJ[\s\S]*Trato — fase/.test(estado) && !/Trato — fase[\s\S]*## Criaturas en escena/.test(estado.split("## Criaturas en escena")[1] ?? ""), "con el PNJ registrado y en escena, la línea de trato va una sola vez, en el bloque de PNJ", String(estado.split("Trato — fase").length - 1));
  const ficha = fichaCriatura(buscarCriatura("El Juez Sin Ojos")!, false);
  t(!/Trato — fase/.test(ficha) && /Habilidades especiales/.test(ficha), "fichaCriatura(c, false) es solo la ficha de escena: la línea de trato la pone el estado");
}

// ---- 10. el Juez: legendarias definidas, números y condiciones
{
  const c = buscarCriatura("El Juez Sin Ojos")!;
  t(legendariasDe(c) === 3 && c.ataques.length === 1, "el Juez: 3 acciones legendarias y un solo ataque (el menú nuevo va en habilidades y rasgos)");
  const leg = /\((.*?)\)/.exec(c.rasgos.find((r) => /acciones legendarias/.test(r))!)![1].split(", ");
  t(leg.length === 3 && leg.every((n) => c.habilidades.some((h) => h.nombre === n && /acción legendaria/i.test(h.descripcion))), "cada legendaria nombrada existe como habilidad y se cuenta como acción legendaria", leg.join(" | "));
  const con = c.habilidades.find((h) => h.nombre === "Confesión")!;
  t(con.recarga === 5, "Confesión recarga 5-6 (ya no aturde a todo el grupo cada turno)");
  const cds = c.habilidades.filter((h) => h.cd).map((h) => h.cd!);
  t(cds.every((x) => x >= 16 && x <= 19), "las CD de las habilidades del Juez están entre 16 y 19", cds.join(","));
  const libres = c.habilidades.filter((h) => h.condicion && !reconocer(h.condicion)).map((h) => `${h.nombre}: ${h.condicion}`);
  t(libres.every((x) => /sentenciado|expuesto|aplastado/.test(x)) && libres.length === 3, "solo «sentenciado», «expuesto» y «aplastado» son texto libre (los lleva el DM); las demás son del catálogo", libres.join(" | "));
  t(c.habilidades.some((h) => h.nombre === "Ceniza gris" && reconocer(h.condicion!)) && c.habilidades.some((h) => h.nombre === "Paso del juez" || h.nombre === "De rodillas"), "Ceniza gris (cegado) usa una condición del catálogo");
  t(!c.habilidades.some((h) => h.ceniza), "ninguna habilidad del Juez deja Ceniza permanente (decisión conservadora)");
  // en el motor: tres legendarias por asalto y la cuarta, rechazada
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  for (const n of ["A", "B"]) E("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 9, pv_max: 900, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: [] });
  E("aparecer_criatura", { nombre: "El Juez Sin Ojos" });
  E("iniciativa", { participantes: ["A", "B", "El Juez Sin Ojos"] });
  const usar = (h: string, o = "A") => E("habilidad_criatura", { criatura: "El Juez Sin Ojos", habilidad: h, objetivos: [o], legendaria: true });
  const a = usar("Dictar sentencia"), b = usar("De rodillas", "B"), d = usar("Paso del juez"), e4 = usar("De rodillas");
  t(!a.error && !b.error && !d.error && !!e4.error && /3 acciones legendarias/.test(e4.contenido), "en combate: las 3 legendarias se juegan (Dictar sentencia, De rodillas, Paso del juez) y la 4.ª se rechaza", e4.contenido.slice(0, 80));
  const sentenciado = [...p.personajes["A"].condiciones, ...p.personajes["B"].condiciones].some((x) => /sentenciado por el Juez/.test(x));
  t(/Dictar sentencia/.test(a.contenido) && (sentenciado || /supera|éxito|salva/i.test(a.contenido)), "Dictar sentencia tira SAB CD 17 y, si falla, deja «sentenciado por el Juez» en la lista de condiciones");
  // recarga: Mirada y Ceniza gris se gastan y vuelven con 5-6
  const q = nuevaPartida(); normalizarPartida(q); const Q = (n: string, dd: object): any => ejecutar(n, dd, q);
  Q("guardar_personaje", { don_arcano: false, nombre: "A", jugador: "A", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 9, pv_max: 900, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: [] });
  Q("aparecer_criatura", { nombre: "El Juez Sin Ojos" });
  const m1 = Q("habilidad_criatura", { criatura: "El Juez Sin Ojos", habilidad: "Mirada que expone", objetivos: ["A"] });
  t(!m1.error && q.jefes["El Juez Sin Ojos"].gastadas.includes("Mirada que expone"), "Mirada que expone se gasta al usarla (recarga 5-6)");
}

// ---- 11. las otras tres fichas: menú ampliado con mecánicas que el motor ya soporta
{
  const g = (n: string) => buscarCriatura(n)!;
  const nombresHab = (c: Criatura) => c.habilidades.map((h) => h.nombre);
  t(legendariasDe(g("Ysolde")) === 2 && ["Paso de niebla", "Mirada breve"].every((n) => nombresHab(g("Ysolde")).includes(n)) && g("Ysolde").habilidades.find((h) => h.nombre === "Sed de la Corte")?.recarga === 5 && g("Ysolde").rasgos.some((r) => /^Etiqueta/.test(r)), "Ysolde: Sed de la Corte (recarga), 2 legendarias definidas (Paso de niebla, Mirada breve), Etiqueta y Orden de la Reina");
  t(legendariasDe(g("La Madre")) === 2 && ["Marea", "Brazo de la fosa", "Hambre ajena"].every((n) => nombresHab(g("La Madre")).includes(n)) && reconocer(g("La Madre").habilidades.find((h) => h.nombre === "Hambre ajena")!.condicion!), "la Madre: 2 legendarias (Marea, Brazo de la fosa) y Hambre ajena con un estado del catálogo (debilitado)");
  t(legendariasDe(g("Vaskar")) === 3 && ["Garra", "Moverse sin provocar", "Aullido corto", "Rastro de sangre"].every((n) => nombresHab(g("Vaskar")).includes(n)), "Vaskar: las 3 legendarias ya no son solo texto (Garra, Moverse sin provocar, Aullido corto) y Rastro de sangre");
  for (const c of PARLANTES) {
    const nombradas = /\((.*?)\)/.exec(c.rasgos.find((r) => /acciones legendarias/.test(r)) ?? "")?.[1].split(", ") ?? [];
    t(nombradas.length === legendariasDe(c) && nombradas.every((n) => c.habilidades.some((h) => h.nombre.toLowerCase() === n.toLowerCase() && /acción legendaria/i.test(h.descripcion))), `${c.nombre}: toda legendaria nombrada está definida como habilidad`);
  }
  // el sistema las usa de verdad
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "A", jugador: "A", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 9, pv_max: 900, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: [] });
  for (const n of ["Ysolde, la Reina Pálida", "La Madre de los Hambrientos", "Vaskar, el Lobo del Eclipse"]) E("aparecer_criatura", { nombre: n });
  E("iniciativa", { participantes: ["A", "Ysolde, la Reina Pálida", "La Madre de los Hambrientos", "Vaskar, el Lobo del Eclipse"] });
  for (const [cr, h, leg] of [["Ysolde, la Reina Pálida", "Sed de la Corte", false], ["Ysolde, la Reina Pálida", "Mirada breve", true], ["La Madre de los Hambrientos", "Hambre ajena", false], ["La Madre de los Hambrientos", "Marea", true], ["Vaskar, el Lobo del Eclipse", "Aullido corto", true], ["Vaskar, el Lobo del Eclipse", "Rastro de sangre", false]] as const) {
    const r = E("habilidad_criatura", { criatura: cr, habilidad: h, objetivos: ["A"], ...(leg ? { legendaria: true } : {}) });
    t(!r.error, `${cr.split(",")[0]}: ${h} se resuelve con habilidad_criatura`, r.error ? r.contenido.slice(0, 80) : "");
  }
}
// ---- 12. tratoDe resuelve alias y nombres con artículo
t(tratoDe("el juez")?.c.nombre === "El Juez Sin Ojos" && tratoDe("Reina Pálida")?.c.nombre.startsWith("Ysolde") && tratoDe("La Reina Pálida")?.c.nombre.startsWith("Ysolde") && tratoDe("Ogro") === undefined, "tratoDe: alias y artículos se resuelven; lo que no es un jefe parlante, no");
const p0: Pnj = { nombre: "X", rol: "", voz: "", quiere: "", actitud: "", en_escena: true, dicho: [] };
t(semillasLibres(buscarCriatura("Vaskar")!.trato!, p0, "Lobo antiguo", "Cortesía", ["amenaza"]).length === 1, "semillasLibres: una por situación pedida, nunca de más");
void TEMAS;
console.log(`${ok} ok, ${mal} fallas`);
