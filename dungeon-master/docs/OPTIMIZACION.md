# Optimización del consumo del DM («usos» por turno)

**Encargo.** Que el DM use los menos usos posibles por turno sin perder calidad narrativa ni fiabilidad: los turnos siguen llamando a las herramientas del motor, no se baja el nivel del modelo de narración y no se quita ninguna herramienta.

**Conclusión corta.** El diseño ya estaba bastante afinado (repaso solo con pistas, resúmenes y repaso en «quick», fichas abreviadas por turnos, criaturas repetidas una sola vez, prompt recortado por clases y artes). La medición dice que **~83 % de lo que se envía en cada turno es el bloque fijo de instrucciones** y que las llamadas auxiliares (repaso, resúmenes) pesan menos del 5 % del coste ponderado. Se aplicó **un** cambio seguro con ganancia real (catálogo de acciones por clases de la mesa: −4,1 % de entrada por turno, sin cambiar el número de llamadas) y el resto se deja documentado como descartado o como **propuesta a confirmar**.

## 1. Método y supuestos

- Medido con el mock de la interfaz (`tests/ui/mock.js`, fixture `partida-mesa.json`) y un envoltorio de `sample` que clasifica cada llamada (narración, repaso, resumen, red de seguridad) y registra caracteres de entrada/salida. Scripts en el directorio de trabajo de la sesión (`…/scratchpad/optim/medir.mjs`, `resumen.mjs`, `f0-*.ts`); no se añaden al repositorio salvo la línea nueva de `tests/auditoria/entrada-dm.ts`.
- Escenarios (12 turnos cada uno, un jugador actuando, un compañero ausente llevado por el DM): **exploración** (pruebas cada dos turnos, 3 turnos con «pista» de repaso forzada), **diálogo** (solo narración), **combate** (Ogro + 2 Hambrientos, bloque de turnos de combate, `atacar` cada turno).
- Tokens ≈ caracteres / 4 (aproximación; el español real da algo más de tokens por carácter, pero la proporción entre partes se mantiene).
- Coste relativo por nivel: **quick : default : complex = 1 : 3 : 5** (supuesto: proporción de precios de los tres tamaños de modelo; el consumo real de cuota depende del plan y no se puede medir desde la página). El nivel por defecto de la página es «quick» y solo cambia si el dueño fija `mesa/config`.
- Limitación: el mock no reproduce las **rondas de herramientas** dentro de una llamada a `sample` (el modelo llama a `motor`, recibe resultados y sigue). Cada ronda reenvía el contexto (normalmente servido desde la caché de prompt del proveedor). Eso no se puede medir desde el cliente; por eso las cifras son «por ronda».

## 2. Dónde se iba el consumo (turno típico de exploración, turno 12; ordenado)

| # | Parte | Caracteres | ≈ tokens | % de la entrada |
|---|---|---:|---:|---:|
| 1 | `sistemaWeb()` de la mesa (reglas del DM; completo = 67.231 car. / 16.808 tok, el típico de esta mesa ≈ 48.300) | 48.300 | 12.100 | 49,5 % |
| 2 | Catálogo compacto de las 88 acciones (`catalogoCompacto`; firmas 15.481 + descripciones de una frase 13.294) | 29.035 | 7.260 | 29,8 % |
| 3 | `estadoParaDM` (explor. 9.475; combate con 3 criaturas 10.985; combate 5 criaturas ≈ 12.000) | 9.475 | 2.370 | 9,7 % |
| 4 | Historial viajando (≈ 9-12 mensajes: narración de los turnos aún sin resumir; los 4 últimos enteros) | 5.018 | 1.250 | 5,1 % |
| 5 | `INSTRUCCIONES_WEB` + `REGLAS_SECUENCIA` (cómo funciona la mesa) | 3.563 | 890 | 3,7 % |
| 6 | Control de ausentes («personajes llevados por el DM») | 956 | 240 | 1,0 % |
| 7 | Crónica + anales + situación + detalles (tras 12 turnos, con el mock) | 680 | 170 | 0,7 % |
| 8 | Frases ya usadas (hasta 30 × 140 car. en partidas largas) | 399 | 100 | 0,4 % |
| 9 | Acciones nuevas + bloque de turnos | 87-630 | 20-160 | <0,7 % |
| — | Esquema de herramienta realmente enviado (`motor`, una sola con enum de 90 nombres; **no** se envían los 88 esquemas JSON, que sumarían 94.730 car. ≈ 23.700 tok) | 1.648 | 412 | aparte |
| — | Salida de la narración (límite ~120 palabras por jugador) | ≈ 770 | ≈ 190 | aparte |

Total de entrada del turno 12 (antes): **97.550 car. ≈ 24.400 tok**; de ellos, el bloque fijo de instrucciones (filas 1, 2 y 5) es 80.921 car. (83 %).

### Llamadas a `sample` por turno (todas las rutas)

| Ruta | Dónde | Nivel | Cuándo | Entrada media | Notas |
|---|---|---|---|---:|---|
| Narración con herramientas | `narrarTurno` | `nivelAhora()` (mesa/local, por defecto «quick») | 1 por turno | 93.400 car. (≈ 23.400 tok) | varias rondas internas |
| Red de seguridad `promptNarrar` | tras narración vacía | el mismo nivel que la narración | solo si el texto sale < 15 car. | ≈ 10-12 K car. (sin instrucciones ni catálogo) | sin herramientas |
| Repaso | tras guardar | «quick» fijo (`repaso: true`) | solo si `pistasDeRepaso` ≠ vacío y la casilla está marcada | 10.300 car. (≈ 2.600 tok) | tope duro de 40 s |
| Resumen/compactación `compactarDiario` | segundo plano | «quick», `cache: false` | al pasar de 8 turnos sin resumir; resume todos menos 4 → 1 cada ~5 turnos | 7.600 car. (≈ 1.900 tok) | salida ≈ 500 car. |
| `fundirDetalles` | dentro de la compactación | «quick» | solo si hay > 120 detalles | pequeña | rara |
| `fundirAnales` | dentro de la compactación | «quick» | solo si los anales pasan de 9.000 car. | pequeña | rara |

Llamadas por turno medidas (12 turnos): diálogo **1,17** (12 narraciones + 2 resúmenes), combate **1,17**, exploración **1,42** (con 3 repasos forzados en 12 turnos: 25 % de turnos, caso desfavorable). Ninguna ruta auxiliar usa «default» ni «complex» por error: la red de seguridad usa el nivel de la narración a propósito (es la misma narración, no un trabajo auxiliar).

### Coste ponderado por turno (1 ronda, `quick`=1)

| Concepto | Tokens ponderados por turno |
|---|---:|
| Narración (entrada ≈ 23.400 + salida ≈ 190 ×~4 por ser salida) | ≈ 24.200 |
| Resumen amortizado (1.900 + 125×4) / ~5,5 turnos | ≈ 440 |
| Repaso (2.600 × tasa; 0-25 %) | 0 – 650 |
| **Narración como % del total** | **≈ 96-98 %** |

Con nivel «default» la narración pesa ×3 y las llamadas auxiliares (siempre «quick») bajan a ≈ 1 %: **todo el consumo es la narración, y dentro de ella el bloque fijo.**

## 3. Lo aplicado

### Bloque 1: catálogo de acciones según las clases de la mesa (`src/prompt-web.ts`, `web/artifact.template.html`, `tests/motor/t-catalogo-clases.ts`)

`sistemaWeb()` ya omitía las reglas de las clases que no están en la mesa (con una línea que remite a `consultar_reglas {tema: "clase"}`), pero el catálogo seguía describiendo las 88 acciones. Ahora `catalogoCompacto(clases?)` hace lo mismo con las **22 acciones exclusivas de clase** de seis clases (Flagelante, Barbero-Cirujano, Segador, Degollador, Cazador de Brujas, Caballero Juramentado; la descripción de cada una empieza por su clase): si la clase no está en la mesa, su línea (firma con enums + descripción) no va y sus nombres salen en una sola línea con el modo de leer el esquema (`consultar_reglas {tema: "accion", nombre}`). Siguen siempre las del Hechicero (la magia la puede despertar cualquiera), `estilo_combate`, `usar_recurso`, `arte_marcial`, y todas las generales.

- Misma regla de selección que `sistemaWeb` (`clasesEnMesa()`: con alguien aún sin ficha o sin personajes, van todas), así que el prefijo solo cambia cuando cambia la composición de la mesa, que ya lo cambiaba.
- Sin argumento el catálogo es **idéntico al de antes** (completo); no se toca ningún esquema, descripción ni el enum de la herramienta `motor` (los 90 nombres siguen siendo válidos).
- Prueba nueva: 34 comprobaciones (completo sin argumento; cada acción del mapa existe y su descripción nombra a la clase; ninguna duplicada; las de clases ausentes salen por nombre y las presentes con línea; todas las herramientas alcanzables; orden de clases irrelevante; `consultar_reglas accion` funciona con una omitida; la página pasa las clases).

| Medida (mock, 12 turnos) | Antes | Después | Δ |
|---|---:|---:|---:|
| Catálogo (fixture: 3 clases) | 29.035 car. | 25.221 car. | −13 % |
| Entrada media de la narración, exploración | 93.439 car. (≈ 23.360 tok) | 89.625 car. (≈ 22.406 tok) | **−4,1 %** |
| Entrada media, diálogo | 93.398 | 89.584 | −4,1 % |
| Entrada media, combate (3 criaturas) | 94.498 | 90.684 | −4,0 % |
| Llamadas por turno (exploración / diálogo / combate) | 17/12 · 14/12 · 14/12 | idénticas | 0 |
| Mesa típica de 3 clases con Flagelante (`entrada-dm.ts`) | 29.035 | 24.883 | −4.152 car. (≈ −1.040 tok) |
| Mesa de una sola clase | 29.035 | 24.222 | −4.813 car. (≈ −1.200 tok) |

Prompt fijo `sistemaWeb()`: **sin cambios** (67.231 car., umbral 67.600 de `t-prompt`/`t-rampa`); los umbrales no se tocan.

## 4. Ideas evaluadas y descartadas (con la medición que lo justifica)

