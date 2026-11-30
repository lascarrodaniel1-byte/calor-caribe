// Bonos raciales de la ronda del bloque 1-4 (docs/BALANCE.md §25; TODO PROPUESTA A CONFIRMAR): datos puros SIN dependencias del motor. Los usan pruebas.ts (ventajas),
// rasgos.ts (resistencias y listas), combate.ts (Disparo certero) y la ficha. La mecánica de cada cosa vive en su módulo; aquí, los nombres, los textos y los umbrales.
const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export const RAZA_ENANO = "Enano de Karak-Dûm", RAZA_ELFO = "Elfo Marchito", RAZA_CENIZO = "Cenizo";
type ConRaza = { raza: string };

/** Elfo Marchito: pruebas de saber o de recordar el pasado (el motivo habla de recordar, la historia, lo antiguo, una leyenda, una crónica…). */
export const SABER_PASADO = /record|pasado|antigu|leyenda|cronica|historia|epoca|la caida|lo que se sabe|tradicion|olvidad/;
const HAB_SABER = new Set(["historia", "arcanos", "religion", "investigacion", "naturaleza"]);

/** Ventaja racial en una prueba de habilidad (Enano: Percepción y Sigilo siempre; Elfo: Historia y saber del pasado). Devuelve el nombre del rasgo, o null. */
export function ventajaPruebaRacial(p: ConRaza, habilidad: string | undefined, motivo: string): string | null {
  if (!habilidad) return null;
  if (p.raza === RAZA_ENANO && (habilidad === "percepcion" || habilidad === "sigilo")) return "Ojo de minero";
  if (p.raza === RAZA_ELFO && (habilidad === "historia" || (HAB_SABER.has(habilidad) && SABER_PASADO.test(sinTildes(motivo))))) return "Memoria larguísima";
  return null;
}

// ---- Elfo Marchito: Disparo certero (+1 a los ataques a distancia con arco y ventaja en el primer ataque a distancia de cada combate)
export const BONO_DISPARO_CERTERO = 1;
export const esArco = (arma: string | undefined): boolean => !!arma && /\barcos?\b/.test(sinTildes(arma));
/** Memoria larguísima: «una vez por arco» recibe una pista de la capa erudito sin tirada. La marca del arco en curso (cambia al cerrar uno). */
export const marcaDeArco = (cerrados: { nombre: string }[] | undefined): string => `${cerrados?.length ?? 0}|${cerrados?.[cerrados.length - 1]?.nombre ?? ""}`;
