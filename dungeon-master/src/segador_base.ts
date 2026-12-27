// Parte sin dependencias del Segador de Neter (la usan la ficha, las salvaciones, los recursos y las demás clases).
import type { Personaje } from "./estado.js";

import { nvl } from "./niveles.js";
import { AYUDA_SUB_SEGADOR, conCifrasSegador, textoSubSegador } from "./segador_subclases_base.js";
export const esSegador = (p: Personaje) => p.clase === "Segador";

/** Versión de las reglas del Segador que reciben las partidas NUEVAS (`reglas_segador`, docs/SEGADOR.md): 1 reglas nuevas, 2 además las subclases (docs/SEGADOR_SUBCLASES.md), 3 el Acreedor traspasa como mucho 3 de Deuda por combate (antes 6). Sin el campo, todo sigue como era: `normalizarPartida` nunca lo activa ni lo sube. */
export const VERSION_REGLAS_SEGADOR = 4;
/** ¿Segador con las reglas nuevas? */
export const segadorNuevo = (p: { clase: string; reglas_segador?: number }): boolean => p.clase === "Segador" && (p.reglas_segador ?? 0) >= 1;

/** Un alma sellada: la habilidad que le falta a quien la perdió mientras el Segador la sostenga. */
export interface Sello {
  habilidad: string;
  por: string;
  /** Entregada a Neter: ya no se libera. */
  permanente?: boolean;
}

/** Un alma que el Segador lleva sellada. */
export interface AlmaSellada {
  nombre: string;
  habilidad: string;
  /** Lo que paga su entrega a Neter (el doble de su peligro o nivel). */
  valor: number;
  /** Partidas nuevas: su dueño murió; el alma sigue en la mano del Segador y ocupa sitio. */
  segada?: boolean;
  /** El dueño murió y salió de la escena: falta marcarla como segada (partidas nuevas). */
  muerto?: boolean;
  /** Partidas nuevas: ya se consumió al quemarla (se retira al acabar la acción y libera su sello). */
  quemada?: boolean;
}

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/** ¿Tiene sellada esa habilidad? Coincide por nombre en cualquier dirección («Furia» / «la furia»). */
export function selloDe(sellos: Sello[] | undefined, habilidad: string): Sello | undefined {
  const h = norm(habilidad);
  return sellos?.find((s) => norm(s.habilidad).includes(h) || h.includes(norm(s.habilidad)));
}

/** Lanza un error si la habilidad está sellada (para los puntos de entrada de cada clase). */
export function exigirLibre(p: Personaje, habilidad: string): void {
  const s = selloDe(p.sellos, habilidad);
  if (s) throw new Error(`${p.nombre} tiene sellada su ${habilidad} (su alma está en manos de ${s.por}): no puede usarla hasta que la liberen.`);
}

/** La habilidad firma de cada clase que se puede sellar (la primera es la habitual). */
export const FIRMAS: Record<string, string[]> = {
  "Mercenario del Cuervo": ["Ataque adicional", "Segundo aliento", "Acción súbita"],
  "Berserker de Ceniza": ["Furia"],
  "Caballero Juramentado": ["Imposición de manos", "Castigo divino", "Sentido divino"],
  "Cazador de Brujas": ["Papeles de runas", "Rastro de la magia"],
  Degollador: ["Estudiar a la presa", "Entrar y salir", "Ataque furtivo"],
  Flagelante: ["Comunión del dolor", "Sangre ajena", "Cadenas"],
  Segador: ["Descarga sobrenatural", "Guadaña"],
  "Barbero-Cirujano": ["Cirugía"],
  Hechicero: ["Magia"],
  "Cantor de Pira": ["Inspiración", "Canto"],
  Artificiero: ["Infusiones", "Autómata", "Granada de ceniza"],
  Druida: ["Llamar espíritu elemental", "Llamar bestia", "Tejer savia"],
};

