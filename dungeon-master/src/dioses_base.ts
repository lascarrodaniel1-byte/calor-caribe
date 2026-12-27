// El panteón de Velmora (docs/DIOSES.md). UN solo archivo de datos: de aquí beben saber.ts, consultar_reglas {tema: "dioses"} y las astillas (huesos_base.ts).
// Sin dependencias. Capas: nombre, dominio y costumbres son PÚBLICOS; lo que explica cada muerte y las relaciones, ERUDITO; lo del Olvidado, SECRETO del DM (como el fuego de Æsir en los Berserkers).
// Quién mató a los dioses NO se decide ni se insinúa. De Æsir no se inventan relaciones con los demás.

export type IdDios = "aesir" | "kai" | "kashi" | "haema" | "neter" | "sehra" | "zhal" | "yorr" | "durn" | "velia";
export interface DiosVelmora {
  id: IdDios;
  nombre: string;
  /** Palabras con las que se busca (sin «zhal» a secas: así se llama ya al Califato). */
  claves: string[];
  dominio: string;
  /** Erudito. "" si el canon no la explica (Æsir). */
  muerte: string;
  /** Público: qué hace la gente, qué jura u ofrece y quién aún le reza. */
  costumbres: string[];
}

export const DIOSES: readonly DiosVelmora[] = [
  { id: "aesir", nombre: "Æsir", claves: ["aesir", "æsir", "dios de la guerra"], dominio: "guerra y fuerza; el más antiguo y el principal de Skandia",
    muerte: "",
    costumbres: [
      "En Skandia el jarl jura ante Æsir, con la mano en el hacha, antes de dar la Salida; las naves no dejan la orilla sin ese juramento.",
      "El holmgang empieza pidiendo a Æsir que mire; quien sale del terreno marcado pierde la causa y la cara.",
    ] },
  { id: "kai", nombre: "Ka'i", claves: ["ka'i", "kai", "dios del sol"], dominio: "sol, honor y juramentos",
    muerte: "Desde que murió, el sol es un disco gris; de sus juramentos viven los votos de los Juramentados.",
    costumbres: [
      "Los Juramentados juran con la mano sobre un sol de hierro, a mediodía aunque el disco apenas se vea.",
      "En los mercados de Aldenmar un trato serio se cierra «a la vista del disco»: a cubierto no obliga igual.",
    ] },
  { id: "kashi", nombre: "Kashi", claves: ["kashi", "dios de la luna"], dominio: "luna, lobos y mareas",
    muerte: "De él quedan la maldición de los Varg y una sola reliquia, la Falange.",
    costumbres: [
      "Los pescadores de la costa devuelven a la marea el primer pez de la temporada.",
      "En las aldeas, las noches de luna llena se atranca la puerta y se deja fuera un cuenco de agua: «para que beba y siga».",
    ] },
  { id: "haema", nombre: "Haema", claves: ["haema", "diosa de la sangre"], dominio: "sangre y sacrificio",
    muerte: "De su sacrificio quedan las runas de sangre y la fe de los Flagelantes.",
    costumbres: [
      "En las Agujas de Vahl los Flagelantes se cortan la palma antes de jurar.",
      "Quien ha sangrado por otro queda «hermano de herida»: se le debe una, y negársela da vergüenza.",
    ] },
  { id: "neter", nombre: "Neter", claves: ["neter", "dios de las cosechas"], dominio: "cosechas y vegetación",
    muerte: "Las tierras se volvieron pobres; los Segadores aún le pagan con almas.",
    costumbres: [
      "Los campesinos de Aldenmar dejan sin segar la última gavilla de cada campo: la parte de Neter.",
      "Al partir el pan en casa de labradores se entierra la primera miga y se pide que la tierra la devuelva.",
    ] },
  { id: "sehra", nombre: "Sehra, la Que Cierra los Ojos", claves: ["sehra", "la que cierra los ojos", "diosa de la muerte"], dominio: "la muerte y el último viaje",
    muerte: "Los muertos se levantan porque nadie los acompaña en el último viaje.",
    costumbres: [
      "Velatorio: se le cierran los ojos al muerto y alguien se queda a su lado toda la noche, hablándole, hasta el rito de sal y fuego.",
      "En las Ciénagas se le dejan al muerto unos zapatos a los pies, para el camino; robarlos es de las peores cosas que se pueden hacer.",
    ] },
  { id: "zhal", nombre: "Zhal, el Paciente", claves: ["zhal el paciente", "zhal, el paciente", "el paciente", "dios de la sal"], dominio: "sal, desierto y lo que perdura",
    muerte: "En el Califato los muertos no se alzan: la sal es lo que queda de su cuerpo.",
    costumbres: [
      "En el Califato un trato se sella probando sal de la mano del otro; quien ha comido tu sal no puede hacerte daño ese día.",
      "Las caravanas dejan una piedra de sal en cada pozo del desierto y nadie se la lleva.",
    ] },
  { id: "yorr", nombre: "Yorr, el Hogar Encendido", claves: ["yorr", "el hogar encendido", "dios del hogar"], dominio: "invierno, fuego de casa y hospitalidad",
    muerte: "El invierno de Skandia dura 260 días: nadie le pone fin.",
    costumbres: [
      "En Skandia, quien llama en invierno come junto al fuego antes de que le pregunten el nombre.",
      "Nadie desenvaina al alcance del hogar; el que lo hace duerme fuera.",
    ] },
  { id: "durn", nombre: "Durn, el Primer Martillo", claves: ["durn", "el primer martillo", "dios de la forja"], dominio: "piedra, forja y obra bien hecha",
    muerte: "Los enanos graban runas para no olvidar sus golpes.",
    costumbres: [
      "Los herreros enanos dan el primer golpe de cada pieza en silencio.",
      "Se jura con la mano sobre el yunque; dejar una obra a medias por desgana es casi un perjurio.",
    ] },
  { id: "velia", nombre: "Velia, la Que Recuerda", claves: ["velia", "la que recuerda", "diosa de la memoria"], dominio: "memoria, sueños y nombres",
    muerte: "El Velo Rojo habla: son recuerdos sin dueño.",
    costumbres: [
      "Antes de dormir se dice en voz baja el nombre de los muertos de la casa, para que no se pierdan.",
      "En las lindes del Velo Rojo se atan cintas con un nombre a las ramas y no se contesta a las voces.",
    ] },
];

