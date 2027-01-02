# Estaciones y clima por región

> **PROPUESTA a confirmar por el dueño** (para revisar y corregir): los nombres locales, las descripciones, los climas con su peso y las horas de luz. **Confirmado:** el calendario de 360 días, las reglas de efectos, la adaptación por raza y clase y la «Bendición de la lluvia» del Tritón.
> Todo es **opcional por partida**: sin `partida.calendario` nada de esto actúa. Los datos viven en `src/clima.ts` (`PERFILES`); esta tabla se corrige allí.

## Calendario

Año de 360 días, 4 estaciones de 90 (Primavera 1-90, Verano 91-180, Otoño 181-270, Invierno 271-360). `calendario.inicio` es el día del año en que cae el «Día 1» de la partida (por defecto 225: mitad del otoño). Día del año = ((inicio + día − 2) mod 360) + 1. El clima de cada día sale de una semilla (día + región) con `mulberry32`: es el mismo para todos y estable al recargar. Un clima por día; la hora solo cambia la luz.

### Regiones con estaciones de duración propia (PROPUESTA)

Por defecto todas las regiones tienen 4 estaciones de 90 días desde el día 1 del año. `CICLOS` (en `src/clima.ts`) permite que una región tenga su propio comienzo y duración de cada estación (suman 360). Hoy solo **Skandia (islas del norte)**: la Primavera empieza el día 100 del año y dura 30 días, el Verano 30 (día 130), el Otoño 40 (día 160) y el Invierno **260** (del día 200 al 99 del año siguiente): casi tres cuartas partes del año y apenas un mes de verano. Con el inicio por defecto (día 225), una partida nueva en Skandia empieza en el día 26 de su invierno. El estado del DM muestra «día 26/260»; las anomalías (`clima {anomalia}`) alargan o intensifican ese invierno como el de cualquier región (hasta 60 días más), y el panel de la página lo marca igual. El resto de regiones no cambia: `fechaDe` da lo mismo que antes.

## Efectos (automáticos, solo con calendario)

| Qué | Efecto |
|---|---|
| Sed por calor | cálida ×1,25, tórrida ×1,5, calima ×1,1 extra; no al abrigo (posada, fortaleza, mazmorra, cueva, templo) ni en el agua |
| Hambre por frío | helada ×1,25, fría ×1,1 |
| Viaje | nieve y aguanieve ×0,75 de km; ventisca, tormenta y **tormenta de arena** (Califato) ×0,6 (las horas no cambian); la de arena se frena según la adaptación al **calor** (el Cenizo, inmune, no se frena) en lugar de la humedad |
| Encuentros | plantillas con `estaciones`: ×2 en ellas, ×0,5 fuera (Wendigo: Invierno; Sirenas, hombres pez y hombres lagarto: Verano y Primavera; Hambrientos y lobos de ceniza: Otoño e Invierno; Duende: Primavera y Verano; niebla: Otoño e Invierno; pantano: Primavera y Otoño; derrumbe: Primavera e Invierno; arpías: Primavera y Verano; peregrinos: todas menos Invierno) |
| Luz | fuera de [amanecer, ocaso] el estado del DM dice «amanecer» (la hora anterior), «ocaso» (la hora siguiente) o «noche cerrada» |

## Tabla región × estación (PROPUESTA)

Climas: peso relativo (llovizna es un clima suave derivado de la lluvia). «ceniza» se muestra como «lluvia de ceniza».

### Aldenmar

