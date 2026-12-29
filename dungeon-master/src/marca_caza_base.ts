// Cazador de Brujas de las partidas nuevas (`reglas_clases` 4): Marca del cazador, Filos de cazador y Táctica de supervivencia. Parte pura (la usan la ficha,
// la ayuda, las salvaciones y el combate); la mecánica con la partida está en marca_caza.ts. En las partidas empezadas antes, el Cazador es el de siempre.
import type { Criatura } from "./bestiario.js";
import type { Personaje } from "./estado.js";

export const VERSION_CAZADOR = 4;
export const MARCA = "Marca del cazador", TACTICA = "Táctica de supervivencia";
/** Niveles REALES. */
export const CAZADOR_SEGUNDA_MARCA = 9, CAZADOR_TACTICA = 7;
export const BONO_MARCA = 2, DANO_FILOS = 2, BONO_GUARDIA = 4, ASALTOS_MARCA = 10;
export type Tactica = "horda" | "guardia" | "temple";
export const TACTICAS: Record<Tactica, { nombre: string; texto: string }> = {
  horda: { nombre: "Contra la horda", texto: "los ataques de oportunidad contra él tienen desventaja" },
  guardia: { nombre: "Guardia cerrada", texto: `cuando un enemigo lo golpea, +${BONO_GUARDIA} a la CA contra los demás ataques de ese enemigo en ese asalto` },
  temple: { nombre: "Temple", texto: "ventaja en las salvaciones contra el miedo" },
};
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

export const cazadorNuevo = (p: { clase: string; reglas_clases?: number }): boolean => p.clase === "Cazador de Brujas" && (p.reglas_clases ?? 0) >= VERSION_CAZADOR;
export const usosMarca = (p: Pick<Personaje, "clase" | "nivel" | "reglas_clases">): number => (cazadorNuevo(p) ? (CAZADOR_SEGUNDA_MARCA <= p.nivel ? 2 : 1) : 0);
export const eligeTactica = (p: Pick<Personaje, "clase" | "nivel" | "reglas_clases" | "tactica">): boolean => cazadorNuevo(p) && CAZADOR_TACTICA <= p.nivel && !p.tactica;

/** ¿Tiene marcado a este enemigo (y sigue en pie para aprovecharlo)? */
export const marcaA = (p: Personaje, nombre: string): boolean => !!p.marca_caza?.objetivo && p.pv > 0 && norm(p.marca_caza.objetivo) === norm(nombre);
/** +2 a las salvaciones contra lo que viene del marcado; `texto` nombra de quién o de qué se salva. */
export const marcaEnSalvacion = (p: Personaje, texto?: string): number =>
  p.marca_caza?.objetivo && p.pv > 0 && texto && ` ${norm(texto).replace(/[^a-z0-9ñ]+/g, " ")} `.includes(` ${norm(p.marca_caza.objetivo).replace(/[^a-z0-9ñ]+/g, " ")} `) ? BONO_MARCA : 0;
export const temple = (p: Personaje, contra?: string): string | null =>
  p.tactica === "temple" && /asust|miedo|terror|pavor|p[aá]nico|intimid|aterr/i.test(contra ?? "") ? "Temple" : null;

// ------------------------------------------------------------------ Filos de cazador
const FILOS = /shotel|l[aá]tigo de metal|urumi/i;
export const esFilo = (arma?: string): boolean => FILOS.test(arma ?? "");
const RAZAS_PERSONA = /humano del faro|enano de karak|elfo marchito|varg|nacido p[aá]lido|cenizo|draconiano|trit[oó]n|cazador de leyendas/i;
const CON_NOMBRE = /juez sin ojos|khosrau|ilvara|\bkuru\b|\bhugin\b|\bmunin\b/i;
const OFICIO_PERSONA = /^(bandid|bandoler|guardia|soldad|mercenari|asesin|cultista|sacerdot|bruj|hechicer|nigromant|mag[oa]\b|cazador|marinero|pirata|ladr[oó]n|caballer|inquisidor|esclavista|aldean|humano|humana|enan[oa]\b|elf[oa]\b)/i;
const NO_MUERTO = /no-muerto|vampiro|espectro/i;
/** Una persona de cualquier raza (también bandidos, brujas y hechiceros): contra ella los filos no hacen nada especial. */
export const esPersona = (c: Pick<Criatura, "nombre" | "temple" | "mano_vacia">): boolean =>
  !NO_MUERTO.test(c.temple ?? "") && c.temple !== "bestia" && (!!c.mano_vacia || RAZAS_PERSONA.test(c.temple ?? "") || CON_NOMBRE.test(c.nombre) || OFICIO_PERSONA.test(c.nombre));
