// Punto de entrada de la versión web (artifact de claude.ai): el mismo motor que
// la terminal, empaquetado para el navegador. El DM es Claude a través de la
// capacidad "sample" del artifact, que llama al motor con la herramienta "motor".
import { textoCubierto } from "./cobertura.js";
import { estadoHuesosDM, guiaHuesos } from "./huesos.js";
import { reglasHuesos } from "./huesos_base.js";
import { estadoManoDM, guiaMano } from "./mano.js";
import { GUIA_ARENA, textoArenaDM } from "./arena.js";
import { reglasArena } from "./arena_base.js";
import { estadoDemoniosDM, guiaDemonios } from "./demonios.js";
import { reglasDemonios } from "./demonios_base.js";
import { reglasMano } from "./mano_base.js";
import { GUIA_FORMA, reglasForma } from "./forma_base.js";
import { cazadorNuevo, REGLAS_MARCA } from "./marca_caza_base.js";
import { guiaHechizos, reglasHechizos, textoConjuros } from "./hechizos_base.js";
import { lineaEnemigo } from "./enemigos.js";
import { REGLAS_ENEMIGOS, reglasEnemigos } from "./enemigos_base.js";
import { textoTarascaDM } from "./tarasca.js";
import { textoOlvidos } from "./canto.js";
import { buscarCriatura, describirEnEscena, estadoTexto, fichaCriatura } from "./bestiario.js";
import { tiradaPendiente } from "./magia.js";
import { comidaDelRato, sustentoVisible, textoSustento } from "./sustento.js";
import { textoTrampas } from "./trampas.js";
import { textoSal } from "./sal.js";
import { textoGuaridas } from "./guarida.js";
import { CORRIGEN_PRUEBA, avisoPruebaHecha, avisoYaTirado, claveDeTirada, clavePrueba, pistasDeRepaso, promptNarrar, promptRepaso, rechazoDeRepaso, sinDoblarSustento, relojYaMovido, textoSucesos } from "./repaso.js";
import { textoIdiomas } from "./idiomas.js";
import { textoEnfermedades } from "./enfermedades.js";
import { textoAgua } from "./agua.js";
import { textoNaves } from "./naves.js";
import { fichaCorta, fichaTexto, normalizarPartida, nuevaPartida, type Partida } from "./estado.js";
import * as ahorro from "./ahorro.js";
import * as secuencia from "./secuencia.js";
import { limpiarNarracion } from "./secuencia.js";
import * as dados from "./dados.js";
import { accionesDelTurno, cerrarAsalto, ejecutar, fijarAccionesDelTurno, herramientas, tiempoDeTurno } from "./herramientas.js";
import { ALTO, ANCHO, dondeQueda, puntoDelGrupo, REGIONES, sedeDe, TERRITORIOS, territorioEn, textoMapa, trazoRuta } from "./mapa.js";
import { textoZona } from "./zonas.js";
import { comando } from "./mesa.js";
import * as narrativa from "./narrativa.js";
import { REGLAS_TRASFONDO, reglasTrasfondo, textoTrasfondo } from "./trasfondo.js";
import { REGLAS_ATADURAS, lineasAtaduras, reglasAtaduras } from "./ataduras.js";
import { pnjEnDetalle, textoBloquePnj, textoPnj, textoTrama } from "./narrativa.js";
import { lineaTratoEscena } from "./trato.js";
import * as turnos from "./turnos.js";
import * as ayudaFicha from "./ayuda.js";
import * as formulario from "./formulario.js";
import * as vista from "./vista_previa.js";
import * as aventuras from "./aventuras.js";
import * as espacio from "./espacio.js";
import * as encuentros from "./encuentros.js";
import * as regentes from "./regentes.js";
import { mitigacion, textoRunas } from "./cazador.js";
import { estadoDelAsalto } from "./combate.js";
import { REGLAS_ARMADURA_CLASE, reglasArmaduraNuevas } from "./armadura_clase_base.js";
import { REGLAS_FURIA_ARMADURA } from "./furia_base.js";
import { conCifrasSegador } from "./segador_subclases_base.js";
import { conCifrasSubclases } from "./subclases_flagelante_base.js";
import { ligaEstado } from "./fuerza_base.js";
import { REGLAS_FUERZA, REGLAS_FUERZA_1 } from "./fuerza.js";
import { bloqueSituacion, catalogoCompacto, consultarReglas, sistemaWeb, SISTEMA_WEB, type ContextoMesa } from "./prompt-web.js";
import { artesDe } from "./estilos_base.js";
import { accionesActivas, OPTIMIZACION_USO, situacionesDeMesa } from "./fases.js";
import { nivelEfectivo } from "./nivel.js";
import * as linea from "./linea.js";