export const RITO_DOS_DIOSES = "El rito de sal y fuego: la sal de Zhal y el fuego de Ka'i hacen entre los dos el trabajo de Sehra.";
export const RELACIONES: readonly { de: IdDios; con: IdDios; texto: string }[] = [
  { de: "kai", con: "kashi", texto: "Ka'i y Kashi, hermanos que se repartían el cielo y apenas se hablaban." },
  { de: "sehra", con: "neter", texto: "Sehra y Neter, esposos: lo que ella se llevaba, él lo hacía brotar." },
  { de: "haema", con: "sehra", texto: "Haema y Sehra, rivales: una arrancaba heridos a la otra." },
  { de: "durn", con: "yorr", texto: "Durn y Yorr, amigos: uno hizo la chimenea y el otro la encendió." },
];
export const relacionesDe = (id: IdDios): string[] => RELACIONES.filter((r) => r.de === id || r.con === id).map((r) => r.texto);

/** SECRETO del DM: el dios cuyo nombre nadie recuerda. */
export const OLVIDADO = {
  nombre: "el Olvidado",
  dominio: "deseos y promesas",
  secreto: "El dios cuyo nombre nadie recuerda es el Olvidado, dios de los deseos y las promesas: su nombre se perdió porque Velia, la Que Recuerda, murió. El Hueso Mayor es suyo. Velia y él eran amantes, y es la única pista de que existió.",
  /** Capa erudita de Velia: el hilo del que tirar. */
  pista: "Algunos cantos antiguos a Velia no la dejan sola: responde a alguien a quien el texto ya no nombra.",
  delata: /\b[Ee]l Olvidado\b|[Dd]ios(a)? de los [Dd]eseos|Velia[^.]{0,60}\bamantes?\b|\bamantes?\b[^.]{0,60}Velia/,
} as const;

/** SECRETO del DM (ya era canon): lo que une a Æsir con los Berserkers. */
export const FUEGO_DE_AESIR = "Su fuego sobrevive como vestigio en los Berserkers de Ceniza, que lo invocan en su furia.";

/** Qué costumbres se ven en cada región: [dios, cuál]. Clave: un trozo del nombre de la región. */
const COSTUMBRES_REGION: [RegExp, [IdDios, number][]][] = [
  [/skandia/i, [["yorr", 0], ["aesir", 1], ["aesir", 0], ["yorr", 1]]],
  [/califato/i, [["zhal", 0], ["zhal", 1]]],
  [/aldenmar/i, [["sehra", 0], ["kai", 1], ["neter", 0], ["neter", 1], ["kai", 0]]],
  [/vahl/i, [["haema", 0], ["haema", 1]]],
  [/dûm|dum/i, [["durn", 0], ["durn", 1]]],
  [/velo rojo/i, [["velia", 1], ["kashi", 1]]],
  [/hollín|hollin/i, [["sehra", 1], ["sehra", 0]]],
  [/marca hueca/i, [["velia", 0], ["kashi", 1]]],
];
/** Al llegar a un sitio, una costumbre pública de la región para el DM (siempre la misma en cada lugar; sin gastar dados). */
export function costumbreDelLugar(lugar: string, region: string): string {
  const l = COSTUMBRES_REGION.find(([re]) => re.test(region))?.[1];
  if (!l) return "";
  const [id, i] = l[[...lugar].reduce((s, c) => s + c.codePointAt(0)!, 0) % l.length]!;
  return `Costumbre de aquí, por si viene a cuento: ${DIOSES.find((d) => d.id === id)!.costumbres[i]!}`;
}

export const textoCostumbres = (d: DiosVelmora): string => d.costumbres.join(" ");

/** consultar_reglas {tema: "dioses"}: todo, para el DM. Con nombre, solo ese dios. */
export function guiaDioses(nombre?: string): string {
  const n = (nombre ?? "").toLowerCase().trim();
  const uno = n ? DIOSES.find((d) => d.id === n || d.nombre.toLowerCase() === n || d.claves.includes(n)) : undefined;
  const ficha = (d: DiosVelmora) => `### ${d.nombre} (${d.dominio})\n- Costumbres (público): ${textoCostumbres(d)}${d.muerte ? `\n- Su muerte (erudito): ${d.muerte}` : ""}${relacionesDe(d.id).map((r) => `\n- ${r}`).join("")}`;
  if (uno) return ficha(uno);
  return `## Los dioses (murieron en la Caída; quién los mató no se sabe: no lo decidas ni lo insinúes)
Públicos son nombres, dominios y costumbres; lo que explica cada muerte y las relaciones lo saben los eruditos (saber {accion: consultar, tema, quien}). Úsalos en escena: una costumbre, un juramento, una ofrenda.
${DIOSES.map(ficha).join("\n")}
${RITO_DOS_DIOSES} (erudito)
### Secreto del DM (que lo descubran jugando)
- ${OLVIDADO.secreto}
- Æsir: ${FUEGO_DE_AESIR} Cómo se relaciona con los demás dioses no está decidido: no lo inventes.`;
}
