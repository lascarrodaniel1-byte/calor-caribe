// Cabezas cortables de la Falsa hidra (Criatura.cabezas): cada cabeza cortada o destruida le quita un ataque por asalto para siempre.
// A diferencia de la Hidra verdadera (cuyas cabezas vuelven a crecer, en su ficha), aquí no hay nada sobrenatural: no se recuperan.
import type { EstadoJefe } from "./bestiario.js";

/** Cabezas vivas de una criatura con cabezas cortables (undefined si no las tiene). */
export function cabezasVivas(j: EstadoJefe): number | undefined {
  const c = j.definicion.cabezas;
  return c ? Math.max(0, Math.min(c.max, j.cabezas ?? c.max)) : undefined;
}

/**
 * Un golpe acaba de herir a `j` (ya restado de sus PV). Pierde una cabeza si fue un crítico, o si el golpe, apuntado a la cabeza, hizo
 * `umbral` o más de daño de una vez. Devuelve el aviso (vacío si no pierde ninguna).
 */
export function cortarCabeza(j: EstadoJefe, golpe: { resultado?: string; dano?: number; apuntar?: string }): string[] {
  const c = j.definicion.cabezas;
  const antes = cabezasVivas(j);
  if (!c || !antes || (golpe.dano ?? 0) <= 0 || j.pv <= 0) return [];
  const critico = golpe.resultado === "critico";
  const aCabeza = golpe.apuntar === "cabeza" && (golpe.dano ?? 0) >= c.umbral;
  if (!critico && !aCabeza) return [];
  j.cabezas = antes - 1;
  const por = critico ? "crítico" : `${golpe.dano} de daño de un solo golpe a una cabeza (umbral ${c.umbral})`;
  return [`✂️ ${j.nombre} pierde una cabeza (${por}): le quedan ${j.cabezas} de ${c.max}, un ataque menos por asalto para siempre; no le vuelve a crecer.${j.cabezas === 0 ? " Sin cabezas ya no puede atacar: se debate, ciega, hasta caer." : ""}`];
}
