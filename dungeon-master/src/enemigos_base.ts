// Enemigos y aliados con raza y clase (interruptor `reglas_enemigos`; docs/ENEMIGOS.md). Parte sin dependencias: datos y composición.

export const RANGOS = ["tropa", "profesional", "rival"] as const;
export type Rango = (typeof RANGOS)[number];

export const VERSION_REGLAS_ENEMIGOS = 1;
export const reglasEnemigos = (p: { reglas_enemigos?: number }): boolean => (p.reglas_enemigos ?? 0) >= 1;

/** Regeneración automática, material del arma por su nombre y la nave saqueadora solo en la costa (regeneracion.ts, encuentros.ts): solo partidas nuevas. */
export const VERSION_REGLAS_CRIATURAS = 2; // 2: cofres que son un mímico (mimico.ts)
export const reglasCriaturas = (p: { reglas_criaturas?: number }): boolean => (p.reglas_criaturas ?? 0) >= 1;
export const reglasMimico = (p: { reglas_criaturas?: number }): boolean => (p.reglas_criaturas ?? 0) >= 2;

/** Cuánto pesa cada rango frente a un matón: el profesional y el rival vienen en menor número. Crece con el peligro (desde el nivel 9 un profesional, con dos ataques y más PV, vale por dos): docs/BALANCE.md §57. */
export function pesoRango(rango: Rango, peligro: number): number {
  const pro = [1.25, 1.5, 2, 2][Math.min(4, Math.max(1, peligro)) - 1];
  return rango === "tropa" ? 1 : rango === "profesional" ? pro : pro + 1;
}
/** Como mucho, con clase por combate (aliados aparte): profesionales y, además, un rival. */
export const MAX_CON_CLASE = 3, MAX_RIVALES = 1;

/** El matón del que parten todas las cifras: el humano sin ficha de la tabla de encuentros según el nivel (ataque, CA, PV), al que se le aplica la dureza de la partida. */
export function matonBase(nivel: number): { peligro: number; texto: string } {
  const peligro = 1 + [5, 9, 15].filter((desde) => nivel >= desde).length;
  const [atq, ca, pv] = [[3, 12, 9], [4, 13, 16], [5, 14, 28], [6, 15, 45]][peligro - 1];
  return { peligro, texto: `ataque +${atq}, CA ${ca}, ${pv} PV` };
}
/** Lo que un rango suma sobre el matón (PV ×, ataque, CA) y sus ataques por asalto desde el nivel 4. Calibrado con tests/balance/enemigos.ts (docs/BALANCE.md §57). */
export const AJUSTE_RANGO: Record<Rango, { pv: number; atq: number; ca: number; ataques: number }> = {
  tropa: { pv: 1, atq: 0, ca: 0, ataques: 1 },
  profesional: { pv: 1.3, atq: 0, ca: 0, ataques: 2 },
  rival: { pv: 2, atq: 1, ca: 1, ataques: 2 },
};