| Estación | Nombre local | Descripción | Temp. | Climas (peso) | Luz |
|---|---|---|---|---|---|
| Primavera | el Deshielo Gris | La nieve sucia se funde en regueros negros por las calles y las hogueras de la Llama Gris humean sobre el barro. | fresca | nublado 4, lluvia 3, niebla 2, lluvia de ceniza 1, despejado 1, tormenta 1, llovizna 2 | 07:00-19:00 |
| Verano | el Sol Pálido | El disco gris apenas calienta, pero el aire de la Ciudad-Faro se vuelve espeso y huele a brasa y a piedra recalentada. *Luz tenue: el día no llega a ser claro del todo.* | cálida | despejado 3, nublado 3, tormenta 2, calima 1, lluvia de ceniza 1 | 06:00-20:00 |
| Otoño | la Lluvia Negra | Cae ceniza mezclada con agua: los tejados chorrean tinta y los faroleros no dan abasto. | fresca | lluvia de ceniza 4, lluvia 3, niebla 2, nublado 2, tormenta 1, llovizna 2 | 07:30-18:00 |
| Invierno | el Invierno de Ceniza | Nieve gris sobre una ciudad que huele a humo; las campanas suenan apagadas y la luz muere pronto. | fría | lluvia de ceniza 3, nieve 3, nublado 2, ventisca 1, niebla 1, aguanieve 1 | 08:30-16:30 |

### Las Agujas de Vahl

| Estación | Nombre local | Descripción | Temp. | Climas (peso) | Luz |
|---|---|---|---|---|---|
| Primavera | el Deshielo de Vahl | Los neveros se parten con estruendo y los pasos se llenan de aludes menudos y de agua helada. | fresca | nublado 3, despejado 2, lluvia 2, nieve 2, ventisca 1, llovizna 1 | 07:00-18:30 |
| Verano | el Breve Estío | Unas pocas semanas de aire fino y cielo duro en las que los monasterios abren sus puertas a los vientos. | templada | despejado 4, nublado 2, tormenta 2, lluvia 1, llovizna 1 | 06:00-20:00 |
| Otoño | los Vientos Ciegos | Rachas que silban entre las agujas y arrancan el aliento; la niebla de altura se come los senderos. | fría | nublado 3, niebla 2, nieve 2, ventisca 1, despejado 1 | 08:00-17:00 |
| Invierno | la Larga Nevada | Meses de nieve que no cesa: los monasterios se cierran, los flagelantes ayunan y el silencio pesa como una losa. *El día más corto de Velmora.* | helada | ventisca 4, nieve 4, nublado 1, despejado 1 | 09:00-15:30 |

### Karak-Dûm

| Estación | Nombre local | Descripción | Temp. | Climas (peso) | Luz |
|---|---|---|---|---|---|
| Primavera | el Turno del Deshielo | Las galerías gotean y el eco de las forjas se mezcla con el agua que baja por las grietas del Sello. *Bajo tierra casi no se nota la estación: perfil casi constante.* | fresca | nublado 3, niebla 2, despejado 2, lluvia 2, llovizna 1 | 07:30-18:30 |
| Verano | el Turno de la Forja Viva | El calor de las forjas sube por los pozos y la piedra suda; fuera, el sol herido apenas se distingue. *Bajo tierra casi no se nota la estación: perfil casi constante.* | fresca | despejado 3, nublado 3, niebla 2, tormenta 1 | 07:30-18:30 |
| Otoño | el Turno de las Sombras | Las galerías se enfrían y los centinelas del Sello doblan las guardias mientras las puertas crujen. *Bajo tierra casi no se nota la estación: perfil casi constante.* | fresca | nublado 3, niebla 2, despejado 2, lluvia 1, llovizna 1 | 07:30-18:30 |
| Invierno | el Turno del Hielo en las Puertas | La escarcha cubre los portones sellados y el aliento se hiela en las bocas de las minas. *Bajo tierra casi no se nota la estación: perfil casi constante.* | fría | nublado 3, nieve 2, niebla 1, despejado 1 | 08:00-18:00 |

### El Bosque de Velo Rojo

