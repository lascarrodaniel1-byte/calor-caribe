// Condiciones de las reglas básicas de D&D 5e con efectos reales. Antes eran texto libre en la ficha; ahora el
// programa reconoce las del catálogo (por su nombre, aunque lleve una nota: «paralizado 1 minuto») y las aplica
// solo en ataques, salvaciones y pruebas. Las condiciones que no están en el catálogo siguen siendo texto libre.

import { SIN_FUERZAS } from "./fuerza_base.js";

export interface Condicion {
  id: string;
  nombre: string;
  patron: RegExp;
  /** Resumen de la regla, tal como se le enseña al DM. */
  regla: string;
  /** Sus propios ataques y pruebas de característica. */
  ataca?: "ventaja" | "desventaja";
  pruebas?: "desventaja";
  /** Ataques contra quien la sufre. */
  contraCuerpo?: "ventaja" | "desventaja";
  contraDistancia?: "ventaja" | "desventaja";
  incapacitado?: boolean;
  velocidad0?: boolean;
  /** Falla automáticamente las salvaciones de estos atributos. */
  falla?: ("fue" | "des")[];
  salvDesDesv?: boolean;
  /** Un impacto cuerpo a cuerpo a quemarropa es crítico. */
  critCuerpo?: boolean;
  /** Su velocidad se reduce a la mitad. */
  velocidadMitad?: boolean;
  /** Puntos que pierde su CA. */
  caMenos?: number;
}