export interface Oficio {
  /** Factor de PV, CA y daño fijo sobre el matón (por el dado de golpe y la armadura de la clase). */
  pv: number; ca: number; atq: number;
  arma: string; tipo: "cortante" | "perforante" | "contundente";
  principal: "fue" | "des" | "int" | "sab" | "car";
  distancia?: boolean;
  /** Habilidades del profesional (1-2) y las que suma el rival (hasta 3-5). */
  pro: string[]; rival: string[];
  senal: string;
}
/** Las 12 clases. Los identificadores de habilidad se describen en HABILIDADES. */
export const OFICIOS: Record<string, Oficio> = {
  "Mercenario del Cuervo": { pv: 1, ca: 0, atq: 0, arma: "espada larga", tipo: "cortante", principal: "fue", pro: ["critico", "formacion"], rival: ["aliento"], senal: "pluma negra en el sombrero y cota bien cuidada; busca el hombro de un compañero" },
  "Berserker de Ceniza": { pv: 0.65, ca: -2, atq: 0, arma: "hacha a dos manos", tipo: "cortante", principal: "fue", pro: ["furia"], rival: ["temerario"], senal: "pieles, una mecha gris en el pelo y el hacha grande; respira hondo, como quien se contiene" },
  "Caballero Juramentado": { pv: 0.9, ca: 0, atq: 0, arma: "espada larga", tipo: "cortante", principal: "fue", pro: ["proteger", "castigo"], rival: ["imposicion"], senal: "armadura con un voto grabado; se planta delante de los suyos" },
  "Cazador de Brujas": { pv: 1.0, ca: 0, atq: -1, arma: "ballesta", tipo: "perforante", principal: "des", distancia: true, pro: ["rastro", "papeles"], rival: ["presa"], senal: "sombrero ancho, bolsas de sal y papeles de runas al cinto; mira a quien mueve los labios" },
  "Degollador": { pv: 0.9, ca: 0, atq: 1, arma: "dos dagas", tipo: "perforante", principal: "des", pro: ["furtivo"], rival: ["esquiva"], senal: "cuero oscuro, pasos sin ruido; ronda al que se queda solo" },
  "Flagelante": { pv: 0.85, ca: -2, atq: 0, arma: "mayal", tipo: "contundente", principal: "sab", pro: ["dolor"], rival: ["curarse"], senal: "espalda llena de cicatrices abiertas; sonríe cuando le hieren" },
  "Segador": { pv: 1.0, ca: 0, atq: 0, arma: "guadaña", tipo: "cortante", principal: "car", pro: ["siega"], rival: ["remate"], senal: "guadaña corta y frascos tapados con cera; mira las heridas ajenas" },
  "Hechicero": { pv: 0.9, ca: -1, atq: 0, arma: "daga", tipo: "perforante", principal: "int", pro: ["rayo", "saeta"], rival: ["marchitar"], senal: "dedos manchados y un catalizador de hueso al cuello; se queda detrás" },
  "Barbero-Cirujano": { pv: 0.95, ca: 0, atq: 0, arma: "cuchillo de cirujano", tipo: "cortante", principal: "int", pro: ["cura", "bisturi"], rival: [], senal: "delantal de cuero y bolsa de instrumental; no quita ojo a los caídos" },
  "Cantor de Pira": { pv: 0.8, ca: -1, atq: 0, arma: "espada corta", tipo: "cortante", principal: "car", pro: ["disonancia", "himno"], rival: [], senal: "tambor pequeño o cascabeles, voz que se impone al ruido" },
  "Artificiero": { pv: 0.95, ca: 1, atq: 0, arma: "ballesta", tipo: "perforante", principal: "int", distancia: true, pro: ["bomba"], rival: ["reparar"], senal: "correas con frascos de arcilla y herramientas; huele a azufre" },
  "Druida": { pv: 1.0, ca: -1, atq: 0, arma: "bastón", tipo: "contundente", principal: "sab", pro: ["piedra", "latigo"], rival: ["savia"], senal: "bastón con brotes vivos y barro seco en la cara" },
};

