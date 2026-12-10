// Draconiano de Hollín (docs/BALANCE.md §24; lo marcado «propuesta» está A CONFIRMAR por el dueño). Humanoide de talla mediana con escamas oscuras como el hollín,
// cuernos y cola como los kobolds. Módulo de datos SIN dependencias (solo constantes y funciones puras): lo importan mundo, rasgos, pruebas, combate, recursos,
// estados y navegador sin crear ciclos (solo importa niveles.ts, que no importa nada). La mecánica que aplica el motor vive en cada módulo; aquí solo los nombres, los números y los textos.
import { nvl } from "./niveles.js";

export const RAZA_DRACONIANO = "Draconiano de Hollín";
export const esDraconiano = (p: { raza: string }): boolean => p.raza === RAZA_DRACONIANO;

/** Nombres de los usos y ataques naturales. «Aliento de ácido» es la clave de `gastados` (1 por descanso corto). */
export const USO_ALIENTO = "Aliento de ácido";
export const ARMA_COLA = "Golpe de cola";
/** Metros de la línea del aliento (PROPUESTA A CONFIRMAR). */
export const LARGO_ALIENTO = 4.5;
/** Dados del Cabezazo (+ FUE, contundente) y del Golpe de cola (+ FUE, contundente, acción adicional una vez por asalto). */
export const DANO_CABEZAZO = "1d6";
export const DANO_COLA = "1d4";
/** El Golpe de cola NO suma FUE al daño (decisión del director tras medirlo, BALANCE §24): con FUE daba ≈ +14-19 de daño por combate de 4 asaltos (el triple que cualquier otro rasgo racial); sin FUE, como la pelea con dos armas, ≈ +5-7. */
export const COLA_SUMA_FUE = false;

/** Niveles BASE en los que sube el aliento (se desplazan con `nvl()` al usarlos): 2d6 → 3d6 (5) → 4d6 (9) → 5d6 (13). */
export const NIVELES_ALIENTO = [5, 9, 13] as const;

const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
/** Derribo: salvaciones y pruebas «para no ser derribado» (la Cola da ventaja). */
export const DERRIBO = /derrib|zancadill|tumb|(al|el) suelo|tropez|prone|mantener(se)? en pie|seguir en pie|no caer/;
/** Negociar tratos y precios (Palabra de dragón: ventaja en Persuasión). Sobre el motivo sin tildes ni mayúsculas. */
export const NEGOCIACION = /negoci|\bprecios?\b|\btratos?\b|regate|\bpact(o|os|ar|e)\b|acuerdo|rebaj|contrato/;

/** Ventaja del Draconiano en una prueba de habilidad según su motivo. Devuelve el nombre del rasgo, o null. */
export function ventajaPruebaDraconiana(p: { raza: string }, habilidad: string | undefined, motivoSinTildes: string): string | null {
  if (!esDraconiano(p) || !habilidad) return null;
  if (habilidad === "persuasion" && NEGOCIACION.test(motivoSinTildes)) return "Palabra de dragón";
  if ((habilidad === "atletismo" || habilidad === "acrobacias") && DERRIBO.test(motivoSinTildes)) return "Cola";
  return null;
}
/** Ventaja en una salvación «contra ser derribado» (el motivo habla de derribo). */
export const ventajaContraDerribo = (p: { raza: string }, contra?: string): boolean => esDraconiano(p) && !!contra && DERRIBO.test(sinTildes(contra));

/** Debilidad a la magia (BALANCE §24, nota del bloque 0): el Draconiano es fuerte de cuerpo y frágil ante la magia. NO puede recibir el don arcano MÁGICO (sí el físico; sin don mágico tampoco puede ser Hechicero)
 *  y tiene DESVENTAJA en las salvaciones contra hechizos y efectos mágicos. Curación mágica reducida: PROPUESTA A CONFIRMAR (no se aplica). */