/** Partidas nuevas: cualquier criatura que no sea una persona. Las demás: solo los no-muertos, como dice su rasgo de siempre. */
export const filosValen = (p: Personaje, arma: string | undefined, c: Pick<Criatura, "nombre" | "temple" | "mano_vacia">): boolean =>
  p.clase === "Cazador de Brujas" && esFilo(arma) && (cazadorNuevo(p) ? !esPersona(c) : /shotel/i.test(arma ?? "") && NO_MUERTO.test(c.temple ?? ""));

// ------------------------------------------------------------------ textos
export const AYUDA_CAZADOR: Record<string, string> = {
  "Filos de cazador": `Con tus shotels, tu látigo de metal o tu urumi ignoras la resistencia a los golpes de cualquier criatura y le haces +${DANO_FILOS} de daño una vez por turno. No vale contra personas de ninguna raza. Son de plata.`,
  ...Object.fromEntries(Object.values(TACTICAS).map((x) => [x.nombre, `${x.texto[0]!.toUpperCase()}${x.texto.slice(1)}.`])),
};
export const AYUDA_MARCA = `Marca a un enemigo que veas (acción adicional): durante 1 minuto tienes +${BONO_MARCA} a la CA y a las salvaciones contra él, y tu Presa marcada (nivel 3) entra aunque no esté herido. Si cae, la marca pasa sola al enemigo más cercano. Con tus runas dispuestas, o un papel clavado en él, ataca con desventaja y tú lo atacas con ventaja.`;
const RASGO_FILOS = `Filos de cazador: con sus shotels ribeteados de plata, su látigo de metal o su urumi ignora la resistencia a los golpes de cualquier criatura y le hace +${DANO_FILOS} de daño una vez por turno; no vale contra personas de ninguna raza`;
const RASGO_MARCA = `${MARCA} (usar_recurso {objetivo}; acción adicional, 1 por descanso corto, 2 desde el nivel ${CAZADOR_SEGUNDA_MARCA}): durante 1 minuto tiene +${BONO_MARCA} a la CA y a las salvaciones contra el enemigo marcado; si el marcado cae, la marca pasa sola al enemigo más cercano`;
const RASGO_RUNAS = "No debilitan a nadie más: con sus papeles dispuestos (o clavados en el marcado), el enemigo marcado ataca con desventaja y él lo ataca con ventaja, sea lo que sea";
/** Los rasgos de nivel 1 de la clase tal como los tiene ESTE Cazador (partidas nuevas: filos contra criaturas, Marca y runas que valen contra cualquiera). */
export const rasgosDeCazador = (rasgos: string[], p: { clase: string; reglas_clases?: number }): string[] =>
  !cazadorNuevo(p) ? rasgos : rasgos.flatMap((r) => (r.startsWith("Filos de sal") ? [RASGO_FILOS, RASGO_MARCA] : r.startsWith("Papeles de runas") ? [`${r.replace(/Apagan la regeneración.*?mitigan\. /, "")}. ${RASGO_RUNAS}`] : [r]));
export const RASGO_TACTICA = `${TACTICA}, una sola vez (usar_recurso {opcion}): ${Object.values(TACTICAS).map((x) => `${x.nombre} (${x.texto})`).join(", ")}`;
export function textoMarca(p: Personaje): string {
  if (!cazadorNuevo(p)) return "";
  const m = p.marca_caza;
  return [
    m ? `  🎯 ${MARCA}: ${m.objetivo ? `${m.objetivo} (+${BONO_MARCA} a la CA y a las salvaciones contra él)` : "a la espera del siguiente enemigo"}` : "",
    p.tactica ? `  🛡 Táctica: ${TACTICAS[p.tactica].nombre}` : eligeTactica(p) ? `  🛡 Falta elegir su ${TACTICA}` : "",
  ].filter(Boolean).join("\n");
}
export const REGLAS_MARCA = `- ${MARCA} (usar_recurso {objetivo}, 1 minuto): +${BONO_MARCA} a la CA y a las salvaciones contra él (nómbralo en el motivo). Si cae, el programa la pasa al más cercano sin gastar otro uso. Con runas dispuestas o clavadas en él, ventaja del Cazador y desventaja del marcado: las suma el programa, como los filos; no quitan CD ni regeneración. ${TACTICA} (nivel ${CAZADOR_TACTICA}, elige el jugador): opcion horda, guardia o temple.`;