| Idea | Veredicto | Razón medida |
|---|---|---|
| (a) Repaso solo cuando haga falta | **Ya estaba hecho** | `pistasDeRepaso` vacío → sin segunda llamada (`narrarTurno`, `pistas.length`); además se omite si la casilla «Repaso» está desmarcada o el turno se cortó. Cuando se lanza no lleva instrucciones ni catálogo (10.300 car.). |
| (a’) Reducir el estado del repaso (sin criaturas completas, regentes, plano…) | Descartado | Ahorra ≈ 1.300 tok en «quick» **solo** cuando el repaso se lanza: < 0,5 % del coste por turno incluso con repaso en el 25 % de turnos; toca la red de seguridad del registro. |
| (a’’) Afinar las expresiones regulares de las pistas (p. ej. «da», «toma», «coge», «herido») | Propuesta (§5) | Es donde más repasos innecesarios nacen, pero cualquier recorte puede dejar sin registrar un cambio real; hace falta medir la tasa real (`consumo/` con `repaso: true`). |
| (b) Compactar menos veces con lotes mayores | Descartado | Una compactación cuesta ≈ 1.900 tok «quick» cada ~5,5 turnos (≈ 350/turno). Dejar más turnos sin resumir cuesta en la narración (nivel del DM) unos 330 tok **por turno extra y por turno de partida**: el punto actual (compactar a 9, quedan 4) está en el óptimo; subirlo sube el coste. Bajarlo (7/3) apenas mueve el total (< 1 %) y recorta continuidad. |
| (c) Recortar más la narración antigua del historial | Descartado | Solo hay ≈ 5.000 car. (5 %) de historial; las narraciones de ≤ 1.200 car. no se recortan nunca y el límite de 120 palabras las mantiene debajo. Cambiaría continuidad por < 1 %. |
| (d) Acortar descripciones del catálogo | Propuesta parcial (§5) | Las 42 descripciones > 120 car. sumarían −2.017 car. (≈ −500 tok, −2 %); el esquema real enviado es una sola herramienta con un enum de nombres (412 tok), no hay 88 esquemas que aligerar. |
| (e) `estadoParaDM`: omitir vacíos / compactar | **Ya estaba hecho** | Solo emite bloques con contenido; criaturas iguales se describen una vez; por turnos solo el que actúa lleva ficha completa; la descripción literaria solo en el asalto de aparición. Las 5 criaturas distintas (4.529 car.) son contenido necesario del DM. |
| (f) Reintentos redundantes y red de seguridad | **Sin cambios** | Los reintentos (`reintentar`) son de base de datos, no de `sample`; la red de seguridad solo se lanza con texto < 15 car. y usa el nivel de la narración; el conflicto de versión repite el turno completo, pero es el comportamiento correcto (otro jugador guardó). |
| (g) Turnos en lote | **Ya estaba hecho** | En modo libre llegan juntas todas las acciones en cola y se narran en una llamada; por turnos se narra de uno en uno por regla del juego. |
| (h) Caché de prompt: prefijo estable primero | **Ya estaba bien** | El primer mensaje es el bloque fijo (sin marcas de tiempo ni contadores), después el historial, y todo lo volátil (anales, estado, frases, bloque de turnos, acciones) va en el último mensaje. El prefijo solo cambia con la composición de la mesa (clases, artes). El único movimiento extra es el recorte por edad de los avisos del historial (< 1.500 tok por turno, a precio de caché vencida). |
| (i) Longitud de la narración | **Ya acotada** | «máximo ~120 palabras por jugador y turno»; salida media medida ≈ 770 car. (≈ 190 tok): 0,8 % de la entrada. |
| (j) Nivel de repaso y resúmenes | **Confirmado «quick»** | Las 4 rutas auxiliares (repaso, resumen, detalles, anales) fijan `modelTier: "quick"`; la narración y la red de seguridad usan `nivelAhora()` (por defecto «quick»). Ninguna usa «default» por error. |

## 5. Propuestas a confirmar (no aplicadas: arriesgan calidad o comportamiento)

| Propuesta | Ahorro estimado | Riesgo |
|---|---|---|
| **P1. Bloques de reglas por situación**: cargar `REGLAS_NAVES` (2.120 car.), `REGLAS_AGUA` (1.546), enfermedades (1.279), trampas (1.077), montura (797) y guarida (734) en el prompt solo cuando hay nave, agua, enfermedad, trampa, montura o guarida en el estado, con una línea que remita a `consultar_reglas`. | ≈ 7.500 car. ≈ 1.900 tok ≈ **−7,5 % de la entrada** | Medio-alto: el DM no tendría la regla la primera vez que la necesita (p. ej. al crear una nave o describir agua); el prefijo cambia cada vez que aparece/desaparece una situación (invalida la caché). Requiere pruebas de «imprescindibles» por tema. |
| **P2. Fase de creación con el prompt típico**: hoy, mientras algún jugador activo no tiene ficha, `clasesEnMesa()` da `undefined` y viajan **todas** las clases (`sistemaWeb` completo 67.231 en vez de 51.656) y el catálogo completo. | −15.575 car. de reglas + ≈ −4.800 de catálogo = **≈ −20 % de la entrada en esos turnos** (creación y llegada de jugadores nuevos) | Medio: el DM no tiene a mano las reglas de una clase aún no elegida; se mitiga con `consultar_reglas clase` y con que el formulario ya valida la ficha. |
| **P3. Acortar las 42 descripciones del catálogo de más de 120 car.** a una frase corta (las reglas de clase siguen en su bloque). | ≈ −2.000 car. ≈ −500 tok ≈ **−2 %** | Bajo-medio: se pierden pistas de uso de acciones poco frecuentes; mitigable con el aviso «consulta el esquema». |
| **P4. Afinar las pistas de repaso** (medir primero la tasa real: `resumenConsumo(consumo/)` ya da el porcentaje de turnos con repaso). | Un repaso evitado = ≈ 2.600 tok «quick»; con 25 % de repasos y la mitad falsas alarmas ≈ −160 tok/turno (≈ −0,7 %) | Medio: puede dejar sin registrar hora, oro, objetos o PNJ. |
| **P5. Bajar el nivel por defecto o el de la narración** | La narración es ≈ 97 % del coste: «default»→«quick» divide por 3 | **Alto para la calidad**: no se hace (restricción del encargo). El valor por defecto ya es «quick»; conviene revisar en `consumo/` (campo `nivel`/`origen`) que el dueño no haya fijado «default» o «complex» sin necesitarlo. |
| **P6. Saltar el repaso en turnos con herramientas** | Un repaso por turno con herramienta y pista | **Alto**: justo ahí el DM suele registrar a medias; no se hace. |
| **P7. Recortar el historial a menos de 4 turnos enteros** | ≈ −330 tok por turno quitado | Alto para la continuidad de diálogos; no se hace. |

## 6. Riesgos del cambio aplicado

- Una acción exclusiva de una clase ausente solo se llama por nombre sin firma: si el DM tuviera que usarla (p. ej. un PNJ de esa clase) puede consultar el esquema con `consultar_reglas {tema: "accion", nombre}`; el motor además devuelve «qué falta» si los datos fallan, y el enum de `motor` incluye todos los nombres. Esas acciones operan sobre personajes jugadores de su clase, que por definición no están en esa mesa.
- Cuando entra un jugador con una clase nueva el prefijo cambia una vez (igual que `sistemaWeb`).
- El simulador de balance (`tests/balance/simular.ts --n 40 --rapido`) da salida idéntica (el cambio no toca el motor).

## 7. Segunda ronda: medir mejor, tiempo automático y varias acciones por vuelta

**Encargo (dueño).** Reducir los usos del DM sin quitarle responsabilidades: los jugadores siguen sin tirar a mano y no se toca el nivel del modelo de narración. Tres bloques, cada uno con su commit.

### 7.1 Bloque 4 (primero): medición en `consumo/*`

Cada turno anota, además de lo anterior (`ts`, `jugador`, `entrada`, `salida`, `herramientas`, `repaso`, `sinNarracion`, `nivel`, `origen`):

| Campo | Qué es |
|---|---|
| `uso` | `{acción: veces}` de las acciones llamadas en el turno (narración y repaso; incluye `consultar_reglas` y `actualizar_cronica`, que `herramientas` no cuenta), truncado a las 12 más frecuentes |
| `partes` | caracteres de cada parte de la entrada: `reglas` (sistema + instrucciones de la mesa + secuencia), `catalogo`, `estado` (estado del DM), `historial` (mensajes intermedios), `cronica` (anales + situación + detalles + aventuras previas + crónica), `acciones` (acciones del turno y lo demás del último mensaje: frases usadas, bloque de turnos, ausentes, corrección). Suman exactamente `entrada` |
| `vueltas`, `acc` | llamadas a `motor` de la narración (sin el repaso) y acciones que llevaron en total |

El documento engorda ≈ 165 bytes (315 bytes en total con tres acciones distintas). `V.resumenConsumo(docs)` añade `herramientas {media, p90}`, `top` (las 5 más llamadas, con total y turnos), `partes {n, media, pct}` (reparto medio) y `vueltas {n, media, p90, accionesPorVuelta}`; con documentos antiguos esos campos salen vacíos (`n: 0`). La página tiene ahora un panel de solo lectura: menú ☰ → «📊 Consumo del DM» (últimos 200 turnos); no ensancha la barra ni desborda a 390 px.

**Lo que NO se puede medir desde la página.** `sample()` devuelve solo `{text, truncated, modelTierApplied}` (contrato 0.2.74): no expone tokens, uso de caché, ni el número de rondas, ni si el modelo emite varias llamadas a herramientas en paralelo («nada de las rondas se devuelve: tu propio `execute` es el evento»). Lo que sí se mide: cada ejecución de `motor` es una vuelta con herramientas, así que `vueltas` es el número de rondas con herramientas y las rondas totales de la narración son `vueltas + 1` (la última es la que escribe), salvo que el modelo llame a `motor` varias veces en paralelo en una misma ronda (entonces `vueltas` sobrestima las rondas y no se puede distinguir). Los tokens siguen siendo ≈ caracteres / 4.

**Valor en el mock** (8 turnos de diálogo, 2 acciones por turno en una sola vuelta; fixture `partida-mesa.json`, un jugador con ficha): entrada media 86.855 car. (p90 90.444); herramientas por turno 2 (p90 2); vueltas 1 (2 acciones por vuelta). Reparto medio: reglas 51.957 (59,8 %), catálogo 25.221 (29,0 %), estado 6.296 (7,2 %), historial 1.945 (2,2 %; crece hasta ≈ 4.000 con 8 turnos), crónica + diario + anales 232 (0,3 %), acciones del turno 1.204 (1,4 %). Es decir, **≈ 89 % de la entrada es el bloque fijo (reglas + catálogo)**, en línea con el 83-89 % de §2. Los datos reales (herramientas más llamadas, vueltas por turno) aparecerán en el panel cuando la mesa juegue unos turnos con esta versión.

### 7.2 Bloque 1: tiempo automático (3 minutos por turno; **propuesta a confirmar**)

**Hallazgo.** El programa ya avanzaba el reloj solo (`tiempoDeTurno`: +600 s si el DM no lo movía), pero sin distinguir combate ni creación, sin aviso público y con la regla del prompt «avánzalo cada turno (conversar, 10 min; registrar una sala, 5…)»: por eso el DM llamaba a `tiempo` casi cada turno (19 de 24 en una partida real).

