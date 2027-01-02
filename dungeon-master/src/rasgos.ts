// Rasgos que el MOTOR aplica solo (sin que el DM tenga que acordarse). Los umbrales de nivel pasan por nvl() (niveles.ts).
// Lo que no está aquí lo aplica el DM con su herramienta o lo narra; ver docs/AUDITORIA_RASGOS.md.
import { enFormaDemoniaca } from "./demonios_base.js";
import { menteAstral, resistenciaDragon } from "./subclases_flagelante_base.js";
import { MOTIVO_PELAJE, RAZA_VARG, reglasRazasNuevas, RASGOS_VARG_NUEVOS } from "./razas_reglas.js";
import { vulnerabilidadesPorArmadura } from "./armadura_clase_base.js";
import type { Personaje } from "./estado.js";
import { aplicarDano, type FuenteDano, type PerfilDano, type ReglaDano, type ResultadoDano, type TipoDano } from "./danos.js";
import { juramentoActivo } from "./juramento_base.js";
import { PUNTOS_LEVE, resistenciasDeEquipo } from "./resistencia_objeto.js";
import { inventarioQueCuenta } from "./armadura_clase_base.js";
import { autoSubespecie, esSubespecie, paraElDM, ventajaContraOscuridad } from "./subespecies.js";
import { AUTO_DRACONIANO, DM_DRACONIANO, desventajaContraMagia, esDraconiano, ventajaContraDerribo } from "./draconiano.js";
import { modoMiedoDe } from "./personalidades.js";
import { esCantor } from "./bardo_base.js";
import { esArtificiero, resistenciasResonancia } from "./artificiero_base.js";
import { esDruida } from "./druida_base.js";
import { claseReal } from "./negador_base.js";
import { dadosLlama } from "./razas_buffs.js";
import { proteccionesRunas, MATERIAL_RUNA, runasMax, NIVEL_RUNA_1, NIVEL_RUNA_2 } from "./runas_forja_base.js";
import { costraHaema } from "./runas_haema_base.js";
import { conDios, efectoSinNombre, PROTEGE_DURN, tieneLuna } from "./huesos_base.js";
import { nvl, NIVEL_ATAQUE_ADICIONAL, NIVEL_PRESA_MARCADA, NIVEL_VETERANO } from "./niveles.js";

/** Clases con Ataque adicional (nivel real 4, sin desplazar: ver NIVEL_ATAQUE_ADICIONAL). El Degollador y el Hechicero no lo tienen. */
export const CON_ATAQUE_ADICIONAL = new Set(["Mercenario del Cuervo", "Berserker de Ceniza", "Caballero Juramentado", "Cazador de Brujas", "Flagelante", "Segador", "Barbero-Cirujano", "Artificiero"]);

/** Ataques de la acción de Atacar: 2 con Ataque adicional (la Acción súbita los repite en un segundo turno de acción). */
export const ataquesPorAccion = (p: Personaje): number => (CON_ATAQUE_ADICIONAL.has(claseReal(p)) && p.nivel >= NIVEL_ATAQUE_ADICIONAL ? 2 : 1);
/** Veterano de compañía (Mercenario, nivel real 3 sin desplazar: NIVEL_VETERANO): crítico con 19-20 en el d20. */
export const criticoVeterano = (p: Personaje): boolean => p.clase === "Mercenario del Cuervo" && p.nivel >= NIVEL_VETERANO;
/** Ataque temerario (Berserker, base nivel 2): ventaja en sus ataques cuerpo a cuerpo de FUE; los ataques contra él también la tienen. */
export const temerarioActivo = (p: Personaje): boolean => p.clase === "Berserker de Ceniza" && p.nivel >= nvl(2);
/** Presa marcada (Cazador de Brujas, nivel real 3 sin desplazar: NIVEL_PRESA_MARCADA): una vez por turno, +1d8 contra una criatura ya herida. */
export const presaMarcada = (p: Personaje): boolean => p.clase === "Cazador de Brujas" && p.nivel >= NIVEL_PRESA_MARCADA;
/** Desviar proyectiles (Flagelante, base nivel 3): reacción para reducir el daño de un proyectil. */
export const desviaProyectiles = (p: Personaje): boolean => p.clase === "Flagelante" && p.nivel >= nvl(3);
/** Sentido del peligro (Berserker, base nivel 2): ventaja en salvaciones de DES. */
export const sentidoDelPeligro = (p: Personaje): boolean => p.clase === "Berserker de Ceniza" && p.nivel >= nvl(2);