import { lineaClimaFicha, textoEstacion } from "./clima.js";
import * as clima from "./clima.js";
import * as memoria from "./memoria.js";
import { avisoVisionOscuridad } from "./degollador_base.js";
import { cuerpoParaNarrar, rasgosAutomaticos, razaParaElDM, subespecieParaElDM } from "./rasgos.js";
import { bestiarioGrupo } from "./codice.js";
import * as buscadosMotor from "./buscados.js";
import { lineaBuscados } from "./buscados.js";
export const NOMBRES_ACCIONES = herramientas.map((h) => h.name);

/** Catálogo compacto de las acciones del motor, para el prompt del DM. */
/** La ficha completa de un personaje (por su nombre o el de su jugador), para consultar_reglas. */
export function fichaPorNombre(p: Partida, nombre: string): string {
  const n = String(nombre ?? "").toLowerCase().trim();
  const x = Object.values(p.personajes).find((y) => y.nombre.toLowerCase() === n || y.jugador?.toLowerCase().trim() === n);
  return x ? fichaTexto(x) : `No hay ningún personaje "${nombre}". Personajes: ${Object.values(p.personajes).map((y) => y.nombre).join(", ") || "ninguno"}.`;
}

/** Estado de la partida tal y como lo necesita el DM (incluye secretos que los jugadores no ven en la página). */
/** En qué punto está la mesa: tirar los dones, crear personajes o dar la introducción al mundo. */
export function textoFase(p: Partida, sinFicha?: string[]): string {
  const hayPj = Object.keys(p.personajes).length > 0;
  const pendientes = sinFicha ?? (hayPj ? [] : ["los jugadores"]);
  if (pendientes.length || !hayPj) {
    const reales = pendientes.filter((n) => n !== "los jugadores");
    const sinDon = reales.filter((n) => !tiradaPendiente(p, n));
    const conDon = reales.filter((n) => tiradaPendiente(p, n));
    const perdieron = reales.filter((n) => Object.values(p.personajes).some((x) => x.jugador && x.jugador.toLowerCase() === n.toLowerCase() && x.condiciones.includes("muerto")));
    return [
      "## FASE DE LA MESA: CREACIÓN DE PERSONAJES",
      sinDon.length
        ? `1) ANTES de que se cree cada personaje, tira SU don arcano (tirar_don_arcano, un d20: 19 = don FÍSICO, 20 = don MÁGICO, el resto sin don; una tirada por personaje nuevo): ${sinDon.join(", ")}. El formulario de cada jugador está BLOQUEADO hasta que tires. Anuncia a cada uno su resultado.${perdieron.length ? ` Han perdido a su personaje y crean otro (tirada nueva): ${perdieron.join(", ")}.` : ""}`
        : `1) Los dones de los personajes nuevos ya están tirados${conDon.length ? ` (${conDon.join(", ")})` : ""}. Si un jugador pide la tirada o llega uno nuevo, tira la suya antes de que cree su personaje.`,
      `2) Cada jugador crea su personaje (📜 Crear personaje) sabiendo su don.${reales.length ? ` Aún sin ficha: ${reales.join(", ")}.` : ""}`,
      "3) NO empieces la historia ni des la introducción al mundo hasta que todos tengan su ficha guardada.",
    ].join("\n");
  }
  const t = p.trama;
  if (!(t?.arcos?.length) && !(t?.cerrados?.length))
    return [
      "## FASE DE LA MESA: INTRODUCCIÓN AL MUNDO",
      "Todos los personajes están creados. En este mismo turno: 1) da la INTRODUCCIÓN GENERAL a Velmora (entre 5 y 8 párrafos breves, en tu voz de narrador, sin listas): el Reino del Sol Herido y la herida de Ka'i, la Inquisición, la Corte Pálida y los regentes, cómo se vive (el precio de la magia, las heridas, la ceniza), las regiones del mapa y el tono oscuro; sin revelar ningún secreto del DM. Dirígete al grupo concreto: sus nombres, razas y clases, y los dones que nacieron con ellos si se notan.",
      `2) Después, sin cortar el ritmo, fija la BASE de operaciones (pueblo, ciudad o campamento donde descansar, comprar y recibir pistas; anotar_mundo) y la amenaza (trama amenaza: quién, qué quiere, su plan en marcha), abre el primer arco (trama abrir_arco con premisa, quien, quiere, porque${reglasAtaduras(p) ? ", si_nadie_lo_frena y ata: [{pj, tipo, pierde}]: por qué le toca a ese personaje" : " y si_nadie_lo_frena"}) y un PNJ con agenda propia (quiere), y planta a los personajes en una situación concreta desde la primera escena. Da la palabra al primer jugador.`,
    ].join("\n");
  return "";
}

/** Notas de campaña: las 20 últimas enteras (hasta 400 caracteres cada una) y las anteriores recortadas a 120; todas, con consultar_reglas {tema: "notas"}. */
const NOTAS_ENTERAS = 20;
function textoNotas(p: Partida): string {
  const n = p.notas_mundo ?? [];
  if (!n.length) return "";
  const corta = (x: string, m: number) => (x.length > m ? x.slice(0, m - 1).trimEnd() + "…" : x);
  const viejas = Math.max(0, n.length - NOTAS_ENTERAS);
  return `## Notas de campaña (vigentes; si una cambia, corrígela con anotar_mundo reemplaza/olvidar)${viejas ? `\n(Las ${viejas} más antiguas van recortadas: el texto entero, con consultar_reglas {tema: "notas"})` : ""}\n${n.map((x, i) => `- ${corta(x, i < viejas ? 120 : 400)}`).join("\n")}`;
}

