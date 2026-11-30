// Bonos raciales de la ronda del bloque 1-4 (docs/BALANCE.md §25; TODO PROPUESTA A CONFIRMAR): datos puros SIN dependencias del motor. Los usan pruebas.ts (ventajas),
// rasgos.ts (resistencias y listas), combate.ts (Disparo certero) y la ficha. La mecánica de cada cosa vive en su módulo; aquí, los nombres, los textos y los umbrales.
import { nvl } from "./niveles.js";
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

// ---- Cenizo: Corazón de brasa (inmune a «quemado»), Ojos de brasa (visión en la oscuridad 18 m; el humo y la ceniza no lo ciegan), Chispa divina (Llama sagrada escala) y Brasa interior ampliada
export const NIVELES_LLAMA = [5, 9, 13] as const;
/** Dados (d8 radiantes) de la Llama sagrada: 1, +1 en cada umbral de NIVELES_LLAMA (con `nvl()`: niveles reales 7, 11 y 15). */
export const dadosLlama = (nivel: number): number => 1 + NIVELES_LLAMA.filter((n) => nivel >= nvl(n)).length;
/** Segundo uso de la Brasa interior: 1 por descanso CORTO además del de descanso largo (clave de `gastados`). */
export const USO_BRASA_CORTA = "Brasa interior (corta)";
/** Condición de visión reducida por humo o ceniza (texto libre, sin tildes): no se aplica a un Cenizo. */
export const CEGUERA_HUMO = /(humo|ceniza|ahumad)/;
export const VISION_REDUCIDA = /(cegad|ciego|cegu|visi|vista|oscur|desventaja)/;
export const esCegueraDeHumo = (texto: string): boolean => { const t = sinTildes(texto); return CEGUERA_HUMO.test(t) && VISION_REDUCIDA.test(t); };

// ---- Barbero-Cirujano: Cauterio y quemaduras (ventaja y +2 en la salvación contra los estados «quemado» y «envenenado»)
export const BONO_CAUTERIO = 2;