/** Lo que hace cada habilidad. `usos` = activa (usar_recurso {quien, recurso, objetivo}) salvo `castigo` (atacar {castigo}). Las demás son pasivas: el programa las aplica solo. */
export const HABILIDADES: Record<string, { nombre: string; texto: string; usos?: [pro: number, rival: number]; adicional?: boolean; a?: "pj" | "suyo" | "pjs" | "si" }> = {
  critico: { nombre: "Veterano", texto: "crítico 19-20" },
  formacion: { nombre: "Formación", texto: "+1 ataque y CA con un compañero en pie" },
  aliento: { nombre: "Segundo aliento", texto: "se recupera", usos: [1, 1], adicional: true, a: "si" },
  furia: { nombre: "Furia", texto: "+2 daño y medio daño físico 10 asaltos", usos: [1, 2], adicional: true, a: "si" },
  temerario: { nombre: "Ataque temerario", texto: "en furia ataca con ventaja y le atacan con ventaja" },
  proteger: { nombre: "Protección", texto: "su reacción da desventaja a quien ataque a los suyos" },
  castigo: { nombre: "Castigo", texto: "atacar {castigo: true}: +2d8 radiante", usos: [1, 2] },
  imposicion: { nombre: "Imposición de manos", texto: "cura a uno de los suyos", usos: [1, 1], a: "suyo" },
  presa: { nombre: "Presa marcada", texto: "+1d8 a un herido, 1 por asalto" },
  papeles: { nombre: "Papeles de runas", texto: "salvación de SAB o sin voz (no lanza) 2 asaltos", usos: [1, 2], adicional: true, a: "pj" },
  rastro: { nombre: "Rastro de la magia", texto: "ventaja contra quien haya lanzado magia" },
  furtivo: { nombre: "Ataque furtivo", texto: "dados extra con ventaja o contra el que está solo" },
  esquiva: { nombre: "Esquiva asombrosa", texto: "reacción: medio daño de un golpe" },
  dolor: { nombre: "Comunión del dolor", texto: "más daño cuanto más herido" },
  curarse: { nombre: "Sangre de Haema", texto: "cierra sus propias heridas", usos: [1, 1], adicional: true, a: "si" },
  siega: { nombre: "Siega", texto: "crítico 19-20 contra quien está bajo la mitad" },
  remate: { nombre: "Remate", texto: "+1d8 necrótico a quien está bajo la mitad, 1 por asalto" },
  saeta: { nombre: "Saeta de fuego", texto: "conjuro de ataque", usos: [3, 4], a: "pj" },
  rayo: { nombre: "Rayo", texto: "en línea (hasta 2 desde el nivel 5), DES, mitad", usos: [2, 3], a: "pjs" },
  marchitar: { nombre: "Marchitar", texto: "CON, mitad", usos: [1, 2], a: "pj" },
  cura: { nombre: "Curar", texto: "cura o levanta a un caído de los suyos (una vez cada uno)", usos: [3, 4], a: "suyo" },
  bisturi: { nombre: "Anatomía", texto: "+1d6 (2d6 desde el nivel 6, 3d6 desde el 12), 1 por asalto" },
  disonancia: { nombre: "Disonancia", texto: "salvación de SAB o asustado", usos: [2, 3], adicional: true, a: "pj" },
  himno: { nombre: "Himno de pira", texto: "los suyos ganan +1 al ataque mientras cante" },
  bomba: { nombre: "Granada de ceniza", texto: "hasta 3, DES, mitad", usos: [1, 2], a: "pjs" },
  reparar: { nombre: "Reparar", texto: "cura a uno de los suyos", usos: [1, 2], a: "suyo" },
  latigo: { nombre: "Látigo de agua", texto: "conjuro de ataque", usos: [3, 4], a: "pj" },
  savia: { nombre: "Savia", texto: "cura a uno de los suyos", usos: [1, 2], adicional: true, a: "suyo" },
  piedra: { nombre: "Lanza de piedra", texto: "DES, mitad", usos: [2, 3], a: "pj" },
};

/** Un rasgo mecánico corto por raza (además del temple). `resiste` usa los tipos de daño del motor. */
export const RASGO_RAZA: Record<string, { corto: string; resiste?: string; senal: string }> = {
  "Humano del Faro": { corto: "obstinado: no se asusta", senal: "" },
  "Enano de Karak-Dûm": { corto: "aguanta el veneno", resiste: "veneno", senal: "enano de barba trenzada" },
  "Elfo Marchito": { corto: "aguanta lo necrótico", resiste: "necrótico", senal: "elfo de piel cenicienta" },
  "Draconiano de Hollín": { corto: "aguanta el ácido", resiste: "ácido", senal: "escamas de hollín y cuernos" },
  "Varg": { corto: "huele emboscadas: no se le sorprende", senal: "hocico y orejas de lobo" },
  "Nacido Pálido": { corto: "teme la luz: −1 al ataque de día", senal: "palidez de muerto, evita el sol" },
  "Tritón de las Mareas": { corto: "aguanta el frío y respira bajo el agua", resiste: "frío", senal: "branquias en el cuello" },
  "Cenizo": { corto: "aguanta el fuego", resiste: "fuego", senal: "piel con grietas como brasas" },
};