export const INVOCACIONES = ["Ojos del dios muerto", "Presencia sepulcral", "Voz de los muertos", "Piel de hueso"] as const;
/** Las cuatro invocaciones que solo existen en las partidas nuevas. */
export const INVOCACIONES_NUEVAS = ["Siega ancha", "Cosecha amarga", "Paso entre tumbas", "Guardia de hueso"] as const;
/** Invocaciones que puede elegir este Segador. */
export const invocacionesDe = (p: { clase: string; reglas_segador?: number }): readonly string[] => (segadorNuevo(p) ? [...INVOCACIONES, ...INVOCACIONES_NUEVAS] : INVOCACIONES);
/** Cuántas invocaciones tiene: 2 (nivel real 4), 3 (7), 4 (11) y, en las partidas nuevas, 5 (15). */
export const maxInvocaciones = (p: { clase: string; nivel: number; reglas_segador?: number }): number =>
  segadorNuevo(p) && p.nivel >= nvl(13) ? 5 : p.nivel >= nvl(9) ? 4 : p.nivel >= nvl(5) ? 3 : 2;

/** La Deuda pesa más cuanto más poder tiene: ×1 hasta el nivel 6, ×2 del 7 al 10, ×3 desde el 11. En las partidas nuevas no hay ×3. */
export const multiplicadorDeuda = (nivel: number, nuevas = false) => (nivel >= nvl(9) && !nuevas ? 3 : nivel >= nvl(5) ? 2 : 1);
/** Partidas nuevas: lo que paga de Deuda una muerte bajo la guadaña o la Descarga (peligro, +1 desde el nivel real 7, +2 desde el 11). */
export const pagoPorMuerte = (nivel: number, peligro: number): number => peligro + (nivel >= nvl(9) ? 2 : nivel >= nvl(5) ? 1 : 0);

/** Niveles reales de los rasgos nuevos. */
export const puedeQuemar = (p: { clase: string; nivel: number; reglas_segador?: number }): boolean => segadorNuevo(p) && p.nivel >= nvl(5);
export const tieneHambrienta = (p: { clase: string; nivel: number; reglas_segador?: number }): boolean => segadorNuevo(p) && p.nivel >= nvl(11) && AJUSTE_SEGADOR.hambrientaActiva;
/** Dados y números de las reglas nuevas (docs/SEGADOR.md; a confirmar). El simulador puede probar otros. */
export const AJUSTE_SEGADOR = { quemarCura: "2d8", quemarGolpe: "2d8", hambrienta: "1d6", guardia: "1d10", hambrientaActiva: true, avatarAsaltos: 10, deudaAvatar: 5 };

/** PV temporales (Cosecha amarga): absorben el daño antes que los PV. Solo existen en el Segador de una partida nueva. */
export function absorberTemporales(p: Personaje, dano: number): { resto: number; texto: string } {
  // Forma salvaje: primero los PV del animal; lo que sobra pasa al Druida.
  let forma = "";
  if (p.forma && p.forma.pv > 0 && dano > 0) {
    const para = Math.min(dano, p.forma.pv);
    p.forma.pv -= para;
    p.dano_forma = (p.dano_forma ?? 0) + para;
    dano -= para;
    forma = `🐾 La forma de ${p.forma.nombre.toLowerCase()} recibe ${para} (le quedan ${p.forma.pv}/${p.forma.pv_max}${dano ? `; los ${dano} que sobran pasan a ${p.nombre}` : ""}).`;
  }
  const t = p.pv_temp ?? 0;
  if (dano <= 0 || t <= 0) return { resto: dano, texto: forma };
  const toma = Math.min(dano, t);
  if (t > toma) p.pv_temp = t - toma; else delete p.pv_temp;
  return { resto: dano - toma, texto: [forma, `🦴 PV temporales de ${p.nombre}: absorben ${toma} (quedan ${p.pv_temp ?? 0}).`].filter(Boolean).join(" ") };
}