**Aplicado** (`src/herramientas.ts`, `web/artifact.template.html`, `src/espacio.ts`):
- `segundosAutomaticos(partida, {relojAntes, enCombate, creando})` (función pura): **180 s** (`SEGUNDOS_TURNO_AUTOMATICO`) solo si hay reloj, el DM no lo movió en el turno (`reloj.segundos === relojAntes`: cubre `tiempo`, `pasar_tiempo`, `viajar`, `descanso`, `avanzar_asaltos`, `siguiente_asalto`…), no hay combate (ni al empezar ni al acabar el turno) y no se están creando personajes (algún jugador activo sin ficha, o ninguno con ficha). Si no, 0.
- `tiempoDeTurno` aplica esa decisión y pasa por el mismo camino que las herramientas: aviso público **«🕒 Día N, HH:MM (momento) · ⏱ automático»** (uno por turno), cambio de estación/anomalía, estados que caducan por reloj (`caducarEstadosFuera`; antes el avance automático no los contaba), sustento (hambre y sed), enfermedades y fuego/agua.
- Enganche en la página: justo donde ya estaba (tras la narración, las herramientas y el repaso; antes de armar `turnoDoc` y de la escritura única de `mesa/estado` con `pendiente`). El aviso y el reloj nuevo viajan en esa misma escritura atómica: no se toca el lease ni el versionado.
- Prompt: la línea del reloj ya no pide avanzar a pasos pequeños («El programa suma solo 3 min por turno (0 en combate…): usa tiempo avanzar solo para lo que dure bastante más»). Prompt fijo 67.270 (antes 67.254; tope 67.600). Los saltos de ≥ 6 h siguen exigiendo `cita`.
- Pista de repaso «la narración hace pasar horas y el reloj no se movió»: sin cambios (se calcula antes del avance automático y su umbral es ≤ 600 s); prueba nueva de que sigue detectando saltos narrados con y sin los 3 minutos.
- Decisión sobre «sin reloj fijado»: `partida.reloj` ausente → 0 (motor). La página siempre lo tiene (`normalizarPartida` lo crea en modo `auto`, día 1 08:00, para que hambre y sed corran) y ese reloj automático sí avanza; solo se omite en creación y combate.

**Ahorro estimado.** El programa ya sumaba tiempo; lo que se evita es la **llamada del DM a `tiempo`** (una acción más en su lista de `motor`, ≈ 100-150 tokens de salida y de resultado) y, cuando era la única acción del turno, **una vuelta entera** (≈ 21.000 tokens de entrada leída de caché). Rango: de ≈ 0,2 % a ≈ 25 % de los tokens de un turno, según cuántas veces estuviera sola. No es medible hoy; el panel de consumo dirá cuántos turnos llaman todavía a `tiempo` (`uso`).
**Riesgos.** El DM podría seguir narrando horas sin avanzar (lo cubre la pista de repaso); en la fase de introducción el reloj sí avanza 3 min (solo la creación lo omite); el aviso 🕒 en cada turno entra también en el historial del DM (≈ 50 caracteres por turno). Los 3 minutos son una **propuesta a confirmar**: se cambian en `SEGUNDOS_TURNO_AUTOMATICO`.

### 7.3 Bloque 2: varias acciones por vuelta

**Comprobado.** Ya se puede: `motor` es una sola herramienta con `acciones: [{accion, datos}, …]` que se ejecutan **en orden** con `ejecutar`; devuelve el resultado de cada una (`error: true` en la que falla, con su mensaje) y sigue con las demás; los avisos se publican en orden; no hay regla que lo impida (al contrario: las instrucciones de la mesa ya decían «mete en una sola llamada todo lo que no dependa de un resultado anterior» y la descripción de la herramienta, «mete en una sola llamada todas las acciones independientes»). Por eso **no se cambia el esquema** ni el guardado compartido. Si el modelo emite además varias llamadas a `motor` en paralelo no se puede saber (ver 7.1).
**Aplicado** (reemplazo, +32 caracteres, en las instrucciones de la mesa, no en `sistemaWeb`): «Cada ronda cuesta: lo ideal es UNA por turno; mete en una sola llamada todo lo que no dependa de un resultado anterior (tirada + pista + ubicación, todos los ataques enemigos…)».
**Medido con el mock** (`tests/ui/agrupar.mjs`): el mismo turno con 3 acciones (una con datos inválidos) hace **1 vuelta** si se agrupa y **3 vueltas** si se reparte; el estado guardado y los avisos son los mismos; `consumo/` lo anota (`vueltas`, `acc`).
**Ahorro estimado.** Cada vuelta evitada es una petición que reenvía todo el contexto (≈ 21.000-22.000 tokens, normalmente de caché): 2 vueltas menos por turno en el caso del mock (3 → 1). El ahorro real depende de cuántas rondas hacía el DM, que hasta ahora no se medía: el panel lo dirá (`vueltas` y acciones por vuelta).
**Riesgo.** Bajo: no cambia el motor. Agrupar mal acciones que dependen unas de otras (p. ej. una tirada y el daño según el resultado) haría que la segunda se ejecute sin conocer la primera; el texto exige «lo que no dependa de un resultado anterior».

### 7.4 Comprobaciones

`npx tsc --noEmit --noUnusedLocals -p .` limpio; `npm test` 54/54; `npm run audit` sin problemas (prompt 67.270); `npm run dead-exports` sin exports muertos; simulador `--n 40 --rapido` idéntico (md5 de la salida igual antes y después de cada bloque); `npm run test:ui` 20/20 con 0 errores de página (nuevos: `consumo`, `tiempo-auto`, `agrupar`). Nota: `t-resistencias` falla de forma intermitente por dados aleatorios en una comprobación de Ysolde (ya ocurría antes de estos cambios).


## 8. Tercera ronda: datos reales de una partida larga (estado del DM y memoria)

**Encargo (dueño).** «Revisa y optimiza; revisemos los usos de las partidas a ver cómo podemos hacer que el DM gaste lo menos posible.» Lo medido en la partida real (100 turnos, panel de consumo): 3,0 herramientas por turno (p50 2, p90 6, máx 14), 1,36 vueltas de `motor`, entrada media 156.754 caracteres (p90 202.949 ≈ 39-50 mil tokens) con este reparto: reglas 34,9 %, **estado del DM 25,2 % (≈ 39.000)**, **crónica + diario + anales 16,8 % (≈ 26.000)**, catálogo 15,8 %, historial 5,7 %, acciones 1,6 %. El mock del §7 medía el estado en 6-10 mil caracteres: en la partida real pesa 4-6 veces más, y ese es el hueco que se ataca aquí. No se baja el nivel del modelo de narración, no se quita ninguna herramienta, no se tocan reglas ni equilibrio y el prompt fijo no cambia (67.260 ≤ 67.600).

### 8.1 Medición: de qué se compone el estado en la partida real

Se midió `estadoParaDM` sobre un estado real de esa mesa (usado solo en local, sin copiarlo al repositorio ni a las pruebas). **Ojo con la muestra:** ese archivo es una captura temprana (día 1, 62 turnos registrados en la secuencia, 3 personajes, 8 PNJ, 4 lugares, 12 notas), no la media de los 100 turnos; por eso pesa 22.749 caracteres y no los ≈ 39.000 de la media. Sirve para ver el reparto y, con una partida sintética de 100 turnos, lo que crece.

| Bloque del estado | Captura real (turno ≈ 12) | % | Crece con la partida |
|---|---:|---:|---|
| Secuencia de turnos (12 pasos + pendientes) | 4.130 | 18 % | tope 12 pasos de ≈ 500 (≈ 6.000) |
| PNJ (7 «en escena», 1 fuera) | 3.645 | 16 % | **sin tope útil**: hasta 40 PNJ, cada uno con voz, deseo y 8 frases dichas (≈ 500-700 car.); los «en escena» casi nunca se marcan como fuera |
| Libro de sucesos (últimos 20) | 2.832 | 12 % | tope 20 × 220 |
| Notas de campaña (12) | 2.618 | 12 % | **sin tope** (el DM solo recibe un aviso a partir de 50); ≈ 250 car. cada una |
| Tablero | 2.238 | 10 % | ≈ 750 por jugador |
| Mapa (4 lugares) | 1.406 | 6 % | **sin tope**: ≈ 230 car. por lugar nuevo (con su descripción) |
| Trama (objetivo, paso, arcos, resueltos, «ya revelado») | 1.320 | 6 % | resueltos (8) y pistas (10): ≈ 300 cada uno, y **el desenlace de un arco cerrado salía dos veces** (en «resueltos» y en «ya revelado») y una tercera en el libro de sucesos |
| Personajes, plano, regentes, clima, sustento, idiomas, objetos… | ≈ 4.500 | 20 % | casi plano (el plano y los objetos crecen con la escena) |

Duplicados vistos en la captura: el desenlace de un arco cerrado aparecía en la trama dos veces (en «resueltos» y en «ya revelado») y en el libro de sucesos una tercera; lo que dijo cada PNJ, en su ficha y otra vez en el libro (`👤 … dijo: «…»`); la última acción de cada jugador, en el tablero («ACABA DE») y en la secuencia.

**«Crónica + diario + anales».** En la captura real la **crónica privada del DM está vacía** (`cronica: ""`): el 16,8 % no es crónica. La memoria (`mesa/memoria`: diario, anales, detalles) no viene en ese archivo, así que **no se pudo medir directamente**; lo que sí se sabe es lo que la acota (`web/artifact.template.html`): anales hasta `LIMITE_ANALES` = 9.000 (+ el capítulo que se funde, hasta ≈ 10.100), situación (diario) hasta 3.200, detalles hasta `LIMITE_DETALLES` = 120 líneas de 220 = **26.400 en el peor caso** (≈ 12.000 con líneas de 100), crónica hasta 5.000 (las instrucciones piden 2.500) y las aventuras previas. Estimación por diferencia con los ≈ 26.000 medidos: anales ≈ 10.000 + diario ≈ 3.000 + **detalles ≈ 10.000-12.000** + crónica y aventuras ≈ 2.000. **Lo que más crece con partidas largas son los detalles y los anales**, y por eso se recortan sus topes (8.2, memoria).

### 8.2 Aplicado (cada recorte, con prueba de que lo clave sigue)

Medido con la partida real (captura) y con una **partida sintética de 100 turnos** (`tests/fixtures/generadores/mk-larga.ts`: 3 jugadores, 33 PNJ, 50 notas, 25 lugares, 100 pasos, arcos abiertos y cerrados; textos con la longitud de los reales, sin datos de nadie). Tokens ≈ caracteres / 4.

| | Antes | Después | Ahorro |
|---|---:|---:|---:|
| Estado del DM, **captura real** (turno ≈ 12) | 22.749 car. (≈ 5.690 tok) | 18.671 (≈ 4.670) | **−4.078 (−17,9 %, ≈ −1.020 tok)** |
| Estado del DM, **sintética de 100 turnos** | 54.891 (≈ 13.720) | 33.828 (≈ 8.460) | **−21.063 (−38,4 %, ≈ −5.270 tok)** |

Por bloque en la sintética: PNJ 18.162 → 7.564; notas 12.587 → 8.893; mapa 7.060 → 5.148; secuencia 4.665 → 2.870; trama 4.062 → 2.825; sucesos 3.475 → 1.738 (el tablero, los personajes y lo demás no cambian).

