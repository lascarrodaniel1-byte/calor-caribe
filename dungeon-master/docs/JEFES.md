# Jefes parlantes: plantilla `trato`

Un jefe parlante es una criatura del bestiario con el campo opcional `trato` (tipo `Trato` en `src/bestiario.ts`). Los datos viven en `src/tratos_datos.ts` (sin imports en tiempo de ejecución, para no crear ciclos) y la lógica en `src/trato.ts`.

## Campos

- `rol`, `habla` (idiomas; `mudo` y `portavoz` si no habla él), `voz` (≤ 350 car.), `quiere` (≤ 150 car., público), `ofrece`, `noPerdona`.
- `secreto`: lo único que puede nombrar secretos. El resto del trato es contenido que el DM puede decir en voz alta.
- `peldanos`: actitudes de menos a más hostil, cada una con su indicación.
- `fases`: tramos de PV (`hasta`) con su voz propia. Al cruzar un umbral menor de 100 el motor avisa una vez (`avisarFases`, `j.fasesAvisadas`).
- `conPJ`, `reacciones` y `dichos`: semillas por situación (apertura, oferta, amenaza, sorpresa, rendición, muerte; al menos 3 cada una), opcionalmente por fase o peldaño.

## Cómo se usa

- `pnj {nombre}` con el nombre del jefe rellena rol, voz y deseo desde la ficha y muestra 2 o 3 semillas sin usar de su fase y peldaño. Una semilla cuenta como usada si el `dijo` repite al menos dos tercios de sus palabras de 4 o más letras; el DM debe parafrasear, no leerlas.
- La ficha de escena (`fichaCriatura(c, false)`) es compacta: sin descripción, trasfondo, política ni botín. Esos datos salen en el primer asalto y en `consultar_reglas {tema: "criatura", nombre}`. Sin combate la ficha completa se sigue dando cada turno (ver puntos dudosos).
- El códice de los jugadores no lee `trato` (`src/codice.ts`); `saber.ts` solo recibe capas públicas.

## Cómo añadir un jefe

1. Añade su entrada en `TRATOS` (`src/tratos_datos.ts`) con el nombre exacto de la criatura.
2. Añade alias en el bestiario si el DM lo nombra de varias formas.
3. Añade acciones legendarias como habilidades y la línea «N acciones legendarias por ronda (…)» en `rasgos`; los rasgos nuevos no deben coincidir con `delata` de `saber.ts`.
4. Amplía `tests/motor/t-trato.ts` (completitud, fuga de secretos, fases).

## Estado por tandas

- **Tanda 1 (hecha):** El Juez Sin Ojos, Ysolde, la Madre de los Hambrientos (muda: habla por un ghul portavoz y los Devotos; es una excepción documentada a «los ghuls no hablan») y Vaskar (habla como lobo, bestial y cortés).
- **Cuarto regente (hecho; solo con `reglas_califa`):** Khosrau I, «el Alma Inmortal», califa del Califato zhalsemenida (`docs/REGENTES.md`, BALANCE §40). Habla Común; voz de monarca sereno y cortés («amigo mío», hospitalidad antes que negocio, nunca amenaza: constata); 4 peldaños (Audiencia, Tasación, Orden, Acero) y 2 fases (Audiencia; Espada y elementos a ≤ 50 % de PV, con el segundo golem). Acciones: alfanje ×2 (+10, 2d8+5), Invocar golem elemental (recarga 5-6; varía el elemento: fuego, agua y aire con las fichas de Elemental, tierra con el Golem de piedra; entra a la mitad de sus PV), Atar a un djinn y Ordenar al djinn (acción adicional), Remolino de acero (DES CD 17, 5d8 cortante, recarga 5-6), Látigo del oficio (técnica de los cazadores de brujas: DES CD 17, apresado, recarga 5-6), Segundo golem (fase II), 2 legendarias (Tajo del califa, Orden muda) y la reacción Réplica del alfanje. Ṣalāḥ ad-Dīn es su **título dinástico** (decisión del dueño: el califa del lore público es él; Khosrau es su nombre propio; solo se dice bajo demanda con el interruptor). Su `secreto` es una sola línea prudente: **PROPUESTA A CONFIRMAR** (el título «el alma inmortal» es público; la naturaleza de su inmortalidad está por definir). Su ficha va marcada `soloConCalifa` (el bestiario del grupo no lo cuenta sin el interruptor) y el códice lo trata como a los demás jefes (aparece al conocerlo; nunca lee su `trato`).
- **Tanda 2:** Kharoth, Ilvara, Vaerth, Hugin y Munin.
- **Tanda 3:** el Lich, el Djinn y otros.

Balance y números de las acciones: `docs/BALANCE.md` §37 (y §40 para el Califa).