export const MOTIVO_DEBILIDAD_MAGIA = "Debilidad a la magia";
/** Palabras que marcan un efecto mágico en el motivo de una salvación (sobre texto sin tildes ni mayúsculas). */
export const PALABRAS_MAGIA = /hechiz|conjur|\bmagi(a|as|co|ca|cos|cas)\b|encantamiento|maldici|eclipse del bakunawa|sortilegio|embrujo/;
/** Nombres de los hechizos del catálogo (los registra magia.ts al cargarse; este módulo no puede importarlo sin crear un ciclo). */
let hechizosConocidos: string[] = [];
export const registrarHechizosMagicos = (nombres: string[]): void => { hechizosConocidos = nombres.map(sinTildes); };
/** ¿Esta salvación es contra un hechizo o un efecto mágico? (por las palabras del motivo o por el nombre de un hechizo del catálogo). */
export const esContraMagia = (contraSinTildes: string): boolean => PALABRAS_MAGIA.test(contraSinTildes) || hechizosConocidos.some((h) => h.length > 3 && contraSinTildes.includes(h));
/** Desventaja racial en una salvación: solo el Draconiano, contra la magia. Devuelve el nombre del rasgo, o null. */
export const desventajaContraMagia = (p: { raza: string }, contra?: string): string | null => (esDraconiano(p) && !!contra && esContraMagia(sinTildes(contra)) ? MOTIVO_DEBILIDAD_MAGIA : null);
/** Texto del rechazo cuando se intenta darle un don arcano o hacerlo Hechicero. */
export const SIN_DON_DRACONIANO = "El Draconiano de Hollín no puede recibir el don arcano MÁGICO (la magia lo rehúye; sí puede nacer con el don físico) y, sin don mágico, tampoco puede ser Hechicero.";

/** Texto del rechazo cuando se intenta hacerlo Cantor de Pira (BALANCE §29): choca con su regla de no aprender magia arcana. */
export const SIN_CANTOR_DRACONIANO = "El Draconiano de Hollín no puede ser Cantor de Pira: no aprende magia arcana y la clase toma prestados hechizos de otras escuelas (la magia lo rehúye y es frágil ante ella). Elige otra clase.";

/** Lo que el MOTOR aplica solo (para el bloque «rasgos que el motor aplica» del DM) y lo que NO se automatiza y narra o decide el DM. */
export const AUTO_DRACONIANO: string[] = [
  "Cabezazo (atacar con arma «Cabezazo»: 1d6 + FUE contundente, sin empuñar ni pasar dano)",
  "Golpe de cola (atacar con arma «Golpe de cola»: 1d4 contundente, sin sumar FUE; es su acción adicional, una vez por asalto, y no cuenta como ataque de la acción de Atacar)",
  "Cola: ventaja en las salvaciones y pruebas de Atletismo o Acrobacias para NO ser derribado (por el motivo: «derribar», «zancadilla», «seguir en pie»; también al empujarlo o lanzarlo con maniobra)",
  "Aliento de ácido (usar_recurso {recurso: «Aliento de ácido», objetivos: [...]}: salvación de DES de cada víctima contra CD 8 + competencia + CON, 2d6 de ácido (más dados con el nivel), mitad si la supera; el motor gasta el uso, 1 por descanso corto, y deja «corroído» a quien falla)",
  "Escamas de hollín (resistencia al daño de ácido: mitad; en modificar_personaje pasa tipo_dano: «ácido»)",
  "Palabra de dragón (ventaja en Persuasión si el motivo habla de negociar, precio, trato, regatear, pacto o acuerdo)",
  "Debilidad a la magia (desventaja en las salvaciones contra hechizos y efectos mágicos: el motor la pone si el motivo nombra un hechizo del catálogo o dice «hechizo», «conjuro», «magia» o «mágico», y en las habilidades de criatura marcadas como mágicas; el texto de la tirada dice «desventaja: Debilidad a la magia»)",
  "Sin don mágico (tirar_don_arcano con {raza} convierte el 20 en «sin don» y dice el motivo; el 19 le da el don físico; guardar_personaje rechaza don_arcano mágico, anula un don mágico de la tirada pendiente y rechaza las clases Hechicero y Cantor de Pira)",
  "Clima: bien con el calor, con el frío y con la humedad (lo lleva el reloj y el viaje; sin resistencia al daño de fuego ni de frío)",
];
export const DM_DRACONIANO: string[] = [
  "Debilidad a la magia: si un efecto mágico no lo detecta el motor (un PNJ o un objeto que obliga a salvar sin decir que es mágico), pasa el motivo con la palabra «mágico» o «hechizo» para que tenga desventaja. Curación mágica reducida: NO aplicada (propuesta a confirmar)",
  "Aliento de ácido: quién queda dentro de la línea de 4,5 m lo decide el DM (con plano, el motor descarta a quien está a más de 4,5 m); quien esquiva lo hace con ventaja",
  "Palabra de dragón: que la escena sea de verdad una negociación (no una amenaza ni una súplica) lo juzga el DM; el motor solo mira el motivo de la prueba",
  "Aspecto: escamas oscuras de hollín, cuernos y cola; en tierras civilizadas llaman la atención y a veces se les tiene miedo (narrativo, sin efecto de reglas)",
];

/** Dados (d6) del aliento según el nivel: 2, +1 en cada umbral de NIVELES_ALIENTO (que pasan por `nvl()`). */
export const dadosAliento = (nivel: number): number => 2 + NIVELES_ALIENTO.filter((n) => nivel >= nvl(n)).length;