1. **PNJ** (`src/narrativa.ts`: `textoBloquePnj`, `pnjActivo`; `Pnj.visto`). Un PNJ «en escena» sigue entero (voz, deseo, actitud, agenda) solo si está **activo**: el DM lo tocó con `pnj` hace ≤ 6 turnos (`visto`, el turno de la secuencia), o está en el plano de la escena, o en el combate, o tiene situación en el tablero de los últimos 6 turnos, o sale en los 3 últimos pasos. Los demás «marcados en escena» pasan a **una línea** (`nombre (rol, estado) · quiere: …`) con la indicación de `consultar_reglas {tema: "pnj", nombre}`; en cuanto el DM llama a `pnj` vuelve a salir entero. De lo ya dicho se envían las 4 últimas frases (se guardan 8). Los de fuera de escena **sin agenda y parados ≥ 12 turnos** van en una sola línea; los que tienen agenda conservan su eco y su aviso «⚠ lleva N turnos fuera». Los muertos en escena siguen nombrados con su estado. Partidas antiguas (sin `visto`): se deciden por el plano, el combate, la situación y los últimos pasos.
2. **Notas** (`src/navegador.ts`: `textoNotas`). Las 20 últimas, enteras (hasta 400 car.); las anteriores, recortadas a 120 con un aviso; el texto entero, con `consultar_reglas {tema: "notas"}`.
3. **Mapa** (`src/mapa.ts`). Descripción entera solo del lugar actual y de los 5 últimos; los demás, recortada a 60 car. (nombre, tipo, región, dominio y rumbo siguen enteros); detalle con `consultar_reglas {tema: "lugar", nombre}`.
4. **Libro de sucesos** (`src/repaso.ts`). 12 en vez de 20, sin las líneas 📖 (arcos y pistas: ya están en la trama) y cada una recortada a 150.
5. **Secuencia** (`src/secuencia.ts`). 8 pasos visibles en vez de 12 (el diario recoge lo anterior); los 4 últimos, enteros, los otros, recortados (acción 70, resultado 170); en el tablero, «ACABA DE» con la acción a 90 y el resultado a 200.
6. **Trama** (`src/narrativa.ts`). De los arcos resueltos, los 2 últimos con su desenlace (hasta 320) y los 4 anteriores solo por el nombre; «ya revelado» (8 pistas, a 220) no repite el desenlace de esos 2.
7. **`consultar_reglas`** gana los temas `pnj`, `lugar` y `notas` (junto a `ficha`), que salen de la partida (`V.consultaDeEstado`; en la página, el mismo punto donde ya estaba `ficha`). Son 56 caracteres más en el catálogo (que no es el prompt fijo); **el prompt fijo no cambia (67.260)**.
8. **Memoria** (`web/artifact.template.html`). `LIMITE_ANALES` 9.000 → 6.500 (la compactación funde antes los capítulos viejos), `LIMITE_DETALLES` 120 → 80 y detalle a 180 car. (antes 220), crónica del DM a 3.200 (antes 5.000; las instrucciones ya piden < 2.500). Cota superior de la memoria: antes ≈ 10.100 + 3.200 + 26.400 + 5.000; ahora ≈ 7.600 + 3.200 + 14.400 + 3.200. **No medido en vivo** (ver 8.1): estimación ≈ −7.000 caracteres por turno (≈ −27 % del bloque) con partidas largas; las compactaciones extra son llamadas de nivel «quick» y pequeñas.

**Extrapolación a la media real (estimación, no medición).** Con el estado medio de ≈ 39.000 y la reducción de 30-38 % que da la sintética en partidas largas: −12.000 a −15.000 caracteres por turno; más ≈ −7.000 de la memoria: **≈ −19.000 a −22.000 caracteres de ≈ 156.800 (≈ −12 a −14 % de la entrada por turno, ≈ 5.000 tokens)**. El panel «📊 Consumo del DM» lo confirmará: debe bajar `estado` y `cronica`.

**Qué sigue presente (pruebas `tests/motor/t-estado-compacto.ts`, 50 comprobaciones):** PV y condiciones de cada personaje, objetivo y próximo paso, arcos abiertos con su premisa, hora del tablero, lugar actual con su descripción entera, los PNJ activos con voz y deseo, los quietos con rol y deseo, los muertos en escena, la última nota y el último lugar enteros, los 4 últimos pasos enteros, las pistas que no duplican un desenlace, el aviso de eco de los PNJ con agenda, y que cada cosa recortada se recupera con `consultar_reglas`.

### 8.3 Descartado o propuesto (no aplicado; con ahorro estimado)

| Idea | Ahorro estimado | Decisión |
|---|---|---|
| **Bajar la frecuencia del repaso** (hoy 15 de 100 turnos; cada uno reenvía el estado ≈ 39.000 + narración al nivel «quick») | ≈ 5-6 mil caracteres de media por turno de entrada «quick» (≈ 3 % de lo enviado, mucho menos en coste: es el nivel pequeño) | **Descartada sin medir calidad**: el repaso es lo que atrapa lo no registrado (0 turnos sin narración, pero sí omisiones); bajarlo deja turnos sin registro y el estado se desvía. Alternativa más barata: enviarle un estado reducido (personajes, PNJ activos, trama, notas recientes) en vez del completo: ≈ −40 % de su entrada. **Propuesta a confirmar.** |
| **Historial por debajo de 4 turnos enteros** | ≈ 1,5-2 mil caracteres por turno (≈ 1 %) | **Descartada**: es lo que da continuidad de tono y de lo recién dicho; 4 enteros + 8 recortados ya es el mínimo seguro; el ahorro es marginal. |
| **Compactar antes** (`TURNOS_SIN_COMPACTAR` 8 → 6) | ≈ 1.500 por turno de historial (≈ 1 %) | **Descartada**: duplica las llamadas del cronista (una cada 2 turnos en vez de cada 4); el ahorro de entrada no compensa. |
| **Catálogo por fases** (esquema completo solo de las acciones usadas o activas; `trampa`, `nave`, `behelit`, `clima`, `regente`, `arte_marcial`, `estado`… por nombre cuando no están en juego) | ≈ 3.000 caracteres por turno (≈ 2 %); las herramientas siguen disponibles | **Propuesta a confirmar**: usa el mismo mecanismo que el filtro por clases, pero exige decidir cuándo «entran» (p. ej. por el estado: viaje, nave, trampa en escena) y que el DM consulte el esquema la primera vez (una vuelta más). |
| **Inventarios largos de los personajes** (compactar a «objeto ×n») | ≈ 300-1.000 por ficha completa | **Descartada**: la ficha del que actúa es lo que el DM modifica; solo pesa en inventarios de 30+ objetos. |
| **Objetos registrados (SECRETO)** solo los que alguien lleva | ≈ 100-2.000 | **Propuesta**: no pesa en la captura (112 caracteres); revisar cuando haya una partida con muchos. |
| **Reglas (34,9 %) y catálogo (15,8 %)** | — | Bloque fijo y estable (se lee de caché); el tope de 67.600 se mantiene. No se toca. |

### 8.4 Comprobaciones

`npx tsc --noEmit --noUnusedLocals -p .` limpio; `npm test` 61/61 dos veces; `npm run audit` sin problemas (prompt 67.260); `npm run dead-exports` sin exports muertos; simulador `--n 40 --rapido` idéntico (misma salida salvo los segundos de ejecución); `npm run test:ui` completo con 0 errores de página.

### 8.5 Revisión adversaria de lo reciente (solo lo claro, arreglado; el resto, priorizado)

Revisados (a) Draconiano, (b) subespecies del Tritón, (c) línea de la historia, (d) tiempo automático, (e) doble tirada, (f) tablero de buscados, (g) hechizos inventados y `aprender_tipo`, (h) estados por daño, resistencias, Esencia Clara, XP de arcos y nivel compartido, con reproducciones mínimas y con una carga de la partida real (fichas, tablón, tiempo, consultas: sin errores).

**Arreglado (con prueba):**
- **Media.** `inventar_hechizo` se podía usar con la partida en combate (`src/hechicero.ts`, antes de la validación de rango): ahora se rechaza («no puede inventar un hechizo en pleno combate»), igual que `aprender_tipo`; no gasta la invención. Prueba en `t-invencion-hechizos`.
- **Media-baja.** El repaso (que «no tira dados») dejaba pasar `usar_recurso` con `objetivo`/`objetivos` (Aliento de ácido, Pulso, Destello), que tiran salvaciones y daño (`src/repaso.ts`, `rechazoDeRepaso`): ahora se rechazan; `usar_recurso` sin objetivos (Furia) sigue valiendo. Prueba en `t-doble-tirada`.

**Pendiente (por prioridad):**
- **Media.** `revisarPlazos` solo se evalúa al llamar a `buscados` (`src/buscados.ts:332` y `:632`): si el tiempo corre (3 minutos automáticos, `tiempo`, viajes), un contrato vencido sigue como «en curso» en el estado del DM (`lineaBuscados`) y en el panel hasta la siguiente acción `buscados`; entonces fracasa y resta reputación, así que no se pierde nada, pero el DM no se entera antes. Reproducción: `buscados aceptar` con plazo, `tiempo avanzar` días, `estadoParaDM` sigue sin avisar. Arreglo propuesto: marcar «VENCIDO» en `lineaBuscados` y en `vistaTablon` cuando `diaDe(p) > vence`.
- **Baja.** Tiburón (+1 DES derivado): `caEfectiva` suma el +1 de CA cuando sube el modificador aunque lleve armadura pesada (`src/manos.ts:104`, ya documentado como «no modelada, el DM la ajusta»), y la cabecera de la ficha enseña `p.ca` sin ese +1 (`src/estado.ts:266`; el ataque usa la CA efectiva). Repro: Tritón Tiburón nivel 7, DES 15, placas: CA 14 en la ficha, 15 en combate.
- **Baja.** «Importar» no vacía la línea de la historia de la partida anterior (`web/artifact.template.html` ≈ 3075; «Reiniciar» sí, ≈ 3125, y conserva el nivel); solo afecta si se importa una partida sin arcos; el dueño la ve y la borra desde el menú.
- **Baja.** `guardar_personaje` acepta un Tritón sin `subespecie` (el selector solo es obligatorio en el formulario): queda neutral y no rompe nada, como las partidas antiguas.
- **Baja.** «YA TIRADO» (`claveDeTirada`, `src/repaso.ts:118`) bloquea dos `tirar_dados` idénticos (misma expresión y motivo) del mismo turno; el aviso explica `repetir: true`, que funciona (comprobado). Dos pruebas distintas del mismo jugador (otra habilidad, motivo o CD) no se bloquean.
- Sin hallazgos: **Draconiano** (no queda ningún Mediano como raza; «mediano» solo aparece como talla en el bestiario y la guarida; `buscados.ts` solo nombra «Hollín» como topónimo; idioma, clima, ayuda y purga con prueba), **tiempo automático** (no corre en creación ni en combate; si el DM movió el reloj, no suma), **línea de la historia** (Reiniciar la vacía y conserva el nivel: `guardarConfig` mezcla con lo guardado), **magia inventada** (`magia.inventados` viaja en exportar/importar, sobrevive a `normalizarPartida`, a `aprender_tipo`, a subir de nivel y a descansar, y se lanza tras recargar).

## 9. Cuarta ronda: medir tras el canto, el miedo y las personalidades; arreglos pendientes y recortes seguros

