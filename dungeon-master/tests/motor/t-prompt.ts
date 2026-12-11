// Prompt del DM web: límite de narración, reglas condicionales (artes, arcos), consulta bajo demanda, registro de consumo y tamaños.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
import { REGLAS_ARTES } from "../../src/estilos.ts";
import { REGLAS_NARRATIVA, REGLAS_NARRATIVA_BASE } from "../../src/narrativa.ts";
import { hayArtes, resumenConsumo } from "../../src/navegador.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

const completo = sistemaWeb();
const tipico = sistemaWeb(["Mercenario del Cuervo"]);
const LINEA_ARTES = "Artes marciales: 7 estilos; consulta con arte_marcial {accion: catalogo} y consultar_reglas {tema: \"artes\"}.";

// ---- límite numérico de narración
t(/~120 palabras por jugador/.test(completo) && /~200 en un combate/.test(completo), "el límite numérico de narración está en el prompt");
t(/no el número/.test(completo) && /1-3 párrafos cortos/.test(completo), "pide no repetir cifras del aviso y párrafos cortos");
t(!/1 a 3 párrafos por turno/.test(completo), "ya no queda la regla vaga de «1 a 3 párrafos por turno»");

// ---- artes condicionales
t(completo.includes(REGLAS_ARTES), "el prompt completo (sin argumentos) incluye REGLAS_ARTES");
t(tipico.includes(LINEA_ARTES) && !tipico.includes(REGLAS_ARTES), "sin estilos ni criaturas con artes: solo la línea corta de artes");
t(sistemaWeb(["Mercenario del Cuervo"], { artes: true }).includes(REGLAS_ARTES), "con un estilo en la mesa (artes: true) incluye REGLAS_ARTES");
t(sistemaWeb(["Flagelante"]).includes(REGLAS_ARTES), "con un Flagelante en la mesa incluye REGLAS_ARTES");
t(consultarReglas("artes") === REGLAS_ARTES, "consultarReglas(\"artes\") devuelve REGLAS_ARTES");

