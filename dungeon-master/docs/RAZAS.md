# Razas: reglas nuevas del Varg, atributos del Tritón, del Enano, del Elfo Marchito y del Nacido Pálido (`reglas_razas`)

**Propuesta a confirmar** (petición del dueño; las cifras exactas del Varg y la lectura de los atributos del Tritón son del motor). **Solo partidas nuevas.**

## El interruptor

`reglas_razas` vive en `Partida` y en `Personaje`, exactamente como `reglas_armadura`, `reglas_fama`, `reglas_caida` y `reglas_califa`:

- **Versiones** (`VERSION_REGLAS_RAZAS`, `versionRazas()`): **1** = Varg mejorado y Tritón (+2 CON, +1 FUE, −1 CAR); **2** = además el Enano de Karak-Dûm con +2 FUE, +1 SAB; **3** = además el Elfo Marchito (+2 DES, +1 INT) y el Nacido Pálido (+2 CAR, +1 INT). Cada cambio exige su versión mínima (`ATRIBUTOS_RAZA_NUEVOS[raza].desde`; las comprobaciones del Varg y el Tritón valen con ≥ 1, la del Enano exige ≥ 2, las del Elfo y el Pálido ≥ 3). Una partida creada con la versión 1 **no ve cambiar el Enano** (ni con la 2, el Elfo ni el Pálido), y `normalizarPartida` nunca sube la versión de una partida ya escrita. Se eligió un número de versión en el mismo interruptor (en vez de un campo nuevo) porque el patrón ya existe y el personaje lo hereda tal cual.
- Solo `nuevaPartida()` lo escribe (`src/razas_reglas.ts`, `VERSION_REGLAS_RAZAS`).
- Un personaje lo hereda de **su** partida al crearse (`guardar_personaje`); volver a guardar su ficha conserva lo que tenía. `normalizarPartida` solo lo copia a los personajes si la partida ya lo trae: **una partida empezada antes nunca lo recibe**.
- Sin él, el Varg y el Tritón son idénticos a los de siempre (`src/mundo.ts` no cambia: el texto de la raza que ve el prompt fijo y `consultar_reglas` es el de siempre). Los atributos finales de un personaje se calculan **una vez**, al crearlo, y se guardan sumados (el formulario los calcula y el DM los pasa a `guardar_personaje`); **nada se recalcula al cargar**, así que ningún personaje ya creado cambia.
- El formulario de la página (`DATOS_FORMULARIO`, `finales`, `textoFicha`, la ayuda de la raza) lleva las dos versiones y elige por `partida.reglas_razas`.

## Varg (con `reglas_razas`; no pierde nada de lo que tenía)

Atributos (+2 FUE, +1 CON) y velocidad (12 m) no cambian.

| Rasgo | Con las reglas nuevas | Antes |
|---|---|---|
| **Mordisco** | 1d6 + FUE perforante. Si impacta y hiere, el objetivo con sangre hace **salvación de CON contra 8 + competencia + mod. FUE**; si falla, queda con el estado **«hemorragia»** de siempre (−1 PV por asalto hasta detenerla). El motor tira y aplica (`src/varg.ts`, tras `atacar`). No sangran los no-muertos, constructos y criaturas sin sangre (la misma regla de los Cestos de sangre); si ya sangra, no se repite. | 1d6 + FUE, sin más |
| **Furia de la luna** | +2 al daño cuerpo a cuerpo; **+3 desde el nivel real 9; +4 desde el 13** (niveles reales fijos, sin `nvl()`). 1 minuto. **2 usos por descanso largo desde el nivel real 5** (1 antes). | +2, 1 uso |
| **Lamer heridas** (nuevo) | `usar_recurso {recurso: «Lamer heridas»}`. **Acción adicional**, 1 uso por descanso corto, no incapacitado. Se cura **1d8 + mod. CON + la mitad de su nivel (abajo)** y **cierra su propia hemorragia**. Si ya tiene todos los PV y no sangra, da error y no gasta el uso. | — |
| **Pelaje de invierno** (nuevo) | Resistencia a **todo** el daño de frío, mágico o no (el mismo mecanismo que la resistencia racial del Tritón: `perfilDePersonaje`). | — |
| **Rastreo** (nuevo) | Ventaja en **Supervivencia** al seguir un rastro (el motivo habla de rastro, huellas, pista, seguir, olor…) y, como siempre, en Percepción por olfato. **Rastro fresco:** si la prueba de rastreo (Supervivencia o Percepción por olfato) sale bien, el retorno lleva una nota para el DM: si lo que sigue pasó hace menos de un día, da al jugador una **pista concreta sin otra tirada** (hace cuánto, cuántos eran, si sangraba). Sin cambios en el Plano de la escena. | Ventaja solo en Percepción por olfato |

Dónde vive: datos y funciones puras en `src/razas_reglas.ts`; recursos en `src/recursos.ts` (`RECURSOS_VARG_NUEVO` sustituye a los de siempre); resistencias en `src/rasgos.ts`; bono de la Furia en `src/combate.ts`; ventajas y nota en `src/pruebas.ts`; Mordisco en `src/varg.ts` y `src/herramientas.ts`. Las reglas se consultan bajo demanda en `consultar_reglas {tema: «razas_clases»}`; **no** van en el prompt fijo (59.187 caracteres).

## Tritón de las Mareas (con `reglas_razas`)

**+2 CON, +1 FUE, −1 CAR** (total +2; antes +2 CON, +2 FUE, −1 CAR, total +3). **Propuesta a confirmar:** el dueño sintió que «+2 de FUE y CON es mucho para solo −1 de CAR» y no respondió explícitamente cómo repartirlo; esta lectura (quitar 1 de FUE, conservar +2 CON) es del motor. Alternativas a decidir: bajar la CON a +1 (más débil en PV) o dejar +1 FUE y +1 CON.

No cambian las subespecies, la sed, la piel ni el bonus de lluvia. Los Tritones ya creados conservan sus atributos.

## Enano de Karak-Dûm (con `reglas_razas` 2 o más)

**+2 FUE, +1 SAB** (total +3, como antes; antes +2 CON, +1 FUE). Decisión del usuario («que sean 2 de fuerza y +1 de sabiduría»), no una propuesta a confirmar. Solo partidas nuevas (versión 2): las de versión 1 y las anteriores siguen con +2 CON, +1 FUE, y los Enanos ya creados conservan los atributos que se guardaron sumados. No cambian la velocidad (7,5 m), la visión en la oscuridad, las runas de forja, el ojo de minero, la resistencia al veneno ni las competencias.

## Elfo Marchito y Nacido Pálido (con `reglas_razas` 3 o más)

Decisión del usuario, para que los bonos de las razas se repitan menos. **Elfo Marchito: +2 DES, +1 INT** (antes +2 DES, +1 SAB; su «Memoria larguísima» encaja con INT). **Nacido Pálido: +2 CAR, +1 INT** (antes +2 CAR, +1 DES; deja de parecerse al Draconiano, que sigue con +2 CAR, +1 DES). El total (+3) no cambia. Solo partidas nuevas (versión 3): las de versión 2 o menos conservan los de siempre y los personajes ya creados los atributos que se guardaron sumados. No cambia ningún rasgo. El Tritón sigue pendiente de decisión y no se toca.