/** Lo que resiste un personaje, como datos: raciales (Enano/veneno, Tritón/frío, Cenizo/fuego, Draconiano/ácido), Furia (todo el daño físico) y el voto de Luz
 *  del Caballero Juramentado (necrótico, desde el nivel 5 y mientras el juramento no esté roto). El orden de aplicación está en `aplicarDano`. */
export function perfilDePersonaje(p: Personaje): PerfilDano {
  const resiste: ReglaDano[] = [];
  if (p.raza === "Enano de Karak-Dûm") resiste.push({ tipo: "veneno", motivo: "Resistencia enana al veneno" });
  if (p.raza === "Tritón de las Mareas") resiste.push({ tipo: "frío", motivo: "Resistencia al frío del Tritón" });
  if (p.raza === "Cenizo") resiste.push({ tipo: "fuego", motivo: "Resistencia al fuego del Cenizo" });
  if (p.raza === RAZA_VARG && reglasRazasNuevas(p)) resiste.push({ tipo: "frío", motivo: MOTIVO_PELAJE }); // Pelaje de invierno (solo con `reglas_razas`): todo el daño de frío, mágico o no
  if (p.raza === "Elfo Marchito") resiste.push({ tipo: "necrótico", motivo: "Savia marchita: resistencia al daño necrótico del Elfo Marchito" });
  if (esDraconiano(p)) resiste.push({ tipo: "ácido", motivo: "Escamas de hollín: resistencia al ácido del Draconiano" });
  if (esSubespecie(p, "anguila")) resiste.push({ tipo: "eléctrico", motivo: "Resistencia eléctrica de la Anguila" });
  { const rd = resistenciaDragon(p); if (rd) resiste.push({ tipo: rd, motivo: `Sangre dracónica (Dragón ascendente): resistencia a ${rd}` }); }
  if (p.furia?.activa || p.sin_furia) for (const tipo of ["cortante", "perforante", "contundente"] as const) resiste.push({ tipo, motivo: p.sin_furia ? "Fuerza de Æsir: la piel no cede" : "Furia: resiste el daño físico" });
  if (juramentoActivo(p) && p.nivel >= nvl(3) && p.juramento!.votos.includes("luz")) resiste.push({ tipo: "necrótico", motivo: "Voto de Luz: resiste el daño necrótico" });
  if (p.condiciones?.some((x) => /^sumergido/i.test(x))) resiste.push({ tipo: "fuego", motivo: "Sumergido: el agua amortigua el fuego" });
  for (const x of resistenciasResonancia(p)) if (!resiste.some((r) => r.tipo === x.tipo)) resiste.push({ tipo: x.tipo as TipoDano, motivo: x.motivo }); // Coraza de resonancia (Artificiero): resistencia completa al tipo infundido
  // Equipo: encantamiento (completa; no suma a una racial, Furia, Luz o sumergido del mismo tipo: aplicarDano toma una sola mitad) y material rudimentario (leve)
  const reduce: (ReglaDano & { puntos: number })[] = [], ventajaEstado: ReglaDano[] = [];
  for (const x of resistenciasDeEquipo(inventarioQueCuenta(p))) { // la armadura o el escudo que no cuentan para su clase no dan resistencia
    if (x.nivel === "completa") resiste.push({ tipo: x.tipo, motivo: `${x.fuente}: resistencia a ${x.tipo}` });
    else { reduce.push({ tipo: x.tipo, motivo: `${x.fuente} (leve, −${PUNTOS_LEVE})`, puntos: PUNTOS_LEVE }); ventajaEstado.push({ tipo: x.tipo, motivo: `${x.fuente}` }); }
  }
  if (p.unguento) { const tg = p.unguento.tipo as TipoDano; if (!reduce.some((r) => r.tipo === tg)) reduce.push({ tipo: tg, motivo: `Ungüento de ${p.unguento.por} (leve, −${PUNTOS_LEVE})`, puntos: PUNTOS_LEVE }); if (!ventajaEstado.some((r) => r.tipo === tg)) ventajaEstado.push({ tipo: tg, motivo: `Ungüento de ${p.unguento.por}` }); }
  for (const x of proteccionesRunas(p)) { if (!reduce.some((r) => r.tipo === x.tipo)) reduce.push({ tipo: x.tipo, motivo: `${x.fuente} (leve, −${PUNTOS_LEVE})`, puntos: PUNTOS_LEVE }); if (!ventajaEstado.some((r) => r.tipo === x.tipo)) ventajaEstado.push({ tipo: x.tipo, motivo: x.fuente }); } // Runa de forja del Enano: protección leve, como una prenda de material
  for (const [n, tipo] of [[1, "fuego"], [2, "frío"]] as const) if (efectoSinNombre(p, n) && !reduce.some((r) => r.tipo === tipo)) reduce.push({ tipo, motivo: `Astilla engarzada (leve, −${PUNTOS_LEVE})`, puntos: PUNTOS_LEVE }); // huesos
  if (conDios(p, "yorr") && !reduce.some((r) => r.tipo === "frío")) reduce.push({ tipo: "frío", motivo: `Astilla de Yorr (leve, −${PUNTOS_LEVE})`, puntos: PUNTOS_LEVE });
  if (conDios(p, "durn") && p.pv < p.pv_max / 2) for (const tipo of ["cortante", "perforante", "contundente"] as const) if (!reduce.some((r) => r.tipo === tipo)) reduce.push({ tipo, motivo: `Astilla de Durn (−${PROTEGE_DURN})`, puntos: PROTEGE_DURN });
  const costra = costraHaema(p); // Costra del cauterio (Flagelante): protección leve al fuego; no suma a una resistencia completa ni a otra leve del mismo tipo
  if (costra && !reduce.some((r) => r.tipo === "fuego")) { reduce.push({ tipo: "fuego", motivo: `Costra del cauterio (leve, −${costra})`, puntos: costra }); if (!ventajaEstado.some((r) => r.tipo === "fuego")) ventajaEstado.push({ tipo: "fuego", motivo: "Costra del cauterio" }); }
  const vulnerable: ReglaDano[] = vulnerabilidadesPorArmadura(p); // el metal de mallas, loriga y placas (Caballero, reglas nuevas); una resistencia al mismo tipo la anula
  const inmune: ReglaDano[] = enFormaDemoniaca(p) ? [{ tipo: "veneno", motivo: "Forma demoníaca: inmune al veneno" }] : [];
  return { resiste, ...(inmune.length ? { inmune } : {}), ...(vulnerable.length ? { vulnerable } : {}), ...(reduce.length ? { reduce, ventajaEstado } : {}) };
}
/** Aplica a un personaje un daño ya completo (tras bonificadores, armadura y ventaja) por su tipo: ver `aplicarDano`. */
export const aplicarDanoAPersonaje = (p: Personaje, cantidad: number, tipo?: TipoDano, o: { fuente?: FuenteDano; mitadSalvacion?: boolean; sinTipoEsFisico?: boolean } = {}): ResultadoDano =>
  aplicarDano({ objetivo: perfilDePersonaje(p), cantidad, tipo, ...o });