/** La gente de cada bando: clases de sus profesionales, razas y motivo para rendirse. Solo lore de src/mundo.ts. */
export const BANDOS: Record<string, { clases: string[]; razas: string[]; jefe: string[] }> = {
  bandidos: { clases: ["Degollador", "Mercenario del Cuervo", "Berserker de Ceniza"], razas: ["Humano del Faro", "Humano del Faro", "Varg", "Enano de Karak-Dûm"], jefe: ["Degollador", "Mercenario del Cuervo"] },
  cuervo: { clases: ["Mercenario del Cuervo", "Mercenario del Cuervo", "Mercenario del Cuervo", "Berserker de Ceniza"], razas: ["Humano del Faro", "Enano de Karak-Dûm", "Varg", "Draconiano de Hollín", "Elfo Marchito", "Cenizo"], jefe: ["Mercenario del Cuervo"] },
  inquisicion: { clases: ["Cazador de Brujas", "Caballero Juramentado", "Flagelante", "Cantor de Pira"], razas: ["Humano del Faro"], jefe: ["Caballero Juramentado", "Cazador de Brujas"] },
  skandia: { clases: ["Berserker de Ceniza", "Berserker de Ceniza", "Cantor de Pira"], razas: ["Humano del Faro", "Humano del Faro", "Tritón de las Mareas"], jefe: ["Berserker de Ceniza"] },
  culto: { clases: ["Segador", "Hechicero", "Degollador"], razas: ["Humano del Faro", "Humano del Faro", "Cenizo"], jefe: ["Hechicero", "Segador"] },
  corte_palida: { clases: ["Degollador", "Segador", "Hechicero"], razas: ["Nacido Pálido"], jefe: ["Degollador", "Hechicero"] },
  califato: { clases: ["Mercenario del Cuervo", "Cazador de Brujas", "Degollador", "Druida"], razas: ["Humano del Faro", "Draconiano de Hollín", "Cenizo"], jefe: ["Cazador de Brujas"] },
  oficio: { clases: ["Barbero-Cirujano", "Artificiero", "Degollador"], razas: ["Humano del Faro", "Enano de Karak-Dûm"], jefe: ["Artificiero"] },
};

/** Reglas para `consultar_reglas {tema: "combate"}` (solo con `reglas_enemigos`). */
export const REGLAS_ENEMIGOS = `## Enemigos y aliados con raza y clase
- En iniciativa.pnj da {nombre, clase?, raza?, rango?: tropa|profesional|rival, nivel?}: el motor pone ataque, CA, PV, atributos, arma, ataques y habilidades (los números que des mandan, dentro de límites). Gente corriente: rango tropa (raza y arma). Capitán o némesis: rival, con nombre y motivos (pnj: quiere, agenda).
- Un grupo organizado (Compañía, Inquisición, clan, corte) lleva 2-3 con clase. Máximo 3 con clase por combate y, además, un rival: un profesional pesa como 1¼ a 2 matones (más cuanto más alto el nivel) y un rival como uno más, así que vienen menos.
- Lo pasivo (crítico, formación, furia, furtivo, protección, dolor…) se aplica solo. Lo activo (conjuro, bomba, curar, furia, papeles…) va con usar_recurso {quien: el enemigo, recurso, objetivo u objetivos} en su turno; el castigo, con atacar {castigo: true}. En el primer asalto solo uno de ellos gasta recursos. La línea ↳ del estado dice qué le queda y a por quién le conviene ir.
- A los jugadores no se les dice clase, nivel ni habilidades: se narra lo que se ve. La moral sigue igual: nadie pelea a muerte por unas monedas; herido el que paga o caída la mitad, huyen o se rinden.`;

