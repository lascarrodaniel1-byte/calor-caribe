# Fuerza mermada (`reglas_fuerza` 1)

Pérdida **temporal** de puntos de Fuerza en los personajes jugadores de las partidas nuevas. El interruptor solo lo escribe
`nuevaPartida()`; sin él no cambia nada. Código: `src/fuerza_base.ts` (causas y cifras) y `src/fuerza.ts` (avisos y desmayo).
Pruebas: `tests/motor/t-fuerza-mermada.ts` y `tests/ui/fuerza.mjs`.

Se guarda como cifra con su causa (`mermada`); la puntuación base (`atributos.fue`) no se toca nunca: `valor(p, "fue")` la resta.
No es la `anemia` ni el `sangrado` antiguos que `migrarHeridas` borra.

## Pérdidas
| Causa | Cuánto |
|---|---|
| Hemorragia | 1 por cada 3 asaltos sangrando; el contador se conserva entre avances y se reinicia al detenerla. Tope de 6 por esta causa (un salto largo de asaltos ya mata por PV). |
| Debilitado | 1 cada vez que se sufre, también al renovarse; como mucho una vez por asalto (fuera de combate, por instante del reloj). |
| Drenaje | Los dados de `drena_fuerza` de una habilidad de criatura. |
| Famélico / deshidratado | 1 por cada día completo en el estado (por separado). |
| Enfermedad grave / crítica | 2 / 4 mientras dure; no se acumula. |

La merma nunca deja la Fuerza por debajo de 1. Excepciones: la furia que contiene la sangre del Berserker (desde que la tiene) y la
Sangre fría del Flagelante evitan la pérdida por sangrado. Un muerto no la sufre. Ni criaturas, ni PNJ, ni invocados.

### Criaturas y venenos
Ninguna entrada del bestiario usa hoy `drena_fuerza`. Lo que ya hablaba de debilitar o quitar fuerza:
- **Vaerth**, «Robar esencia» (1d4; «Arrancar el rostro», 2d4): ya quita la característica más alta (`robado`), que puede ser la
  Fuerza. Sigue igual; si es FUE, cuenta para el límite.
- **La Madre**, «Hambre ajena»: pone «debilitado», así que cuesta 1 punto.
- Ningún veneno habla de Fuerza.

## Límite
Habiendo perdido Fuerza, con FUE efectiva 3 o menos: **«inconsciente (sin fuerzas)»**. Es una causa propia: no muere, no hace
salvaciones contra muerte, despierta al pasar de 3 y no borra otros motivos de inconsciencia. Una FUE base de 3 sin pérdida alguna no tumba.

## Recuperación
- Cortar la hemorragia no devuelve nada.
- Descanso corto: +1. Descanso largo: todo, salvo lo de un hambre o una sed que sigan activas. La enfermedad, al curarse.
- Sangrando no se recupera.
- `pasar_tiempo`: reposo o enfermería valen como descanso largo; precario, +1 por día; esfuerzo, nada.
- La magia curativa y las curas de estado **no** devuelven Fuerza (decisión por defecto).

## Presentación
Ficha «FUE 16 → 13 (hemorragia)», pulsable; aviso al perder, al recuperar y a 1-2 puntos de caer. El DM lo conoce por los avisos y por
`consultar_reglas` («descansos» y «estados»); el prompt fijo no crece. Si `atacar` llega con el modificador de daño de antes de la
pérdida, el motor lo corrige. Volver a guardar la ficha copiando la cifra mermada no la convierte en base.
