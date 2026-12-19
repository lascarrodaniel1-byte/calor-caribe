// Reglas de raza nuevas (docs/RAZAS.md, docs/BALANCE.md §42; PROPUESTA A CONFIRMAR): mejora del Varg y ajuste de los atributos del Tritón de las Mareas.
// INTERRUPTOR POR PARTIDA `reglas_razas` (Partida y Personaje): solo `nuevaPartida` lo escribe y el personaje lo hereda de SU partida al crearse. Sin él, las dos razas
// son exactamente las de siempre (mundo.ts). Datos y funciones puras SIN dependencias del motor.
export const VERSION_REGLAS_RAZAS = 1;
export const reglasRazasNuevas = (x?: { reglas_razas?: number }): boolean => (x?.reglas_razas ?? 0) >= 1;

export const RAZA_VARG = "Varg";
export const RAZA_TRITON = "Tritón de las Mareas";

/** Atributos de raza con las reglas nuevas (solo las razas que cambian). El Tritón: +2 CON, +1 FUE, −1 CAR (total +2; antes +2 CON, +2 FUE, −1 CAR). */
export const ATRIBUTOS_RAZA_NUEVOS: Record<string, string> = { [RAZA_TRITON]: "+2 CON, +1 FUE, −1 CAR" };
/** El texto de atributos de una raza: el de las reglas nuevas si la partida las trae y la raza cambia; si no, el que se le pasa (el de mundo.ts). */
export const atributosDeRaza = (raza: string, antiguos: string, nuevas: boolean): string => (nuevas ? ATRIBUTOS_RAZA_NUEVOS[raza] : undefined) ?? antiguos;

/** Rasgos del Varg con las reglas nuevas (los de siempre, ampliados): lo que ven el formulario y la ayuda de la raza en una partida nueva. */
export const RASGOS_RAZA_NUEVOS: Record<string, string[]> = {
  [RAZA_VARG]: [
    "Velocidad 12 m (zancada de lobo)",
    "Olfato de lobo: ventaja en Percepción basada en el olfato",
    "Rastreo: ventaja en Supervivencia al seguir un rastro; «Rastro fresco»: con el olfato, una pista concreta (cuánto hace, cuántos eran, si sangraba) si pasó hace menos de un día",
    "Mordisco: 1d6 + FUE perforante; si hiere, el objetivo con sangre hace salvación de CON (CD 8 + competencia + FUE) o sangra (hemorragia)",
    "Furia de la luna: +2 al daño cuerpo a cuerpo (+3 desde el nivel 9, +4 desde el 13) durante 1 minuto; una vez por descanso largo (dos desde el nivel 5)",
    "Lamer heridas: acción adicional, una vez por descanso corto: se cura 1d8 + CON + la mitad de su nivel y cierra su hemorragia",
    "Pelaje de invierno: resistencia al daño de frío (mágico o no)",
  ],
};
export const rasgosDeRaza = (raza: string, antiguos: string[], nuevas: boolean): string[] => (nuevas ? RASGOS_RAZA_NUEVOS[raza] : undefined) ?? antiguos;

// ---- Varg: Furia de la luna que escala (niveles REALES fijos, sin nvl())
export const NOMBRE_FURIA_LUNA = "Furia de la luna";
/** Bono al daño cuerpo a cuerpo de la Furia de la luna: +2; +3 desde el nivel real 9; +4 desde el 13. */
export const BONO_FURIA_LUNA = [{ desde: 1, bono: 2 }, { desde: 9, bono: 3 }, { desde: 13, bono: 4 }] as const;
export const bonoFuriaLuna = (p: { nivel: number; reglas_razas?: number }): number => (reglasRazasNuevas(p) ? [...BONO_FURIA_LUNA].reverse().find((x) => p.nivel >= x.desde)!.bono : 2);
/** Usos por descanso largo: 2 desde el nivel real 5 (1 antes). */
export const NIVEL_FURIA_LUNA_2 = 5;
export const usosFuriaLuna = (p: { nivel: number }): number => (p.nivel >= NIVEL_FURIA_LUNA_2 ? 2 : 1);

// ---- Varg: Lamer heridas (acción adicional, 1 por descanso corto): 1d8 + mod. CON + nivel/2 (abajo) y cierra su hemorragia
export const NOMBRE_LAMER = "Lamer heridas";
export const DADO_LAMER = "1d8";
export const curaLamerFija = (p: { nivel: number }, modCon: number): number => modCon + Math.floor(p.nivel / 2);