/** consultar_reglas con la partida delante: ficha (personaje), pnj, lugar y notas. Devuelve null si el tema no es de estos (lo resuelve entonces `consultarReglas`). */
export function consultaDeEstado(p: Partida, tema: unknown, nombre?: unknown): string | null {
  const t = String(tema ?? "").toLowerCase().trim();
  const n = String(nombre ?? "").toLowerCase().trim();
  if (t === "ficha") return fichaPorNombre(p, String(nombre ?? ""));
  if (reglasEnemigos(p) && t === "combate") return `${consultarReglas("combate")}\n\n${REGLAS_ENEMIGOS}`;
  if (reglasEnemigos(p) && t === "accion" && n === "iniciativa") { const h = herramientas.find((x) => x.name === n)!; return `${h.name}: ${h.description}\nEsquema: ${JSON.stringify(h.input_schema)}`; }
  if (reglasHuesos(p) && t === "huesos") return guiaHuesos(p);
  if (reglasMano(p) && (t === "mano" || t === "mano vacia" || t === "mano vacía")) return guiaMano(p);
  if (reglasDemonios(p) && /^demonios?$/.test(t)) return guiaDemonios(p);
  if (reglasArena(p) && t === "clima") return `${consultarReglas("clima")}${GUIA_ARENA}`;
  if (reglasForma(p) && t === "clase" && n.includes("druida")) return `${consultarReglas("clase", String(nombre))}\n\n${GUIA_FORMA}`;
  if (reglasHechizos(p) && t === "magia") return `${consultarReglas("magia")}\n\n${guiaHechizos()}`;
  if (t === "notas") return p.notas_mundo.length ? p.notas_mundo.map((x) => `- ${x}`).join("\n") : "Sin notas todavía.";
  if (t === "pnj") {
    const l = Object.values(p.pnjs ?? {});
    const x = l.find((y) => y.nombre.toLowerCase() === n) ?? (n.length >= 3 ? l.find((y) => y.nombre.toLowerCase().includes(n) || n.includes(y.nombre.toLowerCase())) : undefined);
    return x ? textoPnj(x, false, undefined, p) : `No hay ningún PNJ "${nombre}". PNJ: ${l.map((y) => y.nombre).join(", ") || "ninguno"}.`;
  }
  if (t === "lugar") {
    const l = Object.values(p.mapa.lugares);
    const x = l.find((y) => y.nombre.toLowerCase() === n) ?? (n.length >= 3 ? l.find((y) => y.nombre.toLowerCase().includes(n) || n.includes(y.nombre.toLowerCase())) : undefined);
    if (x) return `${x.nombre} (${x.tipo}, ${x.region}) [x=${x.x}, y=${x.y}]${x.descripcion ? `: ${x.descripcion}` : ""}`;
    const zona = textoZona(String(nombre ?? "")), sede = zona ? undefined : sedeDe(String(nombre ?? ""));
    if (sede) return `${sede.sede}: sede de ${sede.regente}, ${sede.nombre} (región ${sede.region}). Ya existe en el mundo aunque el grupo no la tenga en su mapa: no la inventes de otra forma.${sede.regentePublico ? "" : " Quién manda allí es SECRETO: los jugadores no lo saben."} Detalles: consultar_reglas {tema: "criatura", nombre: "${sede.regente}"}.`;
    return zona ?? `No hay ningún lugar "${nombre}". Lugares: ${l.map((y) => y.nombre).join(", ") || "ninguno"}.`;
  }
  // Trasfondo, ganchos y ataduras: solo partidas nuevas.
  if ((t === "arcos" || t === "narrativa") && (reglasTrasfondo(p) || reglasAtaduras(p))) return [consultarReglas(t), reglasTrasfondo(p) ? REGLAS_TRASFONDO : "", reglasAtaduras(p) ? REGLAS_ATADURAS : ""].filter(Boolean).join("\n\n");
  // Fuerza mermada: la versión 1 (y las partidas sin la regla) conservan su texto.
  if ((t === "descansos" || t === "estados") && !ligaEstado(p)) return consultarReglas(t).replace(REGLAS_FUERZA, () => REGLAS_FUERZA_1);
  if (t === "criatura" && ligaEstado(p)) { const c = buscarCriatura(String(nombre ?? "")); if (c?.drenaje) return fichaCriatura(c, true, true, true, true); }
  // Segador con subclases: sus reglas llevan las cifras (tope de traspaso, daño a la marca) de la versión de la partida.
  if (t === "clase" && (p.reglas_segador ?? 0) >= 2 && n.includes("segador")) return conCifrasSegador(p, consultarReglas("clase", String(nombre)));
  // Flagelante de una partida con las subclases de la versión 1: las cifras de entonces (y la armadura, si la suya la tiene).
  if (t === "clase" && p.reglas_subclases === 1 && n) {
    const base = consultarReglas("clase", String(nombre));
    if (base.includes("## Subclases del Flagelante")) return conCifrasSubclases(p, reglasArmaduraNuevas(p) ? `${base.replace(REGLAS_FURIA_ARMADURA, "")}\n${REGLAS_ARMADURA_CLASE}` : base);
  }
  // Reforma de armaduras (solo partidas nuevas): las reglas de armadura por clase viajan con equipo y con las clases a las que afectan; el prompt fijo no las lleva.
  if (reglasArmaduraNuevas(p)) {
    if (t === "equipo") return `${consultarReglas("equipo")}\n\n${REGLAS_ARMADURA_CLASE}`;
    if (t === "clase") {
      const quien = ["mercenario", "berserker", "flagelante", "caballero"].find((c) => n.includes(c) || (n.length >= 3 && c.includes(n)));
      if (quien === "mercenario") return REGLAS_ARMADURA_CLASE;
      if (quien) return `${consultarReglas("clase", String(nombre)).replace(REGLAS_FURIA_ARMADURA, "")}\n${REGLAS_ARMADURA_CLASE}`;
    }
  }
  return null;
}

