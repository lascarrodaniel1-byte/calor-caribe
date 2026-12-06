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
  torpeza?: number;
  nota: string;
}

/** Rasgos de carácter que pesan en el combate. */
export const PERSONALIDADES: Record<string, Personalidad> = {
  arrogante: { deteccion: -4, lectura: -4, iniciativa: 0, presion: 0, sinTerror: true, nota: "subestima a todos: −4 para notar emboscadas y leer planes; no se achanta ante monstruos" },
  confiado: { deteccion: -2, lectura: -2, iniciativa: 0, presion: 0, nota: "baja la guardia: −2 para notar emboscadas y leer planes" },
  impulsivo: { deteccion: 0, lectura: -3, iniciativa: 2, presion: 0, nota: "+2 iniciativa, pero cae en fintas y trampas (−3 para leer planes)" },
  temerario: { deteccion: 0, lectura: 0, iniciativa: 1, presion: 0, sinTerror: true, torpeza: 1, nota: "+1 iniciativa y sin miedo a los monstruos, pero se lanza sin cubrirse (una torpeza más)" },
  prudente: { deteccion: 2, lectura: 2, iniciativa: -1, presion: 0, nota: "+2 para notar emboscadas y leer planes, −1 iniciativa" },
  calculador: { deteccion: 1, lectura: 3, iniciativa: -1, presion: 0, nota: "+3 para leer planes, +1 para notar emboscadas, −1 iniciativa" },
  paranoico: { deteccion: 4, lectura: 2, iniciativa: 0, presion: 1, nota: "+4 para notar emboscadas, +2 para leer planes, pero siempre tenso (una presión más)" },
  sereno: { deteccion: 0, lectura: 1, iniciativa: 0, presion: -1, miedo: 1, nota: "una presión menos y +1 para leer planes; ventaja en las salvaciones contra el miedo" },
  cobarde: { deteccion: 2, lectura: 0, iniciativa: 0, presion: 1, miedo: -1, nota: "siempre buscando el peligro (+2 para notar emboscadas), pero los nervios lo comen (una presión más) y tiene desventaja en las salvaciones contra el miedo" },
  fanatico: { deteccion: -1, lectura: -2, iniciativa: 0, presion: -1, sinTerror: true, nota: "su fe no conoce el miedo (una presión menos, sin terror), pero no ve más allá (−1 y −2)" },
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