| Estación | Nombre local | Descripción | Temp. | Climas (peso) | Luz |
|---|---|---|---|---|---|
| Primavera | la Savia Roja | El bosque rezuma savia color óxido y las voces de los muertos suenan más cerca, húmedas, entre las hojas nuevas. | fresca | lluvia 3, niebla 3, nublado 2, despejado 1, llovizna 2 | 07:00-19:00 |
| Verano | el Verano de Susurros | Bochorno bajo el dosel rojo: el aire no se mueve y cada rama parece murmurar un nombre. | templada | niebla 3, despejado 2, tormenta 2, nublado 2 | 06:00-20:30 |
| Otoño | la Caída Roja | Las hojas caen como gotas de sangre seca y alfombran los senderos con un crujido que delata a todo el que pasa. | fresca | niebla 4, lluvia 3, nublado 2, lluvia de ceniza 1, llovizna 2 | 07:30-18:00 |
| Invierno | el Invierno de los Callados | La nieve se come las voces: durante semanas el bosque enmudece, y ese silencio es peor que el murmullo. | fría | nieve 3, niebla 3, nublado 2, ventisca 1 | 08:30-16:30 |

### Las Ciénagas de Hollín

| Estación | Nombre local | Descripción | Temp. | Climas (peso) | Luz |
|---|---|---|---|---|---|
| Primavera | las Crecidas | El agua negra sube y borra los senderos; los barqueros cobran el doble y los troncos flotan como cadáveres. | templada | lluvia 4, niebla 3, nublado 2, tormenta 1, llovizna 2 | 06:30-19:30 |
| Verano | las Fiebres | Calor de caldo y nubes de insectos; el aire huele a podredumbre y los febriles deliran en las barcazas. *Tórrida: la sed corre más deprisa.* | tórrida | calima 3, tormenta 3, niebla 2, despejado 1, lluvia 1, llovizna 1 | 05:30-20:30 |
| Otoño | las Nieblas Espesas | La niebla no se levanta en semanas y la voz se pierde a tres pasos: los hombres lagarto cazan a gusto. | fresca | niebla 4, lluvia 3, nublado 2, lluvia de ceniza 1, llovizna 2 | 07:00-18:30 |
| Invierno | la Helada Negra | Una escarcha de hollín cubre las cañas y el cieno cruje bajo las botas; el frío cala hasta el hueso húmedo. | fría | niebla 4, nublado 2, lluvia 2, aguanieve 1, llovizna 1 | 07:30-17:30 |

### La Marca Hueca

| Estación | Nombre local | Descripción | Temp. | Climas (peso) | Luz |
|---|---|---|---|---|---|
| Primavera | el Fango de la Guerra | El páramo se vuelve un lodazal donde afloran huesos, hebillas y estandartes de hace un siglo. | fresca | nublado 3, lluvia 2, despejado 2, tormenta 1, llovizna 1 | 06:30-19:30 |
| Verano | la Sed de la Marca | El polvo de los huesos flota en un aire reseco y sin sombra; los pozos del páramo se agotan. | cálida | calima 4, despejado 3, tormenta 1, nublado 1 | 05:30-20:30 |
| Otoño | el Viento de Estandartes | Un viento seco arrastra ceniza y jirones de tela por los campos de batalla, con un lamento casi humano. | fresca | lluvia de ceniza 3, nublado 3, lluvia 2, tormenta 1, niebla 1, llovizna 1 | 07:00-18:00 |
| Invierno | el Invierno de los Cuervos | Nieve sobre los muertos del campo y bandadas negras que no se van: el páramo parece un cementerio de verdad. | fría | nublado 3, nieve 2, lluvia de ceniza 2, niebla 2, ventisca 1 | 08:00-17:00 |

### Zonas de ultramar (PROPUESTA, ver `docs/MUNDO.md`)

El **Califato zhalsemenida** es un desierto: calor y calima de día, noches frías (solo anotadas: las temperaturas son por día), casi sin lluvia y **tormentas de arena** (clima nuevo `tormenta_arena`, «tormenta de arena»: viaje ×0,6, no cuenta como lluvia para el Tritón). **Skandia** tiene el invierno larguísimo de arriba: ventisca y nieve con la mayor parte del peso, temperatura helada y luz corta (10:00-14:30); su verano, de solo 30 días, tiene luz de 03:30 a 22:00. Las auroras de las noches despejadas son solo descriptivas (no hay un clima «aurora»). La temperatura más baja del sistema es «helada» (hambre ×1,25), la de Skandia en invierno.

