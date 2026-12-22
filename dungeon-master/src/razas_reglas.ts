// Reglas de raza nuevas (docs/RAZAS.md, docs/BALANCE.md §42; PROPUESTA A CONFIRMAR): mejora del Varg y ajuste de los atributos del Tritón de las Mareas.
// INTERRUPTOR POR PARTIDA `reglas_razas` (Partida y Personaje): solo `nuevaPartida` lo escribe y el personaje lo hereda de SU partida al crearse. Sin él, las dos razas
// son exactamente las de siempre (mundo.ts). Datos y funciones puras SIN dependencias del motor.
// Versiones: 1 = Varg mejorado + Tritón (+2 CON, +1 FUE, −1 CAR); 2 = además el Enano de Karak-Dûm con +2 FUE, +1 SAB (decisión del usuario). Cada cambio exige su versión mínima, así una partida
// escrita con 1 NO ve cambiar el Enano; 3 = además el Elfo Marchito (+2 DES, +1 INT) y el Nacido Pálido (+2 CAR, +1 INT), decisión del usuario; `nuevaPartida` escribe la última.
export const VERSION_REGLAS_RAZAS = 3;
export const reglasRazasNuevas = (x?: { reglas_razas?: number }): boolean => (x?.reglas_razas ?? 0) >= 1;
/** Versión de las reglas de raza que usa una partida o un personaje (0 = sin interruptor). Acepta un booleano (true = versión 1) para los llamadores que solo distinguen nuevas/antiguas. */
export const versionRazas = (x?: { reglas_razas?: number } | boolean | number): number => (x === true ? 1 : !x ? 0 : typeof x === "number" ? x : x.reglas_razas ?? 0);

export const RAZA_VARG = "Varg";
export const RAZA_TRITON = "Tritón de las Mareas";
export const RAZA_ENANO = "Enano de Karak-Dûm";
export const RAZA_ELFO = "Elfo Marchito";
export const RAZA_PALIDO = "Nacido Pálido";

/** Atributos de raza con las reglas nuevas (solo las razas que cambian), con la versión mínima de `reglas_razas` que los trae. El Tritón (v1): +2 CON, +1 FUE, −1 CAR (total +2; antes +2 CON, +2 FUE, −1 CAR). El Enano (v2): +2 FUE, +1 SAB (total +3 como antes; antes +2 CON, +1 FUE). El Elfo Marchito (v3): +2 DES, +1 INT (antes +1 SAB). El Nacido Pálido (v3): +2 CAR, +1 INT (antes +1 DES). */
export const ATRIBUTOS_RAZA_NUEVOS: Record<string, { desde: number; texto: string }> = { [RAZA_TRITON]: { desde: 1, texto: "+2 CON, +1 FUE, −1 CAR" }, [RAZA_ENANO]: { desde: 2, texto: "+2 FUE, +1 SAB" }, [RAZA_ELFO]: { desde: 3, texto: "+2 DES, +1 INT" }, [RAZA_PALIDO]: { desde: 3, texto: "+2 CAR, +1 INT" } };
/** El texto de atributos de una raza según la versión (o booleano) de la partida: el nuevo si la versión alcanza la mínima de esa raza; si no, el que se le pasa (el de mundo.ts). */
export const atributosDeRaza = (raza: string, antiguos: string, nuevas: boolean | number): string => { const a = ATRIBUTOS_RAZA_NUEVOS[raza]; return a && versionRazas(nuevas) >= a.desde ? a.texto : antiguos; };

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
export const rasgosDeRaza = (raza: string, antiguos: string[], nuevas: boolean | number): string[] => (versionRazas(nuevas) >= 1 ? RASGOS_RAZA_NUEVOS[raza] : undefined) ?? antiguos;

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

export const REGLAS_ENANO = `## Enano de Karak-Dûm (atributos con \`reglas_razas\` 2 o más; decisión del usuario)
- Atributos: +2 FUE, +1 SAB (total +3; antes +2 CON, +1 FUE). Las partidas de versión 1 y las anteriores conservan los de siempre, y los personajes ya creados los suyos. No cambia nada más del Enano.`;
export const REGLAS_ELFO_PALIDO = `## Elfo Marchito y Nacido Pálido (atributos con \`reglas_razas\` 3 o más; decisión del usuario)
- Elfo Marchito: +2 DES, +1 INT (antes +2 DES, +1 SAB). Nacido Pálido: +2 CAR, +1 INT (antes +2 CAR, +1 DES). Las partidas de versión 2 o menos conservan los de siempre, y los personajes ya creados los suyos. No cambia nada más de estas razas.`;
export const REGLAS_TRITON = `## Tritón de las Mareas (atributos con \`reglas_razas\`; propuesta a confirmar)
- Atributos: +2 CON, +1 FUE, −1 CAR (total +2; antes +2 CON, +2 FUE, −1 CAR). Los personajes ya creados conservan los suyos. No cambian las subespecies, la sed ni el bonus de lluvia.`;