**Encargo (dueño).** «Revisa, optimiza y arregla. ¿Qué podemos hacer para economizar aún más los usos sin afectar la calidad?» Restricciones: no se baja el nivel del modelo de narración, no se quita ninguna herramienta, no se tocan reglas ni equilibrio y el prompt fijo `sistemaWeb()` no pasa de 67.600 (hoy **67.561**, sin cambios en esta ronda). Datos reales de la partida: solo en local; todo lo de abajo sale de las partidas sintéticas (`tests/fixtures/generadores/mk-larga.ts`, 3 jugadores, 33 PNJ, 50 notas, 25 lugares). Tokens ≈ caracteres / 4. «Antes» = commit `7a74199` (fin de la §8); «después» = esta rama.

### 9.1 Arreglos pendientes de §8.5 (cada uno con prueba)

| Hallazgo | Arreglo | Prueba |
|---|---|---|
| Contrato vencido sin avisar hasta la siguiente acción `buscados` | `lineaBuscados` (estado del DM) añade «VENCIDO (era el día N)» y `vistaTablon` marca `contrato.vencido` (la página lo pinta «· VENCIDO») cuando `diaDe(p) > vence`. No cambia reputación ni contrato: sigue fracasando, como siempre, al llamar a `buscados`. | `t-buscados` (+4: en curso sin marca; el día del plazo aún vale; pasado el plazo con el reloj movido a mano; la siguiente acción lo hace fracasar) |
| Tiburón: la cabecera de la ficha enseñaba 14 y el ataque usaba 15 | `caTexto` (`src/estado.ts`) usa `caEfectiva` (la del ataque: escudo, Defensa, Tiburón…) y conserva «(CA de ficha, −N corroído)». | `t-subespecies` (+2: Tritón Tiburón nv. 7, DES 15, placas: 15 en la ficha y en el estado; la Orca sigue en 14) |
| «Importar» no vaciaba la línea de la historia | Tras `vaciarMesa()` se llama a `guardarConfig({linea: undefined})` igual que en «Reiniciar» (el nivel se conserva). | `tests/ui/linea-historia.mjs` (+3: guardada antes, vacía y nivel «default» tras importar, caja editable) |

**Revisión de lo reciente (Falsa hidra, canto, miedo, personalidades, nervios).** Leídos `canto.ts`, `personalidades.ts`, `rasgos.modoMiedoPersonaje`, `reglas.salvacion` y el diff de `combate.ts`. Sin fallos reproducibles. Dos observaciones sin efecto en el juego: `canto.silencio` repite con su lista `SIN_TERROR` una ventaja que `salvacion` ya da por el carácter (el resultado es el mismo: ventaja y desventaja se anulan igual en ambos caminos), y un comentario de `combate.ts` decía que «valiente» no se achanta (solo tiene ventaja en la salvación; el comentario se corrigió). Las 70 suites, la auditoría y el simulador siguen en verde.

### 9.2 Medición (partida sintética; entrada del DM por turno, sin la memoria)

| Parte | Antes (`7a74199`) | Después | Δ | Comentario |
|---|---:|---:|---:|---|
| `sistemaWeb` (3 clases) + instrucciones + secuencia | 54.374 | 54.675 | +301 | reglas nuevas del canto, el miedo y las personalidades (el tope 67.600 se respeta: 67.561) |
| Catálogo de acciones (3 clases) | 26.499 | 25.742 | **−757** | las acciones nuevas habían sumado +532; el recorte P3 resta −1.289 |
| Catálogo completo (todas las clases) | 29.727 | 28.618 | −1.109 | |
| Estado del DM, turno 12 | 15.529 | 15.719 | +190 | rasgos del Barbero-Cirujano (+287) y ficha (+115) menos el libro de sucesos (−234) |
| Estado del DM, turno 100 | 33.831 | 34.002 | +171 | idem |
| **Fijo + estado, turno 12** | 96.402 | 96.136 | **−266** | el crecimiento de las funciones nuevas (≈ +1.100 car. por turno, +1,1 %) queda absorbido |
| **Fijo + estado, turno 100** | 114.704 | 114.419 | **−285** | |
| Estado del **repaso**, exploración (turno 12 / 100) | 15.529 / 33.831 | 11.661 / 29.938 | **−3.868 / −3.893 (−25 % / −12 %)** | solo cuando se lanza el repaso (≈ 15 % de los turnos, nivel «quick») |
| Estado del **repaso**, combate con 3 criaturas (turno 12 / 100) | 18.359 / 36.660 | 12.363 / 30.641 | **−5.996 / −6.019 (−33 % / −16 %)** | |

**¿Creció el estado del DM con el canto, el miedo y las personalidades?** Muy poco: +171 a +190 caracteres (+0,5 a +1,2 %). Las personalidades y el miedo son datos en el código y reglas en el prompt fijo; el canto solo añade su bloque («EL CANTO») cuando hay alguien bajo él o un olvido. **El catálogo** sí creció (+532 por las acciones y descripciones nuevas) y **el prompt fijo** también (+301, de 67.260 a 67.561): ambos son bloque estable y de caché.

**Reparto estimado del turno 100 (≈ 150.000 caracteres, ≈ 37.500 tokens):** reglas + instrucciones 54.700 (36 %), catálogo 25.700 (17 %), estado 34.000 (23 %), memoria (anales hasta 6.500 + situación 3.200 + detalles hasta 14.400 + crónica hasta 3.200 = cotas, no medidas) ≈ 15-27.000 (10-18 %), historial ≈ 5.000 (3 %), acciones, frases usadas y bloque de turnos ≈ 5.000 (3 %). El panel «📊 Consumo del DM» (`resumenConsumo`) da el reparto real de la mesa; en el mock no hay datos reales de una partida larga, así que aquí solo hay cotas.

**Dato clave sobre el coste real (hipótesis, no medible desde la página).** Si el proveedor sirve desde caché el prefijo idéntico, lo caro no es el bloque fijo (≈ 80.400 car., idéntico en todos los turnos, se lee de caché) sino **lo que cambia cada turno: el estado (23 %), la memoria, el historial y las acciones**, que se cobran a precio completo. Por eso el estado y la memoria son el único sitio donde todavía hay ahorro de verdad.

### 9.3 Aplicado y verificado

1. **Estado reducido para el repaso** (`estadoParaRepaso`, `src/navegador.ts`; la página lo usa solo en la segunda pasada de registro). El repaso no tira dados ni resuelve combate (`REPASO_PERMITIDAS`), así que no recibe: la secuencia de turnos, los «Rasgos que el MOTOR aplica solo» (y los de subespecie y raza), la variedad de enemigos, la política de los regentes ni las fichas completas de las criaturas (una línea por criatura con su PV y condiciones). Todo lo que registra sigue entero: tablero y hora, mapa con el lugar actual, plano, personajes, sustento, idiomas, libro de sucesos, trama, PNJ, notas, objetos y el combate en curso. Ahorro medido en la tabla (−12 a −33 % del estado del repaso). **La red de seguridad de la narración (`promptNarrar`) sigue con el estado completo.** Prueba `t-estado-repaso` (27 comprobaciones: lo que queda es idéntico al estado completo, solo se quitan esas secciones, PV y fichas, hora, trama, lugar actual, PNJ, notas, libro y plano presentes, criaturas con nombre y PV, y que la página usa el reducido solo en el repaso).
2. **P3, parcial: descripciones del catálogo.** 15 acciones poco frecuentes (papeles, regente, arte_marcial, idioma, trampa, forzar_acceso, sellar_alma, concurso_compania, clima, sangre_ajena, coronar_leyenda, paso_elusivo, grabar_runa, aprender_tipo, encuentro) tienen ahora una primera frase corta (la única que viaja en el catálogo) y **conservan todo el texto original a continuación**: `consultar_reglas {tema: "accion", nombre}` sigue devolviendo la descripción completa y el esquema. Catálogo −1.289 caracteres (−4,8 %) en una mesa de 3 clases, −1.641 en el completo. No se tocan firmas, enums ni esquemas. Las 61 descripciones restantes de más de 120 caracteres no se han tocado (son de uso frecuente: atacar, prueba, pnj, trama, iniciativa…).
3. **Libro de sucesos sin lo que dijo el PNJ.** Las líneas `👤 nombre · actitud · dijo: «…»` repetían la frase que ya está en «Ya ha dicho» de la ficha del PNJ activo; ahora el libro anota que se registró y su actitud, sin la frase (−234 caracteres en la sintética, ≈ −1,5 % del estado). La frase sigue en la ficha del PNJ (prueba incluida).
4. **Caché del prefijo estable: comprobado, sin cambios.** Con `armarHistorial` y turnos sintéticos (770 car. de narración): el primer mensaje (reglas + catálogo, ≈ 78.850 car.) es **idéntico byte a byte entre turnos** (no hay marcas de tiempo ni contadores; solo cambia con la composición de la mesa o al aprender un arte). Todo lo volátil (anales, estado, frases, bloque de turnos, ausentes, acciones) va en el último mensaje. El historial se reutiliza solo en parte: ≈ 3.300 de ≈ 8.000 caracteres, porque cada turno cambia al envejecer (los avisos largos pasan de 350 a 220 caracteres al salir de los 4 últimos) y porque la compactación (cada ≈ 5 turnos) quita los más viejos. Con avisos de 300 caracteres el historial reutilizable baja a ≈ 1.950. Es poco (≈ 2 % de la entrada) y arreglarlo toca lo que ve el DM: ver propuesta Q3.

### 9.4 Descartado (con la medición)

| Idea | Veredicto | Razón |
|---|---|---|
| Duplicados entre `sistemaWeb`, instrucciones de la mesa, reglas de secuencia y catálogo | **No quedan** | Frases repetidas de más de 50 caracteres en todo el bloque fijo: 1 (129 caracteres, la lista de personalidades en dos firmas); ventanas repetidas de 14 palabras: ≈ 50 caracteres. Los enums repetidos del catálogo (regiones, personalidades, armaduras) sumarían como máximo 534 caracteres y obligarían a un alias que el modelo debe resolver: no compensa. |
| Boilerplate fijo dentro del estado | **Poco** | Las líneas idénticas entre dos partidas distintas suman ≈ 3.100 caracteres (9 %) y son encabezados con instrucción útil, los regentes y el bonus de región; nada que recortar sin perder una pista. |
| Quitar la lista «frases que ya has usado» (≤ 30 × 140 = 4.200) | Descartado | Duplica el historial no compactado, pero es la función explícita contra la repetición: afecta a la calidad narrativa. |
| Acortar «Rasgos que el MOTOR aplica solo» del Barbero (432 car.) | Descartado | −110 caracteres; no merece el cambio de redacción. |

### 9.5 Propuestas a confirmar (no aplicadas)