### Califato zhalsemenida

| Estación | Nombre local | Descripción | Temp. | Climas (peso) | Luz |
|---|---|---|---|---|---|
| Primavera | los Vientos de Polvo | El viento seco levanta muros de arena y el cielo se vuelve ocre durante días; las caravanas se cuentan por las que llegan. *Noches frías: la arena suelta el calor del día en cuanto se pone el sol.* | cálida | despejado 3, calima 3, tormenta de arena 2, nublado 1 | 06:00-19:30 |
| Verano | el Sol Blanco | Un sol sin piedad sobre dunas que queman los pies: casi no hay sombra y el aire tiembla sobre la arena. *Tórrida: la sed corre más deprisa. Noches frías.* | tórrida | despejado 4, calima 4, tormenta de arena 2 | 05:00-20:30 |
| Otoño | la Calma Dorada | El calor afloja y la luz se vuelve dorada; las caravanas aprovechan para cruzar las dunas antes de las noches heladas. *Noches frías.* | cálida | despejado 4, calima 2, nublado 1, tormenta de arena 1 | 06:30-19:00 |
| Invierno | las Noches Largas | Días templados y noches que hielan el agua de los odres: se viaja de día y se duerme bien abrigado. *Casi no llueve; las noches bajan a helada.* | templada | despejado 6, nublado 3, calima 2, tormenta de arena 1, lluvia 0.3, llovizna 0.3 | 07:00-17:30 |

### Islas del norte (Skandia)

| Estación | Nombre local | Descripción | Temp. | Climas (peso) | Luz |
|---|---|---|---|---|---|
| Primavera | el Deshielo Breve | Unas semanas de agua de nieve, barro y hielo que cruje: los fiordos se abren y las naves vuelven a salir. | fría | nieve 3, nublado 3, aguanieve 2, niebla 2, ventisca 1, lluvia 1, llovizna 1 | 05:30-19:30 |
| Verano | el Estío Fugaz | Un verano de semanas: sol bajo y largo, turba húmeda y gente que lo aprovecha todo antes de que vuelva la nieve. *Casi sin verano: dura un mes. Días larguísimos.* | fresca | nublado 3, despejado 3, niebla 2, lluvia 2, tormenta 1, llovizna 1 | 03:30-22:00 |
| Otoño | la Caída del Hielo | El hielo vuelve a los fiordos y las primeras ventiscas cierran los pasos: se almacena leña y se cuentan los días. | fría | nublado 3, nieve 3, niebla 2, ventisca 2, aguanieve 1 | 07:00-17:00 |
| Invierno | el Largo Invierno | Meses y meses de nieve y noche: ventiscas que sepultan las casas, hielo en el aliento y, en las noches despejadas, auroras sobre los fiordos. *El invierno ocupa casi todo el año. Luz corta; auroras en las noches despejadas.* | helada | ventisca 4, nieve 4, nublado 2, despejado 2, niebla 1 | 10:00-14:30 |

### Marca de Velmora

| Estación | Nombre local | Descripción | Temp. | Climas (peso) | Luz |
|---|---|---|---|---|---|
| Primavera | la Primavera Herida | El deshielo llega sin alegría: brotes pálidos bajo un sol que no termina de curarse. | templada | nublado 3, lluvia 3, despejado 2, niebla 1, llovizna 2 | 06:30-19:30 |
| Verano | el Verano Pálido | Días largos y de luz lechosa; calor sin brillo que reseca los caminos. | cálida | despejado 3, nublado 2, tormenta 2, calima 1 | 05:30-20:30 |
| Otoño | el Otoño Gris | Lluvias frías y cielos bajos; las hojas caen sobre un mundo que ya huele a ceniza. | fresca | nublado 3, lluvia 3, lluvia de ceniza 2, niebla 1, llovizna 2 | 07:00-18:30 |
| Invierno | el Invierno Sin Sol | Noches largas y un sol que apenas asoma: la nieve sucia cubre los caminos y el frío no perdona. | fría | nublado 3, nieve 2, lluvia de ceniza 2, niebla 1, ventisca 1 | 08:00-17:00 |