const MIEDO = /asust|miedo|terror|pavor|pánico|panico|intimid|aterr/i;
const HECHIZO = /hechiz|encant|embrujo|domin(a|ar|io)|fascin/i;
/** Astilla de Velia: lo que entra en la cabeza. */
const MENTE = /hechiz|encant|embrujo|fascin|\bdomin(a|ar|io|ado)\b|sue[ñn]o|dormi|olvid|memoria|confus|posesi|\bmente\b/i;
const VOZ = /\b(canto|cantos|voz|voces|lament|aull|grit|sirena|arpia|arpía|banshee)/i;
const VENENO = /veneno|ponzoñ|ponzon|toxin|envenen/i;

/** Ventaja o desventaja de CARÁCTER en una salvación contra el miedo (asustado, terror, pánico): sinTerror, sereno, fanático y valiente, con ventaja; cobarde, con desventaja. Nombre del rasgo, o null. */
export function modoMiedoPersonaje(p: Personaje, contra?: string): { ventaja: string | null; desventaja: string | null } {
  if (!contra || !MIEDO.test(contra)) return { ventaja: null, desventaja: null };
  const m = modoMiedoDe(p.personalidad);
  if (!p.himno) return m;
  return m.desventaja ? { ventaja: null, desventaja: null } : { ventaja: m.ventaja ?? "Himno de pira", desventaja: null }; // el Himno da ventaja contra el miedo; con una desventaja de carácter se anulan
}

