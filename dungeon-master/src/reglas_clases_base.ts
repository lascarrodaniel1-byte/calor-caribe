// Interruptor de las mejoras de Artificiero y Druida de las partidas NUEVAS (docs/ARTIFICIERO.md, docs/DRUIDA.md; BALANCE §43 y §44b) y el concepto de «don arcano mágico» que comparten
// los pergaminos (docs/PERGAMINOS.md), el Artificiero y el Druida. Funciones puras. Sin `reglas_clases` (Partida y Personaje), todo sigue como era: `normalizarPartida` nunca lo activa.
//  · Artificiero: paquete inicial fijo de hechizos de protección y mejora (Piel de hierro y Vigor de ceniza) y, con el don arcano mágico, ingenio innato (+1 infusión activa, +1 uso de granada, ancla, pulso y torreta, +1 CD).
//  · Druida: elige sus hechizos iniciales en el formulario y, con el don arcano mágico, tiene dos espacios de conjuro de círculo 1 más.
//  · Artificiero de nivel alto: arma para el autómata (golpe más fuerte y golpe adicional).
/** Versión de estas reglas que reciben las partidas NUEVAS. */
export const VERSION_REGLAS_CLASES = 5; // 2: el Cazador de Brujas es competente en Trato con animales (pruebas.ts) · 3: Indómito del Mercenario (indomito_base.ts) · 4: Marca, filos y táctica del Cazador de Brujas (marca_caza_base.ts) · 5: Aura de coraje del Caballero Juramentado (aura.ts)
/** ¿Aplica este personaje o esta partida las mejoras de clase nuevas? */
export const reglasClasesNuevas = (x?: { reglas_clases?: number }): boolean => (x?.reglas_clases ?? 0) >= 1;
/** El don arcano MÁGICO de un personaje (`Personaje.don`, el que sale de tirar_don_arcano con un 20; el Hechicero lo guarda además en `magia.don`). */
export const tieneDonMagico = (p: { don?: string; clase?: string; magia?: { don?: boolean } }): boolean => p.don === "magico" || (p.clase === "Hechicero" && !!p.magia?.don);
/** ¿Cuenta aquí el beneficio de clase del don arcano mágico? (partida con las reglas nuevas y don mágico). */
export const donDeClase = (p: { don?: string; reglas_clases?: number }): boolean => reglasClasesNuevas(p) && p.don === "magico";
/** Hechizos fijos del Artificiero al crearse en una partida nueva: protección (+2 CA) y mejora (+2 FUE y ventaja en agarrar/empujar), ambos de círculo 1. */
export const PAQUETE_ARTIFICIERO: readonly string[] = ["Piel de hierro", "Vigor de ceniza"];