| # | Propuesta | Ahorro estimado | Riesgo |
|---|---|---|---|
| Q1 | **Memoria estable en el prefijo cacheable.** Anales, situación, detalles y aventuras previas (≈ 15-25.000 car., cotas) cambian solo al compactar (cada ≈ 5 turnos) pero hoy van en el último mensaje, **después** del historial, y se cobran enteros cada turno. Colocarlos justo tras las instrucciones (con la crónica, que cambia con `actualizar_cronica`, en el último mensaje) los dejaría en la caché. | Si el proveedor cachea: ≈ −10 a −15 % del coste ponderado por turno; en caracteres, 0 | **Medio**: cambia el orden de lo que lee el DM, y `sample()` no expone los puntos de caché; si el prefijo cacheado cambia más a menudo de lo previsto (cada compactación) se paga la escritura de ≈ 80.000 car. Hay que medir con el panel antes y después, y probarlo con narración real. |
| Q2 | **Resto de P1/P2/catálogo por fases** (sin cambios respecto a §5 y §8.3): bloques de situación (naves 2.120, agua 1.546, enfermedades 1.279, trampas 1.077, montura 797, guarida 734 = 7.553 car., −7,5 % del bloque fijo); fase de creación con el prompt típico (−16.483 de reglas y −2.876 de catálogo ≈ −19.400 car. ≈ −17 % en los turnos de creación); catálogo por fases (≈ −3.000). | −2 a −17 % según el caso, solo del bloque cacheable | Medio-alto (el DM no tiene la regla la primera vez; invalida la caché cada vez que aparece o desaparece la situación). Siguen sin aplicarse. |
| Q3 | **Estabilizar el historial.** Aplicar el mismo recorte de avisos (220) a los 4 últimos turnos o no recortar al envejecer: el historial reutilizable pasa de ≈ 2.000-3.300 a ≈ 8.000 car. | ≈ −2 % de coste de entrada; con avisos largos hasta −5 % | Bajo-medio: el DM vería avisos recientes más cortos (220 en vez de 350). |
| Q4 | **Tablero y secuencia sin duplicar** (el «ACABA DE» de cada jugador repite los 3-4 últimos pasos enteros de la secuencia). | ≈ −900 car. por turno (−0,6 %) | Medio: el tablero es lo que el DM lee primero para no mezclar personajes. |
| Q5 | **Notas de campaña: 12 enteras en vez de 20** (las demás a 120). | ≈ −1.000 car. (−0,7 %), crece con la partida | Medio: continuidad de lo que el DM debe recordar siempre; todo sigue en `consultar_reglas notas`. |
| Q6 | **Medir antes de recortar la memoria real**: con 50-100 turnos jugados en esta versión, `resumenConsumo` dará `cronica` (anales + situación + detalles + crónica) real; hasta entonces `LIMITE_DETALLES` y `LIMITE_ANALES` se quedan como en §8. | — | — |

El resto (bajar el nivel del modelo, saltar el repaso, historial más corto) sigue descartado por las mismas razones que en §5 y §8.3.

### 9.6 Comprobaciones

`npx tsc --noEmit --noUnusedLocals -p .` limpio; `npm test` 71/71 (nueva `t-estado-repaso`); `npm run audit` sin problemas (prompt 67.561 ≤ 67.600); `npm run dead-exports` sin exports muertos; `npm run test:ui` completo al final de la ronda.

## 10. Quinta ronda: reglas y esquemas por situación, creación con el prompt típico y avisos estables

**Encargo (dueño).** «Necesitamos bajarle los usos al DM.» Se aplican P1 (reglas por situación), P2 (creación con el prompt típico), el catálogo por fases (§8.3) y Q3 (avisos a 220 también en los 4 últimos turnos), aunque antes se habían descartado o dejado como propuesta. **No** se aplica Q1 (memoria en el prefijo cacheable), ni se baja el nivel del modelo de narración, ni se salta el repaso, ni se recorta el historial por debajo de 4 turnos enteros. Todo con partidas sintéticas (`tests/fixtures/generadores/mk-larga.ts`; ningún dato real). Tokens ≈ caracteres / 4. «Antes» = commit `5b8e024` (fin del bloque de arreglos); «después» = esta rama. La medición sale de `npx tsx tests/auditoria/optimizacion-uso.ts` (nuevo, informativo).

### 10.1 Lo aplicado

| # | Cambio | Dónde |
|---|---|---|
| P1 | **Reglas por situación.** `REGLAS_NAVES`, `REGLAS_AGUA`, enfermedades, trampas, montura y guarida solo viajan en `sistemaWeb` si la situación está en el estado: nave a flote, alguien a bordo o el grupo en un puerto; alguien en el agua o sumergido; alguien enfermo (incluso incubando); una trampa colocada; alguien montado; guarida declarada o un jefe con guarida en escena (`situacionesActivas`). En su lugar va **una línea fija** («Reglas de situación que ahora no están en juego … consultar_reglas {tema: "naves"\|"agua"\|…}»), que nombra solo las ausentes. `consultar_reglas` gana los temas `naves`, `agua`, `enfermedades`, `trampas`, `montura` y `guarida` (antes solo estaban en el prompt). **Pegajosas**: una situación ya vista (`partida.situacionesVistas`, anotada por `ejecutar`) sigue cargada, para que el prefijo cambie como mucho una vez por situación y no al aparecer y al desaparecer. | `src/fases.ts` (nuevo), `src/prompt-web.ts`, `src/herramientas.ts`, `src/estado.ts` |
| P2 | **Creación con el prompt típico.** `mesaParaPrompt(partida, sinFicha)` devuelve las clases de las fichas que ya hay también cuando algún jugador activo no tiene ficha (antes `undefined` = todas las clases y el catálogo completo; con nadie con ficha, `[]`). Las clases aún no elegidas salen en la lista corta con la ruta `consultar_reglas {tema: "clase"}`; en cuanto se guarda la ficha, sus reglas viajan enteras en el turno siguiente. El formulario y `guardar_personaje` validan cualquier clase sin leer el prompt (prueba por cada una de las 10 clases). | `src/navegador.ts` (`mesaParaPrompt`), página (`mesaDelPrompt`) |
| Cat. | **Catálogo por fases.** De 14 acciones poco frecuentes (`trampa`, `nave`, `agua`, `montura`, `guarida`, `enfermedad`, `behelit`, `clima`, `regente`, `arte_marcial`, `sal`, `concurso_compania`, `coronar_leyenda`, `grabar_runa`) solo llevan firma y descripción las que se han llamado alguna vez (`partida.accionesUsadas`), las de una situación presente y las que activa el estado (behelit en juego, calendario, regentes, estilos de artes marciales, círculo de sal); el resto, una línea con los nombres y «la primera vez, su esquema: `consultar_reglas {tema: "accion", nombre}`». La herramienta `motor` no cambia: su enum sigue con los 90 nombres. Las acciones de clase siguen con su regla anterior. | `src/fases.ts`, `src/prompt-web.ts` (`catalogoCompacto(clases, mesa)`) |
| Q3 | **Avisos del historial a 220 caracteres también en los 4 últimos turnos** (`LIMITE_AVISO_RECIENTE`; antes 350 en los 4 últimos y 220 en los 8 siguientes: al envejecer, el aviso cambiaba y rompía la caché). Con un aviso de 400 caracteres por turno, el historial de 12 turnos baja 520 caracteres. | `src/secuencia.ts` |
| — | **Retroceso sencillo.** Una constante, `OPTIMIZACION_USO` (`src/fases.ts`): `reglasPorSituacion`, `situacionesPegajosas`, `creacionTipica`, `catalogoPorFases` y `situacionesEnFinal` (R1, §10.7). Poniendo una a `false` esa parte vuelve a como estaba (prueba por cada una). Q3 se revierte cambiando `LIMITE_AVISO_RECIENTE` a 350 y la condición de `armarHistorial`. | `src/fases.ts` |

**Un efecto colateral buscado.** `sistemaWeb()` sin argumentos pasa a ser el prompt de referencia **sin** reglas de situación (60.180 caracteres con la versión del prefijo; 60.246 con R1, §10.7; antes 67.465): las 25 pruebas que vigilan «≤ 67.600» miden ahora lo que de verdad viaja de base, y el margen sube de 135 a 7.420 (con todas las clases y el Cantor completo, de 14 a 7.338). El peor caso posible (todas las clases **y** las seis situaciones a la vez, que no ocurre en una mesa) mide 67.547 y se vigila aparte (`t-fases`, tope 70.000): ahí caben las runas del Flagelante y la fase 3 del Bardo, que van dentro de los bloques de clase, sin tocar los topes de las demás pruebas.

### 10.2 Medición antes / después

**Prompt fijo** (`sistemaWeb` + catálogo; mesa de 3 clases, con y sin Cantor; sin las instrucciones de la mesa ni la secuencia, ≈ 3.600 car. más):

| | Antes | Después | Δ |
|---|---:|---:|---:|
| Sin Cantor: reglas / catálogo / total | 50.873 / 25.989 / 76.862 car. (≈ 19.216 tok) | 43.588 / 21.656 / 65.244 car. (≈ 16.311 tok) | −11.618 (−15,1 %, ≈ −2.900 tok) |
| Con Cantor en la mesa | 52.515 / 25.202 / 77.717 car. (≈ 19.429 tok) | 45.230 / 20.869 / 66.099 car. (≈ 16.525 tok) | −11.618 (−14,9 %, ≈ −2.900 tok) |
| `sistemaWeb()` de referencia (margen bajo 67.600) | 67.465 (135) | 60.180 (7.420) | −7.285 |
| Todas las clases con el Cantor completo y sin situaciones (margen) | 67.547 con las seis situaciones (53) | 60.262 (7.338) | −7.285 |

De los −11.618: −7.285 de reglas (las seis reglas, 7.553, menos la línea fija) y −4.333 del catálogo.

**Entrada por turno típica** (prompt + instrucciones + secuencia + catálogo + estado del DM + 600 car. de turno; sin historial ni memoria; mock sintético con 3 jugadores):

| Escenario | Antes | Después | Δ |
|---|---:|---:|---:|
| Exploración, turno 12 | 96.778 car. (≈ 24.195 tok) | 85.158 car. (≈ 21.290 tok) | −11.620 (−12,0 %) |
| Exploración, turno 100 | 115.029 (≈ 28.757) | 103.444 (≈ 25.861) | −11.585 (−10,1 %) |
| Combate (Ogro + 2 Hambrientos) | 98.821 (≈ 24.705) | 88.206 (≈ 22.052) | −10.615 (−10,7 %) |
| Creación, nadie con ficha | 100.569 (≈ 25.142) | 63.213 (≈ 15.803) | −37.356 (**−37,1 %**) |
| Creación, 1 ficha y otro jugador por crear | 103.998 (≈ 26.000) | 66.642 (≈ 16.661) | −37.356 (−35,9 %) |

El Cantor, el estado y la memoria no cambian; el ahorro es siempre el bloque fijo (11.6 mil car. en juego, 37 mil en creación). Con una situación en el estado, ese turno recupera el bloque de su regla (0,7-2,1 mil car.).

### 10.3 Riesgos de caché medidos

El primer mensaje (reglas + catálogo) es el prefijo que el proveedor puede reutilizar; **cualquier** cambio en él invalida también el historial que va detrás. Antes cambiaba solo con la composición de la mesa; ahora cambia además cuando entra una situación, cuando se usa por primera vez una acción poco frecuente y en cada alta de jugador en la creación (ya no hay un único salto al final).

Partida típica sintética de 100 turnos (`optimizacion-uso.ts`, §3): tres jugadores crean su personaje en los turnos 1-3; nave en el puerto en el 20-21 (hundida en el 28); salto al agua en el 35-37; `sal` en el 40; trampa en el 45-55; behelit en el 65; enfermedad en el 60-70; guarida de un jefe en el 80-90.