/** Ventaja racial en una salvación según contra qué sea (el texto del motivo). Devuelve el nombre del rasgo. */
export function ventajaRacial(p: Personaje, contra?: string): string | null {
  if (!contra) return null;
  if (MIEDO.test(contra)) {
    if (p.raza === "Humano del Faro") return "Obstinación";
    if (tieneLuna(p)) return "Astilla de la luna";
  }
  if (conDios(p, "velia") && MENTE.test(contra)) return "Astilla de Velia";
  if (esCantor(p) && VOZ.test(contra)) return "Oído entrenado";
  if (menteAstral(p) && (MIEDO.test(contra) || HECHIZO.test(contra))) return "Mente astral";
  if (ventajaContraDerribo(p, contra)) return "Cola";
  if (HECHIZO.test(contra) && p.raza === "Elfo Marchito") return "Ventaja contra ser hechizado";
  if (VENENO.test(contra) && p.raza === "Enano de Karak-Dûm") return "Resistencia al veneno";
  if (ventajaContraOscuridad(p, contra.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""))) return "Ojos de abismo"; // Pez linterna: ventaja contra la magia de oscuridad
  return null;
}

/** Desventaja racial en una salvación según contra qué sea: el Draconiano, contra hechizos y efectos mágicos (Debilidad a la magia). Devuelve el nombre del rasgo. */
export const desventajaRacial = (p: Personaje, contra?: string): string | null => desventajaContraMagia(p, contra);

/** Lo que de su subespecie NO aplica el motor y debe narrar o decidir el DM (va en la ficha, no entre los rasgos automáticos). */
export const subespecieParaElDM = (p: Personaje): string[] => paraElDM(p);
/** Lo que de su raza NO aplica el motor y debe narrar o decidir el DM (el Draconiano de Hollín, el Cenizo, etc.; el aviso de visión en la oscuridad lo añade `avisoVisionOscuridad`, degollador_base.ts, en la ficha del DM). */
export const razaParaElDM = (p: Personaje): string[] =>
  esDraconiano(p) ? DM_DRACONIANO
  : p.raza === "Cenizo" ? ["Ojos de brasa: el humo o la ceniza no limitan su vista; el motor no modela el humo como condición, así que lo describes tú (y rechaza aplicar una ceguera «por humo» o «por ceniza» a un Cenizo)", "Corazón de brasa: ya no sufre «quemado» de ninguna fuente; el fuego sigue dañándolo a la mitad"]
  : p.raza === "Enano de Karak-Dûm" ? ["Runas de forja: si hay forja o kit a mano para grabar lo decides tú; el motor cobra 1 hora de reloj y 1 mena de hierro"]
  : p.raza === "Elfo Marchito" ? ["Memoria larguísima: qué recuerda del pasado de un tema lo narras tú a partir de la capa erudito; el motor da la ventaja por el motivo de la prueba y gasta el uso por arco"]
  : [];

