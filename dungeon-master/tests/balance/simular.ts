// Simulador de equilibrio de combate (Monte Carlo) de Mesa de Velmora.
//
// Usa el MOTOR REAL: todo pasa por `ejecutar(nombre, entrada, partida)` de src/herramientas.ts (guardar_personaje, empunar,
// aparecer_criatura, iniciativa, plano, atacar, siguiente_asalto, agua, arte_marcial). No cambia ninguna regla ni dato del juego.
//
// Uso:
//   npx tsx tests/balance/simular.ts [--n 60] [--semilla 1] [--rapido] [--detalle] [--comparar] [--solo-primero] [--json ruta]
//     --n N          combates por celda (60 por defecto; --rapido lo deja en 20 salvo que se indique --n)
//     --semilla S    semilla del generador (1 por defecto). Misma semilla => mismos resultados.
//     --rapido       menos combates por celda y menos criaturas en el detalle
//     --detalle      además, tabla por criatura (solo contra 1 criatura) y nivel
//     --comparar     las dos comparaciones: artes marciales con/sin estilo y agua vs tierra (con/sin Tritón)
//     --solo-comparar  solo las comparaciones (sin la tabla principal)
//     --criatura TXT   solo el detalle de las criaturas cuyo nombre contenga TXT (usa --n-detalle para el nº de combates)
//     --solo-primero las criaturas atacan una sola vez con su PRIMER ataque (versión estricta); por defecto usan su acción de Atacar
//                    completa (la línea con «(xN)» N veces, o el primer ataque una vez)
//     --niveles 1,5,9,13   niveles del grupo
//     --miedo        solo la tabla de MIEDO Y NERVIOS (BALANCE §28): encuentros del sorteo real (sortearEncuentro, sin jefes) a cualquier hora, y qué %
//                    de combates tienen «miedo real» (nervios por rival terrible, inferioridad, aliado caído, oscuridad…) o cualquier nervio
//     --personalidades  solo la tabla de PERSONALIDADES (BALANCE §28.5): cada rasgo en los cuatro PJ contra «ninguno», mismos dados; Δ victorias y Δ PV por veteranía
//                    (--tramos recluta:1,recluta:2,curtido:4 · --n-pers N · --solo nombre,nombre · --ajuste "nombre:campo=valor,campo=valor;…" para probar valores sin editar la tabla)
//     --n-miedo N / --niveles-miedo 1,2,3…   combates por nivel (120 por defecto) y niveles de la tabla de miedo
//     --bardo        solo la tabla del CANTOR DE PIRA (BALANCE §30): el grupo con Cantor (sustituye al último PJ) con distintas políticas de apoyo frente al mismo grupo sin Cantor, y el Cantor sin apoyo frente a la clase que
//                    sustituye; mismos dados y encuentros del sorteo real (--n-bardo N · --niveles-bardo 1,3,5,7,9,13 · --apoyo himno,inspiracion,todo · --veterania recluta|curtido|veterano)
//     --flagelante   solo la tabla del FLAGELANTE (BALANCE §31): runas de Haema y Cestos de sangre por separado y juntos, por clase (--n N · --variantes base,runas,cestos,ambos · --encuentros id,id · --por-encuentro · --flag-build aguante|ofensa|runa:region,… · --ajuste '{"haema":{…},"cestos":{…}}')
//     --artificiero  solo la tabla del ARTIFICIERO (BALANCE §43): el grupo con Artificiero (sustituye al último PJ) con tres políticas (solo, completo, fusion) frente al grupo sin él, mismos dados y encuentros (--n-art N · --niveles-art 1,5,9,13 · --politicas solo,completo,fusion · --ajuste-art campo=valor,…)
//     --don          (con --artificiero o --druida) el Artificiero y el Druida nacen con el don arcano MÁGICO (BALANCE §43 y §44b); --arma: el autómata empuña un hacha a dos manos desde el nivel 9
//     --druida       solo la tabla del DRUIDA (BALANCE §44): el grupo con Druida (sustituye al último PJ) con dos políticas (solo, completo: invoca, ordena y lanza) frente al grupo sin él, mismos dados y encuentros (--n-dru N · --niveles-dru 1,5,9,13 · --politicas solo,completo · --ajuste-dru pvMult=0.8,bonoDano=-1)
//     --subclase     solo la tabla de las SUBCLASES DEL FLAGELANTE (BALANCE §47): el grupo con un Flagelante (último puesto) sin subclase y con cada una (usa sus rasgos al empezar su turno) frente a otras clases en ese puesto, mismos dados y encuentros (--n-sub N · --niveles-sub 5,9,13 · --subclases merced,astral,dragon,borracho · --refs "Degollador,Berserker de Ceniza")
//     --votos        solo la tabla de los VOTOS VINCULANTES (BALANCE §48): los cuatro PJ con el mismo voto activo (beneficio aplicado por el motor; la carga y el tributo de Sangre no se simulan) frente a sin voto, mismos dados y encuentros (--n-votos N · --niveles-votos 5,9,13 · --lista-votos hierro,sangre,…)
//     --marca / --papeles   el Cazador usa su Marca (y dispone sus papeles antes del combate); --clases-v 3 = el Cazador de antes (BALANCE §60); vale con cualquier tabla
//     --json ruta    vuelca los resultados en JSON
//     --dureza       solo la tabla de DUREZA (BALANCE §46): encuentros del sorteo real con las reglas de dureza de las partidas nuevas (nuevaPartida escribe `reglas_dureza`);
//                    por nivel, tres columnas: «bestiario» (plantillas con criatura; + secuaces), «humanos» (plantillas con `stats`, criatura sintética con la línea del texto del encuentro) y «entero» (el sorteo de combate tal cual)
//                    (--n-dur N · --niveles-dur 1,5,9,13 · --grupos estandar,nuevas · --modos bestiario,humanos,entero · --dureza-v N fuerza la versión del paquete (1 Moderado, 2 Duro))
//     --subseg       solo la tabla de las SUBCLASES DEL SEGADOR (BALANCE §50): el grupo con el Segador nuevo sin subclase y con cada una (usa sus rasgos); mismas opciones que --segador
//     --jefes        solo la tabla CONTRA JEFES (BALANCE §51): Segador y Flagelante, sin subclase y con cada una, contra la misma lista de jefes por nivel («A+B» = dos a la vez)
//                    (--n-jefes N · --niveles-jefes 5,9,13,17 · --clases-jefes Segador,Flagelante · --variantes-jefes base,filo,… · --lista-jefes "5:Hugin|Munin;9:…")
//     --oportunidad  modelo de MOVIMIENTO y ATAQUES DE OPORTUNIDAD (BALANCE §47; apagado por defecto: sin él la salida es la de siempre). Vale para cualquier tabla y para los dos bandos:
//                    velocidad real (plano {mover}), trabado = dentro del alcance del rival, cambio de objetivo (lanzador/tirador o rival a la mitad de PV), retirada del malherido y un ataque de
//                    oportunidad por asalto y combatiente (provocados() del motor + el alcance de 4-6 m del Yo astral). El Maestro borracho usa además el Remolino (--sin-remolino lo quita)
//     --sin-dureza   la partida NO lleva `reglas_dureza` (la base de BALANCE hasta §44 se midió así; sin esta opción las partidas del simulador son las de hoy: Duro)
//   Depuración: BALANCE_DEBUG=1 (rechazos y combates sin final) · BALANCE_TRACE=1 (cada ataque, resumido)
//
// Determinismo: los dados del motor salen de crypto.getRandomValues (src/dados.ts); aquí se sustituye por un PRNG mulberry32
// sembrado POR COMBATE con hash(semilla, id de celda, nº de combate), así cada combate es reproducible por sí solo.
//
// LIMITACIONES (el simulador es deliberadamente simple; ver docs/BALANCE.md):
//  - Nadie lanza hechizos ni usa habilidades especiales (ni PJ ni criaturas: aliento, canto de sirena, regeneración manual,
//    habilidad_criatura, presagios, guaridas…). Los Hechiceros pelean con su bastón: son un lastre.
//  - Nadie usa maniobras (agarrar, empujar…), ni furia explícita, ni curación, ni descansos, ni objetos, ni Segundo aliento.
//  - Política fija (sin --oportunidad): se coloca (teletransporte en el plano) junto al enemigo más cercano y ataca al de menos PV al alcance; sin aproximación ni ataques de oportunidad.
//  - Sin cobertura, sin sorpresa, sin terreno.
//  - Un PJ a 0 PV queda fuera (no se tiran salvaciones contra la muerte ni lo estabilizan).
//  - Sin objetos mágicos ni mejoras de equipo por nivel: la CA de los PJ es fija por clase (tabla CA_CLASE).
import { NOMBRE_CORAZON, NOMBRE_TARASCA, TARASCA } from "../../src/tarasca.ts";
import { mermaFue, SIN_FUERZAS } from "../../src/fuerza_base.ts";
import { MARCA, usosMarca } from "../../src/marca_caza_base.js";
import { nuevaPartida, normalizarPartida, type Partida, type Personaje } from "../../src/estado.ts";
import { ejecutar, type Resultado } from "../../src/herramientas.ts";
import { BESTIARIO, buscarCriatura, type Criatura } from "../../src/bestiario.ts";
import { TABLA, sortearEncuentro } from "../../src/encuentros.ts";
import { CLASES, RAZAS, clase as buscarClase } from "../../src/mundo.ts";
import { ESTILOS } from "../../src/estilos.ts";
import { ataquesPorAccion } from "../../src/rasgos.ts";
import { PERSONALIDADES } from "../../src/personalidades.ts";
import { rumbo } from "../../src/espacio.ts";
import { recursosDe } from "../../src/recursos.ts";
import { nvl } from "../../src/niveles.ts";
import { sombraDe } from "../../src/segador_subclases.ts";
import { rangoSeg } from "../../src/segador_subclases_base.ts";
import { AJUSTE_SEGADOR, DEUDA_COBRO, maxInvocaciones, multiplicadorDeuda, segadorNuevo } from "../../src/segador_base.ts";
import { DIRECCIONES } from "../../src/mapa.ts";
import { mod } from "../../src/reglas.ts";
import { alcanceAstral, blancosRafaga, sinProvocar } from "../../src/subclases_flagelante_base.ts";
import { instantanea, provocados } from "../../src/acciones.ts";
import { localizar, puedeActuar, turnoDe, ataquesDeCriatura, legendariasDe } from "../../src/combate.ts";
import { tragadoPor } from "../../src/condiciones.ts";
import { velocidadDe } from "../../src/velocidad.ts";
import { arteDeCombatiente, maestriaDe } from "../../src/estilos_base.ts";
import { tributoVoto } from "../../src/votos_base.ts";
import { gradoHaema, TABLA_CESTOS, TABLA_HAEMA } from "../../src/runas_haema_base.ts";
import { AJUSTE as AJUSTE_ART } from "../../src/artificiero_base.ts";
import { AJUSTE as AJUSTE_DRU, maxActivos as maxActivosDru, gastarEspaciosDru, R_ESPIRITU, R_BESTIA } from "../../src/druida_base.ts";
import { invocadosDe } from "../../src/druida.ts";
import { writeFileSync } from "node:fs";
import { TABLAS } from "../../src/dureza_base.ts";

// ------------------------------------------------------------------ argumentos
const argv = process.argv.slice(2);
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string, def: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const RAPIDO = flag("rapido");
const N = Number(opt("n", RAPIDO ? "20" : "60"));
const SEMILLA = Number(opt("semilla", "1"));
const SOLO_PRIMERO = flag("solo-primero");
const OPORTUNIDAD = flag("oportunidad");
/** --oportunidad: PV (fracción) a partir de los que un combatiente se considera malherido y se retira; clases que cuentan como lanzador/tirador. */
const MALHERIDO = 0.25;
const LANZADORES = new Set(["Hechicero", "Cantor de Pira", "Druida", "Artificiero"]);
/** Contadores del modelo de movimiento (suma de toda la ejecución; se imprimen al final). */
const MOV = { ataques: 0, impactosPosibles: 0, retiradas: 0, destrabadas: 0, cambios: 0, remolinos: 0, pasos: 0, discrepancias: 0, porQuien: {} as Record<string, number> };
const NIVELES = opt("niveles", "1,5,9,13").split(",").map(Number);
const MAX_ASALTOS = 20;

// ------------------------------------------------------------------ PRNG con semilla
let estado = 1;
const mulberry = (): number => { estado = (estado + 0x6d2b79f5) | 0; let t = Math.imul(estado ^ (estado >>> 15), 1 | estado); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b: Uint32Array) => { b[0] = mulberry(); return b; };
const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const sembrar = (id: string) => { estado = (hash(`${SEMILLA}|${id}`) || 1) | 0; };
const azar = () => mulberry() / 0x100000000;

// ------------------------------------------------------------------ grupos de PJ
type Atr = "fue" | "des" | "con" | "int" | "sab" | "car";
interface Plantilla {
  clase: string;
  serie: Record<Atr, number>; // serie estándar 15,14,13,12,10,8 repartida según la clase
  principal: Atr; // donde van los aumentos de característica
  ca: number;
  inventario: string[];
  principalArma: string;
  secundaria?: string;
  dosManos?: boolean;
  dado: string; // dado de daño del arma principal
  dosArmas?: boolean; // ataca también con la mano secundaria (arma ligera)
  dadoSec?: string;
}
const PLANTILLAS: Record<string, Plantilla> = {
  "Mercenario del Cuervo": { clase: "Mercenario del Cuervo", serie: { fue: 15, con: 14, des: 13, sab: 12, int: 10, car: 8 }, principal: "fue", ca: 17, inventario: ["Armadura de escamas", "Espada larga", "Escudo"], principalArma: "Espada larga", secundaria: "Escudo", dado: "1d8" },
  "Caballero Juramentado": { clase: "Caballero Juramentado", serie: { fue: 15, car: 14, con: 13, des: 12, sab: 10, int: 8 }, principal: "fue", ca: 18, inventario: ["Armadura de escamas", "Espada larga", "Escudo"], principalArma: "Espada larga", secundaria: "Escudo", dado: "1d8" },
  "Berserker de Ceniza": { clase: "Berserker de Ceniza", serie: { fue: 15, con: 14, des: 13, sab: 12, int: 10, car: 8 }, principal: "fue", ca: 14, inventario: ["Pieles de ceniza", "Hacha a dos manos"], principalArma: "Hacha a dos manos", dosManos: true, dado: "1d12" },
  "Cazador de Brujas": { clase: "Cazador de Brujas", serie: { des: 15, sab: 14, con: 13, fue: 12, int: 10, car: 8 }, principal: "des", ca: 15, inventario: ["Cuero tachonado", "Shotel", "Shotel curvo"], principalArma: "Shotel", secundaria: "Shotel curvo", dado: "1d6", dosArmas: true, dadoSec: "1d6" },
  "Degollador": { clase: "Degollador", serie: { des: 15, con: 14, int: 13, sab: 12, fue: 10, car: 8 }, principal: "des", ca: 15, inventario: ["Armadura de cuero", "Daga", "Cuchillo"], principalArma: "Daga", secundaria: "Cuchillo", dado: "1d4", dosArmas: true, dadoSec: "1d4" },
  "Flagelante": { clase: "Flagelante", serie: { des: 15, sab: 14, con: 13, fue: 12, int: 10, car: 8 }, principal: "des", ca: 14, inventario: ["Maza", "Hábito de penitente"], principalArma: "Maza", dado: "1d6" },
  // Cantor de Pira (solo con --bardo): cuero, espada corta y daga (armas muy ligeras), sin Ataque adicional; el CAR es su principal.
  "Cantor de Pira": { clase: "Cantor de Pira", serie: { car: 15, des: 14, con: 13, sab: 12, int: 10, fue: 8 }, principal: "car", ca: 13, inventario: ["Armadura de cuero", "Espada corta", "Daga", "Zanfona"], principalArma: "Espada corta", secundaria: "Daga", dado: "1d6", dosArmas: true, dadoSec: "1d4" },
  // Artificiero (solo con --artificiero; BALANCE §43): cuero tachonado, escudo y martillo de guerra; INT principal (autómata, granadas, CD).
  "Artificiero": { clase: "Artificiero", serie: { int: 15, con: 14, des: 13, sab: 12, fue: 10, car: 8 }, principal: "int", ca: 15, inventario: ["Cuero tachonado", "Escudo", "Martillo de guerra", "Herramientas de ingeniero"], principalArma: "Martillo de guerra", secundaria: "Escudo", dado: "1d8" },
  // Druida (solo con --druida; BALANCE §44): cuero, rodela y bastón; SAB principal (invocaciones, hechizos elementales). Sin Ataque adicional.
  "Druida": { clase: "Druida", serie: { sab: 15, con: 14, des: 13, int: 12, fue: 10, car: 8 }, principal: "sab", ca: 13, inventario: ["Armadura de cuero", "Rodela", "Bastón", "Honda"], principalArma: "Bastón", dado: "1d6" },
  // Segador (solo con --segador; BALANCE §49): cuero, guadaña de Neter (CAR, 1d10, a dos manos; se invoca antes del combate); CAR principal.
  "Segador": { clase: "Segador", serie: { car: 15, con: 14, des: 13, sab: 12, int: 10, fue: 8 }, principal: "car", ca: 13, inventario: ["Armadura de cuero"], principalArma: "Guadaña de Neter", dosManos: true, dado: "1d10" },
  "Hechicero": { clase: "Hechicero", serie: { int: 15, con: 14, des: 13, sab: 12, car: 10, fue: 8 }, principal: "des", ca: 12, inventario: ["Bastón", "Daga", "Ropa de viaje"], principalArma: "Bastón", dado: "1d6" },
};
// --placas: el Caballero con armadura de placas (CA 20 con escudo; reforma de armaduras, docs/BALANCE.md §36). El simulador no mide sus costes (desventajas, sed, vulnerabilidades).
if (flag("placas")) Object.assign(PLANTILLAS["Caballero Juramentado"], { ca: 20, inventario: ["Armadura de placas", "Espada larga", "Escudo"] });
// Composiciones variadas de 4 (se rotan por nº de combate).
const COMPOSICIONES: string[][] = [
  ["Mercenario del Cuervo", "Caballero Juramentado", "Cazador de Brujas", "Hechicero"],
  ["Berserker de Ceniza", "Flagelante", "Degollador", "Mercenario del Cuervo"],
  ["Caballero Juramentado", "Berserker de Ceniza", "Cazador de Brujas", "Degollador"],
  ["Mercenario del Cuervo", "Flagelante", "Hechicero", "Cazador de Brujas"],
  ["Berserker de Ceniza", "Caballero Juramentado", "Flagelante", "Degollador"],
];
const RAZAS_TIERRA = RAZAS.filter((r) => r.nombre !== "Tritón de las Mareas").map((r) => r.nombre);

