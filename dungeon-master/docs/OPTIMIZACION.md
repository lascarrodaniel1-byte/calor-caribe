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