/** Lo que su cuerpo puede y no puede, en una línea, para NARRAR: viaja siempre y de todo el grupo (también de quien no actúa y en la narración del modo ahorro, que no lleva los rasgos del motor). */
const CUERPO: Record<string, string> = {
  "Tritón de las Mareas": "RESPIRA BAJO EL AGUA: nunca le falta el aire, no contiene el aliento ni sale a respirar; nada con soltura y aguanta bien el frío",
  Cenizo: "no se quema; el fuego apenas le hiere y el humo no le ciega",
  "Enano de Karak-Dûm": "aguanta bien el veneno",
  "Elfo Marchito": "no duerme: medita 4 horas; aguanta bien lo necrótico",
  "Draconiano de Hollín": "aguanta bien el ácido; cuernos y cola",
  Varg: "olfato de lobo",
};
export function cuerpoParaNarrar(p: Personaje, veOscuro = false): string {
  const l = [CUERPO[p.raza] ?? ""];
  if (p.respira_conjuro && p.raza !== "Tritón de las Mareas") l.push("AHORA RESPIRA BAJO EL AGUA (conjuro)");
  if (veOscuro) l.push("ve en la oscuridad");
  return l.filter(Boolean).join("; ");
}

/** Lo que el motor aplica por sí solo a este personaje (se lo dice al DM para que no lo repita ni lo olvide). */
export function rasgosAutomaticos(p: Personaje): string[] {
  const l: string[] = [];
  if (ataquesPorAccion(p) > 1) l.push("Ataque adicional (el motor deja 2 ataques por acción de Atacar y avisa del tercero)");
  if (criticoVeterano(p)) l.push("Veterano de compañía (crítico con 19-20)");
  if (temerarioActivo(p)) l.push("Ataque temerario (ventaja en sus ataques cuerpo a cuerpo de FUE y los ataques contra él también la tienen; atacar con temerario:false lo evita) y Sentido del peligro (ventaja en salvaciones de DES)");
  if (presaMarcada(p)) l.push("Presa marcada (+1d8 una vez por turno contra una criatura ya herida)");
  if (desviaProyectiles(p)) l.push("Desviar proyectiles (reacción automática: reduce 1d10 + DES + nivel el daño de un proyectil)");
  if (p.clase === "Flagelante") l.push(`Runas de Haema (grabar_runa {quien, runa, region}: 8 tatuajes, 1/2/3/4 casillas a los niveles 1/5/9/13, 1 hora y sin coste; el motor suma la Mano, el dado mágico del Estigma —con su cura de Haema—, los PV del Corazón, la Costra y el Paso) y Cestos de sangre (usar_recurso, acción adicional, usos por descanso corto: +ataque y +daño cuerpo a cuerpo, hemorragia al que hieren y cura al portador; el motor lo aplica solo)`);
  if (p.clase === "Barbero-Cirujano") l.push("Cuidados de estado, Ungüento y Frío de quirófano ralentizador (usar_recurso con objetivo; el motor valida, aplica y gasta el uso por descanso corto), Cauterio y quemaduras (ventaja y +2 en sus salvaciones contra quemado y envenenado; su Brasa cauterizadora apaga el fuego del objetivo)");
  if (esArtificiero(p)) l.push("Infusiones (artificiero {accion: infundir}: el motor aplica solo el ataque y el daño del Arma de ceniza, el +1d4 de fuego del Filo de brasa, el +1 CA del Escudo de pulsos, la resistencia de la Coraza, los +3 m de las Botas y la ventaja de la Lente), Fusión con el autómata (armadura: CA 12 + DES máx. 2; el daño va primero a sus PV), artefactos y Reparar (usar_recurso con objetivo; el motor valida, tira y gasta el uso) y ventaja por el motivo al reparar, desactivar, descifrar reliquias y forjar");
  if (esDruida(p)) l.push("Invocaciones (usar_recurso {recurso: «Llamar espíritu elemental» o «Llamar bestia», opcion}: el motor crea al invocado con sus PV, CA y daño, lo manda con atacar {atacante: el invocado} gastando la acción adicional del Druida, borra los invocados con terminar_combate y cura con Tejer savia; todo gasta espacios de conjuro)");
  if (p.clase === "Cantor de Pira") l.push("Inspiración (usar_recurso con objetivo: el motor valida voz, oído, alcance y un dado por aliado, y gasta el uso; el dado dura hasta el descanso), Himno de pira (usar_recurso {recurso: «Canto», opcion: «himno»}: una presión de miedo menos y ventaja contra el miedo a los aliados que oyen), Oído entrenado (ventaja contra voces y cantos), Pericia y Aprendiz de mucho (prueba los aplica y lo dice en el desglose), actitud y arenga (Canto con objetivo: el motor tira la prueba y mueve la actitud del PNJ), Secretos mágicos desde el 7 (lista cerrada; lanzar)");
  if (p.raza === "Humano del Faro") l.push("Obstinación (ventaja en salvaciones contra el miedo)");
  if (p.raza === "Elfo Marchito") l.push("Ventaja en salvaciones contra ser hechizado", "Memoria larguísima (ventaja en Historia y en pruebas de saber o de recordar el pasado, por el motivo; y una vez por arco saber {accion: memoria, tema, quien} da la capa erudito sin tirada)", "Savia marchita (resistencia al daño necrótico: mitad; en modificar_personaje pasa tipo_dano: «necrótico»)", "Disparo certero (+1 a los ataques a distancia con arco y ventaja en el primer ataque a distancia de cada combate; atacar {a_distancia: true, arma: «Arco…»})");
  if (p.raza === "Enano de Karak-Dûm") l.push("Ventaja en salvaciones contra veneno y mitad de daño de veneno (en modificar_personaje pasa tipo_dano: \"veneno\")", "Ojo de minero: ventaja en Percepción y en Sigilo (siempre)", `Runas de forja (grabar_runa {quien, objeto, runa: fuego|frio|rayo|piedra}: 1 h y 1 «${MATERIAL_RUNA}»; ${runasMax(1) || "1"} runa activa desde el nivel ${nvl(NIVEL_RUNA_1)} y 2 desde el ${nvl(NIVEL_RUNA_2)}; en arma, +1d4 de su tipo por golpe con su estado por daño; en armadura, protección leve −2 y ventaja contra el estado; el motor lo aplica solo al atacar y al recibir daño)`);
  if (p.raza === "Tritón de las Mareas") l.push("Anfibio (agua sumergir: no se ahoga ni gasta aire y nada de verdad, sin desventaja al luchar), Resistencia al frío (mitad de daño; en modificar_personaje pasa tipo_dano: \"frío\") y Piel que pide agua (en tierra la sed corre al doble y tras un día sin mojarse sale «piel reseca»: lo lleva el reloj, no lo repitas)");
  l.push(...autoSubespecie(p));
  if (p.raza === "Cenizo") l.push("Resistencia al fuego (mitad de daño; en modificar_personaje pasa tipo_dano: \"fuego\")", "Corazón de brasa (INMUNE al estado «quemado»: el motor no lo aplica y lo avisa)", "Brasa interior ampliada (1 por descanso corto además de 1 por descanso largo; la gasta tratar_herida cauterizar, en una herida propia o de un aliado, sin daño adicional)", `Chispa divina: Llama sagrada (atacar con arma «Llama sagrada»: ${dadosLlama(p.nivel)}d8 radiante, +1 dado en los niveles ${nvl(5)}, ${nvl(9)} y ${nvl(13)}; con la salvación de DES fallada por 5 o más o crítico deja «quemado»; no deja «cegado»)`);
  if (p.raza === "Varg" && reglasRazasNuevas(p)) l.push(...RASGOS_VARG_NUEVOS);
  else if (p.raza === "Varg") l.push("Mordisco (atacar con arma «Mordisco»: 1d6 + FUE sin pasar dano), Olfato de lobo (ventaja en Percepción si el motivo habla de olfato/rastro) y Furia de la luna (usar_recurso: +2 al daño cuerpo a cuerpo 10 asaltos)");
  if (p.raza === "Nacido Pálido") l.push("Mordisco vampírico (atacar con arma «Mordisco vampírico»: 1d4 + CON y se cura lo que hiere; 1 por descanso corto) y Andar de araña (usar_recurso)");
  if (esDraconiano(p)) l.push(...AUTO_DRACONIANO);
  if (p.raza === "Humano del Faro" && p.habilidad_extra) l.push(`Competencia extra en ${p.habilidad_extra}`);
  return l;
}