function bonosRaza(nombreRaza: string): Partial<Record<Atr, number>> {
  const t = RAZAS.find((r) => r.nombre === nombreRaza)?.atributos ?? "";
  if (/todos los atributos/.test(t)) return { fue: 1, des: 1, con: 1, int: 1, sab: 1, car: 1 };
  const out: Partial<Record<Atr, number>> = {};
  for (const m of t.matchAll(/\+(\d)\s+(FUE|DES|CON|INT|SAB|CAR)/g)) out[m[2].toLowerCase() as Atr] = Number(m[1]);
  return out;
}
const dadoGolpeDe = (c: string) => buscarClase(c)?.dadoGolpe ?? 8;
function pvMax(c: string, nivel: number, con: number): number {
  const d = dadoGolpeDe(c), m = mod(con);
  return Math.max(1, d + m + (nivel - 1) * (Math.floor(d / 2) + 1 + m));
}

interface OpcionesGrupo { /** Fuerza mermada (solo --fuerza). */ fuerza?: boolean; /** Segador con las reglas de antes (sin `reglas_segador`; solo --segador). */ segadorViejo?: boolean; nivel: number; indice: number; /** Votos vinculantes activos de los cuatro PJ (solo --votos): ids del catálogo. */ votos?: string[]; /** Subclase del Flagelante (solo --subclase): id o nombre, y el elemento del Dragón ascendente. */ subclase?: string; /** Subclase del Segador (solo --subseg). */ subSegador?: string; elemento?: string; razas?: string[]; composicion?: string[]; /** Una antorcha en el inventario del primer PJ (el grupo lleva luz). */ luz?: boolean; /** Rasgos de personalidad de los cuatro PJ. */ personalidad?: string[]; /** Veteranía de los cuatro PJ (por defecto, la del nivel). */ veterania?: string }
interface Escena { p: Partida; E: (n: string, d: object) => Resultado; pjs: string[]; plantillas: Record<string, Plantilla> }
const errores: Record<string, number> = {}; // errores de integración agrupados
const anotar = (clave: string) => { errores[clave] = (errores[clave] ?? 0) + 1; };

/** Hechizos del Druida simulado (cupo 2/3/4; círculo = el de sus espacios: 1, 2 desde el nivel 4, 3 desde el 11): daño de agua y viento. */
const HECHIZOS_SIM_DRU = (nv: number) => nv >= 11 ? ["Chorro a presión", "Ola", "Látigo de agua", "Cuchilla de viento"] : nv >= 7 ? ["Chorro a presión", "Cuchilla de viento", "Látigo de agua"] : nv >= 4 ? ["Chorro a presión", "Látigo de agua"] : ["Látigo de agua", "Chispa"];
/** Ataque de hechizo que se simula por círculo (el motor no resuelve el daño de los hechizos contra criaturas): el mejor que le cuadre de los que sabe. */
const ATAQUES_SIM_DRU: { hechizo: string; circulo: number; dano: string; tipo: string }[] = [{ hechizo: "Ola", circulo: 3, dano: "8d6", tipo: "contundente" }, { hechizo: "Chorro a presión", circulo: 2, dano: "4d8", tipo: "contundente" }, { hechizo: "Látigo de agua", circulo: 1, dano: "2d6", tipo: "contundente" }];
function montarGrupo(o: OpcionesGrupo): Escena {
  const p = nuevaPartida(); if (opt("clases-v", "")) p.reglas_clases = Number(opt("clases-v", "")); normalizarPartida(p);
  if (o.segadorViejo) delete p.reglas_segador;
  if (!o.fuerza) delete p.reglas_fuerza; // Fuerza mermada: solo se mide con --fuerza; las demás tablas quedan como estaban
  const E = (n: string, d: object): Resultado => { try { const r = ejecutar(n, d, p);
  if (flag("sin-dureza")) delete p.reglas_dureza; // la base histórica de BALANCE (§1-§44) se midió sin dureza
  else if (opt("dureza-v", "")) p.reglas_dureza = Number(opt("dureza-v", ""));
  if (opt("tabla-cr", "")) TABLAS[p.reglas_dureza ?? 2].criaturas = opt("tabla-cr", "").split(";").map((x) => { const [d, v] = x.split(":"); const q = v.split(",").map(Number); return { desde: Number(d), pv: q[0], atq: q[1], danoPct: q[2], secuaces: q[3] }; }); // --tabla-cr "1:1.1,2,0,0;4:…" (desde:pv,atq,danoPct,secuaces): prueba de tramos sin editar la tabla
  for (const x of opt("ajuste-hum", "").split(";").filter(Boolean)) { const [d, ...v] = x.split(":")[1].split(",").map(Number); const t = TABLAS[p.reglas_dureza ?? 2].humanos.find((q) => q.desde === Number(x.split(":")[0])); if (t) Object.assign(t, { pv: d, atq: v[0], danoPct: v[1], ca: v[2], mas: v[3] ?? 0 }); } // --ajuste-hum "5:2.5,4,0.6,1,0;9:…" (desde:pv,atq,danoPct,ca,mas): prueba de valores sin editar la tabla
      // Terco: si la dote lo salva (queda en 1 PV) no debe quedar «inconsciente».
      for (const m of String(r.contenido).matchAll(/💪 (.+?) debería caer a 0 PV, pero es Terco/g)) if (p.personajes[m[1]]?.condiciones.includes("inconsciente")) anotar("MOTOR: Terco salva al PJ (1 PV) pero queda «inconsciente» por la herida");
      return r; } catch (e) { anotar(`EXCEPCION en ${n}: ${String((e as Error).message).slice(0, 80)}`); return { contenido: String((e as Error).message), aviso: null, error: true }; } };
  const comp = o.composicion ?? COMPOSICIONES[o.indice % COMPOSICIONES.length];
  const pjs: string[] = [], plantillas: Record<string, Plantilla> = {};
  comp.forEach((cl, j) => {
    const t = PLANTILLAS[cl];
    let ir = o.indice * 3 + j * 2;
    // El Draconiano de Hollín no puede ser Hechicero (sin don mágico no hay Hechicero): en la rotación, el Hechicero salta a la raza siguiente.
    const magica = cl === "Hechicero" || cl === "Cantor de Pira" || (flag("don") && (cl === "Artificiero" || cl === "Druida"));
    if (magica && RAZAS_TIERRA[ir % RAZAS_TIERRA.length] === "Draconiano de Hollín") ir++;
    let raza = o.razas?.[j] ?? RAZAS_TIERRA[ir % RAZAS_TIERRA.length];
    // Con las razas impuestas (--comparar, agua) también: rechazado el personaje, el simulador se caía.
    if (magica && raza === "Draconiano de Hollín") raza = RAZAS_TIERRA[(RAZAS_TIERRA.indexOf(raza) + 1) % RAZAS_TIERRA.length];
    const atr = { ...t.serie } as Record<Atr, number>;
    for (const [k, v] of Object.entries(bonosRaza(raza))) atr[k as Atr] += v as number;
    // Aumentos de característica de los niveles 4, 8, 12 (+2 al principal hasta 20; el resto a CON).
    for (const n of [4, 8, 12, 16, 19]) if (o.nivel >= n) { const k: Atr = atr[t.principal] <= 18 ? t.principal : "con"; atr[k] = Math.min(20, atr[k] + 2); }
    const nombre = `${cl.split(" ")[0]}${j + 1}`;
    const extra: Record<string, unknown> = {};
    if (cl === "Hechicero") { extra.tipos_magia = ["fuego"]; extra.linaje = "noble"; }
    if (raza === "Humano del Faro") extra.dote = "Terco";
    if (o.personalidad) extra.personalidad = o.personalidad;
    if (o.veterania) extra.veterania = o.veterania;
    const r = E("guardar_personaje", { don_arcano: (cl === "Artificiero" || cl === "Druida") && flag("don"), nombre, jugador: nombre, genero: "Femenino", raza, clase: cl, nivel: o.nivel, pv_max: pvMax(cl, o.nivel, atr.con), ca: t.ca, atributos: atr, inventario: [...t.inventario, ...(o.luz && j === 0 ? ["Antorcha"] : []), ...(cl === "Artificiero" && flag("arma") ? ["Hacha a dos manos"] : [])], ...extra });
    if (r.error) anotar(`guardar_personaje rechazado (${cl}/${raza}): ${r.contenido.slice(0, 80)}`);
    if (o.votos?.length) (p.personajes[nombre] as unknown as { votos: unknown }).votos = o.votos.map((id) => ({ id, medio: "pergamino" })); // el beneficio lo aplica el motor real; sin ritual
    if (o.votos?.length) { const pp = p.personajes[nombre]; const tr = tributoVoto(pp); if (tr) pp.pv = Math.max(1, pp.pv - tr); } // el tributo de Sangre: el primer combate del día empieza con ese menos
    if ((cl === "Flagelante" && o.subclase) || (cl === "Segador" && o.subSegador)) { const h = E("modificar_personaje", { nombre, subclase: cl === "Segador" ? o.subSegador : o.subclase, ...(o.elemento ? { elemento: o.elemento } : {}) }); if (h.error) anotar(`${cl}: subclase rechazada: ${h.contenido.replace(/\s+/g, " ").slice(0, 90)}`); }
    if (cl === "Druida") { const h = E("modificar_personaje", { nombre, agregar_hechizos: HECHIZOS_SIM_DRU(o.nivel) }); if (h.error) anotar(`Druida: hechizos rechazados: ${h.contenido.replace(/\s+/g, " ").slice(0, 90)}`); }
    const e = cl === "Segador" ? E("guadana", { quien: nombre, accion: "invocar" }) : E("empunar", t.dosManos ? { quien: nombre, principal: t.principalArma, a_dos_manos: true } : { quien: nombre, principal: t.principalArma, ...(t.secundaria ? { secundaria: t.secundaria } : {}) });
    if (e.error) anotar(`empunar rechazado (${cl}): ${e.contenido.slice(0, 80)}`);
    pjs.push(nombre); plantillas[nombre] = t;
  });
  return { p, E, pjs, plantillas };
}