export function estadoParaDM(p: Partida, foco?: string, sinFicha?: string[], config?: { linea?: unknown } | null): string {
  const partes: string[] = [];
  const fase = textoFase(p, sinFicha);
  // La línea del dueño viaja dentro de «Fase de la mesa» y solo mientras no hay ningún arco (la fase vacía = historia ya empezada).
  const sugerencia = fase ? linea.textoLineaDM(config, p) : "";
  if (fase) partes.push(sugerencia ? fase + "\n" + sugerencia : fase);
  const tab = secuencia.tablero(p);
  if (tab) partes.push(tab);
  const variedad = encuentros.textoVariedad(p);
  if (variedad) partes.push(variedad);
  const reg = regentes.textoRegentes(p);
  if (reg) partes.push(reg);
  const tarasca = textoTarascaDM(p); // solo con `reglas_tarasca` y despierta
  if (tarasca) partes.push(tarasca);
  const huesos = estadoHuesosDM(p); // solo con `reglas_huesos` y cuando viene al caso
  if (huesos) partes.push(huesos);
  const mano = estadoManoDM(p, huesos); // solo con `reglas_mano` y cuando viene al caso
  if (mano) partes.push(mano);
  const demonios = estadoDemoniosDM(p); // solo con `reglas_demonios` y cuando viene al caso
  if (demonios) partes.push(demonios);
  if (p.conjuros?.length) partes.push(`## Conjuros en marcha\n${textoConjuros(p)}`);
  const cazar = lineaBuscados(p);
  if (cazar) partes.push(cazar);
  const runas = textoRunas(p);
  if (runas) partes.push(runas);
  const canto = textoOlvidos(p);
  if (canto) partes.push(canto);
  const plano = espacio.textoPlano(p.plano);
  if (plano) partes.push(plano);
  else partes.push("## PLANO DE LA ESCENA\n(vacío: si hay una escena con varios actores —combate, calle, sala—, ábrela con plano y coloca a los presentes)");
  partes.push(`## Mapa\n${textoMapa(p.mapa)}`);
  const est = textoEstacion(p);
  if (est) partes.push(est);
  const arena = textoArenaDM(p); // solo con `reglas_arena` y tormenta
  if (arena) partes.push(arena);
  const pjs = Object.values(p.personajes);
  // Por turnos, solo el jugador que actúa lleva la ficha completa; los demás, abreviada (el prompt no crece con cada jugador).
  const f = (foco ?? "").toLowerCase().trim();
  const esFoco = (x: (typeof pjs)[number]) => !!f && (x.jugador?.toLowerCase().trim() === f || x.nombre.toLowerCase() === f);
  const conFoco = pjs.some(esFoco) && pjs.length > 1;
  partes.push(
    `## Personajes jugadores${conFoco ? " (ficha completa solo del que actúa; la de los demás, con consultar_reglas {tema: \"ficha\", nombre})" : ""}\n` +
      (pjs.length ? pjs.map((x) => { if (conFoco && !esFoco(x)) return fichaCorta(x); const c = lineaClimaFicha(x, p); return fichaTexto(x) + (c ? `\n  ${c}` : ""); }).join(conFoco ? "\n" : "\n\n") : "Aún no hay personajes: hay que crearlos."),
  );
  const cuerpos = pjs.map((x) => { const c = cuerpoParaNarrar(x, avisoVisionOscuridad(x).length > 0); return c && `- ${x.nombre}: ${c}.`; }).filter(Boolean);
  if (cuerpos.length) partes.push(`## Cuerpo de cada personaje (nárralo así siempre, también si no es su turno)\n${cuerpos.join("\n")}`);
  // Lo que el motor aplica solo: así el DM no lo repite ni lo da por olvidado.
  const auto = (conFoco ? pjs.filter(esFoco) : pjs).map((x) => { const r = rasgosAutomaticos(x); return r.length ? `- ${x.nombre}: ${r.join("; ")}` : ""; }).filter(Boolean);
  if (auto.length) partes.push(`## Rasgos que el MOTOR aplica solo (no los apliques a mano ni los repitas: ya cuentan en las tiradas)\n${auto.join("\n")}`);
  if (pjs.some(cazadorNuevo)) partes.push(`## Cazador de Brujas\n${REGLAS_MARCA}`);
  const aNarrar = (conFoco ? pjs.filter(esFoco) : pjs).flatMap((x) => subespecieParaElDM(x).map((r) => `- ${x.nombre}: ${r}`));
  if (aNarrar.length) partes.push(`## Rasgos de subespecie que decides y narras tú (el motor no los aplica)\n${aNarrar.join("\n")}`);
  const deRaza = (conFoco ? pjs.filter(esFoco) : pjs).flatMap((x) => [...avisoVisionOscuridad(x), ...razaParaElDM(x)].map((r) => `- ${x.nombre}: ${r}`));
  if (deRaza.length) partes.push(`## Rasgos de raza que decides y narras tú (el motor no los aplica)\n${deRaza.join("\n")}`);
  const sust = pjs.map((x) => textoSustento(x, p).trim()).map((t, i) => (t ? `${pjs[i].nombre}: ${t.replace(/^Sustento: /, "")}` : "")).filter(Boolean);
  if (sust.length) partes.push(`## Sustento\n${sust.join("\n")}`);
  const idm = textoIdiomas(p);
  if (idm) partes.push(idm);
  const su = textoSucesos(p);
  if (su) partes.push(su);
  const gu = textoGuaridas(p);
  if (gu) partes.push(gu);
  const sl = textoSal(p);
  if (sl) partes.push(sl);
  const en = textoEnfermedades(p);
  if (en) partes.push(en);
  const tr = textoTrampas(p);
  if (tr) partes.push(tr);
  for (const t of [textoAgua(p), textoNaves(p)]) if (t) partes.push(t);
  const seq = secuencia.textoSecuencia(p.secuencia);
  if (seq) partes.push(seq);
  if (p.trama) {
    const pend = p.secuencia?.pendientes?.length ?? 0;
    const enredo = pend > 5 ? `\n⚠ [INTERNO, solo para ti: no se lo menciones a los jugadores ni a sus personajes] hay ${pend} asuntos pendientes. Simplifica en silencio: no abras nada nuevo, resuelve o descarta pendientes con la propia narración y deja el objetivo y el próximo paso claros.` : "";
    const atar = lineasAtaduras(p); // solo con `reglas_ataduras`
    partes.push(`## Trama\n${textoTrama(p.trama, reglasAtaduras(p))}${atar ? `\n${atar}` : ""}${enredo}`);
  }
  const trasfondo = textoTrasfondo(p, conFoco ? esFoco : undefined); // solo con `reglas_trasfondo`
  if (trasfondo) partes.push(trasfondo);
  const bloquePnj = textoBloquePnj(p);
  if (bloquePnj) partes.push(bloquePnj);
  if (p.combate) {
    const pnj = Object.values(p.combate.pnj);
    partes.push(
      `## Combate en curso (asalto ${p.combate.ronda})${p.combate.sorprendidos?.length ? `\nSorprendidos: ${p.combate.sorprendidos.join(", ")}` : ""}${p.combate.plan ? `\nPlan ${p.combate.plan.calidad} de ${p.combate.plan.bando.join(", ")}; lo leyeron: ${p.combate.plan.leido_por.join(", ") || "nadie"}` : ""}\nOrden de iniciativa: ${p.combate.orden.map((o) => `${o.nombre} (${o.total})`).join(" → ")}` +
        (pnj.length ? `\nPNJ: ${pnj.map((n) => `${n.nombre} (ataque ${n.bono_ataque >= 0 ? "+" : ""}${n.bono_ataque}, CA ${n.ca}, ${n.veterania ?? "curtido"}${n.temple ? `, ${n.temple}` : ""}${n.personalidad?.length ? `, ${n.personalidad.join(" y ")}` : ""}${n.invocado ? `, INVOCADO de ${n.invocado.dueno} (ataca con atacar {atacante} por su orden; sin iniciativa)` : n.aliado ? ", ALIADO" : ""}${n.ceniza ? `, Ceniza ${n.ceniza}` : ""}${n.pv !== undefined ? `, PV ${n.pv}/${n.pv_max ?? n.pv}` : ""}${n.condiciones?.length ? `, condiciones: ${n.condiciones.join(", ")}` : ""})`).join("; ")}` : "") +
        pnj.map((n) => lineaEnemigo(p, n)).filter(Boolean).map((l) => `\n${l}`).join("") +
        `\n${estadoDelAsalto(p)}` +
        (p.combate.avisoAsalto ? `\nAVISO DEL ASALTO (el programa lo avanzó al cerrar la ronda; revisa si alguna condición debe terminar): ${p.combate.avisoAsalto}` : "") +
        (() => {
          const t = Object.entries(p.combate.turnos ?? {}).map(([k, v]) => [k, [v.reaccion ? "reacción gastada" : "", v.esquiva ? "esquivando" : "", v.retirada ? "retirado" : "", v.corrio ? "corrió" : "", v.cubierto ? textoCubierto(v.cubierto) : "", v.protege && p.combate!.ronda - v.protege.ronda <= 1 ? `cubre con el escudo a ${v.protege.a}` : "", v.ayuda ? `ayudado por ${v.ayuda.por}` : "", v.preparada ? `acción preparada («${v.preparada.accion}» al ocurrir «${v.preparada.disparador}»)` : ""].filter(Boolean)] as const).filter(([, l]) => l.length);
          return t.length ? `\nEste asalto: ${t.map(([k, l]) => `${k} (${l.join(", ")})`).join("; ")}` : "";
        })(),
    );
  }
  const notas = textoNotas(p);
  if (notas) partes.push(notas);
  const jefes = Object.values(p.jefes);
  if (jefes.length) {
    const sinDescripcion = jefes.some((j) => !describirEnEscena(p, j));
    partes.push(
      `## Criaturas en escena (SECRETO)\n${jefes
        .map(
          (j) =>
            `${fichaCriatura(j.definicion, describirEnEscena(p, j), false, false, ligaEstado(p))}\nESTADO: ${j.pv}/${j.pv_max} PV (${estadoTexto(j)})` +
            (j.presagios.length ? ` · presagios [${j.presagios.join(", ")}]` : "") +
            (j.gastadas.length ? ` · habilidades gastadas: ${j.gastadas.join(", ")}` : "") +
            (j.sangre?.length ? ` · guarda sangre de: ${j.sangre.join(", ")}` : "") +
            (j.condiciones?.length ? ` · condiciones: ${j.condiciones.join(", ")}` : "") +
            (j.ceniza ? ` · Ceniza: ${j.ceniza} marca(s) permanente(s)` : "") +
            (mitigacion(p, j) ? ` · RUNAS: ${mitigacion(p, j)!.texto}` : "") +
            (j.robos.length ? ` · ha robado a: ${j.robos.map((r) => `${r.personaje} (${r.atributo} −${r.cantidad})`).join(", ")}` : "") +
            (() => { const l = lineaTratoEscena(p, j, pnjEnDetalle(p, j.definicion)); return l ? `\n${l}` : ""; })(),
        )
        .join("\n\n")}${sinDescripcion ? `\n\n(descripción, trasfondo, política, botín y trato completo en consultar_reglas {tema: "criatura", nombre})` : ""}`,
    );
  }
  const objetos = Object.values(p.objetos);
  if (objetos.length) {
    partes.push(
      `## Objetos registrados (SECRETO: la verdad de cada uno)\n${objetos
        .map((o) => `- ${o.nombre} (${o.calidad}${o.identificado ? "" : ", NO identificado"}): ${o.verdad}`)
        .join("\n")}`,
    );
  }
  if (p.behelit.carmesi_creado || p.behelit.oferta) {
    partes.push(
      `## Behelits (SECRETO)\nCarmesí creado: ${p.behelit.carmesi_creado ? "sí" : "no"}. Destinados: ${p.behelit.destinados.join(", ") || "nadie fijado"}.` +
        (p.behelit.oferta ? ` Oferta abierta: ${p.behelit.oferta.portador} (${p.behelit.oferta.tipo}).` : ""),
    );
  }
  return partes.join("\n\n");
}