/** Resta daño a los PV gastando antes los temporales. `resto` es lo que llegó a los PV (lo que cuenta para caer o morir). */
export function restarPV(p: Personaje, dano: number): { resto: number; texto: string } {
  const a = absorberTemporales(p, dano);
  p.pv = Math.max(0, p.pv - a.resto);
  return a;
}

/** Alma que se consume sin decir cuál: antes las segadas (ya no hay habilidad que devolver) y, entre iguales, la de menor valor. */
export function almaParaQuemar(p: Personaje, nombre?: string): AlmaSellada | undefined {
  const n = nombre ? norm(nombre) : "";
  return (p.almas ?? []).filter((a) => !a.quemada && (!n || norm(a.nombre) === n)).sort((a, b) => Number(!!b.segada) - Number(!!a.segada) || a.valor - b.valor)[0];
}

/** Quemar un alma para repetir una salvación: se declara antes; el alma se consume solo si una salvación falla. Devuelve el alma gastada o undefined. */
export function quemarEnSalvacion(p: Personaje): AlmaSellada | undefined {
  if (!p.quema_salv || !puedeQuemar(p)) return undefined;
  const a = almaParaQuemar(p, p.quema_salv) ?? almaParaQuemar(p);
  delete p.quema_salv;
  if (a) a.quemada = true;
  return a;
}
/** Almas que puede sostener selladas a la vez. */
export const capacidadAlmas = (nivel: number) => Math.max(1, Math.floor(nivel / 2));
export const DEUDA_COBRO = 15;

export const ETAPAS_DEUDA = [
  { desde: 0, nombre: "al día", efecto: "" },
  { desde: 5, nombre: "huesos que crujen", efecto: "desventaja en Sigilo" },
  { desde: 10, nombre: "la voz del dios", efecto: "desventaja en salvaciones de SAB; Neter le habla en voz alta" },
  { desde: DEUDA_COBRO, nombre: "Neter cobra", efecto: "el dios toma lo suyo" },
];
export const etapaDeuda = (d: number) => [...ETAPAS_DEUDA].reverse().find((e) => d >= e.desde)!;
/** Desventaja en Sigilo (etapa 1) o en salvaciones de SAB (etapa 2). */
export const desventajaSigilo = (p: Personaje) => esSegador(p) && (p.deuda ?? 0) >= 5;
export const desventajaSab = (p: Personaje) => esSegador(p) && (p.deuda ?? 0) >= 10;

/** Los rasgos que ya tiene, como se listan en la ficha (cada uno se puede pulsar: AYUDA_SEGADOR). */
function rasgosVisibles(p: Personaje): string[] {
  return [
    "Guadaña de Neter", "Descarga sobrenatural", "Hablar con los muertos",
    ...(p.nivel >= nvl(2) ? ["Sellar almas", "Invocaciones de Neter", "Almas segadas"] : []),
    ...(puedeQuemar(p) ? ["Quemar un alma"] : []),
    ...(tieneHambrienta(p) ? ["Guadaña hambrienta"] : []),
    ...(p.nivel >= nvl(15) ? ["Avatar de la cosecha"] : []),
  ];
}

function textoSegadorNuevo(p: Personaje): string {
  const d = p.deuda ?? 0, e = etapaDeuda(d), almas = p.almas ?? [];
  const estados = [
    p.pielHueso ? "piel de hueso (+2 CA)" : "",
    p.pv_temp ? `${p.pv_temp} PV temporales` : "",
    p.avatar ? `AVATAR DE LA COSECHA (${p.avatar.asaltos} asaltos)` : "",
    p.siega !== undefined ? "Siega ancha preparada" : "",
    p.guardia ? "Guardia de hueso preparada (reacción)" : "",
    p.quema_golpe ? `alma de ${p.quema_golpe} lista para el próximo golpe` : "",
    p.quema_salv ? `alma de ${p.quema_salv} lista para la próxima salvación fallida` : "",
  ].filter(Boolean);
  return [
    `  💀 Deuda de Neter: ${d} de ${DEUDA_COBRO} · etapa «${e.nombre}»${e.efecto ? ` (${e.efecto})` : ""} · pesa ×${multiplicadorDeuda(p.nivel, true)}`,
    `  🏺 Almas: ${almas.length}/${capacidadAlmas(p.nivel)}${almas.length ? ` (${almas.map((a) => `${a.nombre}: ${a.segada ? "segada" : `sellada su ${a.habilidad}`}`).join(", ")})` : ""}`,
    p.nivel >= nvl(2) ? `  🕯 Invocaciones ${(p.invocaciones ?? []).length}/${maxInvocaciones(p)}: ${p.invocaciones?.join(", ") || "sin elegir"}` : "",
    `  ⚰ Rasgos del Segador: ${rasgosVisibles(p).join(" · ")}`,
    textoSubSegador(p),
    estados.length ? `  ✦ ${estados.join(" · ")}` : "",
  ].filter(Boolean).join("\n");
}