// ---- Varg: Mordisco con hemorragia (salvación de CON contra 8 + competencia + mod. FUE)
export const ARMA_MORDISCO_VARG = /^mordisco$/;

// ---- Varg: Pelaje de invierno (resistencia al daño de frío, mágico o no) y rastreo
export const MOTIVO_PELAJE = "Pelaje de invierno: resistencia al frío del Varg";
const RASTREO = /\b(rastr|huell|pista|segui|persegu|olfate|husme|olor|huel)/;
/** Supervivencia para seguir un rastro (el motivo habla de rastro, huellas, pista, seguir, olor…): ventaja con las reglas nuevas. */
export const rastreaPorSupervivencia = (habilidad: string | undefined, motivoSinTildes: string): boolean => habilidad === "supervivencia" && RASTREO.test(motivoSinTildes);
/** Rastro fresco: al rastrear con el olfato, el DM recibe la nota para dar una pista concreta sin tirada extra. */
export const esRastreo = (habilidad: string | undefined, motivoSinTildes: string): boolean => (habilidad === "supervivencia" || habilidad === "percepcion") && RASTREO.test(motivoSinTildes);
export const NOTA_RASTRO_FRESCO = "Rastro fresco (Varg): si quien pasó lo hizo hace menos de un día, dale al jugador una pista concreta sin otra tirada: hace cuánto pasó, cuántos eran y si sangraba o iba herido.";

/** Líneas de «rasgos que decide y narra el DM» del Varg con las reglas nuevas (rasgos.ts). */
export const RASGOS_VARG_NUEVOS = [
  "Mordisco (atacar con arma «Mordisco»: 1d6 + FUE perforante sin pasar dano; si hiere, el objetivo con sangre hace salvación de CON o sangra: hemorragia; lo tira y lo aplica el motor)",
  "Olfato de lobo (ventaja en Percepción si el motivo habla de olfato/rastro) y rastreo (ventaja en Supervivencia al seguir un rastro; «Rastro fresco»: la prueba te deja una nota para dar una pista concreta si pasó hace menos de un día)",
  "Furia de la luna (usar_recurso: +2 al daño cuerpo a cuerpo 10 asaltos; +3 desde el nivel 9, +4 desde el 13; 2 usos desde el nivel 5)",
  "Lamer heridas (usar_recurso, acción adicional, 1 por descanso corto: 1d8 + CON + mitad del nivel y cierra su hemorragia) y Pelaje de invierno (resistencia al daño de frío, mágico o no; con tipo_dano: \"frío\" en modificar_personaje)",
];

export const REGLAS_VARG = `## Varg (reglas de raza nuevas, solo partidas con \`reglas_razas\`; propuesta a confirmar)
- Atributos y velocidad: como siempre (+2 FUE, +1 CON; 12 m). Conserva Olfato de lobo, Mordisco y Furia de la luna.
- Mordisco con hemorragia: si el Mordisco (atacar {arma: «Mordisco»}) impacta y hiere, el objetivo con sangre hace salvación de CON contra 8 + competencia + mod. FUE; si falla, queda con «hemorragia» (1 PV por asalto hasta detenerla). El motor lo tira y lo aplica solo; no sangran los no-muertos, constructos ni criaturas sin sangre.
- Furia de la luna: +2 al daño cuerpo a cuerpo; +3 desde el nivel 9 y +4 desde el 13 (niveles reales). 1 minuto. 1 uso por descanso largo; 2 desde el nivel 5.
- Lamer heridas (usar_recurso {recurso: «Lamer heridas»}, acción adicional, 1 por descanso corto, no incapacitado): se cura ${DADO_LAMER} + mod. CON + la mitad de su nivel (abajo) y cierra su propia hemorragia. No hace nada si ya está sano y no sangra (no gasta el uso).
- Pelaje de invierno: resistencia a todo el daño de frío, mágico o no (el motor la aplica solo).
- Rastreo: ventaja en Supervivencia al seguir un rastro y, como siempre, en Percepción por olfato. Rastro fresco: la prueba de rastreo del Varg deja una nota al DM; si lo que sigue pasó hace menos de un día, da una pista concreta sin otra tirada (hace cuánto, cuántos eran, si sangraba).`;

export const REGLAS_TRITON = `## Tritón de las Mareas (atributos con \`reglas_razas\`; propuesta a confirmar)
- Atributos: +2 CON, +1 FUE, −1 CAR (total +2; antes +2 CON, +2 FUE, −1 CAR). Los personajes ya creados conservan los suyos. No cambian las subespecies, la sed ni el bonus de lluvia.`;
