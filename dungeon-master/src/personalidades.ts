// Carácter de combate (arrogante, cobarde…): emboscadas, lectura de planes, iniciativa, nervios y miedo. Sin dependencias: lo leen combate.ts,
// reglas.ts (salvación contra el miedo), rasgos.ts y el formulario. Rebalanceo y números: docs/BALANCE.md §28.

export interface Personalidad {
  /** Para notar emboscadas. */
  deteccion: number;
  /** Para leer planes, fintas y trampas. */
  lectura: number;
  iniciativa: number;
  /** Presión extra (o menos) para los nervios. */
  presion: number;
  /** No se achanta ante monstruos terribles. */
  sinTerror?: boolean;
  /** Salvación contra «asustado»/miedo: 1 = ventaja, −1 = desventaja (sinTerror ya implica ventaja). */
  miedo?: 1 | -1;
  /** Una torpeza más SIEMPRE (se enreda con ese natural aunque actúe antes que su rival). */
  torpeza?: number;
  /** Una torpeza más solo si actúa DESPUÉS que su rival (cuando va por detrás y se lanza sin cubrirse). */
  torpezaDespues?: number;
  nota: string;
}

/** Rasgos de carácter que pesan en el combate (valores rebalanceados en BALANCE §28.5). */
export const PERSONALIDADES: Record<string, Personalidad> = {
  arrogante: { deteccion: -4, lectura: -3, iniciativa: 1, presion: 0, sinTerror: true, nota: "subestima a todos (−4 para notar emboscadas, −3 para leer planes) y +1 iniciativa, pero no se achanta ante nada: sin terror (ni monstruos terribles ni los nervios del miedo) y ventaja contra el miedo" },
  confiado: { deteccion: -3, lectura: -2, iniciativa: 1, presion: -1, nota: "baja la guardia (−3 para notar emboscadas, −2 para leer planes), pero entra seguro: +1 iniciativa y una presión de miedo menos" },
  impulsivo: { deteccion: 0, lectura: -1, iniciativa: 2, presion: 0, miedo: 1, nota: "+2 iniciativa y ventaja contra el miedo (no se lo piensa), pero cae en fintas y trampas (−1 para leer planes)" },
  temerario: { deteccion: -4, lectura: -2, iniciativa: 1, presion: 0, sinTerror: true, torpezaDespues: 2, nota: "+1 iniciativa y sin miedo (ventaja contra el miedo; no sufre los nervios del miedo), pero −4 para notar emboscadas, −2 para leer planes y, si golpea después que su rival, se lanza sin cubrirse (dos torpezas más)" },
  prudente: { deteccion: 2, lectura: 2, iniciativa: -1, presion: 0, nota: "+2 para notar emboscadas y leer planes, −1 iniciativa" },
  calculador: { deteccion: 1, lectura: 3, iniciativa: -1, presion: 0, nota: "+3 para leer planes, +1 para notar emboscadas, −1 iniciativa" },
  paranoico: { deteccion: 4, lectura: 3, iniciativa: 1, presion: 1, nota: "+4 para notar emboscadas, +3 para leer planes y +1 iniciativa, pero siempre tenso: con una presión de miedo ya presente, una más" },
  sereno: { deteccion: -2, lectura: 1, iniciativa: -1, presion: -1, miedo: 1, nota: "una presión de miedo menos y ventaja contra el miedo; +1 para leer planes, pero no se sobresalta ni se adelanta (−2 para notar emboscadas, −1 iniciativa)" },
  cobarde: { deteccion: 3, lectura: 1, iniciativa: 2, presion: 1, miedo: -1, nota: "siempre buscando el peligro (+3 para notar emboscadas, +1 para leer planes) y el primero en moverse (+2 iniciativa), pero con una presión de miedo ya presente, una más; desventaja contra el miedo" },
  fanatico: { deteccion: -3, lectura: -3, iniciativa: 0, presion: 0, sinTerror: true, nota: "su fe no conoce el miedo (sin terror: ventaja contra el miedo y no sufre los nervios del miedo), pero no ve más allá (−3 para notar emboscadas y para leer planes)" },
  valiente: { deteccion: 1, lectura: -1, iniciativa: 1, presion: 0, miedo: 1, nota: "mira al frente y da la cara primero (+1 para notar emboscadas, +1 iniciativa) y tiene ventaja contra el miedo, pero va de frente (−1 para leer planes)" },
  supersticioso: { deteccion: 3, lectura: 1, iniciativa: 1, presion: 0, miedo: -1, nota: "ve presagios en todo (+3 para notar emboscadas, +1 para leer planes) y se adelanta a la desgracia (+1 iniciativa), pero lo sobrenatural lo paraliza: desventaja contra el miedo" },
};
export const NOMBRES_PERSONALIDADES = Object.keys(PERSONALIDADES) as [string, ...string[]];

/** Efecto del carácter sobre una salvación contra el miedo (asustado, terror, pánico…): ventaja, desventaja o nada (si hay ambas, se anulan, como en 5e). */
export function modoMiedoDe(nombres: string[] | undefined): { ventaja: string | null; desventaja: string | null } {
  let ventaja: string | null = null, desventaja: string | null = null;
  for (const n of nombres ?? []) {
    const p = PERSONALIDADES[n.toLowerCase()];
    if (!p) continue;
    if (p.sinTerror || (p.miedo ?? 0) > 0) ventaja ??= `carácter ${n.toLowerCase()}`;
    if ((p.miedo ?? 0) < 0) desventaja ??= `carácter ${n.toLowerCase()}`;
  }
  return { ventaja: ventaja && !desventaja ? ventaja : null, desventaja: desventaja && !ventaja ? desventaja : null };
}