export function textoSegador(p: Personaje): string {
  const partes: string[] = [];
  if (segadorNuevo(p)) partes.push(textoSegadorNuevo(p));
  else if (esSegador(p)) {
    const d = p.deuda ?? 0;
    partes.push(`  💀 Deuda de Neter: ${d} (${etapaDeuda(d).nombre}${etapaDeuda(d).efecto ? `: ${etapaDeuda(d).efecto}` : ""}) · almas selladas ${(p.almas ?? []).length}/${capacidadAlmas(p.nivel)}${p.almas?.length ? ` (${p.almas.map((a) => `${a.nombre}: ${a.habilidad}`).join(", ")})` : ""}${p.invocaciones?.length ? ` · invocaciones: ${p.invocaciones.join(", ")}` : ""}${p.pielHueso ? " · piel de hueso (+2 CA)" : ""}`);
  }
  if (p.sellos?.length) partes.push(`  🔒 Alma sellada: sin ${p.sellos.map((s) => `${s.habilidad} (por ${s.por}${s.permanente ? ", para siempre" : ""})`).join(", ")}`);
  return partes.join("\n");
}

export const REGLAS_SEGADOR = `## Segador de Neter (recolector de almas)
- Neter, dios de las cosechas, pactó al morir (hace 99 años) pasar su esencia a sus fieles: los Segadores, que pagan al dios cosechando almas. El cadáver de Neter les habla (el DM puede pedirles cosas en sueños).
- PARTIDAS NUEVAS (ficha con «⚰ Rasgos del Segador»): cambian Deuda, almas e invocaciones; mira consultar_reglas {tema: "clase", nombre: "Segador"}.
- Guadaña de Neter (guadana): hecha de los huesos del dios. La invoca (acción adicional) y la despide; nadie más puede empuñarla; ataca con CAR, 1d10 cortante, alcance 3 m, a dos manos. Mágica desde el nivel 5. Si el Segador muere, vuelve a los huesos del dios.
- Descarga sobrenatural (descarga): 1d10 de fuerza a 36 m con ataque de CAR; 1 uso por descanso corto (2 desde el nivel 4); a nivel 7, dos rayos.
- Deuda de Neter: todo poder suma Deuda (descarga +1, invocación +1 o +2, hechizo +su círculo, sellar un alma +3, hablar con los muertos +1), multiplicada por el nivel (×1 hasta el 6, ×2 del 7 al 10, ×3 desde el 11). Se paga con almas: cada criatura que muere bajo su guadaña o su descarga paga su peligro; un alma sellada entregada a una tumba del dios (entregar_almas) paga el doble. 5+: huesos que crujen (desventaja en Sigilo). 10+: la voz del dios (desventaja en salvaciones de SAB). 15: Neter cobra (1d6 años de vida, una herida grave o la guadaña se resiste un día) y la Deuda baja 5.
- Sellar un alma (sellar_alma, nivel 4+, acción adicional): si hirió a un vivo con la guadaña ese turno, su alma hace una salvación de CAR (CD 8 + competencia + CAR). Si falla, queda sellada una habilidad firma (la furia del Berserker, el Ataque adicional del Mercenario, la imposición de manos del Caballero…) mientras el Segador la sostenga: hasta la mitad de su nivel almas a la vez. Se libera por decisión suya, si él muere o con un rito de las Hermanas (liberar_alma); entregada a Neter, el alma se pierde para siempre. En criaturas y PNJ, el poder o rasgo lo elige el DM. El motor bloquea de verdad los rasgos con usos, la furia, las cadenas, la sangre ajena, la comunión del dolor, la imposición de manos, los papeles y la magia; el Ataque adicional sellado lo juzgas tú.
- Hablar con los muertos (hablar_con_muertos): un cadáver o espíritu responde hasta tres preguntas con lo que sabía. Cuesta 1 de Deuda.
- Invocaciones (dos al nivel 4): Ojos del dios muerto (ve en la oscuridad y sabe quién está a punto de morir), Presencia sepulcral (las bestias lo evitan y asusta), Voz de los muertos (habla con espíritus sin gastar nada), Piel de hueso (+2 CA una hora).`;