## Anomalías estacionales (nombres y ejemplos: PROPUESTA)

Una estación puede alargarse o volverse extrema por una causa de la historia. Herramienta `clima`: `anomalia` (crea), `terminar_anomalia {id}` (la cierra cuando la causa se resuelve), `ver` y `pronostico`.

- **Campos:** `nombre`, `causa` (≥ 20 caracteres, obligatoria), `tipo` (`larga` | `intensa` | `ambas`), `estacion` (por defecto la actual), `region` (por defecto la del grupo, o «todas»), `desde` (día de la partida; por defecto hoy; nunca en el pasado), `extra_dias` (0-60), `intensidad` (1-3), `publica` (por defecto `true`; `false` = rumor que solo ve el DM).
- **Larga:** retrasa `extra_dias` días el cambio a la siguiente estación en esa región, y todo lo posterior. Se implementa con un desfase acumulado: para un día de la partida posterior al final de la estación (`fin`), si cae dentro de la prórroga sigue siendo la misma estación (día 91, 92… de 90) y, pasada la prórroga, se resta `extra_dias` al día antes de calcular el día del año; los días anteriores a `fin` no cambian.
- **Intensa:** +25 % por nivel al exceso de los factores (sed, hambre, viaje), el clima se empuja a lo extremo (más nieve y ventisca en invierno, más calima y tormenta en verano…), la temperatura sube un escalón (fría → helada, cálida → tórrida) y las plantillas de encuentro con `estaciones` pesan ×1,5 más por nivel.
- **Guardas:** una activa por región, `causa` obligatoria, no en el pasado y, con turno en marcha, `cita` literal de la acción de un jugador (o `origen: "trama"` si hay un arco abierto).
- **Visibilidad:** aviso público al empezar y al terminar (solo si es pública); marcador en el panel del mapa («🥶 Invierno intenso · …»); el estado del DM trae la causa y los días que quedan.

Ejemplos propuestos (a confirmar):

| Nombre | Dónde | Tipo | Causa |
|---|---|---|---|
| El Invierno del Wendigo | Las Agujas de Vahl, Invierno | ambas (+30 días, intensidad 2) | un Wendigo despierta en las cumbres y la hambruna se extiende con la nevada |
| El Verano del Sol Herido | todas, Verano | intensa (3) | la herida de Kharoth se abre y el sol arde como una llaga |
| La Larga Noche de Ceniza | Aldenmar, Otoño | larga (+20 días) | tras la caída de la catedral, la ceniza no deja de caer |
| Las Fiebres Eternas | Las Ciénagas de Hollín, Verano | ambas (+15 días, intensidad 1) | la Madre de los Hambrientos hace hervir el agua negra |

## Adaptación por raza y clase (CONFIRMADA)

«inmune» anula el extra de ese factor (queda ×1), «bien» lo reduce a la mitad del exceso y «mal» lo sube un 25 % del exceso. La humedad (lluvia, niebla, ciénaga, tormenta) solo afecta al freno de viaje (bien: sin freno; mal: +25 %). Raza y clase se combinan: la mejor de las dos para bien/inmune y «mal» solo si ninguna lo compensa. El grupo viaja al ritmo del peor adaptado, salvo que haya un Cazador de Brujas, que reduce a la mitad el freno de todos. La ficha del DM trae una línea «Clima: …» si el personaje tiene alguna.