| Variante | Turnos con prefijo nuevo (tras el 1) | Coste de entrada del prefijo en 100 turnos* |
|---|---|---:|
| Antes (todo apagado) | 1 (turno 3: la mesa ya tiene las tres clases) | ≈ 254 k tok-equivalentes |
| Después **sin** pegajosas (cada situación entra y sale) | 13 (2, 3, 20, 28, 35, 37, 40, 45, 60, 65, 70, 80, 90) | ≈ 459 k |
| Después **con** pegajosas (por defecto) | 9 (2, 3, 20, 35, 40, 45, 60, 65, 80) | ≈ 393 k |

\* Solo el primer mensaje; escritura de caché = 1,25 × la entrada y lectura = 0,1 × (precios de referencia del proveedor; **no se pueden medir desde la página**: `sample()` no devuelve el uso de caché). Es decir: **si el proveedor cachea el prefijo y la cuota se cuenta con esos precios, esta ronda no ahorra, cuesta más en una partida con situaciones** (cada cambio reescribe ≈ 17.000 tokens a ×1,25 y quita unos 190 tokens-equivalentes por turno de bloque no leído, así que una situación tendría que estar ausente más de ≈ 100 turnos para compensar). Si, por el contrario, cada vuelta se cobra completa (sin caché, o con cuota por tokens de entrada sin descuento), el ahorro es el de §10.2: −10 a −12 % en juego y −36 % en creación. Qué hacer con esa incertidumbre: (1) el panel «📊 Consumo del DM» da la entrada real por turno; si baja un 10-12 % pero la cuota sube, apagar `reglasPorSituacion` y `catalogoPorFases` (los dos que cambian el prefijo en juego) y dejar `creacionTipica` (cambia solo en la creación, donde ahorra 37 % y antes se pagaba igual por turno); (2) si se quiere conservar el ahorro y evitar escrituras, la alternativa es mandar las reglas de situación en el último mensaje (el volátil: no se cachea, no rompe nada) a cambio de pagarlas a precio completo mientras dure la situación; no se hace aquí porque el encargo es cargarlas «en el prompt» y cambia dónde lee el DM sus reglas.

### 10.4 Pruebas

- `t-fases` (nueva, 133 comprobaciones): sin situación no viaja ninguna de las seis reglas y la línea fija remite a `consultar_reglas` con los seis temas; **imprescindibles por tema** (con la situación creada con las herramientas reales —`nave`, `trampa`, `aparecer_criatura` de un jefe con guarida— o puesta en la ficha —agua, enfermedad, montura—: aparece en el estado, la regla COMPLETA está en el prompt de ese turno, las demás siguen sin viajar y la línea fija ya no nombra esa); `consultar_reglas` devuelve cada una; pegajosas (el prompt es idéntico byte a byte tras desaparecer la nave); interruptores (cada uno restaura lo anterior); creación (`[]` sin fichas, las clases de las fichas con otro jugador por crear, ahorro de más de 14.000 car., y **por cada una de las 10 clases**: el formulario valida, `guardar_personaje` guarda y su regla viaja entera en el prompt siguiente); catálogo por fases (cada acción de la lista, con firma si está activa y por nombre si no; `consultar_reglas accion` devuelve el esquema; el enum de `motor` de la página sigue siendo `NOMBRES_ACCIONES`; una acción usada pasa a llevar su firma); presupuestos (referencia ≤ 67.600 con margen real; todas las clases sin situaciones con más de 5.000 de margen; peor caso ≤ 70.000).
- `t-prompt`: la velocidad por asalto en el agua deja de ser «imprescindible siempre» y pasa a serlo con agua en el estado (con prueba de que sin agua remite a `consultar_reglas agua`). `t-catalogo-clases`: la página usa `mesaParaPrompt`. `t-limpieza-relato`: los avisos de los 4 últimos turnos a 220.
- Resto: `npx tsc --noEmit --noUnusedLocals -p .` limpio, `npm test` 74/74, `npm run audit` sin problemas (prompt de referencia 60.180), `npm run dead-exports` sin exports muertos, simulador `--n 40 --rapido` idéntico (la optimización no toca el motor), `npm run test:ui` completo al final.

### 10.5 Descartado en esta ronda

| Idea | Por qué |
|---|---|
| Q1 (memoria estable en el prefijo cacheable) | Fuera del encargo; sigue como propuesta (§9.5). |
| Bajar el nivel del modelo de narración, saltar el repaso, historial < 4 turnos | Descartadas por el dueño y por las razones de §5 y §8.3. |
| Activar las situaciones por palabras de los jugadores («barco», «nadar») | El encargo pide el estado de la partida; las palabras darían falsos positivos que mueven el prefijo sin que haya situación. |
| Quitar `clima` y `concurso_compania` del catálogo siempre | `clima` va con firma siempre que hay calendario (la página lo activa sola), así que su ahorro es 0; `concurso_compania` queda por nombre hasta usarla. |

### 10.6 Propuestas restantes (no aplicadas)

| # | Propuesta | Ahorro estimado | Riesgo |
|---|---|---|---|
| R1 | **Reglas de situación en el último mensaje** (no cacheable) en vez del prefijo: aparecer/desaparecer no cambia el prefijo. | **APLICADA (§10.7)**: quita las escrituras de caché de §10.3; cuesta 0,7-2,7 mil car. a precio completo por turno mientras la situación dure | Bajo-medio: cambia dónde lee el DM su regla |
| R2 | **Prefijo en dos tramos** (bloque fijo + bloque de mesa): solo el segundo cambia al entrar un jugador o una situación. Requiere que `sample()` exponga puntos de caché | Hasta −60 % de las escrituras | Medio: depende de una API que hoy no existe |
| R3 | **Q1** (anales, situación, detalles al prefijo cacheable) | −10 a −15 % del coste ponderado con caché | Medio (§9.5) |
| R4 | **Q4** (tablero y secuencia sin duplicar) | ≈ −900 car. por turno | Medio |
| R5 | **Q5** (notas: 12 enteras) | ≈ −1.000 car. | Medio |
| R6 | **P3 resto** (61 descripciones largas del catálogo) | ≈ −2.000 car. | Bajo-medio |
| R7 | **P4** (afinar las pistas de repaso, midiendo antes la tasa real) | ≈ −0,7 % | Medio |

R1 es la que se aplicó después de medir §10.3 (ver §10.7); las demás siguen pendientes.

### 10.7 R1 aplicada: reglas de situación y firmas en el ÚLTIMO mensaje (por defecto)

**Por qué.** §10.3 mostró que, con caché de prefijo, la versión de §10.1 (reglas en el prefijo) cuesta más que la base (393-477 k frente a 254 k tok-equivalentes por 100 turnos) y no se puede saber desde la página si el proveedor cachea. R1 elimina esa dependencia: el prefijo no cambia con las situaciones.

**Qué hace** (`OPTIMIZACION_USO.situacionesEnFinal`, `true` por defecto; `bloqueSituacion(partida)` en `src/prompt-web.ts`, enlazado en la página justo antes del estado):
- El prefijo (primer mensaje) **no lleva** las reglas de naves, agua, enfermedades, trampas, montura ni guarida: solo la línea fija «Reglas de situación (no van en este mensaje)», que dice que llegan en el último mensaje, bloque «SITUACIÓN», y remite a `consultar_reglas {tema: "naves"|"agua"|…}`.
- El **último mensaje** (el volátil, que ya cambia cada turno) lleva, mientras la situación esté en el estado (`situacionesActivas`, sin memoria: no hay pegajosas), `# SITUACIÓN`: la regla **completa** de cada situación presente y la firma de las acciones de situación activas (`trampa`, `nave`, `agua`, `montura`, `guarida`, `enfermedad`). «Imprescindibles»: el turno en que la situación aparece en el estado ya trae su regla completa (prueba por cada una de las seis, con la situación creada por las herramientas reales o puesta en la ficha).
- En el catálogo del prefijo, esas seis acciones y las tres sin estado propio (`concurso_compania`, `coronar_leyenda`, `grabar_runa`) van solo por nombre (esquema: bloque «SITUACIÓN» o `consultar_reglas accion`). Las de estado de toda la partida (`behelit`, `clima`, `regente`, `arte_marcial`, `sal`: `ACCIONES_FIJAS_EN_R1`) **conservan su firma en el prefijo**: llevarlas en el último mensaje costaría cada turno (a precio completo) más de lo que ahorran, y `clima` está casi siempre activo. Una acción poco frecuente ya usada pero sin situación ya no conserva su firma (se pierde la «pegajosa» de acciones: el error de la herramienta dice qué falta y queda `consultar_reglas accion`).
- La página cuenta el bloque en la parte `reglas` del desglose del consumo.
- `creacionTipica` y Q3 se mantienen (no empeoran la caché: creación típica solo cambia el prefijo con cada alta, Q3 hace el historial más estable).
- Retroceso: `situacionesEnFinal = false` devuelve el modo de §10.1 (reglas en el prefijo, con pegajosas); con `reglasPorSituacion = false` y `catalogoPorFases = false`, la versión base. Pruebas en `t-fases` §7 (200 comprobaciones en total).

**Medición** (`npx tsx tests/auditoria/optimizacion-uso.ts`, §3; misma partida sintética de 100 turnos con guion y mismo modelo de coste: escritura de caché ×1,25, lectura ×0,1; el bloque del último mensaje siempre ×1; solo prefijo + bloque):

| Variante | Cambios de prefijo (tras el turno 1) | Coste con caché | Coste sin caché |
|---|---|---:|---:|
| Base (9613b84, todo apagado) | 1 (turno 3) | ≈ 254 k tok-eq. | ≈ 2.021 k |
| §10.1 sin pegajosas | 14 | ≈ 477 k | ≈ 1.759 k |
| §10.1 con pegajosas (3d53f50) | 9 | ≈ 393 k | ≈ 1.853 k |
| **R1 (por defecto)** | **2 (turnos 2 y 3: altas de la creación)** | **≈ 253 k (−0,3 % frente a la base; −35,5 % frente a 3d53f50)** | **≈ 1.786 k (−11,6 % frente a la base; −3,6 % frente a 3d53f50)** |

Criterio de aceptación: R1 ≤ base con y sin caché, y mejor sin caché: **se cumple, pero con caché solo por un margen de ruido (−0,3 %)**. En el guion el bloque viaja 40 de 100 turnos (hasta 2.745 car.), bastante más que en una partida real, así que en la práctica el margen con caché será algo mayor; en una partida con muchas situaciones seguidas (nave y agua y enfermedad a la vez) podría ser ligeramente peor que la base. Lo que **no** se cuenta (y favorece a R1): cada cambio de prefijo invalida también el historial que le sigue; R1 tiene 2 (al empezar la partida) y la base 1.