/** Detalle de las reglas nuevas (consultar_reglas {tema: "clase", nombre: "Segador"}; fuera del prompt fijo). */
export const REGLAS_SEGADOR_NUEVAS = `## Segador: partidas nuevas (solo si su ficha lista «⚰ Rasgos del Segador»; mandan sobre lo anterior)
- Deuda: pesa ×1 hasta el nivel 6 y ×2 desde el 7 (ya no hay ×3). Cada muerte bajo la guadaña o la Descarga paga el peligro de la víctima (PNJ: 1), +1 desde el nivel 7 y +2 desde el 11. Etapas 5/10/15 y cobro, iguales.
- Almas segadas: si muere el dueño de un alma sellada, el Segador la conserva como «alma segada»: sigue ocupando sitio y se puede entregar en una tumba (entregar_almas) o quemar. Si muere el Segador, se liberan.
- Invocaciones: ocho; elige 2/3/4/5 en los niveles 4/7/11/15 (invocacion {accion: elegir}). Las nuevas, con su Deuda base (se multiplica):
  · Siega ancha (1; 1 vez por descanso corto): invocacion {accion: usar, nombre: "Siega ancha", objetivo: segundo enemigo (opcional)} ANTES de golpear; el siguiente golpe de guadaña que acierte ataca también a un segundo enemigo a 3 m.
  · Cosecha amarga (0, pasiva): al matar con la guadaña gana PV temporales = CAR + peligro (no se suman a otros temporales).
  · Paso entre tumbas (1): acción adicional, se teletransporta hasta 9 m (invocacion usar, objetivo: junto a quién aparece), sin ataques de oportunidad.
  · Guardia de hueso (1): se declara (invocacion usar) y su reacción reduce 1d10 + CAR el siguiente golpe que le haga daño; la Deuda se paga al activarse.
- Quemar un alma (nivel 7; usar_recurso {recurso: "Quemar un alma", opcion, objetivo?: nombre del alma}; una vez por asalto, sin acción): curar (2d8 + CAR PV ahora), golpe (+2d8 necrótico en el siguiente golpe que acierte; el alma se gasta al acertar) o salvacion (repite sola la siguiente salvación que falle; el alma se gasta entonces). Si el dueño vive, recupera su habilidad.
- Guadaña hambrienta (nivel 13): +1d6 necrótico con la guadaña contra quien esté por debajo de la mitad de sus PV (un solo dado extra por golpe: no se suma a runas ni a otros dados extra).
- Avatar de la cosecha (nivel 17; usar_recurso, acción adicional, 1 vez por descanso largo; 1 minuto; Deuda base 5): ataca con ventaja; si cae a 0 PV y tiene un alma, la quema sola y queda en 1 PV (no salva de la muerte en el acto por daño masivo).`;