// ------------------------------------------------------------------ criaturas: parseo del ataque
interface AtaqueCr { arma: string; dano: string; tipo?: string; veces: number }
const TIPOS: Record<string, string> = { cortante: "corte", perforante: "punta", contundente: "contundente" };
function parsearAtaque(c: Criatura): AtaqueCr {
  const lineas = c.ataques.filter((l) => /:\s*\+\d+/.test(l) && !/arrojadiz|a distancia|\d+\/\d+ m|si tiene|objetivo apresado|solo si/i.test(l));
  const multi = SOLO_PRIMERO ? undefined : lineas.find((l) => /\(x\d/i.test(l));
  const linea = multi ?? lineas[0] ?? c.ataques[0] ?? "";
  const veces = multi ? Number(/\(x(\d+)/i.exec(multi)![1]) : 1;
  const arma = (/^([^:(]+)/.exec(linea)?.[1] ?? "").trim();
  const resto = linea.slice(linea.indexOf(",") + 1).split(";")[0];
  const trozos = [...resto.matchAll(/(\d*d\d+)(\s*[+-]\s*\d+)?/g)].map((m) => `${m[1]}${(m[2] ?? "").replace(/\s+/g, "")}`);
  const dano = trozos.length ? trozos.join("+") : "1d6+2";
  const tipo = Object.keys(TIPOS).find((k) => resto.includes(k));
  return { arma: arma || "ataque", dano, tipo: tipo ? TIPOS[tipo] : undefined, veces };
}

// ------------------------------------------------------------------ combate
/** Presiones de los nervios que NO son miedo (rutina del combate o carácter): el resto cuenta como «miedo real». */
const CAUSAS_NO_MIEDO = new Set(["golpea después", "malherido", "carácter tenso"]);
export interface Resultado1 {
  victoria: boolean; derrota: boolean; empate: boolean; asaltos: number; pjCaidos: number; pjMuertos: number; pjTotal: number;
  pvRestantes: number; pvTotal: number; rechazadas: number; acciones: number; anomalias: string[];
  /** Algún PJ sufrió una penalización de nervios (cualquier causa). */ nervios: boolean;
  /** Algún PJ sufrió nervios con una causa de MIEDO (rival terrible, inferioridad, aliado caído, oscuridad, presión extra): «miedo real». */ miedo: boolean;
  /** Qué causas de nervios salieron en el combate (una vez cada una, aunque se repitan). */ causas: string[];
  /** Por clase de PJ (una por combate): caído al final, fracción de PV que le queda y daño que infligió a las criaturas (solo lo usa --flagelante). */
  porClase?: Record<string, { caido: boolean; pv: number; dano: number }>;
}
/** Activo = vivo, con PV y consciente. (Terco no deja inconsciente a quien salva: ver docs/BALANCE.md.) */
const vivoPJ = (p: Personaje) => !p.condiciones.includes("muerto") && p.pv > 0 && !p.condiciones.includes("inconsciente") && !p.condiciones.includes(SIN_FUERZAS);

function posicionar(sc: Escena, enemigos: string[], metros = 10) {
  const { E, pjs } = sc;
  if (OPORTUNIDAD) { // misma formación, escrita directamente en el plano: plano {poner} de «Lobo 2» borra a «Lobo» (coincidencia parcial de nombres) y con movimiento real nadie podría volver a alcanzarlo
    const puntos: Record<string, { x: number; y: number; tipo: "pj" | "pnj" }> = {};
    [[0, 0], [1.5, 0], [0, 1.5], [1.5, 1.5]].forEach(([x, y], i) => { if (pjs[i]) puntos[pjs[i]] = { x, y, tipo: "pj" }; });
    enemigos.forEach((n, i) => { puntos[n] = { x: 2 * i, y: -metros, tipo: "pnj" }; });
    sc.p.plano = { escena: "arena", puntos };
    return;
  }
  E("plano", { escena: "arena", poner: [{ nombre: pjs[0] }] });
  const rel: [string, string, string][] = [[pjs[1], pjs[0], "E"], [pjs[2], pjs[0], "S"], [pjs[3], pjs[1], "S"]];
  E("plano", { poner: rel.map(([n, ref, dir]) => ({ nombre: n, ref, direccion: dir, metros: 1.5 })) });
  E("plano", { poner: enemigos.map((n, i) => ({ nombre: n, ref: i === 0 ? pjs[0] : enemigos[i - 1], direccion: i === 0 ? "N" : "E", metros: i === 0 ? metros : 2 })) });
}

function simularCombate(sc: Escena, defs: { nombre: string; def: Criatura }[], opciones: { /** Tope de asaltos (--jefes: los combates largos contra un jefe no deben quedar en empate). */ asaltos?: number; /** Flagelante con subclase (solo --subclase): usa sus rasgos al empezar su turno (Ráfaga astral, Aliento ascendente, Finta ebria, Bálsamo de dolor, Intercesión). */ subclase?: boolean; /** Política del Druida (solo --druida): «solo» pelea con el bastón; «completo» invoca, ordena a sus invocados y lanza Chorro a presión. */ druida?: "solo" | "completo"; /** Política del Segador (solo --segador). */ segador?: PoliticaSegador; /** Solo --tarasca: el jefe usa además sus habilidades con recarga, sus acciones legendarias, agarra y traga; el grupo, desde dentro, ataca el corazón si está abierto. */ jefeCompleto?: boolean; /** Solo --subseg: quien está retenido (velocidad 0) no se coloca junto al rival (las raíces del Sembrador). */ retenidos?: boolean; /** Flagelante: conjura los Cestos de sangre al empezar su turno si no los lleva (BALANCE §31). */ cestos?: boolean; agua?: "entrar" | "sumergir"; alIniciar?: (sc: Escena) => void; /** Solo --drenaje: ataque del primer golpe de cada criatura con ese nombre (el Wendigo muerde y luego araña). */ primero?: Record<string, AtaqueCr>; /** Política del Cantor de Pira (solo --bardo): himno en el asalto 1, inspiración al PJ de mayor bono, o todo (más Contracanto y Disonancia). */ apoyo?: "himno" | "inspiracion" | "todo"; /** Política del Artificiero (solo --artificiero): «solo» pelea con el martillo; «completo» infunde Arma de ceniza y Escudo de pulsos, tiene autómata (ataca con la acción adicional) y lanza la Granada de ceniza; «fusion» lleva el autómata como armadura. */ artificiero?: "solo" | "completo" | "fusion" } = {}): Resultado1 {
  const { p, E, pjs } = sc;
  const nombres = defs.map((d) => d.nombre);
  const ataques: Record<string, AtaqueCr> = {};
  const tirador: Record<string, boolean> = {}; // criaturas con algún ataque a distancia en su ficha (solo lo usa --oportunidad)
  for (const d of defs) tirador[d.nombre] = d.def.ataques.some((l) => /a distancia|\d+\/\d+ m/i.test(l));
  for (const d of defs) {
    const r = E("aparecer_criatura", { nombre: d.nombre, ...(buscarCriatura(d.def.nombre) ? { plantilla: d.def.nombre } : { definicion: d.def }), repetir: true });
    if (r.error) anotar(`aparecer_criatura rechazado (${d.def.nombre}): ${r.contenido.slice(0, 80)}`);
    ataques[d.nombre] = parsearAtaque(d.def);
  }
  if (flag("papeles")) for (const n of pjs) if (p.personajes[n].clase === "Cazador de Brujas" && !p.runas) E("papeles", { quien: n, accion: "colocar", escenario: "cerrado" });
  opciones.alIniciar?.(sc);
  if (opciones.artificiero && opciones.artificiero !== "solo") for (const n of pjs) if (p.personajes[n].clase === "Artificiero") {
    const q = (d: object) => { const r = E("artificiero", { quien: n, ...d }); if (r.error) anotar(`artificiero rechazado: ${r.contenido.replace(/\s+/g, " ").slice(0, 90)}`); return r; };
    q({ accion: "planos", planos: ["arma_ceniza", "escudo_pulsos", "filo_brasa"] });
    q({ accion: "infundir", plano: "arma_ceniza", objeto: "Martillo de guerra" });
    if (p.personajes[n].nivel >= 4) q({ accion: "infundir", plano: "escudo_pulsos", objeto: "Escudo" }); // cupo 1 en el nivel 1
    q({ accion: "automata_crear" });
    if (flag("arma") && p.personajes[n].nivel >= 9) q({ accion: "automata_arma", objeto: "Hacha a dos manos" }); // --arma: el autómata empuña un hacha a dos manos desde el nivel real 9
  }
  const ini = E("iniciativa", { participantes: [...pjs, ...nombres] });
  if (ini.error) anotar(`iniciativa rechazada: ${ini.contenido.slice(0, 80)}`);
  posicionar(sc, nombres);
  if (opciones.agua) { const r = E("agua", { accion: opciones.agua, quienes: [...pjs, ...nombres] }); if (r.error) anotar(`agua rechazada: ${r.contenido.slice(0, 80)}`); }

  let rechazadas = 0, acciones = 0, nervios = false, miedo = false;
  const causas = new Set<string>();
  const anomalias: string[] = [];
  const pos = (n: string) => p.plano?.puntos[n];
  const dist = (a: string, b: string) => { const x = pos(a), y = pos(b); return x && y ? Math.hypot(x.x - y.x, x.y - y.y) : Infinity; };
  const vivosEnem = () => nombres.filter((n) => (p.jefes[n]?.pv ?? 0) > 0);
  const vivosPJ = () => pjs.filter((n) => vivoPJ(p.personajes[n]));
  /** Objetivos de las criaturas: los PJ y los invocados en pie. */
  const blancos = () => [...vivosPJ(), ...invocadosDe(p).map((x) => x.nombre)];
  const pvDe = (n: string) => (p.personajes[n] ? p.personajes[n].pv : p.jefes[n]?.pv ?? p.combate?.pnj?.[n]?.pv ?? 0);
  const fin = () => !vivosEnem().length || !vivosPJ().length;
  const danoPJ: Record<string, number> = {};
  const pvEnemigos = () => nombres.reduce((s2, n) => s2 + Math.max(0, p.jefes[n]?.pv ?? 0), 0);
  const llamar = (nombre: string, datos: object): Resultado => {
    acciones++;
    const antes = nombre === "atacar" && pjs.includes((datos as { atacante: string }).atacante) ? pvEnemigos() : -1;
    const r = E(nombre, datos);
    if (antes >= 0) { const q = (datos as { atacante: string }).atacante; danoPJ[q] = (danoPJ[q] ?? 0) + (antes - pvEnemigos()); }
    if (nombre === "atacar" && pjs.includes((datos as { atacante: string }).atacante)) {
      const m = /nervios [−-]\d+ \(([^)]*)\)/.exec(r.contenido);
      if (m) { nervios = true; for (const c of m[1].split(", ")) { causas.add(c); if (!CAUSAS_NO_MIEDO.has(c)) miedo = true; } }
    }
    if (process.env.BALANCE_TRACE) console.log(`  [${nombre}] ${r.contenido.split("\n").filter((l) => /^→|^Daño|−.*PV|^[A-Za-zÁ-ú0-9 ]+ ataca|Torpeza|ventaja|desventaja/.test(l)).join(" | ").slice(0, 260)}`);
    if (r.error && process.env.BALANCE_DEBUG) console.log("RECHAZO", nombre, JSON.stringify(datos), r.contenido.slice(0, 200));
    if (r.error) { rechazadas++; anotar(`${nombre} rechazado: ${r.contenido.replace(/\s+/g, " ").replace(/\d+(\.\d+)?/g, "#").slice(0, 90)}`); }
    return r;
  };
  /** Se coloca junto al rival más cercano y devuelve los rivales al alcance (≤ 2 m), el de menos PV primero. */
  const acercarse = (yo: string, rivales: string[]): string[] => {
    if (OPORTUNIDAD) return colocar(yo, rivales);
    if (!rivales.length) return [];
    let cerca = rivales.slice().sort((a, b) => dist(yo, a) - dist(yo, b))[0];
    if (dist(yo, cerca) > 1.9 && !(opciones.retenidos && velocidadDe(p, localizar(p, yo)).metros <= 0)) {
      const rb = pos(cerca) && pos(yo) ? rumbo(pos(cerca)!, pos(yo)!) : { dir: DIRECCIONES[0] };
      E("plano", { poner: [{ nombre: yo, ref: cerca, direccion: rb.dir, metros: 1.5 }] });
    }
    return rivales.filter((r) => dist(yo, r) <= 2).sort((a, b) => pvDe(a) - pvDe(b));
  };
  // ---------------------------------------------------------------- movimiento y ataques de oportunidad (solo --oportunidad; BALANCE §47)
  /** Alcance cuerpo a cuerpo: 2 m, o el de los brazos astrales (la función real del motor). */
  const alcanceDe = (n: string) => Math.max(2, p.personajes[n] ? alcanceAstral(p.personajes[n]) : 0, p.personajes[n] && /guada[ñn]a de neter/i.test(p.personajes[n].manos?.principal ?? "") ? 3 : 0);
  const fracPV = (n: string) => pvDe(n) / Math.max(1, p.personajes[n]?.pv_max ?? p.jefes[n]?.pv_max ?? p.combate?.pnj?.[n]?.pv_max ?? 1);
  const puedeAun = (n: string) => pvDe(n) > 0 && puedeActuar(localizar(p, n)) === null;
  const rivalesDe = (n: string) => (nombres.includes(n) ? blancos() : vivosEnem());
  /** Trabado: rivales que pueden actuar y me tienen dentro de SU alcance. */
  const trabadoCon = (n: string) => rivalesDe(n).filter((r) => puedeAun(r) && dist(n, r) <= alcanceDe(r));
  /** ¿Se mueve sin provocar? (los mismos predicados que usa provocados() del motor). */
  const exento = (n: string) => { const c = localizar(p, n); return !!turnoDe(p, n).retirada || (!!arteDeCombatiente(c, "danza") && maestriaDe(c) === 3) || (c.tipo === "pj" && sinProvocar(c.p)); };
  /** Quién tendría ataque de oportunidad si «n» acabara en «hasta». */
  const amenazas = (n: string, hasta: { x: number; y: number }) => exento(n) ? [] : trabadoCon(n).filter((r) => { const q = pos(r)!; return !turnoDe(p, r).reaccion && Math.hypot(hasta.x - q.x, hasta.y - q.y) > alcanceDe(r); });
  const restante = (n: string) => Math.max(0, velocidadDe(p, localizar(p, n)).metros - (turnoDe(p, n).movido ?? 0));
  /** Se mueve con plano {mover} (el motor recorta a la velocidad) y se resuelven los ataques de oportunidad. */
  const moverYCobrar = (n: string, como: { hacia?: string; de?: string; metros: number }) => {
    if (como.metros < 0.5) return; // el mínimo de plano {mover}
    for (const k of nombres) if (!p.jefes[k]) delete p.plano!.puntos[k]; // los caídos salen del plano (si no, su punto se confunde con otro de nombre parecido)
    const antes = instantanea(p);
    const previsto = trabadoCon(n); // trabados ANTES de moverse (para el alcance largo)
    const encima = como.de && dist(n, como.de) < 0.05; // en el mismo punto no hay «lejos de»: sale hacia el norte
    const r = E("plano", { mover: [{ nombre: n, ...(encima ? { direccion: DIRECCIONES[0], metros: como.metros } : como) }] });
    if (r.error) { anotar(`plano mover rechazado: ${r.contenido.replace(/\s+/g, " ").slice(0, 90)}`); return; }
    // Hasta 2 m decide el motor (provocados); con más alcance (Yo astral) el motor aún usa 2 m, así que se comprueba aquí con el alcance real.
    const normales = [...r.contenido.matchAll(/sale del alcance de (.+?) sin retirarse/g)].map((m) => m[1]).filter((o) => alcanceDe(o) <= 2);
    const largos = exento(n) ? [] : previsto.filter((o) => alcanceDe(o) > 2 && !turnoDe(p, o).reaccion && dist(n, o) > alcanceDe(o));
    for (const o of new Set([...normales, ...largos])) {
      if (pvDe(n) <= 0 || !puedeAun(o) || turnoDe(p, o).reaccion) continue;
      const q = p.personajes[o], a = ataques[o];
      let d: Record<string, unknown> = {};
      if (q) { const t = sc.plantillas[o], am = modAtaque(q); d = { arma: t.principalArma, dano: `${t.dado}${am >= 0 ? "+" : ""}${am}` }; }
      else if (a) d = { arma: a.arma, dano: a.dano, ...(a.tipo ? { tipo_dano: a.tipo } : {}) };
      const g = llamar("atacar", { atacante: o, objetivo: n, ...d, reaccion: true });
      if (!g.error) { MOV.ataques++; const k = q ? q.clase : nombres.includes(o) ? "criaturas" : "invocados"; MOV.porQuien[k] = (MOV.porQuien[k] ?? 0) + 1; contragolpes(g.contenido); }
    }
    if (provocados(p, antes).length && exento(n)) MOV.discrepancias++; // el motor y el simulador deben coincidir en quién está exento
  };
  const esLanzador = (n: string) => (p.personajes[n] ? LANZADORES.has(p.personajes[n].clase) : !!tirador[n]);
  /** Prioridad de blanco, la misma para los dos bandos: lanzador o tirador primero y, después, el de menos PV. */
  const porPrioridad = (a: string, b: string) => Number(esLanzador(b)) - Number(esLanzador(a)) || pvDe(a) - pvDe(b);
  /** Elige blanco, se mueve si hace falta y devuelve los rivales al alcance, el elegido primero. */
  const colocar = (yo: string, rivales: string[]): string[] => {
    if (!rivales.length || pvDe(yo) <= 0) return [];
    const R = alcanceDe(yo), parada = R - 0.5;
    const enAlcance = () => rivales.filter((r) => pvDe(r) > 0 && dist(yo, r) <= R).sort(porPrioridad);
    const marcado = turnoDe(p, yo).ayuda?.contra; // Finta ebria, ayudar: se prefiere al blanco marcado
    const q = rivales.slice().sort(porPrioridad);
    let ahora = enAlcance();
    const quedan = restante(yo);
    const llego = (r: string) => dist(yo, r) <= parada + quedan;
    let meta: string | undefined;
    if (marcado && ahora.includes(marcado)) return [marcado, ...ahora.filter((x) => x !== marcado)];
    if (marcado && q.includes(marcado) && llego(marcado)) meta = marcado;
    else if (quedados.has(yo) && !trabadoCon(yo).length && sanos(yo)) return ahora; // se retiró: no vuelve a la refriega mientras quede un aliado entero
    else if (!ahora.length) meta = q.find(llego) ?? rivales.slice().sort((a, b) => dist(yo, a) - dist(yo, b))[0];
    else {
      const a = ahora[0], b = q.find((r) => !ahora.includes(r) && llego(r));
      if (b && ((esLanzador(b) && !esLanzador(a)) || pvDe(b) <= pvDe(a) / 2)) {
        const x = pos(yo)!, y = pos(b)!, d = dist(yo, b), f = Math.max(0, d - parada) / d;
        if (!amenazas(yo, { x: x.x + (y.x - x.x) * f, y: x.y + (y.y - x.y) * f }).length || fracPV(yo) > 0.5) { meta = b; MOV.cambios++; } // solo se arriesga a un golpe de oportunidad con más de la mitad de PV
      }
    }
    if (!meta) return ahora;
    if (dist(yo, meta) > R) moverYCobrar(yo, { hacia: meta, metros: Math.min(quedan, dist(yo, meta) - parada) });
    if (pvDe(yo) <= 0) return [];
    ahora = enAlcance();
    return ahora.includes(meta) ? [meta, ...ahora.filter((x) => x !== meta)] : ahora;
  };
  /** Aliados de «n» en pie y no malheridos. */
  const sanos = (n: string) => (nombres.includes(n) ? vivosEnem() : vivosPJ()).some((x) => x !== n && fracPV(x) > MALHERIDO);
  const quedados = new Set<string>(); // ya se retiraron (una vez por combate)
  /** ¿Le toca retirarse? Malherido, trabado, sin haberlo hecho antes y con algún aliado entero. */
  const debeRetirarse = (n: string) => OPORTUNIDAD && !quedados.has(n) && pvDe(n) > 0 && fracPV(n) <= MALHERIDO && trabadoCon(n).length > 0 && sanos(n) && restante(n) > 0;
  /** Se aleja del rival más cercano. Si nadie le cobraría el movimiento, ataca antes (golpea); si no, primero se destraba (accion_combate retirarse, gasta su acción). */
  const retirarse = (n: string, golpea: () => void) => {
    const huye = () => { const c = trabadoCon(n).sort((a, b) => dist(n, a) - dist(n, b))[0]; if (c) moverYCobrar(n, { de: c, metros: restante(n) }); };
    quedados.add(n); MOV.retiradas++;
    if (pasoTrasGolpear(n, golpea)) return;
    const x = pos(n)!, c = trabadoCon(n).sort((a, b) => dist(n, a) - dist(n, b))[0], y = pos(c)!, d = dist(n, c), m = restante(n);
    const [ux, uy] = d < 0.05 ? [0, -1] : [(x.x - y.x) / d, (x.y - y.y) / d];
    if (!amenazas(n, { x: x.x + ux * m, y: x.y + uy * m }).length) { golpea(); if (pvDe(n) > 0 && !fin()) huye(); }
    else { const r = E("accion_combate", { quien: n, accion: "retirarse" }); if (r.error) { anotar(`retirarse rechazado: ${r.contenido.slice(0, 80)}`); golpea(); return; } MOV.destrabadas++; huye(); }
  };
  /** Segador con Paso entre tumbas: golpea y salta (acción adicional, sin ataques de oportunidad) junto a un aliado sin rivales encima. */
  const huyendo = new Set<string>();
  const pasoTrasGolpear = (n: string, golpea: () => void): boolean => {
    const q = p.personajes[n];
    if (!q || !segadorNuevo(q) || !(q.invocaciones ?? []).includes("Paso entre tumbas")) return false;
    const refugio = () => vivosPJ().find((x) => x !== n && dist(n, x) <= 10 && dist(n, x) > 3 && !vivosEnem().some((r) => dist(x, r) <= 3));
    if (!refugio()) return false;
    huyendo.add(n); golpea(); huyendo.delete(n);
    const x = refugio();
    if (x && vivoPJ(q) && !fin() && !E("invocacion", { quien: n, accion: "usar", nombre: "Paso entre tumbas", objetivo: x }).error) MOV.pasos++;
    return true;
  };
  /** Al empezar su turno caduca la retirada del anterior (el motor solo la borra cuando ataca o usa una acción: ver BALANCE §47). */
  const empiezaTurno = (n: string) => { if (OPORTUNIDAD) delete turnoDe(p, n).retirada; };
  const contragolpes = (txt: string) => {
    for (const m of txt.matchAll(/atacar \{atacante: «([^»]+)», objetivo: «([^»]+)», reaccion: true/g)) {
      const [, quien, contra] = m;
      if (!p.personajes[quien] || !vivoPJ(p.personajes[quien]) || (p.jefes[contra]?.pv ?? 0) <= 0) continue;
      const t = sc.plantillas[quien];
      const am = modAtaque(p.personajes[quien]);
      llamar("atacar", { atacante: quien, objetivo: contra, arma: t.principalArma, dano: `${t.dado}${am >= 0 ? "+" : ""}${am}`, reaccion: true });
    }
  };

  /** Una acción adicional por asalto (como el motor): Himno en el asalto 1; luego Contracanto si alguien está asustado, Inspiración al aliado de mayor bono sin dado y, con «todo», Disonancia al enemigo con más PV. */
  const apoyoDelCantor = (n: string): boolean => {
    const ronda = p.combate?.ronda ?? 1, ap = opciones.apoyo!;
    const usa = (d: object) => { const r = E("usar_recurso", { quien: n, ...d }); return !r.error; };
    if (ronda === 1 && (ap === "himno" || ap === "todo") && usa({ recurso: "Canto", opcion: "himno" })) return true;
    if (ap === "todo") {
      const asustados = vivosPJ().filter((x) => p.personajes[x].condiciones.some((c) => /asustad/i.test(c)));
      if (asustados.length && usa({ recurso: "Canto", opcion: "contracanto", objetivos: asustados.slice(0, 3) })) return true;
    }
    if (ap === "inspiracion" || ap === "todo") {
      const aliados = vivosPJ().filter((x) => x !== n && !p.personajes[x].inspiracion).sort((a, b) => Math.max(mod(p.personajes[b].atributos.fue), mod(p.personajes[b].atributos.des)) - Math.max(mod(p.personajes[a].atributos.fue), mod(p.personajes[a].atributos.des)));
      if (aliados.length && usa({ recurso: "Inspiración", objetivo: aliados[0] })) return true;
    }
    if (ap === "todo") {
      const rival = vivosEnem().filter((x) => dist(n, x) <= 9).sort((a, b) => pvDe(b) - pvDe(a))[0];
      if (rival && usa({ recurso: "Canto", opcion: "disonancia", objetivos: [rival] })) return true;
    }
    return false;
  };
  /**
   * Segador: (nuevas) Avatar en su primer turno, Quemar un alma (curarse con media vida o menos; si no, +2d8 al golpe), Guardia de hueso declarada y Siega ancha con 2+ enemigos;
   * descarga si no tiene a nadie a 3 m, si no guadaña; y con la acción adicional sella un alma (nivel 7+, sin ninguna en reserva, enemigo aún entero, sin llegar al cobro).
   */
  const turnoSegador = (n: string, dano: string) => {
    const pj = p.personajes[n], pol = opciones.segador!, nuevo = segadorNuevo(pj);
    if (pol.sinDeuda) pj.deuda = 0;
    const U = (d: object) => E("usar_recurso", { quien: n, ...d });
    const tiene = (x: string) => (pj.invocaciones ?? []).includes(x);
    const turno = () => p.combate?.turnos?.[n];
    const cabe = (base: number) => cabeDeuda(pj, base, pol);
    if (nuevo) {
      if (pj.subclase === "sembrador") rasgosSubSegador(n);
      if (!pol.sinAvatar && pj.nivel >= nvl(15) && !pj.avatar && !pj.gastados?.["Avatar de la cosecha"] && cabe(AJUSTE_SEGADOR.deudaAvatar)) U({ recurso: "Avatar de la cosecha" });
      if (!pol.sinQuemar && pj.nivel >= nvl(5) && (pj.almas?.length ?? 0) > 0 && !turno()?.quemo && !pj.quema_golpe) U({ recurso: "Quemar un alma", opcion: pj.pv <= pj.pv_max / 2 ? "curar" : "golpe" });
      if (tiene("Guardia de hueso") && !pj.guardia && cabe(1)) E("invocacion", { quien: n, accion: "usar", nombre: "Guardia de hueso" });
      if (tiene("Siega ancha") && pj.siega === undefined && !pj.gastados?.["Siega ancha"] && vivosEnem().length >= 2 && cabe(1)) E("invocacion", { quien: n, accion: "usar", nombre: "Siega ancha" });
    }
    if (pj.subclase && pj.subclase !== "sembrador") rasgosSubSegador(n);
    const uso = recursosDe(pj).find((x) => x.def.nombre === "Descarga sobrenatural");
    const lejos = !vivosEnem().some((x) => dist(n, x) <= 3);
    let ultimo: string | undefined;
    const sinGuadana = !pj.inventario.some((x) => /guada[ñn]a de neter/i.test(x)); // Neter la retuvo al cobrar
    if ((lejos || sinGuadana) && uso && uso.gastados < uso.max && vivosEnem().length && cabe(1)) {
      const obj = vivosEnem().filter((x) => dist(n, x) <= 36).sort((a, b) => pvDe(a) - pvDe(b))[0];
      if (obj) { const r = llamar("descarga", { quien: n, objetivo: obj }); if (!r.error) contragolpes(r.contenido); }
    } else if (pj.subclase === "filo" && rangoSeg(pj) >= 4 && !pj.gastados?.["Cosecha total"] && !sinGuadana && acercarse(n, vivosEnem()).length && vivosEnem().filter((x) => dist(n, x) <= 3).length >= 3 && !U({ recurso: "Cosecha total" }).error) {
      ultimo = undefined; // Filo de la siega: con 3+ enemigos encima, la Cosecha total en vez de la acción de atacar
    } else for (let k = 0; k < ataquesPorAccion(pj) && !fin() && !sinGuadana; k++) {
      const alcance = acercarse(n, vivosEnem());
      if (!alcance.length) break;
      ultimo = alcance[0];
      const r = llamar("atacar", { atacante: n, objetivo: ultimo, arma: "Guadaña de Neter", dano });
      if (r.error) break;
      contragolpes(r.contenido);
    }
    if (nuevo && !huyendo.has(n) && !pol.sinQuemar && !pol.sinSellar && pj.nivel >= nvl(5) && !(pj.almas?.length) && ultimo && vivoPJ(pj) && !fin() && !turno()?.adicional
      && (p.jefes[ultimo]?.pv ?? 0) > (p.jefes[ultimo]?.pv_max ?? 0) / 2 && cabe(3) && turno()?.heridos?.includes(ultimo)) {
      const r = E("sellar_alma", { quien: n, objetivo: ultimo });
      if (!r.error && turno()) turno()!.adicional ??= "Sellar alma";
    }
  };
  /**
   * Rasgos de subclase del Segador al empezar su turno. Pastor: llama la sombra y, después, la ordena cada asalto; su sombra distrae a favor del aliado con más daño. Acreedor: marca al enemigo
   * con más PV y le traspasa Deuda (desde el nivel 10, solo si pasa de 10, para no perder la Deuda afilada). Sembrador: quema un alma para curarse y curar a un aliado malherido. El motor rechaza lo que no toca.
   */
  const rasgosSubSegador = (n: string) => {
    const pj = p.personajes[n], r = rangoSeg(pj);
    const U = (d: object) => E("usar_recurso", { quien: n, ...d });
    const vivos = vivosEnem();
    if (!vivos.length) return;
    if (pj.subclase === "pastor") {
      const s = sombraDe(p, pj);
      if (!s) U({ recurso: "Sombra del caído" });
      else if ((s.pv ?? 0) > 0 && !turnoDe(p, n).adicional) {
        const obj = acercarse(s.nombre, vivos)[0];
        if (obj) { const g = llamar("atacar", { atacante: s.nombre, objetivo: obj }); if (!g.error) contragolpes(g.contenido); }
      }
      if (r >= 2) {
        const fuerte = vivosPJ().filter((x) => x !== n).sort((a, b) => ataquesPorAccion(p.personajes[b]) - ataquesPorAccion(p.personajes[a]) || modAtaque(p.personajes[b]) - modAtaque(p.personajes[a]))[0];
        if (fuerte) U({ recurso: "Sombra que distrae", objetivo: fuerte });
      }
    } else if (pj.subclase === "acreedor") {
      const marcado = pj.marca && (p.jefes[pj.marca.nombre]?.pv ?? 0) > 0;
      if (!marcado && !turnoDe(p, n).adicional) U({ recurso: "Marca del acreedor", objetivo: vivosEnem().sort((a, b) => pvDe(b) - pvDe(a))[0] });
      if (r >= 2 && pj.marca && (pj.deuda ?? 0) > (r >= 3 ? 10 : 0)) U({ recurso: "Traspasar la deuda" });
    } else if (pj.subclase === "sembrador" && r >= 2 && pj.almas?.length && !turnoDe(p, n).quemo) {
      const herido = vivosPJ().filter((x) => x !== n && fracPV(x) < 0.5).sort((a, b) => fracPV(a) - fracPV(b))[0];
      if (herido) U({ recurso: "Quemar un alma", opcion: "curar", objetivos: [herido] });
    }
  };
  const turnoPJ = (n: string) => {
    const pj = p.personajes[n], t = sc.plantillas[n];
    if (!vivoPJ(pj)) return;
    empiezaTurno(n);
    if (flag("marca") && usosMarca(pj) && !pj.marca_caza) { const o = vivosEnem().sort((a, b) => dist(n, a) - dist(n, b))[0]; if (o) E("usar_recurso", { quien: n, recurso: MARCA, objetivo: o }); }
    if (opciones.cestos && pj.clase === "Flagelante" && !pj.cestos) E("usar_recurso", { quien: n, recurso: "Cestos de sangre" }); // si ya no quedan usos o ya usó la acción adicional, el motor lo rechaza y no pasa nada
    if (opciones.subclase && pj.clase === "Flagelante" && pj.subclase) { // rasgos de subclase al empezar el turno; el motor rechaza lo que no toca (sin usos, sin rango, fuera de alcance) y no pasa nada
      const U = (d: object) => E("usar_recurso", { quien: n, ...d });
      const vivos = vivosEnem().sort((a, b) => pvDe(a) - pvDe(b));
      if (pj.subclase === "astral" && vivos.length) { const o = vivos.filter((x) => dist(n, x) <= 9).slice(0, blancosRafaga(pj)); if (o.length) U({ recurso: "Ráfaga astral", objetivos: o }); }
      else if (pj.subclase === "dragon" && vivos.length) { const o = vivos.filter((x) => dist(n, x) <= 6).slice(0, 3); if (o.length) U({ recurso: "Aliento ascendente", objetivos: o }); }
      else if (pj.subclase === "borracho" && vivos.length) {
        const o = acercarse(n, vivos)[0];
        if (o) { // con --oportunidad usa además el Remolino (rango 3): la finta que desplaza; si no le quedan usos, la Finta
          if (OPORTUNIDAD && !flag("sin-remolino") && !U({ recurso: "Remolino de borracho", objetivo: o }).error) MOV.remolinos++;
          else U({ recurso: "Finta ebria", objetivo: o });
        }
      }
      else if (pj.subclase === "merced") {
        const caido = pjs.find((x) => x !== n && !p.personajes[x].condiciones.includes("muerto") && p.personajes[x].pv <= 0);
        if (caido) U({ recurso: "Intercesión", objetivo: caido });
        const herido = pjs.filter((x) => x !== n && vivoPJ(p.personajes[x]) && p.personajes[x].pv < 0.6 * p.personajes[x].pv_max && dist(n, x) <= 2).sort((a, b) => p.personajes[a].pv / p.personajes[a].pv_max - p.personajes[b].pv / p.personajes[b].pv_max)[0];
        if (herido) U({ recurso: "Bálsamo de dolor", objetivo: herido });
      }
    }
    if (pj.pv <= 0) return; // (un ataque de oportunidad al acercarse)
    if (debeRetirarse(n)) { retirarse(n, () => atacarPJ(n)); return; }
    atacarPJ(n);
  };
  const atacarPJ = (n: string) => {
    const pj = p.personajes[n], t = sc.plantillas[n];
    const am = modAtaque(pj); // el motor ataca con el mayor de FUE o DES (la guadaña de Neter, con CAR)
    const dano = `${t.dado}${am >= 0 ? "+" : ""}${am}`;
    if (pj.clase === "Segador" && opciones.segador) { turnoSegador(n, dano); return; }
    let granadaUsada = false;
    if (opciones.artificiero && opciones.artificiero !== "solo" && pj.clase === "Artificiero") {
      const ronda = p.combate?.ronda ?? 1;
      const fusiona = opciones.artificiero === "fusion" && pj.nivel >= 5; // la fusión llega en el nivel 5: antes, la política «fusion» juega como «completo»
      if (fusiona && !pj.automata?.fusionado && pj.automata && ronda === 1) E("artificiero", { quien: n, accion: "fusionar" });
      const vivos = vivosEnem().filter((x) => dist(n, x) <= 9).sort((a, b) => pvDe(a) - pvDe(b));
      if (opciones.artificiero !== "fusion" || !fusiona) if (ronda <= (flag("don") ? 3 : 2) && vivos.length >= 2) { const r = E("usar_recurso", { quien: n, recurso: "Granada de ceniza", objetivos: vivos.slice(0, 4) }); granadaUsada = !r.error; }
      if (!fusiona && pj.automata && !pj.automata.inutil && !pj.automata.fusionado && vivosEnem().length) {
        const objAut = acercarse(n, vivosEnem())[0];
        if (objAut) { const r = llamar("artificiero", { quien: n, accion: "automata_atacar", objetivo: objAut }); if (!r.error) contragolpes(r.contenido); }
      }
    }
    let druidaActuo = false; // invocó o lanzó: no ataca con el bastón
    if (opciones.druida === "completo" && pj.clase === "Druida") {
      const vivos = vivosEnem();
      const propios = () => invocadosDe(p, n);
      if (propios().length < maxActivosDru(pj.nivel) && vivos.length) {
        const elem = propios().length ? "agua" : "fuego";
        const r = E("usar_recurso", { quien: n, recurso: R_ESPIRITU, opcion: elem }); acciones++;
        if (!r.error) { druidaActuo = true; const ni = propios().slice(-1)[0]; if (ni) E("plano", { poner: [{ nombre: ni.nombre, ref: n, direccion: "N", metros: 1.5 }] }); }
        else if (!/espacios? de conjuro/i.test(r.contenido)) anotar(`druida invoca rechazado: ${r.contenido.replace(/\s+/g, " ").slice(0, 90)}`);
      }
      for (const inv of propios()) {
        if (fin()) break;
        const obj = acercarse(inv.nombre, vivosEnem())[0];
        if (obj) { const r = llamar("atacar", { atacante: inv.nombre, objetivo: obj }); if (!r.error) contragolpes(r.contenido); }
      }
      // El motor no resuelve el daño de los hechizos contra criaturas (lo narra el DM): se simula como un ataque de hechizo a distancia que gasta un espacio de conjuro (el combate empieza con todos).
      if (!druidaActuo && vivosEnem().length && !fin() && !flag("sin-hechizos")) {
        const sabe = ATAQUES_SIM_DRU.filter((x) => pj.magia?.hechizos.includes(x.hechizo));
        for (const h of sabe) {
          let gasto = true; try { gastarEspaciosDru(pj, h.circulo, 1, h.hechizo); } catch { gasto = false; }
          if (!gasto) continue;
          const obj = vivosEnem().filter((x) => dist(n, x) <= 18).sort((a, b) => pvDe(a) - pvDe(b))[0] ?? vivosEnem()[0];
          const r = llamar("atacar", { atacante: n, objetivo: obj, arma: h.hechizo, dano: h.dano, tipo_dano: h.tipo, a_distancia: true });
          if (!r.error) { druidaActuo = true; contragolpes(r.contenido); }
          break;
        }
      }
    }
    const cantoUsado = !!opciones.apoyo && pj.clase === "Cantor de Pira" && apoyoDelCantor(n); // la acción adicional del asalto: o canta o ataca con la segunda arma
    const veces = granadaUsada || druidaActuo ? 0 : ataquesPorAccion(pj);
    let ultimo: string | undefined;
    for (let k = 0; k < veces && !fin(); k++) {
      const alcance = acercarse(n, vivosEnem());
      if (!alcance.length) break;
      ultimo = alcance[0];
      let r = llamar("atacar", { atacante: n, objetivo: ultimo, arma: t.principalArma, dano });
      if (r.error && /no empu/i.test(r.contenido)) { E("empunar", { quien: n, principal: t.principalArma, ...(t.dosManos ? { a_dos_manos: true } : t.secundaria ? { secundaria: t.secundaria } : {}) }); r = llamar("atacar", { atacante: n, objetivo: ultimo, arma: t.principalArma, dano }); }
      if (r.error) break;
      contragolpes(r.contenido);
    }
    if (t.dosArmas && !cantoUsado && ultimo && (p.jefes[ultimo]?.pv ?? 0) > 0 && vivoPJ(pj) && !fin() && (!OPORTUNIDAD || dist(n, ultimo) <= alcanceDe(n))) {
      const r = llamar("atacar", { atacante: n, objetivo: ultimo, mano_secundaria: true, dano: `${t.dadoSec}${am >= 0 ? "+" : ""}${am}` });
      if (!r.error) contragolpes(r.contenido);
    }
  };
  const turnoCriatura = (n: string) => {
    const j = p.jefes[n];
    if (!j || j.pv <= 0) return;
    empiezaTurno(n);
    if (debeRetirarse(n)) { retirarse(n, () => atacarCriatura(n)); return; }
    atacarCriatura(n);
  };
  // ---------------------------------------------------------------- jefe completo (--tarasca)
  /** Un zarpazo (o el mordisco, que agarra) al blanco más herido. */
  const golpeJefe = (n: string, mordisco: boolean, legendaria: boolean) => {
    const libres = blancos().filter((x) => !tragadoPor(p.personajes[x]?.condiciones ?? []));
    const alcance = acercarse(n, libres);
    if (!alcance.length) return;
    const def = p.jefes[n].definicion;
    const a = parsearAtaque({ ...def, ataques: [def.ataques[mordisco ? 0 : 1].replace(/\(x\d+\)/, "")] });
    const antes = pvDe(alcance[0]);
    const r = llamar("atacar", { atacante: n, objetivo: alcance[0], arma: a.arma, dano: a.dano, ...(a.tipo ? { tipo_dano: a.tipo } : {}), ...(legendaria ? { legendaria: true } : {}) });
    if (!r.error && mordisco && def.traga && pvDe(alcance[0]) < antes && pvDe(alcance[0]) > 0) E("condicion", { objetivo: alcance[0], accion: "aplicar", condicion: "agarrado", nota: `por ${n}` });
  };
  const turnoJefe = (n: string) => {
    const j = p.jefes[n], def = j.definicion;
    const libres = vivosPJ().filter((x) => !tragadoPor(p.personajes[x].condiciones));
    if (!libres.length) return;
    const presa = def.traga && libres.find((x) => p.personajes[x].condiciones.some((c) => /^agarrado/i.test(c)));
    if (presa) E("habilidad_criatura", { criatura: n, habilidad: "Tragar", objetivos: [presa] });
    else {
      for (const h of def.habilidades.filter((x) => x.dano).sort((a, b) => (b.recarga ?? 0) - (a.recarga ?? 0))) {
        const r = E("habilidad_criatura", { criatura: n, habilidad: h.nombre, objetivos: libres });
        if (!r.error && !/no se ha recargado|sellado/.test(r.contenido)) return;
      }
    }
    for (let k = 0; k < ataquesDeCriatura(def) && !fin(); k++) golpeJefe(n, k === 0, false);
  };
  const legendaria = () => {
    for (const n of vivosEnem()) if (!fin() && legendariasDe(p.jefes[n].definicion) > (turnoDe(p, n).legendarias ?? 0)) golpeJefe(n, false, true);
  };
  /** Desde dentro: al corazón si está abierto; si no, a ella (arma de filo o punta) o a abrirse paso. */
  const turnoTragado = (n: string) => {
    const t = sc.plantillas[n], am = modAtaque(p.personajes[n]), dano = `${t.dado}${am >= 0 ? "+" : ""}${am}`;
    const boss = vivosEnem()[0], j = p.jefes[boss];
    if (!j) return;
    const objetivo = j.definicion.tarasca && j.pv <= j.pv_max / 3 ? NOMBRE_CORAZON : boss;
    for (let k = 0; k < ataquesPorAccion(p.personajes[n]) && !fin(); k++) {
      const r = llamar("atacar", { atacante: n, objetivo, arma: t.principalArma, dano });
      if (r.error) { E("maniobra", { quien: n, maniobra: "escapar" }); break; }
    }
  };
  const atacarCriatura = (n: string) => {
    if (opciones.jefeCompleto) { turnoJefe(n); return; }
    const base = ataques[n];
    // Una cabeza cortada es un ataque menos (cabezas.ts): sin este tope el motor rechazaba los sobrantes («Falsa hidra ya ha actuado»).
    const veces = () => { const j = p.jefes[n]; return j?.definicion.cabezas ? Math.min(base.veces, ataquesDeCriatura(j.definicion, j.cabezas)) : base.veces; };
    for (let k = 0; !fin() && (p.jefes[n]?.pv ?? 0) > 0 && k < veces(); k++) {
      const a = (k === 0 && opciones.primero?.[n]) || base;
      const alcance = acercarse(n, blancos());
      if (!alcance.length) break;
      const r = llamar("atacar", { atacante: n, objetivo: alcance[0], arma: a.arma, dano: a.dano, ...(a.tipo ? { tipo_dano: a.tipo } : {}) });
      if (r.error) break;
      contragolpes(r.contenido);
    }
  };

  let asaltos = 0;
  for (let ronda = 1; ronda <= (opciones.asaltos ?? MAX_ASALTOS) && !fin(); ronda++) {
    asaltos = ronda;
    if (ronda > 1) { const r = llamar("siguiente_asalto", {}); void r; }
    const orden = (p.combate?.orden ?? []).map((o) => o.nombre);
    if (!orden.length) { anomalias.push("sin orden de iniciativa"); break; }
    for (const n of orden) {
      if (fin()) break;
      if (!opciones.jefeCompleto) { if (p.personajes[n]) turnoPJ(n); else turnoCriatura(n); }
      else if (!p.personajes[n]) turnoCriatura(n);
      else { if (vivoPJ(p.personajes[n])) { if (tragadoPor(p.personajes[n].condiciones)) turnoTragado(n); else turnoPJ(n); } legendaria(); }
    }
  }
  // Invariantes: nada de NaN ni PV imposibles.
  for (const n of pjs) { const q = p.personajes[n]; if (!Number.isFinite(q.pv) || q.pv > q.pv_max) anomalias.push(`PV imposibles en ${n}: ${q.pv}/${q.pv_max}`); }
  for (const n of nombres) { const j = p.jefes[n]; if (j && (!Number.isFinite(j.pv) || j.pv < 0 || j.pv > j.pv_max)) anomalias.push(`PV imposibles en ${n}: ${j.pv}/${j.pv_max}`); }
  for (const n of pjs) { const q = p.personajes[n]; if (q.pv > 0 && q.condiciones.includes("inconsciente") && !q.condiciones.includes("muerto")) anotar("PJ con PV>0 pero «inconsciente» al terminar (herida de zona roja que lo deja inconsciente aun con PV: esperado, no es el fallo de Terco)"); }
  const caidos = pjs.filter((n) => !vivoPJ(p.personajes[n])).length;
  const muertos = pjs.filter((n) => p.personajes[n].condiciones.includes("muerto")).length;
  const victoria = !vivosEnem().length && vivosPJ().length > 0;
  const derrota = !vivosPJ().length;
  if (!victoria && !derrota && asaltos >= (opciones.asaltos ?? MAX_ASALTOS) && !fin()) {
    anomalias.push("el combate no termina en 20 asaltos");
    if (process.env.BALANCE_DEBUG) console.log("TIMEOUT", pjs.map((n) => `${n}:${p.personajes[n].pv}/${p.personajes[n].pv_max}[${p.personajes[n].condiciones}]`).join(" "), "|", nombres.map((n) => `${n}:${p.jefes[n]?.pv}/${p.jefes[n]?.pv_max}[${p.jefes[n]?.condiciones}]`).join(" "));
  }
  return {
    victoria, derrota, empate: !victoria && !derrota, asaltos, pjCaidos: caidos, pjMuertos: muertos, pjTotal: pjs.length,
    pvRestantes: pjs.reduce((s, n) => s + Math.max(0, p.personajes[n].pv), 0), pvTotal: pjs.reduce((s, n) => s + p.personajes[n].pv_max, 0),
    rechazadas, acciones, anomalias, nervios, miedo, causas: [...causas],
    porClase: Object.fromEntries(pjs.map((n) => [p.personajes[n].clase, { caido: !vivoPJ(p.personajes[n]), pv: Math.max(0, p.personajes[n].pv) / p.personajes[n].pv_max, dano: danoPJ[n] ?? 0 }])),
  };
}

// ------------------------------------------------------------------ Segador
/** El ataque del PJ usa el mayor de FUE o DES; el Segador con su guadaña, CAR. */
function modAtaque(pj: Personaje): number { return pj.clase === "Segador" ? mod(pj.atributos.car) : Math.max(mod(pj.atributos.fue - mermaFue(pj)), mod(pj.atributos.des)); }
interface PoliticaSegador {
  /** Reglas de antes (sin `reglas_segador`). */ viejo?: boolean;
  /** Gasta aunque Neter vaya a cobrar (por defecto no llega a 15). */ sinFreno?: boolean;
  /** Apagados uno a uno, para medir cada pieza. */ sinDeuda?: boolean; sinInvocaciones?: boolean; sinQuemar?: boolean; sinHambrienta?: boolean; sinAvatar?: boolean; sinSellar?: boolean;
  /** Almas segadas que trae de combates anteriores. */ almas: number;
}

/** ¿Puede sumar esa Deuda base sin que Neter cobre? */
function cabeDeuda(pj: Personaje, base: number, pol: PoliticaSegador): boolean { return !!pol.sinFreno || (pj.deuda ?? 0) + base * multiplicadorDeuda(pj.nivel, segadorNuevo(pj)) < DEUDA_COBRO; }

// ------------------------------------------------------------------ celdas
export interface Celda {
  id: string; etiqueta: string; n: number; victorias: number; derrotas: number; empates: number; asaltos: number; caidos: number; muertos: number; pjs: number;
  pvFrac: number; pvFracVictorias: number; rechazadas: number; acciones: number; anomalias: string[];
  conNervios: number; conMiedo: number;
}
function agregar(id: string, etiqueta: string, rs: Resultado1[]): Celda {
  const n = rs.length, vic = rs.filter((r) => r.victoria);
  const sum = (f: (r: Resultado1) => number, a = rs) => a.reduce((s, r) => s + f(r), 0);
  return {
    id, etiqueta, n, victorias: vic.length, derrotas: sum((r) => (r.derrota ? 1 : 0)), empates: sum((r) => (r.empate ? 1 : 0)),
    asaltos: sum((r) => r.asaltos) / n, caidos: sum((r) => r.pjCaidos), muertos: sum((r) => r.pjMuertos), pjs: sum((r) => r.pjTotal),
    pvFrac: sum((r) => r.pvRestantes / r.pvTotal) / n, pvFracVictorias: vic.length ? sum((r) => r.pvRestantes / r.pvTotal, vic) / vic.length : NaN,
    rechazadas: sum((r) => r.rechazadas), acciones: sum((r) => r.acciones), anomalias: [...new Set(rs.flatMap((r) => r.anomalias))],
    conNervios: sum((r) => (r.nervios ? 1 : 0)), conMiedo: sum((r) => (r.miedo ? 1 : 0)),
  };
}
const semaforo = (v: number) => (v < 0.2 ? "🔴" : v < 0.4 || v > 0.95 ? "🟡" : "🟢");
const pct = (x: number) => `${(x * 100).toFixed(0)}%`;

const MONSTRUOS = BESTIARIO.filter((c) => c.categoria !== "jefe");
const JEFES = BESTIARIO.filter((c) => c.categoria === "jefe");
const POR_PELIGRO = (n: number) => MONSTRUOS.filter((c) => c.peligro === n);
const TRIO_POOL = BESTIARIO.filter((c) => c.categoria !== "jefe" && c.peligro <= 2);

interface Encuentro { id: string; etiqueta: string; elegir: (i: number) => Criatura[] }
const ENCUENTROS: Encuentro[] = [
  ...[1, 2, 3, 4, 5].map((pl): Encuentro => ({ id: `solo-p${pl}`, etiqueta: `1 criatura, peligro ${pl}`, elegir: (i) => [POR_PELIGRO(pl)[i % POR_PELIGRO(pl).length]] })),
  { id: "trio", etiqueta: "3 criaturas, peligro 1-2", elegir: () => [0, 1, 2].map(() => TRIO_POOL[Math.floor(azar() * TRIO_POOL.length)]) },
  { id: "jefe", etiqueta: "1 jefe", elegir: (i) => [JEFES[i % JEFES.length]] },
];
function nombresUnicos(defs: Criatura[]) { const c: Record<string, number> = {}; return defs.map((d) => { c[d.nombre] = (c[d.nombre] ?? 0) + 1; return { nombre: c[d.nombre] > 1 ? `${d.nombre} ${c[d.nombre]}` : d.nombre, def: d }; }); }

/** `semilla` permite que varias variantes compartan los mismos dados de partida (comparaciones apareadas, menos ruido). */
function correrCelda(id: string, etiqueta: string, n: number, hacer: (i: number) => Resultado1, semilla?: string): Celda {
  const rs: Resultado1[] = [];
  for (let i = 0; i < n; i++) { sembrar(`${semilla ?? id}|${i}`); rs.push(hacer(i)); }
  return agregar(id, etiqueta, rs);
}
const celdaEncuentro = (enc: Encuentro, nivel: number, n: number) =>
  correrCelda(`${enc.id}|n${nivel}`, `${enc.etiqueta} · nivel ${nivel}`, n, (i) => {
    const sc = montarGrupo({ nivel, indice: i });
    return simularCombate(sc, nombresUnicos(enc.elegir(i)));
  });

// ------------------------------------------------------------------ salida
const pad = (s: string, w: number) => s + " ".repeat(Math.max(0, w - [...s].length));
const fila = (c: Celda) => `${semaforo(c.victorias / c.n)} ${pad(pct(c.victorias / c.n), 5)} asaltos ${pad(c.asaltos.toFixed(1), 5)} caídos ${pad(pct(c.caidos / c.pjs), 5)} PV ${pad(pct(c.pvFrac), 5)} rech ${c.rechazadas}`;
const resultados: Record<string, unknown> = { semilla: SEMILLA, n: N, soloPrimero: SOLO_PRIMERO };
const t0 = Date.now();
const seg = () => `${((Date.now() - t0) / 1000).toFixed(0)}s`;

function tablaPrincipal() {
  console.log(`\n=== TABLA PRINCIPAL (n=${N} combates/celda, semilla ${SEMILLA}, grupo de 4, ${SOLO_PRIMERO ? "criaturas con su primer ataque" : "criaturas con su acción de Atacar completa"}) ===`);
  console.log("Celda: 🔴 victorias<20%  🟡 20-40% o >95%  🟢 resto | %vic · asaltos medios · %PJ a 0 PV o muertos · %PV restantes del grupo · acciones rechazadas\n");
  const celdas: Celda[] = [];
  console.log(pad("Encuentro", 28) + NIVELES.map((n) => pad(`Nivel ${n}`, 46)).join(""));
  for (const enc of ENCUENTROS) {
    const cs = NIVELES.map((nv) => celdaEncuentro(enc, nv, N));
    celdas.push(...cs);
    console.log(pad(enc.etiqueta, 28) + cs.map((c) => pad(`${semaforo(c.victorias / c.n)} ${pct(c.victorias / c.n)} · ${c.asaltos.toFixed(1)}a · ${pct(c.caidos / c.pjs)} · ${pct(c.pvFrac)} · r${c.rechazadas}${c.empates ? ` · E${c.empates}` : ""}`, 46)).join(""));
  }
  resultados.principal = celdas;
  console.log(`(${seg()})`);
}

/** Un combate del sorteo real (BALANCE §28): grupo de 4 del nivel, hora al azar (la mitad lleva antorcha) y encuentro de `sortearEncuentro` sin jefes. */
function encuentroReal(nv: number, i: number, regiones: string[], opc: { personalidad?: string[]; veterania?: string; composicion?: string[]; fuerza?: boolean; modo?: "bestiario" | "humanos" | "entero" } = {}): { sc: Escena; defs: Criatura[] } {
  const { modo = "bestiario", ...grupo } = opc;
  const luz = azar() < 0.5;
  const sc = montarGrupo({ nivel: nv, indice: i, luz, ...grupo });
  sc.p.reloj = { segundos: Math.floor(azar() * 24) * 3600 + Math.floor(azar() * 3600), auto: false };
  const region = regiones[Math.floor(azar() * regiones.length)];
  let defs: Criatura[] = [];
  for (let k = 0; k < 200 && !defs.length; k++) {
    const t = sortearEncuentro(sc.p, { sin_jefe: true, region, ...(modo === "bestiario" ? {} : { tipo: "combate" as const }) });
    const m = /plantilla «([^»]+)» \((\d+);/.exec(t);
    const cr = m ? buscarCriatura(m[1]) : undefined;
    if (cr && m && modo !== "humanos") {
      defs = Array.from({ length: Number(m[2]) }, () => cr);
      const sec = /DUREZA: añade (\d+) criaturas de peligro (\d+)/.exec(t); // los secuaces: el DM elige otra plantilla afín; aquí, al azar entre las del peligro pedido
      if (sec) { const pool = MONSTRUOS.filter((c) => c.peligro === Number(sec[2])); for (let q = 0; q < Number(sec[1]); q++) defs.push(pool[Math.floor(azar() * pool.length)]); }
    } else if (modo !== "bestiario" && !cr) { // humano o PNJ sin plantilla: criatura sintética con la línea de stats del texto (con la dureza ya escrita en él)
      const h = /Qué es: (.+?) \(combate(?:, (\d+))?\)/.exec(t), st = /ataque \+(\d+), CA (\d+), (\d+) PV(?:, daño ([0-9d+]+))?/.exec(t), pl = h ? TABLA.find((x) => x.nombre === h[1]) : undefined;
      if (!pl || !st) continue;
      const dano = st[4] ?? (pl.peligro <= 1 ? "1d6+1" : pl.peligro === 2 ? "1d8+2" : "2d6+3");
      const c = { nombre: pl.nombre.slice(0, 30), categoria: "monstruo", peligro: pl.peligro, region: "x", descripcion: "", ca: Number(st[2]), pv: st[3], velocidad: "9 m", atributos: "", ataques: [`Ataque: +${st[1]}, ${dano} cortante`], rasgos: [], habilidades: [] } as unknown as Criatura;
      defs = Array.from({ length: Number(h![2] ?? 1) }, () => c);
      delete sc.p.reglas_dureza; // sus stats ya traen la dureza: el motor no la suma otra vez
    }
  }
  return { sc, defs: defs.length ? defs : [MONSTRUOS[0]] };
}

/** Miedo y nervios (BALANCE §28): encuentros del SORTEO REAL a una hora cualquiera, y cuántos combates dejan a algún PJ con nervios por una causa de miedo. */
function tablaMiedo() {
  const nm = Number(opt("n-miedo", String(Math.max(N, RAPIDO ? 40 : 120))));
  const niveles = opt("niveles-miedo", "1,2,3,4,5,7,9,13").split(",").map(Number);
  const regiones = [...new Set(TABLA.flatMap((t) => t.regiones))];
  console.log(`\n=== MIEDO Y NERVIOS (encuentros del sorteo real sin jefes, hora al azar, n=${nm}/nivel, semilla ${SEMILLA}) ===`);
  console.log("terrible = el encuentro trae un rival terrible (jefe, peligro 4+ o aterrador) · miedo real = algún PJ con nervios por causa de miedo · nervios = cualquier nervio (también «golpea después», «malherido»)\n");
  console.log(pad("Nivel", 7) + pad("%vic", 7) + pad("terrible", 10) + pad("miedo real", 12) + pad("nervios", 9) + "% de combates con cada causa de miedo");
  const filas: Celda[] = [];
  let sumaMiedo = 0, sumaTerrible = 0, sumaNervios = 0;
  for (const nv of niveles) {
    let terribles = 0; const causas: Record<string, number> = {}; // combates (no ataques) con cada causa
    const c = correrCelda(`miedo|n${nv}`, `miedo · nivel ${nv}`, nm, (i) => {
      const { sc, defs } = encuentroReal(nv, i, regiones);
      if (defs.some((d) => d.categoria === "jefe" || d.peligro >= 4 || !!d.aterrador)) terribles++;
      const r = simularCombate(sc, nombresUnicos(defs));
      for (const k of r.causas) causas[k] = (causas[k] ?? 0) + 1;
      return r;
    }, `miedo|n${nv}`);
    filas.push(c);
    sumaMiedo += c.conMiedo / c.n; sumaTerrible += terribles / c.n; sumaNervios += c.conNervios / c.n;
    console.log(pad(`${nv}`, 7) + pad(pct(c.victorias / c.n), 7) + pad(pct(terribles / c.n), 10) + pad(pct(c.conMiedo / c.n), 12) + pad(pct(c.conNervios / c.n), 9) + Object.entries(causas).filter(([k]) => k !== "golpea después" && k !== "malherido").sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v / c.n)}`).join(" · "));
  }
  const k = niveles.length;
  console.log(pad("MEDIA", 7) + pad("", 7) + pad(pct(sumaTerrible / k), 10) + pad(pct(sumaMiedo / k), 12) + pad(pct(sumaNervios / k), 9) + "(media simple de los niveles; meta del miedo real ≈ 25 %)");
  resultados.miedo = filas;
  console.log(`(${seg()})`);
}

/** Personalidades (BALANCE §28.5): cada rasgo en los cuatro PJ contra «ninguno», con los MISMOS dados y encuentros; Δ victorias y Δ PV (puntos) por veteranía. El simulador no ve emboscadas ni lectura de planes (detección y lectura): solo iniciativa, torpeza, nervios y terror. */
function tablaPersonalidades() {
  const nm = Number(opt("n-pers", String(Math.max(N, RAPIDO ? 100 : 400))));
  const regiones = [...new Set(TABLA.flatMap((t) => t.regiones))];
  const tramos: [string, number, string][] = opt("tramos", "recluta:1,recluta:2,curtido:4,veterano:8").split(",").map((x) => { const [v, n] = x.split(":"); return [v, Number(n), v]; });
  // --ajuste "confiado:iniciativa=1,miedo=1;temerario:torpezaDespues=1": sustituye campos de PERSONALIDADES (solo para probar valores; no escribe nada)
  for (const parte of opt("ajuste", "").split(";").filter(Boolean)) { const [nom, campos] = parte.split(":"); for (const kv of campos.split(",")) { const [k, v] = kv.split("="); (PERSONALIDADES[nom] as unknown as Record<string, unknown>)[k] = v === "true" ? true : v === "false" ? false : Number(v); } }
  const solo = opt("solo", "").split(",").filter(Boolean);
  const nombres = ["(ninguna)", ...Object.keys(PERSONALIDADES).filter((k) => !solo.length || solo.includes(k))];
  console.log(`\n=== PERSONALIDADES (cada rasgo en los 4 PJ; mismos dados y encuentros que «ninguna»; n=${nm} por celda, semilla ${SEMILLA}) ===`);
  console.log("Celda: victorias% (Δ puntos vs ninguna) · PV restantes% (Δ). Tramos: " + tramos.map(([v, n]) => `${v} nivel ${n}`).join(" · ") + "\n");
  const base: Record<string, Celda> = {};
  const salida: Record<string, Celda[]> = {};
  console.log(pad("Rasgo", 14) + tramos.map(([v, n]) => pad(`${v} n${n}`, 26)).join("") + pad("Δ vic medio", 13) + "Δ PV medio");
  for (const nombre of nombres) {
    const cs = tramos.map(([vet, nv]) => correrCelda(`pers|${nombre}|${vet}|n${nv}`, `${nombre} · ${vet} nivel ${nv}`, nm, (i) => {
      const { sc, defs } = encuentroReal(nv, i, regiones, { veterania: vet, ...(nombre === "(ninguna)" ? {} : { personalidad: [nombre] }) });
      return simularCombate(sc, nombresUnicos(defs));
    }, `pers|${vet}|n${nv}`));
    if (nombre === "(ninguna)") cs.forEach((c, k) => { base[String(k)] = c; });
    salida[nombre] = cs;
    let dv = 0, dp = 0;
    const celdas = cs.map((c, k) => { const b = base[String(k)]; const a = 100 * (c.victorias - b.victorias) / c.n, p = 100 * (c.pvFrac - b.pvFrac); dv += a; dp += p;
      return pad(`${pct(c.victorias / c.n)} (${a >= 0 ? "+" : ""}${a.toFixed(0)}) · ${pct(c.pvFrac)} (${p >= 0 ? "+" : ""}${p.toFixed(0)})`, 26); });
    console.log(pad(nombre, 14) + celdas.join("") + pad(`${(dv / cs.length).toFixed(1)}`, 13) + (dp / cs.length).toFixed(1));
  }
  resultados.personalidades = Object.values(salida).flat();
  console.log(`(${seg()})`);
}

/** Cantor de Pira (BALANCE §30): el Cantor sustituye al último PJ de la composición. Compara con los MISMOS dados y encuentros del sorteo real (hora, luz, región): sin Cantor (grupo base), Cantor sin apoyo (solo pelea) y con cada política de apoyo. */
function tablaBardo() {
  const nm = Number(opt("n-bardo", String(Math.max(N, RAPIDO ? 200 : 600))));
  const niveles = opt("niveles-bardo", "1,3,5,7,9,13").split(",").map(Number);
  const politicas = opt("apoyo", "himno,inspiracion,todo").split(",").filter(Boolean) as ("himno" | "inspiracion" | "todo")[];
  const veterania = opt("veterania", "curtido");
  const regiones = [...new Set(TABLA.flatMap((t) => t.regiones))];
  const conCantor = (i: number) => { const c = [...COMPOSICIONES[i % COMPOSICIONES.length]]; c[3] = "Cantor de Pira"; return c; };
  console.log(`\n=== CANTOR DE PIRA (encuentros del sorteo real sin jefes; el Cantor sustituye al último PJ; mismos dados y encuentros en cada columna; n=${nm}/nivel, veteranía ${veterania}, semilla ${SEMILLA}) ===`);
  console.log("Celda: victorias% (Δ puntos vs «sin Cantor») · PV restantes% (Δ). Meta de «rango razonable»: Δ vic ≤ +4 en niveles 1-5 y ≤ +3 en 7-13 (política completa frente a Cantor sin apoyo es el valor de los cantos; frente a sin Cantor, el valor del paquete)\n");
  const cols: { id: string; nombre: string; cantor: boolean; apoyo?: "himno" | "inspiracion" | "todo" }[] = [
    { id: "base", nombre: "sin Cantor", cantor: false }, { id: "solo", nombre: "Cantor sin apoyo", cantor: true },
    ...politicas.map((p) => ({ id: p, nombre: `Cantor: ${p}`, cantor: true, apoyo: p })),
  ];
  console.log(pad("Nivel", 7) + cols.map((c) => pad(c.nombre, 30)).join(""));
  const salida: Celda[] = [];
  const sumas: Record<string, number[]> = {};
  for (const nv of niveles) {
    const cs = cols.map((col) => correrCelda(`bardo|${col.id}|n${nv}`, `${col.nombre} · nivel ${nv}`, nm, (i) => {
      const { sc, defs } = encuentroReal(nv, i, regiones, { veterania, ...(col.cantor ? { composicion: conCantor(i) } : {}) });
      return simularCombate(sc, nombresUnicos(defs), col.apoyo ? { apoyo: col.apoyo } : {});
    }, `bardo|n${nv}`));
    salida.push(...cs);
    const b = cs[0];
    console.log(pad(String(nv), 7) + cs.map((c, k) => { const dv = (100 * (c.victorias - b.victorias)) / c.n, dp = 100 * (c.pvFrac - b.pvFrac); (sumas[cols[k].id] ??= []).push(dv); return pad(k === 0 ? `${pct(c.victorias / c.n)} · ${pct(c.pvFrac)}` : `${pct(c.victorias / c.n)} (${dv >= 0 ? "+" : ""}${dv.toFixed(1)}) · ${pct(c.pvFrac)} (${dp >= 0 ? "+" : ""}${dp.toFixed(1)})`, 30); }).join(""));
  }
  const media = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
  const bajos = niveles.map((n, k) => [n, k] as const).filter(([n]) => n <= 5).map(([, k]) => k), altos = niveles.map((n, k) => [n, k] as const).filter(([n]) => n >= 7).map(([, k]) => k);
  for (const col of cols.slice(1)) console.log(`Δ vic medio «${col.nombre}»: niveles 1-5 ${bajos.length ? media(bajos.map((k) => sumas[col.id][k])).toFixed(1) : "—"} · niveles 7-13 ${altos.length ? media(altos.map((k) => sumas[col.id][k])).toFixed(1) : "—"}  (ruido de una celda con n=${nm}: ±${(100 * 1.96 * Math.sqrt(0.25 / nm)).toFixed(1)} puntos)`);
  resultados.bardo = salida;
  console.log(`(${seg()})`);
}

/** Artificiero (BALANCE §43): el Artificiero sustituye al último PJ. Mismos dados y encuentros del sorteo real en cada columna: sin Artificiero (grupo base), Artificiero «solo» (pelea con el martillo), «completo» (infusiones, autómata y granada) y «fusión» (autómata como armadura). */
function tablaArtificiero() {
  const nm = Number(opt("n-art", String(Math.max(N, RAPIDO ? 200 : 600))));
  const niveles = opt("niveles-art", "1,5,9,13").split(",").map(Number);
  const politicas = opt("politicas", "solo,completo,fusion").split(",").filter(Boolean) as ("solo" | "completo" | "fusion")[];
  const veterania = opt("veterania", "curtido");
  for (const par of opt("ajuste-art", "").split(",").filter(Boolean)) { const [k, v] = par.split("="); (AJUSTE_ART as Record<string, unknown>)[k] = Number.isNaN(Number(v)) ? v : Number(v); } // --ajuste-art granadaBase=1,autoPvBase=4 (prueba de valores sin editar la tabla)
  const regiones = [...new Set(TABLA.flatMap((t) => t.regiones))];
  const conArt = (i: number) => { const c = [...COMPOSICIONES[i % COMPOSICIONES.length]]; c[3] = "Artificiero"; return c; };
  console.log(`\n=== ARTIFICIERO (encuentros del sorteo real sin jefes; sustituye al último PJ; mismos dados y encuentros en cada columna; n=${nm}/nivel, veteranía ${veterania}, semilla ${SEMILLA}) ===`);
  console.log("Celda: victorias% (Δ puntos vs «sin Artificiero») · PV restantes% (Δ). Meta: dentro de ±10 puntos de victorias frente a las demás clases.\n");
  const cols: { id: string; nombre: string; art: boolean; pol?: "solo" | "completo" | "fusion" }[] = [{ id: "base", nombre: "sin Artificiero", art: false }, ...politicas.map((p) => ({ id: p, nombre: `Artificiero: ${p}`, art: true, pol: p }))];
  console.log(pad("Nivel", 7) + cols.map((c) => pad(c.nombre, 30)).join(""));
  const salida: Celda[] = [];
  for (const nv of niveles) {
    const cs = cols.map((col) => correrCelda(`art|${col.id}|n${nv}`, `${col.nombre} · nivel ${nv}`, nm, (i) => {
      const { sc, defs } = encuentroReal(nv, i, regiones, { veterania, ...(col.art ? { composicion: conArt(i) } : {}) });
      return simularCombate(sc, nombresUnicos(defs), col.pol ? { artificiero: col.pol } : {});
    }, `art|n${nv}`));
    salida.push(...cs);
    const b = cs[0];
    console.log(pad(String(nv), 7) + cs.map((c, k) => { const dv = (100 * (c.victorias - b.victorias)) / c.n, dp = 100 * (c.pvFrac - b.pvFrac); return pad(k === 0 ? `${pct(c.victorias / c.n)} · ${pct(c.pvFrac)}` : `${pct(c.victorias / c.n)} (${dv >= 0 ? "+" : ""}${dv.toFixed(1)}) · ${pct(c.pvFrac)} (${dp >= 0 ? "+" : ""}${dp.toFixed(1)})`, 30); }).join(""));
  }
  console.log(`(ruido de una celda con n=${nm}: ±${(100 * 1.96 * Math.sqrt(0.25 / nm)).toFixed(1)} puntos)`);
  resultados.artificiero = salida;
  console.log(`(${seg()})`);
}

/** Druida (BALANCE §44): el Druida sustituye al último PJ. Columnas: sin Druida (grupo base), «solo» (bastón, sin invocar) y «completo» (invoca, ordena y lanza). */
function tablaDruida() {
  const nm = Number(opt("n-dru", String(Math.max(N, RAPIDO ? 200 : 600))));
  const niveles = opt("niveles-dru", "1,5,9,13").split(",").map(Number);
  const politicas = opt("politicas", "solo,completo").split(",").filter(Boolean) as ("solo" | "completo")[];
  const veterania = opt("veterania", "curtido");
  for (const par of opt("ajuste-dru", "").split(",").filter(Boolean)) { const [k, v] = par.split("="); (AJUSTE_DRU as Record<string, unknown>)[k] = Number.isNaN(Number(v)) ? v : Number(v); } // --ajuste-dru pvMult=0.8,bonoDano=-1
  const regiones = [...new Set(TABLA.flatMap((t) => t.regiones))];
  const conDru = (i: number) => { const c = [...COMPOSICIONES[i % COMPOSICIONES.length]]; c[3] = "Druida"; return c; };
  console.log(`\n=== DRUIDA (encuentros del sorteo real sin jefes; sustituye al último PJ; mismos dados y encuentros en cada columna; n=${nm}/nivel, veteranía ${veterania}, semilla ${SEMILLA}) ===`);
  console.log("Celda: victorias% (Δ puntos vs «sin Druida») · PV restantes% (Δ). Meta: dentro de ±10 puntos de victorias frente a las demás clases.\n");
  const cols: { id: string; nombre: string; dru: boolean; pol?: "solo" | "completo" }[] = [{ id: "base", nombre: "sin Druida", dru: false }, ...politicas.map((p) => ({ id: p, nombre: `Druida: ${p}`, dru: true, pol: p }))];
  console.log(pad("Nivel", 7) + cols.map((c) => pad(c.nombre, 30)).join(""));
  const salida: Celda[] = [];
  for (const nv of niveles) {
    const cs = cols.map((col) => correrCelda(`dru|${col.id}|n${nv}`, `${col.nombre} · nivel ${nv}`, nm, (i) => {
      const { sc, defs } = encuentroReal(nv, i, regiones, { veterania, ...(col.dru ? { composicion: conDru(i) } : {}) });
      return simularCombate(sc, nombresUnicos(defs), col.pol ? { druida: col.pol } : {});
    }, `dru|n${nv}`));
    salida.push(...cs);
    const b = cs[0];
    console.log(pad(String(nv), 7) + cs.map((c, k) => { const dv = (100 * (c.victorias - b.victorias)) / c.n, dp = 100 * (c.pvFrac - b.pvFrac); return pad(k === 0 ? `${pct(c.victorias / c.n)} · ${pct(c.pvFrac)}` : `${pct(c.victorias / c.n)} (${dv >= 0 ? "+" : ""}${dv.toFixed(1)}) · ${pct(c.pvFrac)} (${dp >= 0 ? "+" : ""}${dp.toFixed(1)})`, 30); }).join(""));
  }
  console.log(`(ruido de una celda con n=${nm}: ±${(100 * 1.96 * Math.sqrt(0.25 / nm)).toFixed(1)} puntos)`);
  resultados.druida = salida;
  console.log(`(${seg()})`);
}

/** Dureza (BALANCE §46): por nivel y modo (bestiario / humanos / entero), grupo estándar o con Artificiero + Druida (políticas «completo»). */
function tablaDureza() {
  const nm = Number(opt("n-dur", "600"));
  const niveles = opt("niveles-dur", "1,5,9,13").split(",").map(Number);
  const grupos = opt("grupos", "estandar,nuevas").split(",");
  const modos = opt("modos", "bestiario,humanos,entero").split(",") as ("bestiario" | "humanos" | "entero")[];
  const regiones = [...new Set(TABLA.flatMap((t) => t.regiones))];
  const conNuevas = (i: number) => { const c = [...COMPOSICIONES[i % COMPOSICIONES.length]]; c[2] = "Artificiero"; c[3] = "Druida"; return c; };
  console.log(`\n=== DUREZA (sorteo real sin jefes; ${flag("sin-dureza") ? "SIN dureza" : `reglas_dureza ${opt("dureza-v", "2")}`}; n=${nm}/celda, veteranía curtido, semilla ${SEMILLA}) ===`);
  console.log("Celda: victorias% · asaltos · PJ a 0 PV% · PV del grupo al acabar%. Ruido de una celda: ±" + (100 * 1.96 * Math.sqrt(0.25 / nm)).toFixed(1) + " puntos.\n");
  const salida: Celda[] = [];
  for (const g of grupos) for (const modo of modos) for (const nv of niveles) {
    const c = correrCelda(`dur|${g}|${modo}|n${nv}`, `dureza ${g} ${modo} n${nv}`, nm, (i) => {
      const { sc, defs } = encuentroReal(nv, i, regiones, { veterania: "curtido", modo, ...(g === "nuevas" ? { composicion: conNuevas(i) } : {}) });
      return simularCombate(sc, nombresUnicos(defs), g === "nuevas" ? { druida: "completo", artificiero: "completo" } : {});
    }, `dur|${modo}|n${nv}`);
    salida.push(c);
    console.log(JSON.stringify({ g, modo, nv, n: c.n, vic: +(100 * c.victorias / c.n).toFixed(1), der: c.derrotas, emp: c.empates, as: +c.asaltos.toFixed(2), caidos: +(100 * c.caidos / c.pjs).toFixed(1), pv: +(100 * c.pvFrac).toFixed(1) }));
  }
  resultados.dureza = salida;
  console.log(`(${seg()})`);
}

function tablaDetalle() {
  const nd = Number(opt("n-detalle", RAPIDO ? "6" : "16"));

  console.log(`\n=== DETALLE por criatura (1 criatura sola; n=${nd}/celda) ===`);
  const solo = opt("criatura", "");
  const lista = [...MONSTRUOS, ...JEFES].filter((c) => !solo || c.nombre.toLowerCase().includes(solo.toLowerCase())).sort((a, b) => a.peligro - b.peligro || Number(a.vd?.split("/")[0] ?? 0) - Number(b.vd?.split("/")[0] ?? 0));
  console.log(pad("Criatura", 36) + pad("P", 3) + pad("VD", 5) + NIVELES.map((n) => pad(`N${n}`, 12)).join(""));
  const out: Celda[] = [];
  for (const c of lista) {
    const cs = NIVELES.map((nv) => correrCelda(`det|${c.nombre}|n${nv}`, `${c.nombre} · nivel ${nv}`, nd, (i) => simularCombate(montarGrupo({ nivel: nv, indice: i }), [{ nombre: c.nombre, def: c }])));
    out.push(...cs);
    console.log(pad(c.nombre, 36) + pad(String(c.peligro), 3) + pad(c.vd ?? "?", 5) + cs.map((x) => pad(`${semaforo(x.victorias / x.n)} ${pct(x.victorias / x.n)}`, 12)).join(""));
  }
  resultados.detalle = out;
  console.log(`(${seg()})`);
}

function comparar() {
  const nc = Number(opt("n-comparar", String(Math.max(N, RAPIDO ? 30 : 100))));
  console.log(`\n=== COMPARACIÓN A: artes marciales (n=${nc}/celda; mismos dados en las tres variantes) ===`);
  console.log("Estilo de clase (el primero que ofrece su clase): " + ["Mercenario del Cuervo", "Caballero Juramentado", "Berserker de Ceniza", "Cazador de Brujas", "Degollador"].map((c) => `${c} → ${ESTILOS.find((e) => !e.soloHistoria && e.clases.includes(c))?.nombre}`).join("; ") + ". El Flagelante ya lleva el Haemajitsu de serie (en las tres variantes).");
  const estiloDe = (cl: string) => ESTILOS.find((e) => !e.soloHistoria && e.clases.includes(cl));
  const cA: Celda[] = [];
  const casos: [number, string][] = [[5, "Ogro"], [5, "Troll de ciénaga"], [5, "Gigante de hueso"], [9, "Troll de ciénaga"], [9, "Ogro"], [9, "Gigante de hueso"], [9, "Dragón joven de ceniza"], [9, "Apóstol"]];
  for (const [nivel, objetivo] of casos) {
    const def = BESTIARIO.find((c) => c.nombre === objetivo)!;
    for (const modo of ["sin estilo", "un luchador (1.º Mercenario)", "todos con estilo de clase"]) {
      const c = correrCelda(`arte|${objetivo}|n${nivel}|${modo}`, `${objetivo} · nivel ${nivel} · ${modo}`, nc, (i) => {
        const sc = montarGrupo({ nivel, indice: i });
        for (const pj of sc.pjs) {
          const cl = sc.p.personajes[pj].clase; const e = estiloDe(cl);
          if (!e || cl === "Flagelante" || modo === "sin estilo") continue;
          if (modo.startsWith("un luchador") && !(cl === "Mercenario del Cuervo" && pj === sc.pjs.find((x) => sc.p.personajes[x].clase === cl))) continue;
          const r = sc.E("arte_marcial", { accion: "aprender", quien: pj, arte: e.nombre, via: "clase" });
          if (r.error) anotar(`arte_marcial rechazado (${cl}): ${r.contenido.slice(0, 80)}`);
        }
        return simularCombate(sc, [{ nombre: def.nombre, def }]);
      }, `arte|${objetivo}|n${nivel}`);
      cA.push(c);
      console.log(`${pad(c.etiqueta, 66)} ${fila(c)}`);
    }
  }
  resultados.compararArtes = cA;

  console.log(`\n=== COMPARACIÓN B: agua (n=${nc}/celda) ===`);
  const cB: Celda[] = [];
  const sirena = BESTIARIO.find((c) => c.nombre === "Sirena")!, pez = BESTIARIO.find((c) => c.nombre === "Hombre pez")!;
  const bando = nombresUnicos([sirena, pez, pez]);
  for (const nivel of [5, 9]) {
    const variantes: { nombre: string; agua?: "entrar" | "sumergir"; tritones: number }[] = [
      { nombre: "en tierra", tritones: 0 },
      { nombre: "en el agua (entrar)", agua: "entrar", tritones: 0 },
      { nombre: "sumergidos", agua: "sumergir", tritones: 0 },
      { nombre: "sumergidos + 1 Tritón", agua: "sumergir", tritones: 1 },
      { nombre: "sumergidos + 4 Tritones", agua: "sumergir", tritones: 4 },
      { nombre: "en el agua (entrar) + 1 Tritón", agua: "entrar", tritones: 1 },
    ];
    for (const v of variantes) {
      const c = correrCelda(`agua|n${nivel}|${v.nombre}`, `Sirena + 2 Hombres pez · nivel ${nivel} · ${v.nombre}`, nc, (i) => {
        const razas = [0, 1, 2, 3].map((j) => (j < v.tritones ? "Tritón de las Mareas" : RAZAS_TIERRA[(i * 3 + j * 2) % RAZAS_TIERRA.length]));
        // El Tritón ocupa el hueco del Hechicero/Degollador, no el del frente: se rota desde el último.
        razas.reverse();
        const sc = montarGrupo({ nivel, indice: i, razas });
        return simularCombate(sc, bando.map((b) => ({ ...b })), { agua: v.agua });
      }, `agua|n${nivel}`);
      cB.push(c);
      console.log(`${pad(c.etiqueta, 72)} ${fila(c)}`);
    }
  }
  resultados.compararAgua = cB;
  console.log(`(${seg()})`);
}


/** Runas de Haema y Cestos de sangre del Flagelante (BALANCE §31): %PJ caídos, PV restantes y daño infligido por clase, en la tabla principal (7 encuentros por nivel), con runas solas, cestos solos y ambos.
 *  Mismos dados en todas las variantes (comparación apareada). Builds de runas por casilla (1-4): aguante (Corazón, Estigma del dolor, Mano, Paso) u ofensa (Estigma del dolor, Mano, Corazón, Costra). */
function tablaFlagelante() {
  const nf = Number(opt("n", "800"));
  const BUILDS: Record<string, [string, string][]> = {
    aguante: [["corazon", "torso"], ["dolor", "cabeza"], ["mano", "brazo derecho"], ["paso", "pierna izquierda"]],
    ofensa: [["dolor", "cabeza"], ["mano", "brazo derecho"], ["corazon", "torso"], ["costra", "abdomen"]],
  };
  const buildNom = opt("flag-build", "aguante");
  const build: [string, string][] = BUILDS[buildNom] ?? buildNom.split(",").map((x) => x.split(":") as [string, string]);
  const ajuste = opt("ajuste", "");
  if (ajuste) { const a = JSON.parse(ajuste) as { haema?: Record<string, unknown>; cestos?: Record<string, unknown> }; Object.assign(TABLA_HAEMA, a.haema ?? {}); Object.assign(TABLA_CESTOS, a.cestos ?? {}); }
  const variantes = opt("variantes", "base,runas,cestos,ambos").split(",");
  const soloEnc = opt("encuentros", "") ? opt("encuentros", "").split(",") : undefined, porEnc = flag("por-encuentro");
  console.log(`\n=== FLAGELANTE: RUNAS DE HAEMA Y CESTOS DE SANGRE (n=${nf} combates por encuentro y nivel, 7 encuentros, semilla ${SEMILLA}, build de runas «${buildNom}») ===`);
  console.log("Por clase (todas las apariciones en las 5 composiciones): %PJ a 0 PV o muertos · %PV que le quedan · daño infligido por combate\n");
  const salida: Record<string, unknown> = {};
  for (const nv of NIVELES) {
    const acum: Record<string, Record<string, { n: number; caidos: number; pv: number; dano: number }>> = {};
    for (const v of variantes) {
      const conRunas = v === "runas" || v === "ambos", conCestos = v === "cestos" || v === "ambos";
      for (const enc of ENCUENTROS.filter((x) => !soloEnc || soloEnc.includes(x.id))) {
        for (let i = 0; i < nf; i++) {
          sembrar(`flag|${enc.id}|n${nv}|${i}`);
          const sc = montarGrupo({ nivel: nv, indice: i });
          const r = simularCombate(sc, nombresUnicos(enc.elegir(i)), {
            cestos: conCestos,
            alIniciar: conRunas ? (e) => { for (const n of e.pjs) if (e.p.personajes[n].clase === "Flagelante") for (const [runa, region] of build.slice(0, gradoHaema(nv))) { const x = e.E("grabar_runa", { quien: n, runa, region }); if (x.error) anotar(`grabar_runa rechazado: ${x.contenido.slice(0, 70)}`); } } : undefined,
          });
          for (const [cl, m] of Object.entries(r.porClase ?? {})) {
            for (const k of porEnc ? [cl, `${cl} · ${enc.id}`] : [cl]) { const a = ((acum[v] ??= {})[k] ??= { n: 0, caidos: 0, pv: 0, dano: 0 }); a.n++; a.caidos += m.caido ? 1 : 0; a.pv += m.pv; a.dano += m.dano; }
          }
        }
      }
    }
    const fila2 = (nombre: string, a: { n: number; caidos: number; pv: number; dano: number }) => `${pad(nombre, 34)} caídos ${pad((100 * a.caidos / a.n).toFixed(1) + "%", 7)} PV ${pad((100 * a.pv / a.n).toFixed(1) + "%", 7)} daño ${pad((a.dano / a.n).toFixed(1), 6)} (n=${a.n})`;
    console.log(`--- Nivel ${nv} (casillas ${gradoHaema(nv)}) ---`);
    const ref = acum[variantes[0]] ?? {};
    for (const cl of Object.keys(ref).sort()) console.log(fila2(`${cl} [${variantes[0]}]`, ref[cl]));
    for (const v of variantes.slice(1)) for (const k of Object.keys(acum[v] ?? {}).filter((x) => x.startsWith("Flagelante"))) console.log(fila2(`${k} [${v}]`, acum[v][k]));
    salida[`n${nv}`] = acum;
    console.log(`(${seg()})`);
  }
  resultados.flagelante = salida;
}

/** Subclases del Flagelante (BALANCE §47): el grupo con un Flagelante (sustituye al último PJ) sin subclase y con cada una, contra el mismo grupo con otras clases en ese puesto; mismos dados y encuentros. */
function tablaSubclases() {
  const nm = Number(opt("n-sub", String(Math.max(N, RAPIDO ? 200 : 600))));
  const niveles = opt("niveles-sub", "5,9,13").split(",").map(Number);
  const subs = opt("subclases", "merced,astral,dragon,borracho").split(",").filter(Boolean);
  const refs = opt("refs", "Degollador,Berserker de Ceniza,Mercenario del Cuervo").split(",").filter(Boolean);
  const veterania = opt("veterania", "curtido");
  const regiones = [...new Set(TABLA.flatMap((t) => t.regiones))];
  const conClase = (i: number, cl: string) => { const c = [...COMPOSICIONES[i % COMPOSICIONES.length]].filter((x) => x !== "Flagelante" && x !== cl).slice(0, 3); return [...c, cl]; };
  console.log(`\n=== SUBCLASES DEL FLAGELANTE (encuentros del sorteo real sin jefes; el Flagelante o la clase de referencia ocupa el último puesto; mismos dados; n=${nm}/nivel, veteranía ${veterania}, semilla ${SEMILLA}) ===`);
  console.log("Celda: victorias% (Δ puntos vs «Flagelante sin subclase») · PV restantes% (Δ). Meta: dentro de ±8 puntos de la clase base.\n");
  const cols: { id: string; nombre: string; cl: string; sub?: string; el?: string }[] = [{ id: "base", nombre: "Flagelante base", cl: "Flagelante" }, ...subs.map((s2) => ({ id: s2, nombre: `Flagelante ${s2}`, cl: "Flagelante", sub: s2 })), ...refs.map((r) => ({ id: r, nombre: r.split(" ")[0], cl: r }))];
  console.log(pad("Nivel", 7) + cols.map((c) => pad(c.nombre, 24)).join(""));
  const salida: Celda[] = [];
  for (const nv of niveles) {
    const cs = cols.map((col) => correrCelda(`sub|${col.id}|n${nv}`, `${col.nombre} · nivel ${nv}`, nm, (i) => {
      const { sc, defs } = encuentroReal(nv, i, regiones, { veterania, composicion: conClase(i, col.cl), ...(col.sub ? { subclase: col.sub } : {}) } as never);
      return simularCombate(sc, nombresUnicos(defs), { subclase: !!col.sub });
    }, `sub|n${nv}`));
    salida.push(...cs);
    const b = cs[0];
    console.log(pad(String(nv), 7) + cs.map((c, k) => { const dv = (100 * (c.victorias - b.victorias)) / c.n, dp = 100 * (c.pvFrac - b.pvFrac); return pad(k === 0 ? `${pct(c.victorias / c.n)} · ${pct(c.pvFrac)}` : `${pct(c.victorias / c.n)} (${dv >= 0 ? "+" : ""}${dv.toFixed(1)}) · ${pct(c.pvFrac)} (${dp >= 0 ? "+" : ""}${dp.toFixed(1)})`, 24); }).join(""));
  }
  console.log(`(ruido de una celda con n=${nm}: ±${(100 * 1.96 * Math.sqrt(0.25 / nm)).toFixed(1)} puntos)`);
  resultados.subclases = salida;
  console.log(`(${seg()})`);
}

/** Votos vinculantes (BALANCE §48): los cuatro PJ con el mismo voto activo contra el mismo grupo sin voto; mismos dados y encuentros. */
function tablaVotos() {
  const nm = Number(opt("n-votos", String(Math.max(N, RAPIDO ? 200 : 600))));
  const niveles = opt("niveles-votos", "5,9,13").split(",").map(Number);
  const lista = opt("lista-votos", "hierro,sangre,piedad,temple,pobreza,hilo,verdad").split(",").filter(Boolean);
  const veterania = opt("veterania", "curtido");
  const regiones = [...new Set(TABLA.flatMap((t) => t.regiones))];
  console.log(`\n=== VOTOS VINCULANTES (encuentros del sorteo real sin jefes; los cuatro PJ con el mismo voto; mismos dados; n=${nm}/nivel, veteranía ${veterania}, semilla ${SEMILLA}) ===`);
  console.log("Celda: victorias% (Δ puntos vs sin voto) · PV restantes% (Δ). Meta: ganancia ≤ +4 puntos en los niveles 5-13. El tributo de Sangre se simula (el primer combate del día empieza con el 80 % de los PV); las cargas no.\n");
  const cols: { id: string; votos?: string[] }[] = [{ id: "sin voto" }, ...lista.map((id) => ({ id, votos: [id] }))];
  console.log(pad("Nivel", 7) + cols.map((c) => pad(c.id, 26)).join(""));
  const salida: Celda[] = [];
  for (const nv of niveles) {
    const cs = cols.map((col) => correrCelda(`votos|${col.id}|n${nv}`, `${col.id} · nivel ${nv}`, nm, (i) => {
      const { sc, defs } = encuentroReal(nv, i, regiones, { veterania, ...(col.votos ? { votos: col.votos } : {}) } as never);
      return simularCombate(sc, nombresUnicos(defs), {});
    }, `votos|n${nv}`));
    salida.push(...cs);
    const b = cs[0];
    console.log(pad(String(nv), 7) + cs.map((c, k) => { const dv = (100 * (c.victorias - b.victorias)) / c.n, dp = 100 * (c.pvFrac - b.pvFrac); return pad(k === 0 ? `${pct(c.victorias / c.n)} · ${pct(c.pvFrac)}` : `${pct(c.victorias / c.n)} (${dv >= 0 ? "+" : ""}${dv.toFixed(1)}) · ${pct(c.pvFrac)} (${dp >= 0 ? "+" : ""}${dp.toFixed(1)})`, 18); }).join(""));
  }
  console.log(`(ruido de una celda con n=${nm}: ±${(100 * 1.96 * Math.sqrt(0.25 / nm)).toFixed(1)} puntos)`);
  resultados.votos = salida;
  console.log(`(${seg()})`);
}

/** Fuerza mermada (docs/FUERZA.md): el mismo encuentro y los mismos dados sin y con `reglas_fuerza`, sobre la dureza de partida nueva (--fuerza). */
function tablaFuerza() {
  const nm = Number(opt("n-fue", "1000"));
  const niveles = opt("niveles-fue", "1,5,9,13").split(",").map(Number);
  const regiones = [...new Set(TABLA.flatMap((t) => t.regiones))];
  console.log(`\n=== FUERZA MERMADA (sorteo real sin jefes, modo entero; n=${nm}/celda, veteranía curtido, semilla ${SEMILLA}) ===`);
  console.log("Nivel | victorias% sin → con (Δ) | PV restantes% sin → con | puntos de FUE perdidos por combate (grupo) · combates con alguna pérdida% | caídos sin fuerzas por 100 combates\n");
  const salida: Celda[] = [];
  for (const nv of niveles) {
    let puntos = 0, conPerdida = 0, sinFuerzas = 0;
    const [sin, con] = [false, true].map((fuerza) => correrCelda(`fue|${fuerza}|n${nv}`, `fuerza ${fuerza ? "con" : "sin"} n${nv}`, nm, (i) => {
      const { sc, defs } = encuentroReal(nv, i, regiones, { veterania: "curtido", modo: "entero", fuerza });
      const r = simularCombate(sc, nombresUnicos(defs), {});
      if (fuerza) {
        const pj = sc.pjs.map((n) => sc.p.personajes[n]), m = pj.reduce((s, q) => s + mermaFue(q), 0);
        puntos += m; if (m) conPerdida++; sinFuerzas += pj.filter((q) => q.condiciones.includes(SIN_FUERZAS)).length;
      }
      return r;
    }, `fue|n${nv}`));
    salida.push(sin, con);
    const v = (c: Celda) => 100 * c.victorias / c.n, pv = (c: Celda) => 100 * c.pvFrac;
    console.log(`${pad(String(nv), 5)} | ${v(sin).toFixed(1)} → ${v(con).toFixed(1)} (${v(con) - v(sin) >= 0 ? "+" : ""}${(v(con) - v(sin)).toFixed(1)}) | ${pv(sin).toFixed(1)} → ${pv(con).toFixed(1)} | ${(puntos / nm).toFixed(2)} · ${(100 * conPerdida / nm).toFixed(1)}% | ${(100 * sinFuerzas / nm).toFixed(2)}`);
  }
  resultados.fuerza = salida;
  console.log(`(${seg()})`);
}

/** Drenaje de Fuerza (docs/FUERZA.md, BALANCE §53): las cuatro criaturas, mismos grupos y dados sin y con drenaje; ambas columnas con `reglas_fuerza` 2 (--drenaje). */
function tablaDrenaje() {
  const nm = Number(opt("n-dre", "1000"));
  const casos: [string, number[], (i: number) => number][] = [["Ghul de las fosas", [1, 3, 5], (i) => 1 + (i % 2)], ["Banshee del Velo", [5, 7, 9, 13], () => 1], ["Wendigo", [5, 7, 9, 13], () => 1], ["Lich", [9, 13, 17], () => 1]];
  console.log(`\n=== DRENAJE DE FUERZA (n=${nm}/celda, veteranía curtido, semilla ${SEMILLA}) ===`);
  console.log("Criatura · nivel | victorias% sin → con (Δ) | PV restantes% sin → con | FUE drenada por combate (grupo) · combates con drenaje% | FUE perdida total | caídos sin fuerzas por 100 combates\n");
  const salida: Celda[] = [];
  for (const [nombre, niveles, cuantos] of casos) {
    const c = buscarCriatura(nombre)!, muerde = c.drenaje!.ataque === "Mordisco" && c.ataques.length > 1 ? parsearAtaque({ ...c, ataques: c.ataques.filter((l) => l.startsWith("Mordisco")) }) : undefined;
    for (const nv of niveles) {
      let dren = 0, con_ = 0, total = 0, sinFuerzas = 0;
      const [sin, con] = [false, true].map((drena) => correrCelda(`dre|${nombre}|${drena}|n${nv}`, `drenaje ${drena ? "con" : "sin"} ${nombre} n${nv}`, nm, (i) => {
        const sc = montarGrupo({ nivel: nv, indice: i, veterania: "curtido", fuerza: true });
        const defs = nombresUnicos(Array.from({ length: cuantos(i) }, () => c));
        const r = simularCombate(sc, defs, {
          alIniciar: () => { if (!drena) for (const d of defs) { const j = sc.p.jefes[d.nombre]; j.definicion = { ...j.definicion, drenaje: undefined }; } },
          ...(muerde ? { primero: Object.fromEntries(defs.map((d) => [d.nombre, muerde])) } : {}),
        });
        if (drena) {
          const pj = sc.pjs.map((n) => sc.p.personajes[n]), d = pj.reduce((s, q) => s + (q.mermada?.drenaje ?? 0), 0);
          dren += d; if (d) con_++; total += pj.reduce((s, q) => s + mermaFue(q), 0); sinFuerzas += pj.filter((q) => q.condiciones.includes(SIN_FUERZAS)).length;
        }
        return r;
      }, `dre|${nombre}|n${nv}`));
      salida.push(sin, con);
      const v = (x: Celda) => 100 * x.victorias / x.n, pv = (x: Celda) => 100 * x.pvFrac;
      console.log(`${pad(nombre, 18)} n${pad(String(nv), 3)} | ${v(sin).toFixed(1)} → ${v(con).toFixed(1)} (${v(con) - v(sin) >= 0 ? "+" : ""}${(v(con) - v(sin)).toFixed(1)}) | ${pv(sin).toFixed(1)} → ${pv(con).toFixed(1)} | ${(dren / nm).toFixed(2)} · ${(100 * con_ / nm).toFixed(1)}% | ${(total / nm).toFixed(2)} | ${(100 * sinFuerzas / nm).toFixed(2)}`);
    }
  }
  resultados.drenaje = salida;
  console.log(`(${seg()})`);
}

/** Segador (BALANCE §49): grupo con el Segador en el último puesto contra el mismo grupo con otra clase en ese puesto; mismos dados y encuentros. */
/** --subseg: cuántas veces actúa cada rasgo (para comprobar que la tabla mide algo). */
const USOS_SUB: [string, RegExp][] = [["golpe extra", /Segada sin pausa/g], ["Cosecha total", /Cosecha total: /g], ["raíces", /Raíces de Neter brotan/g], ["savia", /Savia compartida: [^n]/g], ["raíz de vida", /Raíz de vida: /g], ["sombras", /se alza junto a/g], ["distracciones", /se cruza ante el enemigo/g], ["marcas", /como deudor de Neter/g], ["pagos dobles", /\(el doble\)|marcada: el doble/g], ["traspasos", /de Deuda a /g], ["la marca paga", /Neter toma lo suyo/g]];
/** Antes del combate: elige sus invocaciones, activa Piel de hueso y guarda las almas. */
function prepararSegador(sc: Escena, nombre: string, pol: PoliticaSegador, porSub: boolean): void {
  const pj = sc.p.personajes[nombre];
  const max = maxInvocaciones(pj);
  const orden = segadorNuevo(pj) && !pol.sinInvocaciones ? (OPORTUNIDAD ? ["Cosecha amarga", "Paso entre tumbas", "Siega ancha", "Guardia de hueso", "Piel de hueso"] : ["Cosecha amarga", "Siega ancha", "Guardia de hueso", "Piel de hueso", "Paso entre tumbas"]) : ["Piel de hueso", "Presencia sepulcral", "Ojos del dios muerto", "Voz de los muertos"];
  for (const x of orden.slice(0, max)) sc.E("invocacion", { quien: nombre, accion: "elegir", nombre: x });
  if (pj.invocaciones?.includes("Piel de hueso") && cabeDeuda(pj, 2, pol)) sc.E("invocacion", { quien: nombre, accion: "usar", nombre: "Piel de hueso" });
  if (segadorNuevo(pj) && (pj.nivel >= nvl(5) || (porSub && pj.nivel >= nvl(4)))) pj.almas = Array.from({ length: pol.almas }, (_, k) => ({ nombre: `Alma ${k + 1}`, habilidad: "—", valor: 3, segada: true }));
}

/**
 * Contra jefes (--jefes): los jefes del bestiario que se miden en cada nivel del grupo, elegidos para que la clase SIN subclase gane entre el 35 y el 70 %.
 * La misma lista (se rotan por nº de combate) para todas las subclases; un jefe por combate, sin secuaces. --lista-jefes "5:Hugin,Munin;9:…" prueba otra.
 */
const JEFES_POR_NIVEL: Record<number, string[]> = {
  5: ["Hugin, el Pensamiento", "Vaskar", "La Madre"],
  9: ["El Juez Sin Ojos"],
  13: ["El Juez Sin Ojos", "Kharoth", "Kuru"],
  17: ["El Juez Sin Ojos+Vaerth", "El Juez Sin Ojos+Khosrau", "Kharoth+Vaskar", "Kharoth+Hugin"],
};
const ASALTOS_JEFES = 40;
function tablaJefes() {
  const nm = Number(opt("n-jefes", "1000"));
  const niveles = opt("niveles-jefes", "5,9,13,17").split(",").map(Number);
  const clases = opt("clases-jefes", "Segador,Flagelante").split(",");
  const solo = opt("variantes-jefes", "").split(",").filter(Boolean);
  const veterania = opt("veterania", "curtido");
  const lista = { ...JEFES_POR_NIVEL };
  for (const x of opt("lista-jefes", "").split(";").filter(Boolean)) { const [nv, ns] = x.split(":"); lista[Number(nv)] = ns.split("|"); }
  const SUBS: Record<string, string[]> = { Segador: ["filo", "sembrador", "pastor", "acreedor"], Flagelante: ["merced", "astral", "dragon", "borracho"] };
  const conClase = (i: number, cl: string) => { const c = [...COMPOSICIONES[i % COMPOSICIONES.length]].filter((x) => x !== cl).slice(0, 3); return [...c, cl]; };
  console.log(`\n=== CONTRA JEFES (jefes del bestiario, sin secuaces; la clase medida ocupa el último puesto; mismos dados; n=${nm}/celda, veteranía ${veterania}, semilla ${SEMILLA}, ${flag("sin-dureza") ? "SIN dureza" : "dureza de partida nueva"}${OPORTUNIDAD ? ", con --oportunidad" : ""}) ===`);
  console.log("Celda: victorias% (Δ puntos contra «base») · PV restantes%. El simulador NO usa las habilidades, acciones legendarias, rasgos activos ni guaridas de los jefes: solo sus ataques.\n");
  const salida: Celda[] = [];
  for (const clase of clases) for (const nv of niveles) {
    const jefes = lista[nv].map((x) => x.split("+").map((n) => { const c = JEFES.find((j) => j.nombre === n || j.nombre.startsWith(n)); if (!c) throw new Error(`Jefe desconocido: ${n}`); return c; })); // «A+B»: los dos a la vez
    console.log(`${clase} · nivel ${nv} contra ${jefes.map((g) => g.map((j) => j.nombre).join(" y ")).join(" / ")}:`);
    let base: { v: number; pv: number } | undefined;
    for (const id of ["base", ...SUBS[clase]].filter((x) => !solo.length || solo.includes(x))) {
      const sub = id === "base" ? undefined : id;
      const c = correrCelda(`jefes|${clase}|${id}|n${nv}`, `${clase} ${id} · nivel ${nv}`, nm, (i) => {
        const sc = montarGrupo({ nivel: nv, indice: i, luz: true, veterania, composicion: conClase(i, clase), ...(sub ? (clase === "Segador" ? { subSegador: sub } : { subclase: sub }) : {}) });
        const pol: PoliticaSegador = { almas: Number(opt("almas", "2")) };
        const nombre = clase === "Segador" ? sc.pjs.find((x) => sc.p.personajes[x].clase === "Segador") : undefined;
        if (nombre) prepararSegador(sc, nombre, pol, true);
        // los jefes se rotan por bloques de composiciones, para que cada uno se enfrente a todas
        const jefe = jefes[Math.floor(i / COMPOSICIONES.length) % jefes.length];
        return simularCombate(sc, nombresUnicos(jefe), clase === "Segador" ? { segador: pol, retenidos: true, asaltos: ASALTOS_JEFES } : { subclase: !!sub, asaltos: ASALTOS_JEFES });
      }, `jefes|${clase}|n${nv}`);
      salida.push(c);
      const v = (100 * c.victorias) / c.n, pv = 100 * c.pvFrac;
      base ??= { v, pv };
      console.log(`   ${pad(id, 10)} ${v.toFixed(1)}% (${v >= base.v ? "+" : ""}${(v - base.v).toFixed(1)}) · PV ${pv.toFixed(1)}% (${pv >= base.pv ? "+" : ""}${(pv - base.pv).toFixed(1)}) · asaltos ${c.asaltos.toFixed(1)}`);
    }
  }
  console.log(`(ruido de una celda con n=${nm}: ±${(100 * 1.96 * Math.sqrt(0.25 / nm)).toFixed(1)} puntos)`);
  resultados.jefes = salida;
  console.log(`(${seg()})`);
}

/** La Tarasca frente a Kharoth (BALANCE: la Tarasca). Ambos con habilidades, legendarias y, ella, tragar, regenerar y el corazón. */
function tablaTarasca() {
  const nm = Number(opt("n-tarasca", "200"));
  const niveles = opt("niveles-tarasca", "17,18,20").split(",").map(Number);
  const tamanos = opt("grupos-tarasca", "3,4").split(",").map(Number);
  const jefes = opt("jefes-tarasca", "tarasca,kharoth").split(",");
  console.log(`\n=== LA TARASCA (n=${nm}/celda, semilla ${SEMILLA}) ===`);
  console.log("Celda: victorias% (con la Tarasca, derribarla o matarla) · de ellas, muerta por el corazón en combate% · PJ a 0 PV% · PJ muertos% · asaltos.\n");
  const salida: Celda[] = [];
  for (const quien of jefes) for (const tam of tamanos) for (const nv of niveles) {
    let corazon = 0;
    const c = correrCelda(`tarasca|${quien}|${tam}|n${nv}`, `${quien} · ${tam} PJ nivel ${nv}`, nm, (i) => {
      const sc = montarGrupo({ nivel: nv, indice: i, luz: true, veterania: opt("veterania", "curtido"), composicion: COMPOSICIONES[i % COMPOSICIONES.length].slice(0, tam) });
      let def: Criatura, nombre: string;
      if (quien === "tarasca") {
        def = TARASCA; nombre = NOMBRE_TARASCA;
        sc.p.reloj = { segundos: 0 };
        sc.p.tarasca = { fase: "marcha", en: { nombre: "arena", x: 0, y: 0, region: "Aldenmar", tipo: "camino" }, salida: 0, llegada: 1e9, come_hasta: 1e9, comidas: 0, visitados: [], arrasados: [], salvados: [], evacuados: {}, pistas: [] };
      } else { def = JEFES.find((x) => x.nombre.startsWith("Kharoth"))!; nombre = def.nombre; }
      const r = simularCombate(sc, [{ nombre, def }], { asaltos: ASALTOS_JEFES, jefeCompleto: true });
      if (sc.p.tarasca?.fase === "muerta") { corazon++; }
      return r;
    }, `tarasca|${tam}|n${nv}`);
    salida.push(c);
    console.log(`   ${pad(quien, 8)} ${tam} PJ n${nv}: ${((100 * c.victorias) / c.n).toFixed(1)}% · corazón ${((100 * corazon) / c.n).toFixed(1)}% · caídos ${((100 * c.caidos) / c.pjs).toFixed(1)}% · muertos ${((100 * c.muertos) / c.pjs).toFixed(1)}% · asaltos ${c.asaltos.toFixed(1)}`);
  }
  resultados.tarasca = salida;
  console.log(`(${seg()})`);
}

function tablaSegador() {
  const nm = Number(opt("n-seg", "1000"));
  const niveles = opt("niveles-seg", flag("subseg") ? "5,9,13,17" : "1,5,9,13,17").split(",").map(Number);
  const refs = opt("refs", "Degollador,Berserker de Ceniza,Mercenario del Cuervo").split(",").filter(Boolean);
  const veterania = opt("veterania", "curtido");
  const almas = Number(opt("almas", "2"));
  const regiones = [...new Set(TABLA.flatMap((t) => t.regiones))];
  const conClase = (i: number, cl: string) => { const c = [...COMPOSICIONES[i % COMPOSICIONES.length]].filter((x) => x !== cl).slice(0, 3); return [...c, cl]; };
  const todas: { id: string; pol: PoliticaSegador }[] = [
    { id: "actual", pol: { viejo: true, almas: 0 } }, { id: "nuevo", pol: { almas } }, { id: "nuevo0", pol: { almas: 0 } },
    { id: "sinDeuda", pol: { almas, sinDeuda: true } }, { id: "sinInvoc", pol: { almas, sinInvocaciones: true } }, { id: "sinQuemar", pol: { almas, sinQuemar: true } },
    { id: "sinHambr", pol: { almas, sinHambrienta: true } }, { id: "sinAvatar", pol: { almas, sinAvatar: true } }, { id: "sinFreno", pol: { almas, sinFreno: true } },
  ];
  const porSub = flag("subseg"); // SUBCLASES (BALANCE §50): el Segador nuevo sin subclase contra cada una; mismos dados
  const subs: { id: string; sub?: string; pol: PoliticaSegador }[] = ["sinSub", "filo", "sembrador", "pastor", "acreedor"].map((id) => ({ id, ...(id === "sinSub" ? {} : { sub: id }), pol: { almas } }));
  const lista = opt("variantes", (porSub ? subs : todas).map((v) => v.id).join(",")).split(",");
  const variantes: { id: string; sub?: string; pol: PoliticaSegador }[] = (porSub ? subs : todas).filter((v) => lista.includes(v.id));
  if (porSub) console.log(`\n=== SUBCLASES DEL SEGADOR (sorteo real sin jefes; último puesto; mismos dados; n=${nm}/nivel, veteranía ${veterania}, semilla ${SEMILLA}, ${flag("sin-dureza") ? "SIN dureza" : "dureza de partida nueva"}${OPORTUNIDAD ? ", con --oportunidad" : ""}, almas guardadas ${almas}) ===\nCelda: victorias% (Δ puntos contra «sinSub») · PV restantes% · [Deuda media al acabar · cobros de Neter por 100 combates]. Meta: ±8 puntos.\n`);
  else console.log(`\n=== SEGADOR (sorteo real sin jefes; último puesto; mismos dados; n=${nm}/nivel, veteranía ${veterania}, semilla ${SEMILLA}, ${flag("sin-dureza") ? "SIN dureza" : "dureza de partida nueva"}, almas guardadas ${almas}) ===`);
  if (!porSub) console.log("Celda: victorias% · PV restantes% · [Deuda media al acabar · cobros de Neter por 100 combates]. «sin» = media de " + refs.join(", ") + " en ese puesto. Δ = puntos de victoria contra «sin».\n");
  const salida: Celda[] = [];
  for (const nv of niveles) {
    const una = (cl: string, id: string, pol?: PoliticaSegador, subclase?: string) => {
      let deuda = 0, cobros = 0;
      const usos: Record<string, number> = {};
      const cuenta = (t: string) => { for (const [k, re] of USOS_SUB) { const q = t.match(re)?.length ?? 0; if (q) usos[k] = (usos[k] ?? 0) + q; } };
      AJUSTE_SEGADOR.hambrientaActiva = !pol?.sinHambrienta;
      const c = correrCelda(`seg|${id}|n${nv}`, `${id} · nivel ${nv}`, nm, (i) => {
        const { sc, defs } = encuentroReal(nv, i, regiones, { veterania, composicion: conClase(i, cl), ...(pol?.viejo ? { segadorViejo: true } : {}), ...(subclase ? { subSegador: subclase } : {}) } as never);
        const nombre = sc.pjs.find((x) => sc.p.personajes[x].clase === "Segador");
        if (nombre) {
          const E0 = sc.E;
          sc.E = (h, d) => { const r = E0(h, d); if (/NETER COBRA/.test(r.contenido)) cobros++; if (porSub && !r.error) cuenta(r.contenido); return r; };
          prepararSegador(sc, nombre, pol!, porSub);
        }
        const r = simularCombate(sc, nombresUnicos(defs), pol ? { segador: pol, ...(porSub ? { retenidos: true } : {}) } : {});
        if (nombre) deuda += sc.p.personajes[nombre].deuda ?? 0;
        return r;
      }, `seg|n${nv}`);
      AJUSTE_SEGADOR.hambrientaActiva = true;
      salida.push(c);
      return { v: (100 * c.victorias) / c.n, pv: 100 * c.pvFrac, deuda: deuda / nm, cobros: (100 * cobros) / nm, usos: Object.entries(usos).map(([k, q]) => `${k} ${((100 * q) / nm).toFixed(0)}`).join(", ") };
    };
    const rs = porSub ? [] : refs.map((r) => una(r, r));
    const base = { v: rs.reduce((s, x) => s + x.v, 0) / rs.length, pv: rs.reduce((s, x) => s + x.pv, 0) / rs.length };
    console.log(porSub ? `Nivel ${nv}:` : `Nivel ${nv}: sin Segador ${base.v.toFixed(1)}% · PV ${base.pv.toFixed(1)}%`);
    for (const x of variantes) {
      const c = una("Segador", x.id, x.pol, x.sub);
      if (x.id === "sinSub") base.v = c.v;
      const d = c.v - base.v;
      console.log(`   ${pad(x.id, 10)} ${c.v.toFixed(1)}% (${d >= 0 ? "+" : ""}${d.toFixed(1)}) · PV ${c.pv.toFixed(1)}% · [Deuda ${c.deuda.toFixed(1)} · cobros ${c.cobros.toFixed(1)}]${c.usos ? ` · usos por 100 combates: ${c.usos}` : ""}`);
    }
  }
  console.log(`(ruido de una celda con n=${nm}: ±${(100 * 1.96 * Math.sqrt(0.25 / nm)).toFixed(1)} puntos)`);
  resultados.segador = salida;
  console.log(`(${seg()})`);
}

// ------------------------------------------------------------------ main
const soloComparar = flag("solo-comparar");
const soloMiedo = flag("miedo") || flag("personalidades") || flag("bardo") || flag("flagelante") || flag("artificiero") || flag("druida") || flag("dureza") || flag("subclase") || flag("votos") || flag("segador") || flag("subseg") || flag("jefes") || flag("tarasca") || flag("fuerza") || flag("drenaje");
if (flag("miedo")) tablaMiedo();
if (flag("personalidades")) tablaPersonalidades();
if (flag("bardo")) tablaBardo();
if (flag("flagelante")) tablaFlagelante();
if (flag("artificiero")) tablaArtificiero();
if (flag("druida")) tablaDruida();
if (flag("subclase")) tablaSubclases();
if (flag("votos")) tablaVotos();
if (flag("fuerza")) tablaFuerza();
if (flag("drenaje")) tablaDrenaje();
if (flag("segador") || flag("subseg")) tablaSegador();
if (flag("jefes")) tablaJefes();
if (flag("tarasca")) tablaTarasca();
if (!soloMiedo && !soloComparar && !opt("criatura", "")) tablaPrincipal();
if (flag("dureza")) tablaDureza();
if (!soloMiedo && (flag("detalle") || opt("criatura", ""))) tablaDetalle();
if (!soloMiedo && (flag("comparar") || soloComparar)) comparar();

console.log("\n=== INTEGRACIÓN: errores del motor y acciones rechazadas (agrupados) ===");
const claves = Object.entries(errores).sort((a, b) => b[1] - a[1]);
if (!claves.length) console.log("ninguno");
for (const [k, v] of claves) console.log(`${String(v).padStart(6)}  ${k}`);
const anomalias = new Set<string>();
for (const v of Object.values(resultados)) if (Array.isArray(v)) for (const c of v as Celda[]) for (const a of c.anomalias ?? []) anomalias.add(`${c.etiqueta}: ${a}`);
console.log(anomalias.size ? `\nANOMALÍAS (${anomalias.size}):\n${[...anomalias].slice(0, 30).join("\n")}` : "\nSin anomalías (NaN, PV imposibles, combates que no terminan).");
resultados.errores = errores;
const j = opt("json", "");
if (j) writeFileSync(j, JSON.stringify(resultados, null, 1));
if (OPORTUNIDAD) console.log(`\nMOVIMIENTO (--oportunidad): ataques de oportunidad ${MOV.ataques} (${Object.entries(MOV.porQuien).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")}) · retiradas ${MOV.retiradas} (${MOV.destrabadas} destrabándose) · cambios de objetivo ${MOV.cambios} · Remolinos ${MOV.remolinos}${MOV.pasos ? ` · Pasos entre tumbas ${MOV.pasos}` : ""} · discrepancias con provocados() ${MOV.discrepancias}`);
console.log(`\nTiempo total: ${seg()}`);