export const CATALOGO: Condicion[] = [
  { id: "cegado", nombre: "cegado", patron: /cegad|ciego/i, regla: "no ve: falla las pruebas que requieren vista; sus ataques tienen desventaja y los ataques contra él, ventaja", ataca: "desventaja", contraCuerpo: "ventaja", contraDistancia: "ventaja" },
  { id: "hechizado", nombre: "hechizado", patron: /hechizad|encantad/i, regla: "no puede atacar a quien lo hechizó ni tomarlo como objetivo de efectos dañinos; quien lo hechizó tiene ventaja en las pruebas sociales contra él" },
  { id: "ensordecido", nombre: "ensordecido", patron: /ensordecid|sordo/i, regla: "no oye: falla las pruebas que requieren oído" },
  { id: "asustado", nombre: "asustado", patron: /asustad|aterrad|despavorid/i, regla: "desventaja en pruebas y ataques mientras vea la fuente del miedo; no puede acercarse voluntariamente a ella", ataca: "desventaja", pruebas: "desventaja" },
  { id: "agarrado", nombre: "agarrado", patron: /agarrad|apresad/i, regla: "su velocidad es 0 y no la mejora; termina si quien lo agarra queda incapacitado o lo apartan de su alcance", velocidad0: true },
  { id: "incapacitado", nombre: "incapacitado", patron: /incapacitad/i, regla: "no puede realizar acciones ni reacciones", incapacitado: true },
  { id: "invisible", nombre: "invisible", patron: /invisible/i, regla: "no se le ve sin magia o sentidos especiales; sus ataques tienen ventaja y los ataques contra él, desventaja", ataca: "ventaja", contraCuerpo: "desventaja", contraDistancia: "desventaja" },
  { id: "paralizado", nombre: "paralizado", patron: /paralizad|paralítico/i, regla: "incapacitado y sin moverse ni hablar; falla las salvaciones de FUE y DES; los ataques contra él tienen ventaja y los cuerpo a cuerpo a quemarropa son críticos", incapacitado: true, velocidad0: true, falla: ["fue", "des"], contraCuerpo: "ventaja", contraDistancia: "ventaja", critCuerpo: true },
  { id: "petrificado", nombre: "petrificado", patron: /petrificad[oa]/i, regla: "convertido en piedra: incapacitado, sin moverse, falla las salvaciones de FUE y DES, los ataques contra él tienen ventaja y resiste todo el daño", incapacitado: true, velocidad0: true, falla: ["fue", "des"], contraCuerpo: "ventaja", contraDistancia: "ventaja" },
  { id: "envenenado", nombre: "envenenado", patron: /envenenad/i, regla: "desventaja en tiradas de ataque y pruebas de característica", ataca: "desventaja", pruebas: "desventaja" },
  { id: "derribado", nombre: "derribado", patron: /derribad|tumbad|caíd[oa]\b/i, regla: "solo puede arrastrarse (o levantarse gastando la mitad de su movimiento); sus ataques tienen desventaja; los ataques cuerpo a cuerpo contra él tienen ventaja y los de distancia, desventaja", ataca: "desventaja", contraCuerpo: "ventaja", contraDistancia: "desventaja" },
  { id: "retenido", nombre: "retenido", patron: /retenid|inmovilizad|^atrapad[oa]\s*(\(|$)|enredad/i, regla: "velocidad 0; desventaja en sus ataques y en las salvaciones de DES; los ataques contra él tienen ventaja", ataca: "desventaja", contraCuerpo: "ventaja", contraDistancia: "ventaja", velocidad0: true, salvDesDesv: true },
  { id: "tragado", nombre: "tragado", patron: /^tragad[oa] \(por /i, regla: "dentro de una criatura (Bakunawa): cegado y retenido (velocidad 0), con cobertura total frente a todo lo de fuera (nadie lo ataca ni lo alcanza con áreas); solo puede atacar a quien lo tragó, con arma cortante o perforante o con un conjuro; sufre su daño al empezar su turno; sale si lo escupe, si se abre paso (maniobra escapar: Atletismo o Acrobacias CD 20) o si la criatura cae o se sumerge", ataca: "desventaja", velocidad0: true },
  { id: "negado", nombre: "negado", patron: /^negado/i, regla: "alguien lleva su sangre en la piel: no responden sus rasgos de clase, su magia ni sus disparos; conserva sus ataques cuerpo a cuerpo, su armadura y lo de su raza. Repite la salvación de CON al acabar cada asalto; se corta lavando esa sangre con agua" },
  { id: "canto", nombre: "bajo el canto", patron: /^bajo el canto/i, regla: "oye el canto de una Falsa hidra: no la percibe ni sabe que existe (aunque la tenga delante), no puede designarla como objetivo ni sentir miedo de ella; si la criatura devora a alguien, olvida que existió. No lo limpian la Esencia Clara ni los Cuidados de estado: acaba con oídos tapados, sordera, alejarse del alcance, romper el canto o el silencio de la criatura" },
  { id: "tapones", nombre: "oídos tapados", patron: /^o[ií]dos tapados/i, regla: "lleva tapones de cera o tela: no oye el canto de la Falsa hidra (inmune a él) ni nada flojo; desventaja en las pruebas de oído" },
  { id: "aturdido", nombre: "aturdido", patron: /aturdid/i, regla: "incapacitado, sin moverse y hablando a duras penas; falla las salvaciones de FUE y DES; los ataques contra él tienen ventaja", incapacitado: true, velocidad0: true, falla: ["fue", "des"], contraCuerpo: "ventaja", contraDistancia: "ventaja" },
  { id: "nervio", nombre: "brazo entumecido", patron: /brazo entumecido|nervio da[ñn]ado/i, regla: "un brazo no le responde (nervio golpeado): suelta lo que sostiene con él; desventaja en sus ataques y en pruebas de característica", ataca: "desventaja", pruebas: "desventaja" },
  { id: "pierna", nombre: "pierna entumecida", patron: /pierna entumecida/i, regla: "no puede moverse (velocidad 0) y tiene desventaja en las salvaciones de DES (nervio de la pierna golpeado)", velocidad0: true, salvDesDesv: true },
  { id: "enagua", nombre: "en el agua", patron: /^en el agua/i, regla: "nadando o vadeando, sin pie firme: si no es del agua, ataca cuerpo a cuerpo con desventaja, con −2 al daño y a la mitad de velocidad (los Tritones, sirenas, hombres pez, ahogados y quien nada de verdad no lo sufren)" },
  { id: "sumergido", nombre: "sumergido", patron: /^sumergido/i, regla: "bajo el agua: contiene la respiración (se ahoga si se le acaba); cuerpo a cuerpo con desventaja salvo daga, jabalina, espada corta, lanza o tridente (o si nada de verdad); a distancia, solo ballestas, redes y armas arrojadizas; resiste el fuego" },
  { id: "quemado", nombre: "quemado", patron: /^quemad[oa](?! por la sal)/i, regla: "arde: sufre 1d4 de fuego al empezar cada asalto hasta que se apague (accion_combate apagarse, una acción, o agua)" },
  { id: "hemorragia", nombre: "hemorragia", patron: /^hemorragia/i, regla: "sangra: pierde 1 PV por asalto hasta detenerla (detener_hemorragia: Medicina CD 10 o vendaje con kit de sanador; cualquier curación mágica la detiene); a 0 PV, cada asalto es un fallo contra la muerte" },
  { id: "ralentizado", nombre: "ralentizado", patron: /^ralentizad[oa]/i, regla: "el frío lo entumece: velocidad a la mitad y desventaja en las salvaciones de DES", velocidadMitad: true, salvDesDesv: true },
  { id: "corroido", nombre: "corroído", patron: /^corro[ií]d[oa]/i, regla: "el ácido le come el equipo: −1 a la CA hasta el próximo descanso", caMenos: 1 },
  { id: "debilitado", nombre: "debilitado", patron: /^debilitad[oa]/i, regla: "la energía necrótica lo vacía: desventaja en pruebas de característica", pruebas: "desventaja" },
  { id: "drenado", nombre: "fuerza drenada", patron: /^fuerza drenada/i, regla: "una criatura le ha arrancado la fuerza: ha perdido puntos de FUE (los lleva el programa) mientras dure; acaba con un descanso largo, la Esencia Clara o los Cuidados de estado, y con ella vuelve la Fuerza" },
  { id: "varada", nombre: "varada", patron: /^varad[oa]/i, regla: "fuera del agua (varada o encallada a la fuerza): la Bakunawa pierde la defensa del mar y es vulnerable al fuego (doble daño)" },
  { id: "enf1", nombre: "enfermedad leve", patron: /^enfermedad leve:/i, regla: "sufre los síntomas de una enfermedad: desventaja en pruebas de característica", pruebas: "desventaja" },
  { id: "enf2", nombre: "enfermedad grave", patron: /^enfermedad grave:/i, regla: "enfermedad grave: desventaja en ataques y en pruebas de característica", ataca: "desventaja", pruebas: "desventaja" },
  { id: "enf3", nombre: "enfermedad crítica", patron: /^enfermedad cr[ií]tica:/i, regla: "enfermedad crítica: desventaja en ataques y pruebas, y apenas se tiene en pie", ataca: "desventaja", pruebas: "desventaja" },
  { id: "hambre1", nombre: "con hambre", patron: /^con hambre/i, regla: "lleva más de la mitad de lo que aguanta sin comer: el estómago le distrae, desventaja en pruebas de característica; desaparece al comer", pruebas: "desventaja" },
  { id: "hambre2", nombre: "famélico", patron: /^famélic|^famelic/i, regla: "ya no aguanta sin comer: débil y mareado, desventaja en ataques y pruebas de característica, y el agotamiento empieza a subir cada día; desaparece al comer", ataca: "desventaja", pruebas: "desventaja" },
  { id: "sed1", nombre: "con sed", patron: /^con sed/i, regla: "lleva medio día sin beber: la boca seca y el dolor de cabeza dan desventaja en pruebas de característica; desaparece al beber", pruebas: "desventaja" },
  { id: "sed2", nombre: "deshidratado", patron: /^deshidratad/i, regla: "lleva un día sin beber: mareo y calambres, desventaja en ataques y pruebas de característica, y el agotamiento sube cada día; desaparece al beber", ataca: "desventaja", pruebas: "desventaja" },
  { id: "piel", nombre: "piel reseca", patron: /^piel reseca/i, regla: "Tritón que lleva un día entero sin mojarse: la piel se agrieta y duele; desventaja en pruebas de característica hasta que se sumerja", pruebas: "desventaja" },
  { id: "sometido", nombre: "sometido", patron: /^sometid[oa]/i, regla: "inmovilizado en una llave de sumisión: velocidad 0 y desventaja en ataques y pruebas de característica (también para zafarse); termina si lo suelta o queda incapacitado quien lo somete", ataca: "desventaja", pruebas: "desventaja", velocidad0: true },
  { id: "inconsciente", nombre: "inconsciente", patron: /inconsciente|dormid[oa]\b|en coma/i, regla: "incapacitado, tirado, sin moverse ni enterarse; suelta lo que sostiene; falla las salvaciones de FUE y DES; los ataques contra él tienen ventaja y los cuerpo a cuerpo a quemarropa son críticos", incapacitado: true, velocidad0: true, falla: ["fue", "des"], contraCuerpo: "ventaja", contraDistancia: "ventaja", critCuerpo: true },
];

const AGOTAMIENTO = /agotamiento\s*(\d)/i;

/** Los estados TEMPORALES (ids del catálogo): los que deja el daño elemental y los de duración corta. Los quita el vial «Esencia Clara»; no entran maldiciones, enfermedades, heridas, agotamiento ni derribado. */
export const ESTADOS_TEMPORALES = ["quemado", "paralizado", "ralentizado", "envenenado", "ensordecido", "cegado", "aturdido", "corroido", "debilitado"] as const;

/** Lo que limpian la Esencia Clara y los Cuidados de estado: los temporales y «fuerza drenada» (que solo existe con `reglas_fuerza` 2). */
export const ESTADOS_LIMPIABLES: readonly string[] = [...ESTADOS_TEMPORALES, "drenado"];

/** Condiciones a las que una criatura puede ser inmune como dato de su ficha (`inmunidadesCondicion`). «agotado» cubre agotamiento 1-6 y «dormido», el sueño. «paralizado» cubre también «aturdido» (Pulso de la Orca). */
export const CONDICIONES_INMUNIDAD = ["asustado", "hechizado", "agotado", "envenenado", "dormido", "paralizado", "cegado", "petrificado", "derribado", "agarrado", "retenido"] as const;
export type CondicionInmune = (typeof CONDICIONES_INMUNIDAD)[number];
const PATRON_INMUNIDAD: Record<CondicionInmune, RegExp> = {
  asustado: /asustad|aterrad|despavorid/i, hechizado: /hechizad|encantad/i, agotado: /agotamiento/i, envenenado: /envenenad/i, dormido: /dormid|sue[ñn]o/i,
  paralizado: /paralizad|paral[ií]tico|aturdid/i, cegado: /cegad|ciego/i, petrificado: /petrificad/i, derribado: /derribad|tumbad/i, agarrado: /agarrad|apresad/i, retenido: /retenid|inmovilizad|enredad/i,
};
/** ¿Esta condición (texto libre, «paralizado 1 minuto») está entre las que la criatura no sufre? Devuelve la condición de la lista. */
export function condicionInmune(inmunes: readonly CondicionInmune[] | undefined, texto: string): CondicionInmune | undefined {
  return (inmunes ?? []).find((c) => PATRON_INMUNIDAD[c].test(texto));
}

/** Niveles de agotamiento (1-6) de una lista de condiciones. */
export function nivelAgotamiento(conds: string[]): number {
  let n = 0;
  for (const c of conds) {
    const m = AGOTAMIENTO.exec(c);
    if (m) n = Math.max(n, Number(m[1]));
  }
  return Math.min(6, n);
}

export const REGLA_AGOTAMIENTO = [
  "1: desventaja en pruebas de característica",
  "2: velocidad a la mitad",
  "3: desventaja en ataques y salvaciones",
  "4: PV máximos a la mitad",
  "5: velocidad 0",
  "6: muerte",
];

/** Quién lo ha tragado («tragado (por Bakunawa)»), o null si no está tragado. */
export function tragadoPor(conds: string[]): string | null {
  for (const c of conds) { const m = /^tragad[oa] \(por ([^)]+)\)/i.exec(c); if (m) return m[1].trim(); }
  return null;
}

/** La condición del catálogo a la que se refiere el texto (si alguna). */
export function reconocer(texto: string): Condicion | undefined {
  return CATALOGO.find((c) => c.patron.test(texto));
}

export interface Efectos {
  ids: string[];
  ataca: "ventaja" | "desventaja" | null;
  pruebas: "desventaja" | null;
  incapacitado: boolean;
  velocidad0: boolean;
  falla: Set<string>;
  salvDesDesv: boolean;
  salvDesv: boolean;
  contraCuerpo: "ventaja" | "desventaja" | null;
  contraDistancia: "ventaja" | "desventaja" | null;
  critCuerpo: boolean;
  velocidadMitad: boolean;
  caMenos: number;
  /** Por fuente, sin anular: una ventaja y una desventaja de cualquier origen se cancelan entre sí al tirar (regla del libro). */
  atacaV: boolean; atacaD: boolean; cuerpoV: boolean; cuerpoD: boolean; distV: boolean; distD: boolean;
  agotamiento: number;
  /** Líneas legibles de por qué. */
  motivos: string[];
}

/** Junta ventaja y desventaja de varias fuentes: si hay de las dos, se anulan. */
function juntar(a: ("ventaja" | "desventaja" | undefined)[]): "ventaja" | "desventaja" | null {
  const v = a.includes("ventaja");
  const d = a.includes("desventaja");
  return v && d ? null : v ? "ventaja" : d ? "desventaja" : null;
}

export function efectos(conds: string[]): Efectos {
  const hallados = new Map<string, Condicion>();
  for (const t of conds) {
    const c = reconocer(t);
    if (c) hallados.set(c.id, c);
  }
  const lista = [...hallados.values()];
  const ag = nivelAgotamiento(conds);
  const motivos = lista.map((c) => c.nombre);
  if (ag) motivos.push(`agotamiento ${ag}`);
  return {
    ids: lista.map((c) => c.id),
    // Con ventaja y desventaja a la vez no se suman: se anulan (regla general).
    ataca: juntar([...lista.map((c) => c.ataca), ag >= 3 ? "desventaja" : undefined]),
    pruebas: juntar([...lista.map((c) => c.pruebas), ag >= 1 ? "desventaja" : undefined]) === "desventaja" ? "desventaja" : null,
    incapacitado: lista.some((c) => c.incapacitado),
    velocidad0: lista.some((c) => c.velocidad0) || ag >= 5,
    falla: new Set(lista.flatMap((c) => c.falla ?? [])),
    salvDesDesv: lista.some((c) => c.salvDesDesv),
    salvDesv: ag >= 3,
    contraCuerpo: juntar(lista.map((c) => c.contraCuerpo)),
    contraDistancia: juntar(lista.map((c) => c.contraDistancia)),
    critCuerpo: lista.some((c) => c.critCuerpo),
    velocidadMitad: lista.some((c) => c.velocidadMitad),
    caMenos: lista.reduce((n, c) => n + (c.caMenos ?? 0), 0),
    atacaV: lista.some((c) => c.ataca === "ventaja"),
    atacaD: lista.some((c) => c.ataca === "desventaja") || ag >= 3,
    cuerpoV: lista.some((c) => c.contraCuerpo === "ventaja"), cuerpoD: lista.some((c) => c.contraCuerpo === "desventaja"),
    distV: lista.some((c) => c.contraDistancia === "ventaja"), distD: lista.some((c) => c.contraDistancia === "desventaja"),
    agotamiento: ag,
    motivos,
  };
}

/** Texto para la ficha: cada condición reconocida con su efecto en pocas palabras. */
export function textoEfectos(conds: string[]): string {
  const e = efectos(conds);
  if (!e.ids.length && !e.agotamiento) return "";
  const lineas = e.ids.map((id) => {
    const c = CATALOGO.find((x) => x.id === id)!;
    return `${c.nombre}: ${c.regla}`;
  });
  if (e.agotamiento) lineas.push(`agotamiento ${e.agotamiento}: ${REGLA_AGOTAMIENTO.slice(0, e.agotamiento).join("; ")}`);
  return lineas.join(" | ");
}

/** Por qué un personaje no puede usar un poder ahora (muerto, a 0 PV o incapacitado); null si puede. */
export function motivoNoActua(p: { nombre: string; pv: number; condiciones: string[] }): string | null {
  if (p.condiciones.includes("muerto")) return `${p.nombre} está muerto`;
  if (p.pv <= 0) return `${p.nombre} está a 0 PV`;
  const e = efectos(p.condiciones);
  if (e.incapacitado) return `${p.nombre} está ${e.motivos.join(", ")}: no puede actuar`;
  return null;
}

/** Añade una condición a una lista sin duplicarla; el agotamiento solo sube de nivel, nunca baja por añadir. */
export function agregarCondicion(lista: string[], texto: string): boolean {
  const nuevoAg = AGOTAMIENTO.exec(texto);
  if (nuevoAg) {
    const actual = nivelAgotamiento(lista);
    if (Number(nuevoAg[1]) <= actual) return false;
    const resto = lista.filter((x) => !AGOTAMIENTO.test(x));
    lista.splice(0, lista.length, ...resto, texto);
    return true;
  }
  if (lista.some((x) => mismaCondicion(x, texto))) return false;
  lista.push(texto);
  return true;
}

/** Quita de una lista las condiciones que corresponden al mismo nombre del catálogo (para no duplicar). */
export function mismaCondicion(a: string, b: string): boolean {
  if (a.toLowerCase() === b.toLowerCase()) return true;
  if (a === SIN_FUERZAS || b === SIN_FUERZAS) return false; // el desmayo por Fuerza mermada es causa propia: no tapa ni se confunde con otra inconsciencia
  const ca = reconocer(a);
  const cb = reconocer(b);
  if (ca && cb) return ca.id === cb.id;
  const aa = AGOTAMIENTO.test(a), ab = AGOTAMIENTO.test(b);
  return aa && ab;
}

export const REGLAS_CONDICIONES = `## Condiciones (el programa aplica sus efectos)
- Aplica y quita condiciones con la herramienta condicion (sirve para personajes, criaturas y PNJ en combate). Las del catálogo —cegado, hechizado, ensordecido, asustado, agarrado, incapacitado, invisible, paralizado, petrificado, envenenado, derribado, retenido, aturdido, inconsciente y agotamiento 1-6— tienen efectos reales: el programa da ventaja o desventaja en ataques, falla automáticamente salvaciones de FUE/DES, vuelve críticos los impactos a quemarropa sobre paralizados e inconscientes, e impide atacar a quien está incapacitado. No los apliques tú «de palabra»: usa la herramienta, con la duración si la hay.
- Quien está incapacitado (o aturdido, paralizado, petrificado, inconsciente) no actúa ni reacciona: no le des turno. Derribado: levantarse cuesta la mitad del movimiento. Agarrado: velocidad 0. Un efecto ya terminado se quita con condicion {accion: quitar}.
- Las condiciones de la lista que aplican las criaturas con sus habilidades (condicion en habilidad_criatura) se registran solas. Los golpes elementales dejan estados solos (consultar_reglas {tema: "estados"}; sin_estado: true lo evita).`;