/** Bloques del estado que el REPASO no necesita: solo registra lo narrado (hora, lugar, PNJ, fichas, objetos, oro, heridas, condiciones, trama, notas) y no tira dados ni resuelve combate. */
const SIN_REPASO = /^## (Secuencia de turnos|Rasgos que el MOTOR|Rasgos de subespecie|Rasgos de raza|Variedad de enemigos|Regentes|Criaturas en escena)/;

/** Estado reducido para la segunda pasada de registro (repaso): el mismo estado del DM sin la secuencia de turnos, los rasgos automáticos de las fichas,
 *  la variedad de enemigos, la política de los regentes y las fichas completas de las criaturas (una línea con su PV y condiciones). Todo lo que se registra
 *  (personajes, tablero, mapa, plano, PNJ, trama, notas, libro de sucesos, objetos, sustento, idiomas, combate) sigue entero. */
export function estadoParaRepaso(p: Partida, foco?: string, sinFicha?: string[], config?: { linea?: unknown } | null): string {
  const partes = estadoParaDM(p, foco, sinFicha, config).split(/\n\n(?=## )/).filter((x) => !SIN_REPASO.test(x));
  const jefes = Object.values(p.jefes);
  if (jefes.length) partes.push(`## Criaturas en escena (resumen: el repaso no las toca)\n${jefes.map((j) => `- ${j.nombre}: ${j.pv}/${j.pv_max} PV (${estadoTexto(j)})${j.condiciones?.length ? ` · ${j.condiciones.join(", ")}` : ""}`).join("\n")}`);
  return partes.join("\n\n");
}

export { ahorro, clima, linea, memoria };
export { buscadosMotor as buscados };
export const activarCalendario = clima.activarCalendario;
export { nivelEfectivo, limpiarNarracion, bestiarioGrupo, pistasDeRepaso, promptRepaso, promptNarrar, rechazoDeRepaso, sinDoblarSustento, relojYaMovido, claveDeTirada, clavePrueba, CORRIGEN_PRUEBA, avisoPruebaHecha, avisoYaTirado, sustentoVisible as sustentoDe, comidaDelRato, tiempoDeTurno, ayudaFicha, aventuras, dados, espacio, regentes, formulario, vista, narrativa, secuencia, turnos };
/** ¿Hay artes marciales en juego? Algún personaje con estilo (o Flagelante) o una criatura en escena que los domina. */
export function hayArtes(p: Partida): boolean {
  return Object.values(p.personajes ?? {}).some((x) => artesDe(x).length > 0) ||
    Object.values(p.jefes ?? {}).some((j) => j.pv > 0 && (j.definicion?.artes?.length ?? 0) > 0);
}

/**
 * Qué clases y qué situaciones lleva el prompt fijo del DM de esta mesa (lo que la página pasa a `sistemaWeb` y `catalogoCompacto`).
 * - Clases: las de las fichas que ya hay. Con alguien aún sin ficha (creación) o sin ninguna ficha: antes `undefined` (todas las clases y el catálogo completo);
 *   ahora, con `creacionTipica`, también las de las fichas que ya hay (las demás se consultan con `consultar_reglas {tema: "clase"}`; el formulario y `guardar_personaje` validan cualquier clase solos).
 * - Situaciones y acciones poco frecuentes: las del estado (fases.ts). Con los interruptores de `OPTIMIZACION_USO` apagados, todo como antes.
 */
export function mesaParaPrompt(p: Partida, sinFicha: boolean): { clases?: string[]; mesa: ContextoMesa } {
  const fichas = Object.values(p.personajes ?? {});
  const clases = (!fichas.length || sinFicha) && !OPTIMIZACION_USO.creacionTipica ? undefined : [...new Set(fichas.map((f) => f.clase))];
  return { clases, mesa: { ...(reglasAtaduras(p) ? { ataduras: true } : {}), ...(reglasEnemigos(p) ? { enemigos: true } : {}), ...(reglasHuesos(p) ? { huesos: true } : {}), ...(reglasMano(p) ? { mano: true } : {}), ...(reglasDemonios(p) ? { demonios: true } : {}), ...(reglasHechizos(p) ? { hechizos: true } : {}), ...(reglasForma(p) && fichas.some((f) => f.clase === "Druida") ? { forma: true } : {}), artes: hayArtes(p), situaciones: OPTIMIZACION_USO.situacionesEnFinal ? [] : situacionesDeMesa(p), accionesActivas: OPTIMIZACION_USO.situacionesEnFinal ? [] : accionesActivas(p) } };
}

/** El percentil `q` (0-1) de una lista ya ordenada de menor a mayor (el más cercano por arriba). */
function percentil(orden: number[], q: number): number {
  if (!orden.length) return 0;
  return orden[Math.min(orden.length - 1, Math.max(0, Math.ceil(q * orden.length) - 1))];
}

/** Un documento del registro de consumo (colección consumo/). Los campos nuevos (`uso`, `partes`, `vueltas`, `acc`) faltan en los documentos antiguos. */
interface DocConsumo {
  /** «ahorro» en los turnos narrados con el modo ahorro. */
  modo?: string;
  entrada?: number; salida?: number; herramientas?: number; repaso?: boolean; sinNarracion?: boolean;
  /** Veces que se llamó a cada acción en el turno (las 12 más frecuentes). */
  uso?: Record<string, number>;
  /** Caracteres de cada parte de la entrada del DM. */
  partes?: Partial<Record<ParteConsumo, number>>;
  /** Vueltas de herramientas de la narración (llamadas a `motor`) y acciones que llevaron en total. */
  vueltas?: number; acc?: number;
}
export const PARTES_CONSUMO = ["reglas", "catalogo", "estado", "historial", "cronica", "acciones"] as const;
type ParteConsumo = (typeof PARTES_CONSUMO)[number];

/** Resumen del registro de consumo (colección consumo/): media, p50, p90 y máximo de lo enviado y lo recibido, más cuántos turnos llevaron repaso o red de seguridad,
 *  las herramientas por turno (media y p90), las 5 más llamadas, el reparto medio de la entrada por parte y las vueltas de herramientas. Tolera documentos antiguos. */
export function resumenConsumo(docs: DocConsumo[]): {
  turnos: number;
  entrada: { media: number; p50: number; p90: number; max: number };
  salida: { media: number; p50: number; p90: number; max: number };
  herramientasMedia: number;
  herramientas: { media: number; p90: number };
  top: { nombre: string; total: number; turnos: number }[];
  partes: { n: number; media: Record<ParteConsumo, number>; pct: Record<ParteConsumo, number> };
  vueltas: { n: number; media: number; p90: number; accionesPorVuelta: number };
  conRepaso: number;
  sinNarracion: number;
  /** Turnos con modo ahorro y sin él, con la media de cada grupo. */
  modos: Record<"ahorro" | "normal", { n: number; entrada: number; salida: number }>;
} {
  const de = (campo: "entrada" | "salida") => {
    const v = docs.map((d) => Number(d[campo])).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
    const media = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
    return { media, p50: percentil(v, 0.5), p90: percentil(v, 0.9), max: v.length ? v[v.length - 1] : 0 };
  };
  const dec = (n: number) => Math.round(n * 10) / 10;
  const h = docs.map((d) => Number(d.herramientas)).filter((n) => Number.isFinite(n));
  const hOrd = [...h].sort((a, b) => a - b);
  const hMedia = h.length ? dec(h.reduce((a, b) => a + b, 0) / h.length) : 0;
  // Las más llamadas: total de llamadas y en cuántos turnos aparece.
  const cuenta = new Map<string, { total: number; turnos: number }>();
  for (const d of docs) for (const [n, c] of Object.entries(d.uso ?? {})) {
    const k = Number(c);
    if (!Number.isFinite(k) || k <= 0) continue;
    const x = cuenta.get(n) ?? { total: 0, turnos: 0 };
    x.total += k; x.turnos++;
    cuenta.set(n, x);
  }
  const top = [...cuenta.entries()].map(([nombre, x]) => ({ nombre, ...x })).sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre)).slice(0, 5);
  // Reparto medio de la entrada: solo con los turnos que traen el desglose.
  const conPartes = docs.filter((d) => d.partes && PARTES_CONSUMO.some((k) => Number.isFinite(Number(d.partes?.[k]))));
  const media = {} as Record<ParteConsumo, number>, pct = {} as Record<ParteConsumo, number>;
  for (const k of PARTES_CONSUMO) media[k] = conPartes.length ? Math.round(conPartes.reduce((a, d) => a + (Number(d.partes?.[k]) || 0), 0) / conPartes.length) : 0;
  const suma = PARTES_CONSUMO.reduce((a, k) => a + media[k], 0);
  for (const k of PARTES_CONSUMO) pct[k] = suma ? dec((media[k] / suma) * 100) : 0;
  // Vueltas de herramientas de la narración (solo los turnos que las traen).
  const conV = docs.filter((d) => Number.isFinite(Number(d.vueltas)));
  const v = conV.map((d) => Number(d.vueltas)).sort((a, b) => a - b);
  const acc = conV.reduce((a, d) => a + (Number(d.acc) || 0), 0), vt = v.reduce((a, b) => a + b, 0);
  const grupo = (g: DocConsumo[]) => {
    const media = (campo: "entrada" | "salida") => (g.length ? Math.round(g.reduce((a, d) => a + (Number(d[campo]) || 0), 0) / g.length) : 0);
    return { n: g.length, entrada: media("entrada"), salida: media("salida") };
  };
  return {
    turnos: docs.length,
    modos: { ahorro: grupo(docs.filter((d) => d.modo === "ahorro")), normal: grupo(docs.filter((d) => d.modo !== "ahorro")) },
    entrada: de("entrada"),
    salida: de("salida"),
    herramientasMedia: hMedia,
    herramientas: { media: hMedia, p90: percentil(hOrd, 0.9) },
    top,
    partes: { n: conPartes.length, media, pct },
    vueltas: { n: conV.length, media: v.length ? dec(vt / v.length) : 0, p90: percentil(v, 0.9), accionesPorVuelta: vt ? dec(acc / vt) : 0 },
    conRepaso: docs.filter((d) => d.repaso).length,
    sinNarracion: docs.filter((d) => d.sinNarracion).length,
  };
}

export { avisoVestirse } from "./vestir.js";
export { avisoExplosivos } from "./explosivos.js";
export { recogerBotin } from "./botin.js";
export { acabarTurnoEnCurso } from "./combate.js";
export { turnoPorJugar } from "./herramientas.js";
export { accionesActivas, bloqueSituacion, OPTIMIZACION_USO, situacionesDeMesa };
export { ALTO, ANCHO, dondeQueda, puntoDelGrupo, trazoRuta, TERRITORIOS, territorioEn, catalogoCompacto, comando, consultarReglas, accionesDelTurno, cerrarAsalto, ejecutar, fichaTexto, fijarAccionesDelTurno, normalizarPartida, nuevaPartida, REGIONES, sistemaWeb, SISTEMA_WEB };