| Raza o clase | Frío | Calor | Humedad | Nota |
|---|---|---|---|---|
| Enano de Karak-Dûm | bien | mal | — | hijo de la piedra fría |
| Draconiano de Hollín | bien | bien | bien | escamas curtidas por las fumarolas y por el cieno de las Ciénagas: aguantan también la humedad (ya no tiene debilidad climática; corrección del dueño) |
| Varg | bien | mal | — | sangre de lobo |
| Nacido Pálido | bien | mal | — | sangre fría |
| Tritón de las Mareas | bien | mal | bien | piel que pide agua |
| Cenizo | mal | inmune | — | brasas bajo la piel |
| Berserker de Ceniza | inmune | mal | — | la furia y el pelo gris (su tradición viene de Skandia, la tierra del invierno larguísimo; ya era inmune al frío) |
| Cazador de Brujas | bien | — | bien | explorador nato (su oficio nació en el desierto del Califato; no se toca la adaptación) |
| Caballero Juramentado | — | mal | — | el hierro pesa al sol |
| Flagelante | bien | — | — | el dolor lo curte |

El **Draconiano de Hollín** es «bien» con el calor y con el frío (la mitad del exceso, no inmune) y «mal» con la humedad: su propia región natal frena al grupo bajo la lluvia, la niebla y la ciénaga si él es el peor adaptado (propuesta del dueño; ver `docs/BALANCE.md` §24).

Todos los demás (Humano del Faro, Elfo Marchito, Mercenario del Cuervo, Degollador, Segador, Hechicero, Barbero-Cirujano) son neutrales. El Caballero Juramentado «mal con el calor» se aplica solo por la clase (no se comprueba el blindaje de la ficha).

## Sed de la armadura pesada (reforma de armaduras, solo partidas nuevas)

Aparte del clima, y **haya o no calendario**: el Caballero Juramentado con **cota de mallas o loriga** que CUENTA acumula sed un **25 % más deprisa** (llega a «con sed» a las 9,6 h en vez de a las 12) y con **armadura de placas**, un **50 % más** (a las 8 h). Beber lo reinicia como siempre. La armadura que no cuenta (la lleva otra clase) no cambia nada, ni las partidas empezadas antes de la reforma (sin `reglas_armadura`). Detalle en `docs/ARMADURAS.md`.

## Tritones y la lluvia (CONFIRMADA)

«Bendición de la lluvia»: con llovizna, lluvia o tormenta (la niebla no cuenta) y **al aire libre** (no en posada, fortaleza, mazmorra, cueva ni templo; sin dato del lugar se asume exterior), el Tritón no acumula sed (ni el extra por calor ni el ×2 de estar en tierra; la que ya tenía no se la quita: para eso, beber), la piel reseca se renueva (cuenta como mojado) y sale la condición «piel reseca» si la tenía, y gana **+1** (**+2** en tormenta) a ataques, pruebas de habilidad y salvaciones de la herramienta `prueba`, con «lluvia +1» en el desglose. Solo con calendario activo. El aviso «🌧 La lluvia sacia al Tritón» sale una vez al empezar la lluvia.

## Tormenta de arena con reglas (`reglas_arena`; solo partidas nuevas)

Código: `src/arena_base.ts` (lecturas) y `src/arena.ts` (reglas). Pruebas: `t-arena`. Vale en el Califato, al aire libre y sin refugio, cuando es el clima del día, cuando sale el encuentro `tormenta_arena` (2 a 5 h) o cuando la levanta el DM (4 h).

| Qué | Efecto |
|---|---|
| Visión | a más de 9 m no se ve: ni disparos ni hechizos contra alguien más lejano (no se gasta nada). Hace falta plano |
| Disparos | desventaja, también para los enemigos |
| Ojos | cada asalto, CON CD 12 o «cegado (arena en los ojos)» hasta el siguiente. Taparse la cara (acción adicional) lo evita; los enemigos sin ficha se tapan tras el primer fallo |
| Viaje | el mejor en Supervivencia tira CD 13; si falla, la mitad de los km |
| Sed | ×1,25 sobre la del calor |
| Exentos | gusano de arena, djinn, mantícora y criaturas de arena |

Se maneja con `usar_recurso {recurso: "Tormenta de arena", opcion: cubrirse|descubrirse|refugio|salir|empieza|acaba|ver}`; el DM ve la línea en el estado solo mientras hay tormenta. **No medido:** cuánto cambia las victorias.