/** Composición de un encuentro de `n` matones: mismo peso, menos gente. Devuelve el texto de `iniciativa.pnj` ya hecho. Determinista con `azar`. */
export function composicion(bando: string, n: number, azar: () => number = Math.random, peligro = 2): { nombre: string; rango: Rango; clase?: string; raza: string }[] {
  const b = BANDOS[bando] ?? BANDOS.bandidos;
  const de = <T>(l: readonly T[]) => l[Math.floor(azar() * l.length)];
  const pPro = pesoRango("profesional", peligro), pRival = pesoRango("rival", peligro);
  const rival = peligro >= 4 && n >= pRival + 1 ? 1 : 0;
  let resto = n - rival * pRival;
  // Bandidos y gente sin oficio: casi todo tropa con un profesional.
  const tope = bando === "bandidos" ? 1 : MAX_CON_CLASE - rival;
  const pro = Math.max(rival ? 0 : 1, Math.min(tope, Math.floor(resto / pPro)));
  resto = Math.max(0, resto - pro * pPro);
  const out: { nombre: string; rango: Rango; clase?: string; raza: string }[] = [];
  const nombrar = (base: string) => { const k = out.filter((x) => x.nombre.startsWith(base)).length; return k ? `${base} ${k + 1}` : base; };
  if (rival) { const clase = de(b.jefe); out.push({ nombre: "Capitán", rango: "rival", clase, raza: de(b.razas) }); }
  for (let i = 0; i < pro; i++) { const clase = de(b.clases); out.push({ nombre: nombrar(APODO[clase] ?? "Veterano"), rango: "profesional", clase, raza: de(b.razas) }); }
  // Los pesos tienen medios: la tropa que sobra se redondea a la baja en el .5 (mejor uno menos que uno de más).
  for (let i = 0; i < Math.ceil(resto - 0.5); i++) out.push({ nombre: nombrar("Matón"), rango: "tropa", raza: de(b.razas) });
  return out;
}
/** Nombre neutro (lo que se ve), no la clase: el aviso de iniciativa es público. */
const APODO: Record<string, string> = {
  "Mercenario del Cuervo": "El de la pluma", "Berserker de Ceniza": "El de las pieles", "Caballero Juramentado": "El de la armadura", "Cazador de Brujas": "El del sombrero",
  "Degollador": "El de las dagas", "Flagelante": "El de las cicatrices", "Segador": "El de la guadaña", "Hechicero": "El del amuleto", "Barbero-Cirujano": "El del delantal",
  "Cantor de Pira": "El del tambor", "Artificiero": "El de los frascos", "Druida": "El del bastón",
};

/** Qué bando es cada encuentro de gente de src/encuentros.ts (los que no estén aquí y sean humanos, «bandidos»). */
export const BANDO_ENCUENTRO: Record<string, string> = {
  desertores: "cuervo", resurreccionistas: "oficio", inquisicion: "inquisicion", devotos: "culto", corte: "corte_palida",
  bandidos_dunas: "califato", emboscada_ruta_sal: "califato", esclavistas_caravana: "califato", cazadores_brujas_califato: "califato",
  berserkers_skandia: "skandia", nave_skandia: "skandia", banda_skandia: "skandia", naufragos_skandia: "skandia",
};
export const FAMILIAS_DE_GENTE = ["humanos", "inquisicion", "culto", "corte_palida"];

/** La línea de «cómo usarlo» de un encuentro de gente con `reglas_enemigos`: la composición ya hecha. */
export function usoEncuentro(id: string, n: number, peligro: number, semilla: string): string {
  // Azar propio y repetible: no gasta los dados de la mesa.
  let h = [...`${id}|${n}|${semilla}`].reduce((a, x) => Math.imul(a ^ x.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const azar = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
  const g = composicion(BANDO_ENCUENTRO[id] ?? "bandidos", n, azar, peligro);
  return `iniciativa con pnj=${JSON.stringify(g)} (${g.length}; ya pesan como ${n}: no añadas cifras ni gente; el motor las pone). Se rinden o huyen si cae la mitad.`;
}

/** Oficio de los buscados del tablón con lore que lo pida; el resto, por peligro. */
const BUSCADO_OFICIO: Record<string, { clase: string; raza?: string }> = {
  B08: { clase: "Druida", raza: "Varg" }, B10: { clase: "Artificiero", raza: "Enano de Karak-Dûm" }, B11: { clase: "Degollador" },
  B12: { clase: "Hechicero" }, B13: { clase: "Flagelante" }, B15: { clase: "Cazador de Brujas" }, B16: { clase: "Degollador" },
};
export function pnjBuscado(id: string, nombre: string, peligro: number): { nombre: string; raza: string; rango: Rango; clase?: string } {
  const o = BUSCADO_OFICIO[id];
  const rango: Rango = peligro >= 4 ? "rival" : peligro === 3 ? "profesional" : "tropa";
  const generico = ["Degollador", "Mercenario del Cuervo", "Berserker de Ceniza"][[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % 3];
  return { nombre, raza: o?.raza ?? "Humano del Faro", rango, ...(rango === "tropa" ? {} : { clase: o?.clase ?? generico }) };
}
