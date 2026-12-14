// Catálogo de armaduras con CA base (parte de BASES en equipo.ts). Datos puros, sin dependencias: los leen equipo.ts (botín y tiendas) y armadura_clase_base.ts (qué CA da cada una) sin cerrar ciclos de módulos.
export interface ArmaduraCatalogo {
  nombre: string;
  clase: "armadura";
  detalle: string;
  precio: number;
}

export const ARMADURAS_CATALOGO: ArmaduraCatalogo[] = [
  { nombre: "Armadura de cuero", clase: "armadura", detalle: "CA 11 + DES", precio: 10 },
  { nombre: "Cuero tachonado", clase: "armadura", detalle: "CA 12 + DES", precio: 45 },
  { nombre: "Armadura de escamas", clase: "armadura", detalle: "CA 14 + DES (máx. 2), desventaja en Sigilo", precio: 50 },
  { nombre: "Cota de mallas", clase: "armadura", detalle: "CA 16, FUE 13, desventaja en Sigilo", precio: 75 },
  { nombre: "Coraza", clase: "armadura", detalle: "CA 14 + DES (máx. 2)", precio: 400 },
  { nombre: "Armadura de placas", clase: "armadura", detalle: "CA 18, FUE 15, desventaja en Sigilo", precio: 1500 },
  { nombre: "Escudo", clase: "armadura", detalle: "+2 CA", precio: 10 },
];