/** Qué hace cada rasgo del Segador (pop-up de la ficha de las partidas nuevas: ayuda.ts, tipo «rasgo»). */
export const AYUDA_SEGADOR: Record<string, string> = {
  "Guadaña de Neter": "Hecha de los huesos del dios: la invocas y la despides con tu acción adicional, ataca con CAR, 1d10 cortante, alcance 3 m, a dos manos; mágica desde el nivel 5. Cada muerte con ella paga Deuda.",
  "Descarga sobrenatural": "Un rayo (dos desde el nivel 7) de 1d10 de fuerza a 36 m con ataque de CAR: ignora la armadura. 1 uso por descanso corto (2 desde el nivel 4). Suma 1 de Deuda (×2 desde el 7).",
  "Deuda de Neter": "Todo poder suma Deuda (×2 desde el nivel 7). Se paga matando con la guadaña o la Descarga (peligro, +1 desde el 7, +2 desde el 11) o entregando almas en una tumba. 5: desventaja en Sigilo. 10: desventaja en salvaciones de SAB. 15: Neter cobra (años, un hueso o la guadaña un día) y la Deuda baja 5.",
  "Sellar almas": "Desde el nivel 4, tras herir con la guadaña (acción adicional): el objetivo salva CAR o pierde su habilidad mientras sostengas su alma. Suma 3 de Deuda. Sostienes hasta la mitad de tu nivel.",
  "Almas segadas": "Si muere el dueño de un alma que sostienes, la conservas: ocupa sitio hasta que la entregues en una tumba de Neter o la quemes.",
  "Invocaciones de Neter": "Dones del dios: eliges 2 en el nivel 4, 3 en el 7, 4 en el 11 y 5 en el 15 entre ocho. Pulsa cada una para saber qué hace.",
  "Hablar con los muertos": "Un cadáver o espíritu responde hasta tres preguntas con lo que sabía en vida. Suma 1 de Deuda (×2 desde el 7).",
  "Quemar un alma": "Desde el nivel 7, una vez por asalto, gastas un alma para curarte 2d8 + CAR, sumar 2d8 necrótico a un golpe o repetir una salvación fallida. Si su dueño vive, recupera su habilidad.",
  "Guadaña hambrienta": "Desde el nivel 13: +1d6 necrótico contra quien esté por debajo de la mitad de sus PV.",
  "Avatar de la cosecha": "Nivel 17, 1 vez por descanso largo, durante 1 minuto: atacas con ventaja y, si caes a 0 PV, puedes quemar un alma para quedarte en 1. Deuda base 5.",
  "Ojos del dios muerto": "Una hora: ves en la oscuridad a 18 m y sabes quién está a punto de morir. Deuda 1.",
  "Presencia sepulcral": "Una hora de frío de tumba: las bestias te evitan y quien te mira salva SAB o se asusta. Deuda 1.",
  "Voz de los muertos": "Una hora oyendo a los espíritus: hablas con ellos sin Deuda.",
  "Piel de hueso": "Una hora: +2 a la CA. Deuda 2.",
  "Siega ancha": "Prepárala antes de golpear: tu golpe de guadaña alcanza también a un segundo enemigo cercano. 1 vez por descanso corto; Deuda 1.",
  "Cosecha amarga": "Al matar con la guadaña ganas PV temporales (CAR + peligro). Sin Deuda.",
  "Paso entre tumbas": "Acción adicional: apareces a 9 m como mucho, sin provocar ataques de oportunidad. Deuda 1.",
  "Guardia de hueso": "Decláralo y tu reacción quita 1d10 + CAR al siguiente golpe que te haga daño. Deuda 1 cuando se activa.",
  ...AYUDA_SUB_SEGADOR,
};
/** Las mismas ayudas con las cifras de SU partida (el tope de Deuda traspasada y el daño a la marca dependen de la versión). */
export const ayudaSegador = (p: { reglas_segador?: number }): Record<string, string> => ({ ...AYUDA_SEGADOR, "Traspasar la deuda": conCifrasSegador(p, AYUDA_SEGADOR["Traspasar la deuda"]), "Que pague la marca": conCifrasSegador(p, AYUDA_SEGADOR["Que pague la marca"]) });