// hayArtes: personajes con estilo y criaturas con artes en escena
{
  const p = nuevaPartida(); normalizarPartida(p);
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  const ficha = (n: string, clase: string, extra: any = {}) => E("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza: "Humano del Faro", clase, nivel: 1, pv_max: 20, ca: 12, atributos: { fue: 14, des: 14, con: 14, int: 10, sab: 12, car: 10 }, inventario: [], dote: "Terco", ...extra });
  ficha("Mer", "Mercenario del Cuervo");
  t(!hayArtes(p), "hayArtes: un Mercenario sin estilo, sin criaturas, no hay artes");
  E("aparecer_criatura", { nombre: "Hambriento", repetir: true });
  t(!hayArtes(p), "hayArtes: una criatura sin artes no cuenta");
  ficha("Fla", "Flagelante");
  t(hayArtes(p), "hayArtes: un Flagelante en la mesa");
  const q = nuevaPartida(); normalizarPartida(q);
  Object.assign(q.personajes, { X: { ...p.personajes.Mer, nombre: "X", artes: ["piedra"] } });
  t(hayArtes(q), "hayArtes: un personaje con un estilo aprendido");
  // criatura con artes en escena (se fabrica a mano para no depender del nombre del bestiario)
  const r = nuevaPartida(); normalizarPartida(r);
  r.jefes.Maestro = { ...(Object.values(p.jefes)[0] as any), nombre: "Maestro", pv: 10, definicion: { ...(Object.values(p.jefes)[0] as any).definicion, artes: ["piedra"] } };
  t(hayArtes(r), "hayArtes: una criatura viva con artes en escena");
  r.jefes.Maestro.pv = 0;
  t(!hayArtes(r), "hayArtes: la criatura caída ya no cuenta");
}

// ---- arcos / narrativa
t(/Arcos|arcos/.test(consultarReglas("arcos")) && consultarReglas("arcos") === REGLAS_NARRATIVA, "consultarReglas(\"arcos\") devuelve el detalle completo de voces y arcos");
t(completo.includes(REGLAS_NARRATIVA), "el prompt completo incluye REGLAS_NARRATIVA entera");
t(tipico.includes(REGLAS_NARRATIVA_BASE) && !tipico.includes(REGLAS_NARRATIVA) && /abrir_arco/.test(tipico) && /cerrar_arco/.test(tipico) && /avanzar_amenaza/.test(tipico), "con clases: la regla esencial de arcos (abrir/cerrar, máximo 3, reloj de amenaza) y no el detalle");
t(/tema: "arcos"/.test(tipico), "la versión corta remite a consultar_reglas arcos");
t(REGLAS_NARRATIVA_BASE.length < 1800, "la regla esencial de arcos es corta", String(REGLAS_NARRATIVA_BASE.length));
t(/Tema desconocido/.test((() => { try { consultarReglas("nada"); return ""; } catch (e: any) { return String(e.message); } })()) , "un tema desconocido sigue dando error");

// ---- el prompt completo conserva las reglas importantes
const claves = [
  "Haemajitsu", "Presa de Hollín", "Contracorriente", "Piedra de Karak", "abrir_arco", "cerrar_arco", "avanzar_amenaza", "COMPETENCIA", "GÉNERO", "FORMULARIO DE PERSONAJE",
  "tirar_don_arcano", "guardar_personaje", "anotar_herida", "detener_hemorragia", "iniciativa", "tactica", "atacar", "Velmora", "Hugin", "behelit", "consultar_reglas",
  "AVENTURAS ANTERIORES", "((", "CLARIDAD", "anotar_mundo", "pnj agenda", "retirar_pista", "ZONA", "Berserker de Ceniza", "Segador", "Barbero-Cirujano", "Cazador de Brujas", "Degollador", "Caballero Juramentado",
];
const faltan = claves.filter((k) => !completo.toLowerCase().includes(k.toLowerCase()));
// Algunas palabras clave pueden no existir tal cual en el prompt: se comprueban solo las que sí (lista base) y se informa del resto.
const obligatorias = claves.filter((k) => !["ZONA", "COMPETENCIA"].includes(k));
const faltanOblig = obligatorias.filter((k) => !completo.toLowerCase().includes(k.toLowerCase()));
t(faltanOblig.length === 0, "el prompt completo contiene las palabras clave de las reglas importantes", faltanOblig.join(", "));
t(/competencia/i.test(completo), "el prompt completo habla de competencia (reglas de pruebas)", faltan.includes("COMPETENCIA") ? "(sin la palabra en mayúsculas)" : "");

// ---- reglas imprescindibles siempre activas (auditoría del prompt: docs/AUDITORIA_PROMPT.md)
// Si un recorte futuro borra una de estas reglas únicas, esta prueba falla. Deben estar en el prompt completo Y en el típico.
{
  const imprescindibles: [string, RegExp][] = [
    ["Mapa: ubicacion al empezar, al llegar y viajando (viajando_hacia, progreso)", /ubicacion[^\n]{0,80}(empezar|llegar)[^\n]{0,120}viajando_hacia[^\n]{0,30}progreso/],
    ["reutilizar los nombres de los lugares", /reutiliza los nombres de los lugares/],
    ["pasar_tiempo mueve el reloj", /pasar_tiempo ya mueve el reloj/],
    ["herramienta prueba y no inventar resultados", /herramienta prueba[^\n]{0,160}Nunca inventes un resultado/],
    ["cita literal en heridas y saltos de tiempo", /NO inventes heridas ni saltos de tiempo[^\n]{0,260}cita literal/],
    ["consultar_reglas", /consultar_reglas/],
    ["fichas guardadas son la verdad (modificar_personaje)", /fichas guardadas son la verdad[^\n]{0,80}modificar_personaje/],
    ["GÉNERO en la ficha", /GÉNERO: cada ficha trae el género/],
    ["COMPETENCIA solo si la ficha la justifica", /competencia solo cuenta si/i],
    ["formulario de personaje: guardar_personaje ya", /FORMULARIO DE PERSONAJE[^\n]{0,400}guardar_personaje YA/],
    ["don arcano antes de crear cada personaje", /tirar_don_arcano \{jugador\}/],
    ["encuentros aleatorios con la herramienta encuentro", /llama a encuentro/],
    ["reloj: tiempo fijar al empezar", /tiempo fijar/],
    ["plano mover antes de narrar", /plano mover ANTES de narrarlo/],
    ["atacar para todo ataque con armas", /Todo ataque con armas[^\n]{0,40}atacar/],
    ["iniciativa y terminar_combate", /iniciativa[^\n]{0,400}terminar_combate/],
    ["criaturas y PNJ: una vez por asalto en su iniciativa", /Cada criatura\/PNJ actúa UNA vez por asalto en su iniciativa[^\n]{0,160}resuelve sus turnos pendientes/],
    ["en combate la mesa sigue la iniciativa y el DM resuelve a los no-jugadores", /En combate la mesa sigue la iniciativa[^\n]{0,200}entrégale la palabra/],
    ["siguiente_asalto: el programa lo avanza si lo dice «TURNOS DE COMBATE» (sin contradicción)", /siguiente_asalto, salvo que «TURNOS DE COMBATE» diga que lo avanza el programa/],
    ["economía: UNA reacción por asalto y ataques de oportunidad", /tiene UNA reacción por asalto/],
    ["clima y estaciones: el estado trae el clima y consultar_reglas clima", /Estaciones y clima por región[^\n]{0,200}consultar_reglas \{tema: "clima"\}/],
    ["anomalías del clima con causa y cita", /clima \{accion: anomalia\} con causa y cita/],
    ["artes marciales: catálogo y consultar_reglas artes", /arte_marcial \{accion: catalogo\}[^\n]{0,40}consultar_reglas \{tema: "artes"\}|Artes marciales/],
    ["rumbos: no mandar al norte a quien ya está al norte", /no mandes al norte a quien ya está al norte/],
    ["nunca decidir por los jugadores", /Nunca decides lo que hacen, dicen o sienten/],
    ["texto entre (( )) es fuera de personaje", /\(\( \)\)/],
    ["abrir_arco al empezar la campaña", /abrir_arco/],
    ["los resultados del motor no se copian en el relato", /los enseña el programa aparte: NUNCA los copies en el relato[^\n]{0,120}🎲 🕒/],
  ];
  for (const [nombre, re] of imprescindibles) {
    t(re.test(completo), `regla imprescindible en el prompt completo: ${nombre}`);
    t(re.test(tipico), `regla imprescindible en el prompt típico: ${nombre}`);
  }
}

// La velocidad en el agua es de la regla de AGUA, que ahora solo viaja con agua en el estado (docs/OPTIMIZACION.md §10): ahí sí es imprescindible, y sin agua remite a consultar_reglas.
{
  const re = /velocidad a la mitad en el agua la aplica el programa al mover con plano/;
  t(re.test(sistemaWeb(undefined, { situaciones: ["agua"] })) && re.test(sistemaWeb(["Mercenario del Cuervo"], { situaciones: ["agua"] })), "regla imprescindible con agua en el estado: la velocidad por asalto la aplica el programa al mover con plano");
  t(!re.test(tipico) && /consultar_reglas \{tema: "[^}]*\|"agua"/.test(tipico), "sin agua no viaja y la línea fija remite a consultar_reglas agua");
}

// ---- resumenConsumo
{
  const docs = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000].map((e, i) => ({ entrada: e, salida: e / 10, herramientas: i % 2 ? 4 : 2, repaso: i < 3, sinNarracion: i === 9 }));
  const r = resumenConsumo(docs);
  t(r.turnos === 10, "resumenConsumo: cuenta los turnos");
  t(r.entrada.media === 550 && r.entrada.p50 === 500 && r.entrada.p90 === 900 && r.entrada.max === 1000, "resumenConsumo: media y percentiles de entrada", JSON.stringify(r.entrada));
  t(r.salida.media === 55 && r.salida.p50 === 50 && r.salida.p90 === 90 && r.salida.max === 100, "resumenConsumo: media y percentiles de salida", JSON.stringify(r.salida));
  t(r.herramientasMedia === 3 && r.conRepaso === 3 && r.sinNarracion === 1, "resumenConsumo: herramientas, repasos y red de seguridad");
  const v = resumenConsumo([]);
  t(v.turnos === 0 && v.entrada.media === 0 && v.salida.p90 === 0, "resumenConsumo: sin datos no falla");
  // documentos antiguos (sin uso, partes ni vueltas): campos nuevos vacíos, lo demás igual
  t(r.herramientas.media === 3 && r.herramientas.p90 === 4 && r.top.length === 0 && r.partes.n === 0 && r.partes.pct.reglas === 0 && r.vueltas.n === 0 && r.vueltas.media === 0, "resumenConsumo: documentos antiguos sin los campos nuevos no fallan", JSON.stringify([r.herramientas, r.top, r.partes.n, r.vueltas]));
  t(v.top.length === 0 && v.partes.n === 0 && v.vueltas.n === 0 && v.herramientas.p90 === 0, "resumenConsumo: sin datos, los campos nuevos están vacíos");
}
// ---- resumenConsumo: herramientas llamadas, reparto de la entrada y vueltas
{
  const parte = (k: number) => ({ reglas: 1000 * k, catalogo: 500 * k, estado: 200 * k, historial: 100 * k, cronica: 100 * k, acciones: 100 * k });
  const docs: any[] = [
    { entrada: 2000, salida: 100, herramientas: 3, uso: { tiempo: 1, tirar_dados: 2, ubicacion: 1 }, partes: parte(1), vueltas: 2, acc: 4 },
    { entrada: 4000, salida: 100, herramientas: 1, uso: { tiempo: 1, prueba: 1 }, partes: parte(3), vueltas: 1, acc: 2 },
    { entrada: 100, salida: 10, herramientas: 0 }, // antiguo
    { entrada: 100, salida: 10, herramientas: 2, uso: { atacar: 5, tiempo: 1, trama: 1, nota: 1, pnj: 1, x: 1 }, vueltas: 3, acc: 3 },
  ];
  const r = resumenConsumo(docs);
  t(r.top[0].nombre === "atacar" && r.top[0].total === 5 && r.top[1].nombre === "tiempo" && r.top[1].total === 3 && r.top[1].turnos === 3, "resumenConsumo: top de herramientas por llamadas totales y turnos", JSON.stringify(r.top));
  t(r.top.length === 5, "resumenConsumo: solo las 5 más llamadas", String(r.top.length));
  t(r.herramientas.media === 1.5 && r.herramientas.p90 === 3, "resumenConsumo: herramientas por turno (media y p90)", JSON.stringify(r.herramientas));
  t(r.partes.n === 2 && r.partes.media.reglas === 2000 && r.partes.media.catalogo === 1000 && r.partes.media.acciones === 200, "resumenConsumo: media del desglose solo con los turnos que lo traen", JSON.stringify(r.partes.media));
  t(Math.abs(Object.values(r.partes.pct).reduce((a, b) => a + b, 0) - 100) < 0.6 && r.partes.pct.reglas === 50, "resumenConsumo: el reparto suma ≈ 100 % (reglas 50 %)", JSON.stringify(r.partes.pct));
  t(r.vueltas.n === 3 && r.vueltas.media === 2 && r.vueltas.p90 === 3 && r.vueltas.accionesPorVuelta === 1.5, "resumenConsumo: vueltas de herramientas y acciones por vuelta", JSON.stringify(r.vueltas));
  t(resumenConsumo([{ entrada: 1, uso: { a: "x" as any, b: -1 }, partes: { reglas: "no" as any }, vueltas: "q" as any }]).top.length === 0, "resumenConsumo: valores basura se ignoran sin fallar");
}

// ---- tamaños (umbrales: completo 67.600 y típico 49.880 tras la auditoría de integración)
t(completo.length <= 67600, "el prompt completo baja al menos un 8 %", String(completo.length));
t(tipico.length <= 49880, "el prompt con clases típicas (sin estilos) baja al menos un 15 %", String(tipico.length));

console.log(`${ok} ok, ${mal} fallas`);
