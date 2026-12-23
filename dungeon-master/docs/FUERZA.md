# Fuerza mermada (`reglas_fuerza` 2)

Pérdida **temporal** de puntos de Fuerza en los personajes jugadores de las partidas nuevas. El interruptor solo lo escribe
`nuevaPartida()`; sin él no cambia nada. Código: `src/fuerza_base.ts` (causas y cifras), `src/fuerza.ts` (avisos y desmayo) y
`drenajeDeAtaque` en `src/estados.ts`. Pruebas: `tests/motor/t-fuerza-estado.ts` (versión 2), `tests/motor/t-fuerza-mermada.ts`
(versión 1) y `tests/ui/fuerza.mjs`.

La puntuación base (`atributos.fue`) no se toca nunca: `valor(p, "fue")` resta la merma. No es la `anemia` ni el `sangrado`
antiguos que `migrarHeridas` borra.

## La regla: todo va con su estado
Toda pérdida va ligada a un estado visible en la ficha y **desaparece por completo en cuanto ese estado se quita**, por la vía que
sea (vendaje, Medicina, curación mágica, Sangre de Santo, Esencia Clara, Cuidados de estado, descanso, comer o beber, curar la
enfermedad, `condicion` quitar, `modificar_personaje`, fin de su duración, fin del combate, corrección o importación).

Se garantiza por construcción: lo guardado (`mermada`) **solo cuenta mientras su estado está puesto** (`causasMerma`), y
`purgarMerma` borra la cifra huérfana tras cada herramienta y al cargar la partida, para que volver a sufrir el estado empiece de
cero. Cambiar el texto de una condición o renovarla no pierde ni duplica la merma.

| Estado | Cuánto | Al quitarse |
|---|---|---|
| `hemorragia` | 1 por cada 3 asaltos sangrando (tope 6) | vuelve toda y el contador se pone a cero |
| `debilitado` | 1 mientras dure (derivado; renovarlo no suma) | vuelve |
| `famélico` / `deshidratado` | 1 por cada día completo en el estado (por separado) | vuelve toda |
| `enfermedad grave:` / `crítica:` | 2 / 4 (derivado; no se acumula) | vuelve |
| `fuerza drenada` | los puntos drenados (se suman; un solo estado) | vuelve toda |

La Fuerza efectiva nunca baja de 1. La furia que contiene la sangre del Berserker y la Sangre fría del Flagelante evitan la pérdida
por sangrado. Un muerto no la sufre. Ni criaturas, ni PNJ, ni invocados. La característica que roba Vaerth (`robado`) es otra
mecánica y no cambia: vuelve al morir Vaerth y cuenta para el límite.

Quitar `famélico` o `deshidratado` a mano sin dar de comer ni beber no sirve mientras corra el reloj: `sustento` repone el estado
en el acto, y con él sigue la merma.

## Drenaje de Fuerza
Lo aplica el programa en `atacar` cuando la criatura **hiere** (daño mayor que 0) a un personaje con ese ataque de su ficha
(campo `drenaje` del bestiario). Salvación de CON para evitarlo; **una sola salvación por asalto y víctima**.

| Criatura | Ataque | Pérdida | CD | De dónde sale la CD |
|---|---|---|---|---|
| Banshee del Velo | Toque marchito | 1d4 | 13 | la de su Lamento |
| Lich | Toque gélido | 1d4 | 17 | la de su propio Toque gélido |
| Wendigo | Mordisco | 1d4 | 15 | la de sus habilidades |
| Ghul de las fosas | Mordisco | 1 | 10 | la de su Toque paralizante |

El Wendigo tiene Garras (x2) y Mordisco: drena el mordisco, el ataque con el que se alimenta. El texto del bestiario solo lo
menciona en partidas con la regla. Una criatura inventada por el DM no drena. Un PNJ del combate con ficha de criatura
(`pnj[].criatura`) drena igual que ella.

## Límite
Habiendo perdido Fuerza, con FUE efectiva 3 o menos: **«inconsciente (sin fuerzas)»**. Es una causa propia: no muere, no hace
salvaciones contra muerte, despierta al pasar de 3 y no borra otros motivos de inconsciencia. Una FUE base de 3 sin pérdida alguna
no tumba.

## Descansos
- El **largo** quita los estados que ya quitaba y además `fuerza drenada`; con ellos se va su merma. Lo demás (hemorragia, hambre,
  sed, enfermedad, un debilitado sin plazo) sigue mientras siga el estado.
- El **corto** devuelve 1 punto del drenaje mientras siga el estado; al devolver el último, se va.
- `pasar_tiempo`: reposo o enfermería valen como descanso largo; precario, como un corto por día.
- Sangrando no se recupera nada descansando.

## Presentación
Ficha «FUE 16 → 13 (hemorragia)», pulsable; aviso al perder, al recuperar y a 1-2 puntos de caer. El DM lo conoce por los avisos y por
`consultar_reglas` («descansos», «estados», «criatura»); el prompt fijo no crece. Si `atacar` llega con el modificador de daño de
antes de la pérdida, el motor lo corrige. Volver a guardar la ficha copiando la cifra mermada no la convierte en base.

## Versión 1 (partidas ya empezadas con ella)
No cambian: la merma se guarda con su causa y no depende del estado (cortar la hemorragia no devuelve nada; se recupera
descansando, +1 el corto y todo el largo; «debilitado» cuesta 1 cada vez que se sufre) y ninguna criatura drena.