**Prefijo y entrada por turno con R1** (sin Cantor / con Cantor, mesa de 3 clases): prefijo 67.205 / 68.060 car. (base 76.862 / 77.717: −9.657 car., ≈ −2.400 tok). Prompt de referencia `sistemaWeb()` 60.246 (margen 7.354 bajo 67.600); todas las clases con el Cantor completo y sin situaciones 60.328 (margen 7.272). Entrada por turno: exploración t12 96.770 → 87.144 (−9,9 %), t100 115.056 → 105.375 (−8,4 %), combate 98.818 → 89.187 (−9,7 %), creación 100.569 → 65.174 (−35,2 %; 1 ficha: 103.998 → 68.603, −34,0 %), todo sin contar el bloque «SITUACIÓN» (0,5-2,7 mil car. solo en los turnos con situación).

**Riesgos de R1.** (1) Cambia dónde lee el DM sus reglas: si la situación aparece en un turno y el DM ya ha respondido sin ella, el aviso llega en el turno siguiente; para ese caso queda `consultar_reglas`. (2) Un DM que vea la regla solo mientras la situación está en el estado podría «olvidarla» al salir de ella (por diseño: sin estado no hay regla). (3) Más caracteres a precio completo en los turnos con situación. (4) Sin las firmas pegajosas, una acción poco frecuente ya usada fuera de situación necesita `consultar_reglas accion` o el error de la herramienta. (5) Si no hay caché, R1 ahorra un 11,6 % frente a la base (y 3,6 % más que §10.1) en el guion, y −8 a −10 % en juego, −35 % en creación en la entrada medida.

## 11. Modo «ahorro»: otra forma del turno (apagado por defecto)

Problema: con una cuenta gratuita, 3 mensajes agotan los usos. Datos de 206 turnos jugados: ≈ 132.000 car. por ronda y 2,6 rondas por turno (la herramienta `motor` reenvía todo en cada una): ≈ 340.000 car. por turno. Recortar el prompt único no bastaba. Se activa en ☰ para cada mesa (o con `OPTIMIZACION_USO.ahorro`, `src/fases.ts`); apagado, la entrada del DM es la de antes byte a byte (comprobado con las seis escenas de la medición).

**Cómo es el turno** (`src/ahorro.ts`, `turnoAhorro` en la página):
1. **Decidir.** Sin herramientas: el DM responde un JSON con las acciones del motor. Lleva solo la mecánica de la escena (combate, diálogo, exploración, viaje, magia, descanso, creación), las firmas completas solo de sus acciones (el resto, por nombre), el estado recortado, la situación y los dos últimos turnos; sin crónica ni anales. El programa ejecuta. Si pide otra ronda, falla algo o consulta, hay una continuación corta (máximo 3).
2. **Narrar.** Sin catálogo ni reglas mecánicas: identidad, límites, secretos, continuidad, memoria relevante (lo reciente entero; de lo antiguo, lo que nombra la escena y los compromisos; índice de lo omitido y `consultar_reglas {tema: "memoria"}`), historial y lo ya resuelto. Lo que hay que anotar va en un bloque final `<<registro […]>>` que el programa ejecuta y el jugador no ve.
3. Si la decisión no es un JSON válido, se hace el turno de siempre. El repaso solo salta con pista fuerte o un registro rechazado, con una entrada mínima (≈ 2.000-4.000 car.).

**Variante descartada (C1):** una sola llamada con herramientas y el contexto recortado sigue necesitando ≈ 2 rondas: entre 25 % y 45 % más cara que las dos llamadas.

**Medición** (`node tests/auditoria/ahorro.mjs`, ≈ 1 min; partida sintética de 100 turnos). Medido: el tamaño de cada llamada que arma la página. Estimado: las rondas por turno y la probabilidad de continuar, respaldo y repaso. Miles de caracteres por turno, sin caché:

| escena | actual (1 ronda) | decidir | narrar | continuación | actual por turno | ahorro | peor caso |
|---|---|---|---|---|---|---|---|
| diálogo | 142 | 35 | 50 | 19 | 318 | 99 | 155 |
| exploración | 142 | 41 | 51 | 20 | 361 | 111 | 167 |
| combate | 144 | 48 | 50 | 24 | 439 | 124 | 186 |
| magia | 139 | 43 | 51 | 21 | 410 | 117 | 175 |
| viaje | 142 | 41 | 51 | 19 | 375 | 112 | 168 |
| creación | 138 | 38 | 51 | 17 | 323 | 104 | 156 |
| **media ponderada** | | | | | **377** | **112** | **170** |

Llevado a la base real de 340 k: **≈ 100 k por turno (3,4 veces menos); ≈ 150 k en el peor caso**. Si la plataforma cachea el prefijo (escritura ×1,25, lectura ×0,1), la ventaja baja a 1,5-1,6 veces, porque el modo actual reutiliza caché entre sus rondas y dos llamadas distintas casi no.

**Comparación de calidad** (un turno por escena y modo, una campaña pequeña inventada, el modo actual con la herramienta emulada por texto; juzgadas sin saber cuál era cuál; una muestra así de pequeña orienta, no prueba):

| escena | resultado | por qué |
|---|---|---|
| diálogo | mejor el ahorro | tiró lo que tocaba y no inventó a nadie |
| exploración | empate | el ahorro guardó mejor el secreto, con peor prosa (su tirada falló) |
| combate | empate | los dos resolvieron el turno de la otra jugadora; el ahorro, con dos errores de redacción |
| magia | **peor el ahorro** | sacó a los personajes de la posada sin que nadie lo dijera |
| viaje | **peor el ahorro** | viajó con `tiempo` en vez de `viajar`, sin encuentro, y cruzó sin decirlo el puente que juraron no cruzar de noche |
| creación | empate | |

Los dos fallos son de la llamada de decisión.

**Arreglo y segunda ronda.** A las dos llamadas va ahora, calculado sin modelo (`pesaAqui`): el sitio exacto (dentro o fuera, quién está), «nadie se mueve si no lo dijo», la ruta pedida con sus lugares de paso, y hasta 900 car. de juramentos, peligros y secretos ligados al sitio, al destino, a la ruta o a los presentes, salidos de notas, anales, detalles, situación y crónica (destino → lugares de paso → recuerdos; no hace falta que la acción los nombre). Un `ubicacion` a un sitio lejano sin `viajar` se rechaza, y nombrar otro sitio moviéndose ya cuenta como viaje. El bloque cuesta ≈ 3.000 car. por turno; se compensó recortando la situación que va al decidir, las notas y detalles antiguos y el índice de PNJ, y la media sintética queda en 112.000.

Comparación nueva (20 turnos, modo actual con la herramienta nativa; tres situaciones de viaje, tres de magia y una secuencia de 4 turnos con una promesa y un juramento que solo está en los anales), juzgada a ciegas por quien lo programó: el ahorro, mejor en dos viajes y en la secuencia; empate en el otro viaje y dos de magia; en una de magia se detiene a avisar de la promesa en vez de hacer lo declarado. Tiende a frenar: ante un plazo o un peligro pregunta antes de viajar. Medido en esos turnos: **230.000 car. por turno el modo actual frente a 76.000** (2,7 y 2,8 llamadas al modelo; sin repaso). La secuencia se repitió tras el último arreglo, y esa segunda lectura ya no fue ciega. En los dos modos las horas de viaje declaradas son mucho menores que las del mapa.

**Riesgos.** (1) La decisión ve menos: puede resolver sin un dato que estaba en la crónica o en los anales. (2) La narración no puede tirar salvo pidiendo `<<motor>>` (una vuelta). (3) La selección de recuerdos es por nombres: un recuerdo sin nombre en común no viaja (queda pedible). (4) Con caché, la mejora es pequeña. **Recomendación:** probarlo en una mesa de prueba antes de activarlo para todos, mirando «📊 Consumo del DM» y si frena demasiado.

**Quién pone los usos** (independiente del modo): «🎙 Narrar todo con mis usos» en el menú ☰, apagado por defecto. Solo cada cual se ofrece; mientras esté conectado y con usos, los demás no gastan, y todos ven quién paga. Si se va, se queda sin usos o no recoge la acción en 40 s, narra quien la mandó, como siempre.

**Tercera ronda: órdenes explícitas, horas del mapa y opción de la mesa.**
- *Órdenes.* La regla anterior frenaba lo que el jugador mandaba. Ahora, en las dos llamadas, lo que un jugador dice que hace (atacar, encender, salir de viaje) se cumple en el mismo turno; el juramento, el plazo o el peligro se notan en una frase o un gesto y traen consecuencias. Solo se detiene cuando la orden arrastra a algo que no se ha dicho (la ruta cruza el puente que juraron no cruzar de noche): se avanza hasta ahí. Como mucho un recordatorio por turno; lo que la narración reciente ya recordó llega marcado para no repetirlo.
- *Horas de viaje.* Cuando los jugadores mandan viajar y origen y destino están en el mapa, `corregirViaje` pone en `viajar` las horas del mapa (y la frase del jugador como `cita`) y ajusta `ubicacion`. Si es más de una jornada y no dicen que no paran, caminan 8 h y quedan de camino.
- *Opción de la mesa.* ☰ → «💰 Modo ahorro (en prueba)»: apagada por defecto, por partida (`mesa/config.ahorro = {on, por, ts}`; «Reiniciar» e «Importar» la apagan), la cambia quien puede fijar el nivel del DM y se ve quién la encendió. Vale para los turnos que empiecen después. Si la primera decisión falla o no se puede leer, el turno sigue por el camino de siempre. «📊 Consumo del DM» da la media de turnos con ahorro y sin él. `OPTIMIZACION_USO.ahorro` sigue en `false`.
- *Cuarta ronda: lo que enseñó una partida real (90 turnos con ahorro).* 9 turnos acabaron sin relato y hubo que pedirlo otra vez; en los 4 guardados con un golpe declarado y sin tirada, la causa fue la misma: sin combate abierto, «cargar», «un corte», «espadazo» o «latigazo» no se detectaban como pelea, la decisión no llevaba `atacar` ni `iniciativa` y gastaba las 3 rondas a ciegas; después la narración pedía otra acción por segunda vez y no quedaba texto. Ahora: detector amplio; si el modelo pide una acción de otra escena, la siguiente ronda ya trae sus firmas (`ampliarEscena`); lo que falla en la narración se corrige con una ronda de decisión, y la segunda vuelta está obligada a contar (`YA_NARRA`); quien narra no puede jugar un segundo asalto (`sinOtroAsalto`); se aceptan «empuñar» y los deslices del `plano`; atacar a quien no tiene ficha explica cómo registrarlo (también en el modo normal). Medido en esa partida: ≈ 126.000 car. de entrada por turno con ahorro; sin él, ≈ 122.000 por ronda, con 2,4 rondas de media (≈ 298.000 por turno).
- *Quinta ronda: golpes y reacciones que faltaban.* En 38 turnos de combate con ahorro, 0 reacciones pedidas. Se comprueba en código (README 166). Coste: ninguna llamada de más si no falta nada; una corta por golpe pendiente o reacción de ataque.
- *Pendiente en el modo actual (no cambiado).* `viajar` acepta las horas que ponga el DM: la acción no tiene destino y nada las contrasta con el mapa. Propuesta: que el motor haga esa comprobación al mover al grupo y avise (o corrija) como en el modo ahorro.
