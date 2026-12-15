// Mundo de partidas nuevas: dos aventureros retirados de nivel 10 (Varok Llamabrillante, Haldor «el Rompehuesos») y la Casa Llamabrillante
// (src/retirados.ts, docs/MUNDO.md). Los siembra nuevaPartida(); una partida guardada antigua no los recibe. Estado sintético, sin datos reales.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { textoPnj } from "../../src/narrativa.ts";
import { buscarTema, accionSaber, textoSaber } from "../../src/saber.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
import { consultaDeEstado, estadoParaDM } from "../../src/navegador.ts";
import { MANSION_LLAMABRILLANTE } from "../../src/retirados.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

const V = "Varok Llamabrillante", H = "Haldor «el Rompehuesos»";
const nueva = () => { const p = nuevaPartida(); normalizarPartida(p); return p; };

// ---- 1. nuevaPartida trae a los dos PNJ con todos sus campos
{ const p = nueva(), v = p.pnjs![V], h = p.pnjs![H];
  t(!!v && !!h && Object.keys(p.pnjs!).length === 2, "partida nueva: dos PNJ con nombre");
  t(v.voz.length > 40 && v.quiere.length > 20 && /neutral/.test(v.actitud) && v.en_escena === false && v.dicho.length === 0, "Varok: voz, lo que quiere, actitud neutral y fuera de escena");
  t(h.voz.length > 40 && h.quiere.length > 20 && /amistoso/.test(h.actitud) && h.en_escena === false && h.dicho.length === 0, "Haldor: voz, lo que quiere, actitud neutral-amistosa y fuera de escena");
  t(/Hechicero/.test(v.ficha!) && /fuego/.test(v.ficha!) && /veterano/.test(v.ficha!) && /calculador/.test(v.ficha!) && /arrogante/.test(v.ficha!) && /nivel 10/.test(v.ficha!), "Varok: ficha de Hechicero de fuego, nivel 10, veterano, calculador y arrogante");
  t(/Berserker de Ceniza/.test(h.ficha!) && /curtido/.test(h.ficha!) && /prudente/.test(h.ficha!) && /sereno/.test(h.ficha!) && /hachas de mano/.test(h.ficha!) && /jabalinas/.test(h.ficha!) && /nivel 10/.test(h.ficha!), "Haldor: ficha de Berserker, nivel 10, curtido, prudente y sereno, con hacha, hachas de mano y jabalinas");
  t(/bono_ataque \+8/.test(v.ficha!) && /CA 12/.test(v.ficha!) && /62 PV/.test(v.ficha!), "Varok: bono de ataque, CA y PV de nivel 10 (competencia +4)");
  t(/bono_ataque \+8/.test(h.ficha!) && /CA 15/.test(h.ficha!) && /115 PV/.test(h.ficha!) && /2 ataques por asalto/.test(h.ficha!), "Haldor: bono de ataque, CA, PV y dos ataques por asalto");
  t((v.semillas?.length ?? 0) >= 2 && (v.semillas?.length ?? 0) <= 3 && (h.semillas?.length ?? 0) >= 2 && (h.semillas?.length ?? 0) <= 3, "2-3 semillas de conversación cada uno");
  t(/Jarls de Hierro/.test(h.semillas!.join(" ")) && /fiordos/.test(h.rol), "Haldor: la aldea de los fiordos quemada por los Jarls de Hierro");
  t(v.saber === "alto" && /Casa Llamabrillante/.test(v.rol) && /Casa Llamabrillante/.test(h.rol), "Varok es de saber alto; ambos pertenecen a la Casa");
  const completo = textoPnj(h, false, 4, p);
  t(/Ficha de combate/.test(completo) && /Jarls de Hierro/.test(completo), "el detalle del PNJ (consultar_reglas pnj) incluye su ficha y semillas");
  const r = String(consultaDeEstado(p, "pnj", "Haldor"));
  t(/Ficha de combate/.test(r) && /115 PV/.test(r), "consultar_reglas {tema: pnj} muestra la ficha de combate"); }

// ---- 2. una actualización con pnj no pierde la ficha ni las semillas
{ const p = nueva();
  ejecutar("pnj", { nombre: V, actitud: "amistoso", dijo: "Os recibiré en el salón." }, p);
  t(!!p.pnjs![V].ficha && p.pnjs![V].semillas!.length >= 2 && p.pnjs![V].actitud === "amistoso" && p.pnjs![V].dicho.length === 1, "pnj actualiza actitud y dicho sin borrar ficha ni semillas"); }

// ---- 3. la Casa Llamabrillante: lore público y mansión
{ const p = nueva(), tema = buscarTema("Casa Llamabrillante")!;
  t(!!tema && buscarTema("llamabrillante")?.id === tema.id && buscarTema("varok")?.id === tema.id, "la Casa Llamabrillante es un tema de saber (también por «varok»)");
  t(/casa noble de Aldenmar/i.test(tema.publico!) && /línea dinástica de Varok/.test(tema.publico!), "lore público: casa noble de Aldenmar, línea dinástica de Varok");
  t(!tema.rumor && !tema.erudito && !tema.restringido && !tema.secreto && !tema.delata, "sin capas secretas, rumores ni arcos inventados");
  t(/línea dinástica/.test(textoSaber(p, tema, "vulgo")) && /línea dinástica/.test(accionSaber(p, { accion: "consultar", tema: "llamabrillante", rango: "vulgo" })), "cualquier vulgo conoce lo público");
  const m = Object.values(p.mapa.lugares).find((l) => l.nombre === MANSION_LLAMABRILLANTE)!;
  t(!!m && m.region === "Aldenmar" && /Llamabrillante/.test(m.descripcion) && !p.plano && !p.mapa.posicion && p.mapa.rastro.length === 0, "la mansión es un lugar de Aldenmar sin tocar el plano ni la posición del grupo");
  t(/Mansión/.test(estadoParaDM(p)), "el estado la lista", ""); }

// ---- 4. partidas antiguas: no los reciben
{ const vieja = nuevaPartida(); delete vieja.pnjs; vieja.mapa.lugares = {};
  normalizarPartida(vieja);
  t(Object.keys(vieja.pnjs!).length === 0 && Object.keys(vieja.mapa.lugares).length === 0, "una partida cargada antigua (normalizarPartida) no recibe PNJ ni mansión");
  const guardada = JSON.parse(JSON.stringify(vieja)); normalizarPartida(guardada);
  t(JSON.stringify(guardada.pnjs) === "{}", "normalizar es idempotente y no siembra"); }

// ---- 5. el prompt fijo no crece
t(sistemaWeb().length === 59187, "el prompt fijo sigue en 59.187 caracteres (≤ 67.600)", String(sistemaWeb().length));
t(!/Llamabrillante|Rompehuesos/.test(sistemaWeb()), "el prompt fijo no nombra a los retirados");

console.log(`\n${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
