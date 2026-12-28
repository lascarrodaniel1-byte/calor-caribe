# Mundo: el Califato zhalsemenida y las Islas del norte (Skandia)

> **Encargo confirmado por el dueño:** añadir dos zonas más al mapa. **Confirmado:** que son dos zonas nuevas; el **Califato zhalsemenida** es **otro continente** (se llega por mar), desértico (Dunas de huesos, oasis, ciudad amurallada), **muy rico por los monopolios de sal**, y de él salió el **oficio de los Cazadores de Brujas**; las **Islas del norte (Skandia)** son un archipiélago **muy frío**, de **inviernos larguísimos**, de donde son los **Berserkers**, y que a veces sufre **ataques de wyrms o dragones**.
> **PROPUESTA a confirmar** (para revisar y corregir): los nombres de lugares y gentilicios, las coordenadas, la escala del mapa (1 píxel ≈ 1 km), las travesías, los climas con su peso, las horas de luz, las plantillas de encuentro, los objetos de tesoro y sus valores, y todos los detalles de gobierno y gente.

## Qué cambia

| Qué | Dónde |
|---|---|
| Regiones nuevas y centros, masas de tierra, lugares fijos, travesías por mar | `src/mapa.ts` (`REGIONES`, `Region.tierra`, `LUGARES_FIJOS`, `travesia`) |
| Lore público de las zonas, texto de `consultar_reglas {tema: "mapa"}` | `src/zonas.ts` |
| Ambientación (`consultar_reglas {tema: "ambientacion"}`), orígenes de las clases | `src/mundo.ts` (`AMBIENTACION`, `CLASES`), `src/cazador.ts` |
| Estaciones, clima, luz | `src/clima.ts` (`PERFILES`, `CICLOS`), `docs/CLIMA.md` |
| Encuentros regionales | `src/encuentros.ts` (`TABLA` con `exclusiva`, `BONUS_REGION`) |
| Tesoro regional y sal | `src/tesoro.ts` (`exclusiva`), `src/botin.ts` |
| Saber de los PNJ | `src/saber.ts` (temas `califato` y `skandia`) |
| Ilustración del mapa y su dibujo | `web/mapa-velmora.jpg`, `web/artifact.template.html` (`pintarMapa`) |
| Pruebas | `tests/motor/t-zonas-nuevas.ts`, `tests/motor/t-rutas-zhal.ts`, `tests/ui/zonas.mjs` |

Nada se guarda nuevo en las partidas: las regiones, los lugares fijos y los textos son **datos de código**. Un lugar fijo solo entra en el mapa de una partida cuando el DM lo nombra con `ubicacion`.

## El mapa (versión 4 de las coordenadas)

La ilustración que subió el dueño (`web/mapa-velmora.jpg`, ahora **1439 × 1536**) contiene el mapa de Velmora de siempre (821 × 953) **desplazado 618 px a la derecha** (se comprobó píxel a píxel) y las dos zonas nuevas. Por eso:

- `ANCHO = 1439`, `ALTO = 1536`, `VERSION_MAPA = 4`.
- Las seis regiones de siempre y las fronteras de los regentes (`TERRITORIOS`) conservan su sitio en la ilustración: solo suman 618 a la x.
- **Partidas antiguas:** un mapa guardado en la versión 3 se migra al cargar (`migrarMapa`): cada lugar suma 618 a la x (queda en el mismo sitio de la ilustración); la posición, el rastro y la ruta no cambian; la migración es idempotente. Las versiones 1 y 2 siguen migrándose como antes, directamente a la 4.
- La página dibuja el mapa con SVG sobre la imagen: `pintarMapa` escala trazos, puntos y etiquetas con `S = ANCHO / 821` (y el CSS con `--s`) para que se vean del mismo tamaño que antes. El mapa se puede acercar (hasta ×6) y mover en el visor; lugares, etiquetas y trazos se contra-escalan con `--c` (README, punto 113).
- Las regiones son 8: `Califato zhalsemenida` (centro propuesto en (500, 800)) e `Islas del norte (Skandia)` ((530, 150)). Se encuentran por alias (`califato`, `zhalsemenida`, `skandia`, `islas del norte`).

### Lugares fijos (PROPUESTA)

Nombres sobrios y coordenadas leídas de la ilustración (si el DM los nombra con `ubicacion`, se crean exactamente ahí).

| Lugar | Región | Tipo | x, y |
|---|---|---|---|
| Puerto de Aldenmar | Aldenmar | puerto | 1036, 424 |
| Embarcadero de Hollín | Las Ciénagas de Hollín | puerto | 798, 738 |
| Ciudad amurallada del Califato | Califato zhalsemenida | ciudad | 508, 870 |
| Dunas de huesos | Califato zhalsemenida | otro | 600, 752 |
| El oasis del Califato | Califato zhalsemenida | otro | 548, 950 |
| Las Salinas del Califato | Califato zhalsemenida | otro | 690, 590 |
| Puerto de las Salinas | Califato zhalsemenida | puerto | 792, 640 |
| **Mercado negro del Califato** (bandidos y mercados de Zhal; propuesta a confirmar) | Califato zhalsemenida | otro | 655, 835 |
| Puerto de Skandia | Islas del norte (Skandia) | puerto | 583, 225 |
| Fortaleza de la isla oeste | Islas del norte (Skandia) | fortaleza | 397, 141 |
| Fortaleza del estrecho | Islas del norte (Skandia) | fortaleza | 466, 201 |
| Cumbre de la isla mayor | Islas del norte (Skandia) | otro | 525, 108 |
| **Desembocadura del río de Karak** (ruta fluvial; propuesta a confirmar) | Karak-Dûm | otro (desembarco, no puerto) | 987, 263 |
| **Entrada de Karak-Dûm** (ruta fluvial; propuesta a confirmar) | Karak-Dûm | fortaleza | 1177, 120 |

Un lugar fijo se busca por su **nombre exacto** (antes una búsqueda parcial podía confundir «Puerto de Aldenmar» con un lugar llamado «Aldenmar», o «Entrada de Karak-Dûm» con «Karak-Dûm»). El DM puede inventar más lugares en las zonas con `ubicacion` (región, `direccion` y `distancia` como siempre).

## Cómo se viaja: por mar

El Califato y Skandia son **masas de tierra aparte**: solo se llega y se vuelve **por mar**.

- `viajar` es a pie y no conoce destinos; la travesía se lleva con **`nave`** (`crear`/`abordar`, `navegar` con horas y viento, `mar`, `danar`…) y el mapa con **`ubicacion`**.
- Al llamar a `ubicacion` con `viajando_hacia` un lugar de **otra masa de tierra**, el programa añade la línea «🌊 Travesía por mar de Velmora a Califato: unos N km en línea recta (≈ H h en carraca con viento normal, 11 km/h)», con la escala 1 px ≈ 1 km (propuesta). Si **nadie va a bordo de una nave**, añade además un «Aviso:» solo para el DM (no se enseña a los jugadores): crea o aborda una nave y navega, no uses `viajar`.
- Al llegar (otra llamada a `ubicacion` sin `viajando_hacia`) sale «🌊 Han llegado por mar a Califato». Mientras el grupo está fuera de Velmora, el estado del DM lo recuerda.
- Un puerto es un lugar de tipo `puerto`: ahí valen los encuentros marítimos (Bakunawa, pecio) y el botín náutico.

| Travesía (línea recta) | Distancia | En carraca (11 km/h) |
|---|---|---|
| Puerto de Aldenmar ↔ Puerto de las Salinas (Califato) | 330 km | ≈ 30 h |
| Embarcadero de Hollín ↔ Puerto de las Salinas | 100 km | ≈ 9 h |
| Puerto de Aldenmar ↔ Puerto de Skandia | 490 km | ≈ 45 h |

(La carraca es la de `TIPOS_NAVE`: una prueba vigila que la velocidad coincida. El viento y la tripulación cambian las horas como siempre.)

## Las Agujas de Vahl: solo por el río (PROPUESTA a confirmar, regla del dueño)

**No se puede viajar directamente de Skandia a las Agujas de Vahl ni de las Agujas a Skandia:** el paisaje es escarpado y montañoso, desembarcar en las Agujas es demasiado peligroso y **no hay puerto** para zarpar desde allí. Lo mismo vale para Zhal y para los puertos de Velmora a bordo de una nave. La ruta explícita (`mapa.ts`: `DESEMBOCADURA`, `ENTRADA_KARAK`, `CURSO_RIO`, `KM_RIO`, `VEL_REMONTE_KMH`; leída del mapa: el río baja desde Karak-Dûm, serpentea al sur de la cordillera y se une al mar al pie de las Agujas):

| Tramo | Distancia | Ritmo | Línea para los jugadores |
|---|---|---|---|
| 1. 🌊 Por mar (Skandia, Zhal o un puerto de Velmora) → **Desembocadura del río de Karak** (987, 263) | Skandia 410 km (≈ 37 h en carraca); Aldenmar 150 km costera (≈ 14 h); Puerto de las Salinas, la travesía en línea recta | carraca 11 km/h | «🌊 Travesía por mar de Skandia a Velmora…» / «🌊 Navegación costera…» |
| 2. 🛶 Remonte del río → **Entrada de Karak-Dûm** (1177, 120) | **330 km** (longitud del curso del río, redondeada a 10) | **4 km/h** a remo o sirga (≈ 83 h), con bote o barca, o a pie por la orilla a 4,8 km/h; la carraca y la galera no pasan | «🛶 Remonte del río de Karak: 330 km…» |
| 3. ⛰️ A pie, entrada → Agujas de Vahl | ≈ 350 km en línea recta | 4,8 km/h (≈ 73 h); la montaña es terreno difícil (el doble) | «⛰️ A pie por la cordillera…» |

La vuelta es al revés: a pie hasta la entrada, 🛶 **río abajo** (a favor de la corriente, más rápido: el DM fija las horas) y 🌊 por mar desde la desembocadura. El motor lo aplica en `moverGrupo` (la acción `ubicacion`), sin estado nuevo (se calcula en cada llamada con las coordenadas de los lugares fijos):

- `viajando_hacia` un lugar de las Agujas o de Karak-Dûm **desde otra masa de tierra** (o desde Velmora a bordo de una nave) se **reencamina**: el viaje en curso va a la Desembocadura. El DM recibe «Aviso: no hay puerto ni desembarco seguro en las Agujas: la ruta es por el río hasta la entrada de Karak-Dûm…» (los jugadores no ven los «Aviso:») y los jugadores ven 🌊, 🛶 y ⛰️ con las distancias.
- Desde la desembocadura, un viaje a las Agujas va a la Entrada de Karak-Dûm (río) con el mismo aviso; desde la entrada, a pie a las Agujas sin avisos.
- **Desde las Agujas no se zarpa:** `viajando_hacia` otra masa de tierra se reencamina a la Entrada de Karak-Dûm (a pie) con el aviso «desde Las Agujas de Vahl no se zarpa…», y se describen el río abajo y el mar final.
- Un salto sin viaje (`ubicacion` sin `viajando_hacia`) tampoco cruza: de Skandia a las Agujas el grupo queda en la Desembocadura; de las Agujas a Skandia, en la Entrada de Karak-Dûm.
- Dentro de Velmora a pie (p. ej. Agujas → Aldenmar) no hay restricción. `consultar_reglas {tema: "mapa"}` trae la sección «Ruta fluvial a las Agujas de Vahl» y la línea de `REGLAS_MAPA`; ninguna va en el prompt fijo.
- Prueba: `t-rutas-zhal` (bloque 1).

## Califato zhalsemenida, «Zhal» (lore público)

- **Tierra:** otro continente al suroeste; desierto de dunas con las **Dunas de huesos**, un **oasis** y una **ciudad amurallada**. Calor y calima de día, noches frías y casi sin lluvia.
- **«Zhal»** es el nombre corto del territorio zhalsemenida: alias del Califato en el catálogo de regiones (`REGIONES`, también «Salah ad-Din») y en el lore.
- **Gobierno y gente (solo lo público):** **Zhal es territorio del califa Ṣalāḥ ad-Dīn** (nombre propio con los signos diacríticos exactos; el normalizador de nombres quita los signos, así que se encuentra también como «Salah ad-Din»: saber, `textoZona`, `buscarRegion` y el registro de PNJ, que ahora compara sin signos). Lo manda desde la capital (su corte, por confirmar). Su gente, los **zhalsemenidas** (gentilicio propuesto): mercaderes, salineros, caravaneros, escribas, soldados de aduanas. **No hay facciones ni regentes nuevos con secretos.**
- **Riqueza: monopolios de sal.** Toda la sal de calidad del mundo sale de sus salinas y se reparte por caravanas hasta el Puerto de las Salinas y por mar a Velmora. En Velmora la sal es vida (los muertos sin rito de sal y fuego se levantan): **la Llama Gris y la Inquisición dependen de su sal**, y los **Frascos de sal** de los Cazadores de Brujas vienen de allí.
- **Cazadores de Brujas:** el oficio **nació en el Califato** y llegó a Velmora con **exiliados y mercenarios** zhalsemenidas.
- **Idioma:** el «zhalsemenida» **queda como propuesta sin implementar** (ver abajo).
- **El suelo de sal (regla del dueño):** el suelo de Zhal es tan rico en sal que **los muertos no se alzan**. No hay **Hambrientos** y, por eso, allí **no se hacen ritos funerarios** (el rito de sal y fuego que en Velmora impide que los muertos se levanten). Es lore público y regla de encuentro (el proyecto no tiene un sistema de ritos aparte del rito del cadáver de `sal {cadaver}`, que en Velmora sigue igual).
- **Cadena causal:** sal en el suelo → sin Hambrientos → sin ritos funerarios → muchas **brujas** acuden a practicar **necromancia** (los muertos no se alzaban solos) → para perseguirlas nacen los **Cazadores de Brujas** (el oficio llegó a Velmora con exiliados y mercenarios). Está escrita en el lore de Zhal (`LORE_CALIFATO`), en el rasgo «Origen» del Cazador (`mundo.ts`), en `REGLAS_CAZADOR` (en una frase), en la ambientación y en la capa pública del saber del Califato.
- **Qué criaturas no existen en Zhal** (marca `alzado: true` en el bestiario: muertos que se alzan solos, sin rito de sal y fuego): **Hambriento, Ghul de las fosas, Gigante de hueso, Ulfhedinn, Hombre oso y La Madre de los Hambrientos**, y las plantillas de esqueletos alzados. **Sí pueden existir** los espectros (Banshee del Velo) y los liches, que no dependen del suelo. Dónde se aplica: `sortearEncuentro` (las plantillas con esas criaturas o con `alzados: true` no entran en el sorteo de Zhal, ni como jefe fuera de zona ni como servidores de un regente; «Zhal» como `region` forzada vale como el Califato), `generar_botin` de una criatura alzada en Zhal (aviso al DM, el botín se genera igual), el estado del DM (`textoMapa`: «En Zhal… NO hay Hambrientos») y `aparecer_criatura` (**aviso, no error**: «no hay hambrientos ni muertos alzados en Zhal: el suelo es tan rico en sal…»; el DM puede forzarlo con el parámetro opcional `motivo` narrativo explícito, que queda anotado).
- La plantilla `huesos_caravana` («Osamentas de una caravana») dejó de ser un combate de esqueletos: ahora es un **hallazgo** («Restos de una caravana en las Dunas de huesos»), restos que la sal ha conservado y que nunca se levantan; y el bonus de familias del Califato ya no empuja a los no-muertos.

### Bandidos en las vías, mercado negro y esclavitud (confirmado por el dueño; trasfondo sobrio)

Como Zhal es relativamente más pacífica (no hay Hambrientos), **abundan los bandidos en las vías** (caravanas, rutas de sal, caminos a las Salinas y al oasis) y hay **mucho mercado negro** (sal sin tasar, salvoconductos y sellos falsos, mercancía robada) y **mercado de esclavos**. La **esclavitud existe en Zhal como hecho de la ambientación**, tratada como trasfondo de dark fantasy: sin escenas gráficas ni glorificación, con **ganchos de juego** (liberar cautivos, rutas de contrabando, mercaderes sin escrúpulos, cazadores de recompensas). Las aduanas del califa Ṣalāḥ ad-Dīn persiguen el contrabando de sal; con la trata, unos miran a otro lado y otros no. **La Llama Gris no manda en Zhal** (sí el califa). Nada cambia en las mecánicas de las clases.

- **Encuentros:** `bandidos_dunas` pasa de peso 6 a 9, el bonus de la familia «humanos» del Califato de 1,6 a 2 (el mayor de todas las regiones; los topes de peligro no cambian) y hay cuatro plantillas `exclusiva` nuevas (tabla de arriba): `emboscada_ruta_sal`, `esclavistas_caravana`, `contrabandistas_sal` y `mercado_negro`. En 1000 valores del d1000 en Zhal, las emboscadas y los bandidos son más del 20 % de los encuentros; fuera de Zhal no salen nunca.
- **Lugar:** «Mercado negro del Califato» (655, 835), lugar fijo (propuesta a confirmar).
- **Tesoro:** 6 entradas `exclusiva` del Califato (ver «Tesoro regional»), en categorías existentes.
- **Saber:** el rumor del Califato menciona los bandidos y los mercados sin licencia (sin secretos).
- **Buscados:** el tablón de la Llama no cambia (no manda en Zhal). Un cartel de contrabando o trata en los puertos de Velmora, que sí encajaría, **queda como propuesta sin implementar**.
- **Prompt fijo:** no cambia; todo va bajo demanda (`consultar_reglas {tema: "mapa"}`).

### Gusano de arena (criatura solo de Zhal; propuesta a confirmar)

Monstruo de las **Dunas de huesos** y los desiertos de Zhal: un gusano Gargantuano del color de la arena, **sin ojos** (percibe por vibraciones, de día y de noche), con una boca redonda de dientes en círculo y un lomo de placas de sílice. Los caravaneros caminan sin ritmo por la arena blanda, atan los camellos lejos y trazan las rutas de la sal lejos de sus madrigueras; dicen que las Dunas de huesos se llaman así por él. Lore público sobrio (el origen secreto vive en su ficha, solo para el DM). Peligro 4, VD 10; ficha, habilidades, botín (dientes, placas de sílice y glándula de ácido) y calibración en `docs/BALANCE.md` §26. Solo sale en Zhal (plantilla `exclusiva`) y se sirve bajo demanda con `consultar_reglas {tema: "criatura", nombre: "Gusano de arena"}`; el prompt fijo no lo menciona.

## Islas del norte (Skandia) (lore público)

- **Tierra:** archipiélago al noroeste, de roca y turba bajo la nieve, con una isla mayor de montaña blanca, fiordos y fortalezas de piedra oscura. **Inviernos larguísimos** (260 días de 360, casi sin verano), ventiscas, nieve profunda y luz muy corta en invierno; auroras en las noches despejadas (descriptivo).
- **Gobierno y gente (solo lo público):** clanes de gente dura, marinera y pescadora, con **jarls** que mandan cada poblado y fortaleza (los **skandios**: gentilicio y títulos propuestos). El mayor poblado es el Puerto de Skandia. **Sin facciones ni regentes nuevos con secretos.**
- **Berserkers:** de aquí viene la tradición de los Berserkers de Ceniza; en Velmora llegaron como mercenarios, exiliados o náufragos del hielo (los detalles, propuesta).
- **Wyrms y dragones:** a veces atacan un poblado o una fortaleza (esporádico, peligro alto): plantillas `wyverno_skandia` (peligro 3) y `dragon_skandia` (peligro 4, invierno, peso 1), con el Wyverno y el Dragón joven de ceniza del bestiario.
- **Idioma:** el «skandio» **queda como propuesta sin implementar**.

### El invierno empuja (lore público)

El invierno dura 260 de los 360 días. Cuando el grano y la pesca no alcanzan, el jarl decide quién se queda y quién se embarca. **La Salida:** antes de que el mar se hiele, las naves parten al sur; unas saquean la costa, otras se alquilan como mercenarios (muchos en la Compañía del Cuervo) y otras comercian con pieles, ámbar y hierro frío. No es maldad: son bocas que alimentar. Quien vuelve sin nada pierde el honor; quien no vuelve deja una ración más a los suyos. En la costa de Velmora temen sus velas en otoño, y los mismos señores que los maldicen los contratan.

**Fechas (calendario del motor, días del año):** el otoño de Skandia son los días **160-199**; en Velmora eso es el final del verano (160-180) y el principio del otoño (181-199). Las naves salen en el otoño de las islas, tocan la costa entre el fin del verano y el otoño de Velmora y no pueden volver hasta la primavera de Skandia (día 100): los contratados invernan en Velmora.

### Criaturas autóctonas (PROPUESTA; solo en Skandia)

| Criatura | Peligro · VD | Encuentro | Lo esencial |
|---|---|---|---|
| Oso blanco de los fiordos | 2 · 3 | `oso_blanco_skandia` (invierno y primavera, peso 5) | nada; «Rompehielos» tira al agua («en el agua» + ralentizado) |
| Draugr | 3 · 6 | `draugr_skandia` (de noche, peso 7, 1-2) | muerto alzado; resiste lo físico no mágico salvo hierro frío, al que es vulnerable; crece a media vida (lo lleva el DM); rito de sal y fuego |
| Trol de escarcha | 3 · 6 | `trol_escarcha_skandia` (invierno, peso 4) | regenera 10 PV por asalto salvo fuego, sal, runas o sello (automático en partidas con `reglas_criaturas`; a 0 PV muere; el Troll de ciénaga sigue a mano); inmune al frío |
| Jötunn | 4 · 10 | `jotunn_skandia` (invierno, peso 2) | roca y ventisca; habla, negocia y acepta tributo (lo lleva el DM) |
| Hafgufa | 5 · 16 | `hafgufa_skandia` (solo en mar abierto, peso 1) | parece una isla; ola, vaho y tragado (una persona); el daño a la nave lo aplica el DM con `nave` |

El **Ulfhedinn**, el **Hombre oso** y el **Wendigo** (de las hambrunas del Largo Invierno) también salen en las islas (`ulfhedinn_skandia`, `hombre_oso_skandia`, `wendigo_skandia`). Sin ilustraciones: se muestra el recurso por defecto.

### La Salida en la costa de Velmora (solo partidas nuevas, `reglas_skandia` 1)

Tres encuentros en Aldenmar y las Ciénagas de Hollín, peso 0,7 cada uno (otoño ×2, resto ×0,5): `nave_skandia` (saqueadores; se pagan, se contratan o se les disuade), `banda_skandia` (buscan contrato) y `naufragos_skandia` (hambrientos; se les puede ayudar). Los skandios son gente, no villanos. A nivel 5 rondan el 10 % de los sorteos en el otoño de Aldenmar y el 3 % en primavera (Hollín, 6 % y 1 %). Sin el interruptor, el sorteo fuera de Skandia es idéntico al anterior.

## Falsa hidra (Ciénagas de Hollín y ríos; propuesta a confirmar)

En las Ciénagas y los ríos lentos vive la **falsa hidra**, o «pseudohidra»: una serpiente de agua de cuatro cuellos que los aldeanos confunden con la Hidra y por eso se cuentan tantos mitos (cabezas que se duplican, colmillos que sanan, fuego que sella cuellos). No es sobrenatural: más pequeña, más lenta y más frágil que la Hidra, sus cabezas cortadas no vuelven a crecer. Además **canta**: un canto lento que se oye sin saber de dónde y que borra de la memoria lo que se ve, y por eso en las ciénagas se cuentan «desapariciones sin nadie que las llore» (gente que se va al agua y de la que nadie se acuerda, ni su casa ni su nombre; quien lo oye no la percibe, y los sordos o con los oídos tapados con cera sí). También vive bajo el suelo: alcantarillas, sótanos inundados, minas y bodegas con agua. Se parece a la Hidra (y de ahí el mito), pero no es de su sangre; la Hidra verdadera es otra y vive más al fondo. Asusta de verdad cuando calla por cómo se mueve: cuatro cabezas a la vez, el agua que se agita sin ver el cuerpo y siseos desde varias direcciones. Lore público sobrio (el origen vive en su ficha, solo para el DM). Peligro 3, VD 5; ficha, mecánica de cabezas, aterradora y calibración en `docs/BALANCE.md` §27. Plantilla `falsa_hidra` y hallazgo `restos_hidra` exclusivas de las Ciénagas, Hollín y los ríos, y plantilla `falsa_hidra_subsuelo` solo bajo el suelo (BALANCE §27 bis); se sirve bajo demanda (`consultar_reglas {tema: "criatura", nombre: "Falsa hidra"}`); el prompt fijo no la menciona.

## Encuentros regionales (PROPUESTA)

Las plantillas nuevas llevan `exclusiva: true`: **solo entran en el sorteo en su región** (fuera de ella no pesan ni el 0,25 de las demás plantillas regionales). Así **las tablas de las otras regiones no cambian** y el simulador de balance (`tests/balance/simular.ts --n 40 --rapido`) da la **misma salida línea por línea** (solo difiere el tiempo de ejecución). Los topes de peligro por nivel se respetan (`topePeligro`: 2, 3, 4, 5).

| Id | Región | Familia | Peligro | Quiénes |
|---|---|---|---|---|
| `caravana_sal` | Califato | social | 1 | caravana de sal con aduanero y escoltas (comerciar, escoltar, robar) |
| `bandidos_dunas` | Califato | humanos | 1 | saqueadores de caravanas a camello |
| `cazadores_brujas_califato` | Califato | humanos | 2 | cazadores de brujas del oficio original (rastro, «primero se rastrea, luego se juzga») |
| `tormenta_arena` | Califato | entorno | 1 | tormenta de arena (primavera y verano) |
| `huesos_caravana` | Califato | hallazgo | 1 | restos de una caravana conservados por la sal en las Dunas de huesos (nunca se levantan; antes, esqueletos) |
| `emboscada_ruta_sal` | Califato | humanos | 2 | bandas de salteadores que viven de las vías (rutas de sal, caminos a las Salinas y al oasis) |
| `esclavistas_caravana` | Califato | humanos (social) | 2 | caravana de esclavistas con un carro de cautivos; ganchos: liberar, comprar, denunciar |
| `contrabandistas_sal` | Califato | social | 1 | arrieros con sal sin tasar, salvoconductos falsos y fardos robados |
| `mercado_negro` | Califato | hallazgo | 1 | mercado sin licencia en un caravasar entre las dunas (contrabando, papeles falsos, mercado de esclavos al fondo) |
| `gusano_arena` | Califato | monstruos | 4 | **Gusano de arena** (bestiario): emboscada desde la arena, de día y de noche, peso 2 |
| `manticora_dunas` | Califato | monstruos | 3 | Mantícora (bestiario) |
| `djinn_dunas` | Califato | monstruos | 3 | Djinn (bestiario) |
| `lobos_skandia` | Skandia | fauna | 1 | Lobo de Ceniza (otoño e invierno) |
| `berserkers_skandia` | Skandia | humanos | 2 | berserkers de un clan |
| `ventisca_skandia` | Skandia | entorno | 1 | ventisca sobre los fiordos |
| `hielo_fiordo` | Skandia | entorno | 1 | hielo quebradizo sobre un fiordo |
| `wyverno_skandia` | Skandia | monstruos | 3 | ataque de wyrm: Wyverno (bestiario) |
| `dragon_skandia` | Skandia | monstruos | 4 | ataque de dragón: Dragón joven de ceniza (bestiario), invierno, peso 1 |
| `oso_blanco_skandia`, `draugr_skandia`, `trol_escarcha_skandia`, `jotunn_skandia`, `hafgufa_skandia` | Skandia | fauna / no-muertos / monstruos | 2-5 | las cinco autóctonas |
| `ulfhedinn_skandia`, `hombre_oso_skandia`, `wendigo_skandia` | Skandia | monstruos | 4 | criaturas del continente |

Cada región tiene su bonus de familias en `BONUS_REGION` (`Califato`, `Skandia`). Se corrigió además un detalle de redondeo del sorteo: una tirada de 1000 ya no puede elegir una plantilla vetada por el tope de peligro (antes solo podía caer en la última de la tabla, que siempre era de peligro 1).

## Tesoro regional y sal (PROPUESTA)

Entradas con `exclusiva: true` y su región: solo salen en `generar_botin {region: "Califato"}` o `{region: "Skandia"}` (en las demás regiones no cambian ni el reparto ni los pesos).

| Región | Objetos (valor en po) |
|---|---|
| Califato | **Contrabando y trata** (bandidos y mercados): Sal sin tasar (6; material «sal», se gasta como sal), Fardo de mercancía robada (25), Salvoconducto falso de la aduana (12), Sellos falsos de la aduana (30), Grilletes de esclavista (6), Llave de grilletes (5) · **Frascos de sal del Califato** (8; sal de calidad, material «sal», se gasta como la sal corriente), Placa salina del Califato (15), Saquitos de especias (10), Brazalete de oro zhalsemenida (45), Ópalo de las dunas (70), Salvoconducto de la aduana (15) |
| Skandia | Pieles de lobo del hielo (10), Lingote de hierro frío de Skandia (25; material «hierro frío»), Colmillo de morsa tallado (30), Ámbar del norte (35), Piedra rúnica de un clan (20) |

La sal premium no cambia ninguna mecánica: es un Frasco de sal más caro (los regex de consumo del motor la reconocen por «sal»). El rumor de un hallazgo en estas regiones sale de los temas `califato` o `skandia` del saber (solo capas pública y rumor).

## Lore de las clases (sin cambiar mecánicas)

- **Cazador de Brujas (ajustado con la cadena de Zhal: sal → sin hambrientos → sin ritos → brujas necromantes → cazadores):** el rasgo «Origen» dice ahora que el oficio nació en el Califato zhalsemenida, Zhal, del califa Ṣalāḥ ad-Dīn, porque allí los muertos no se alzan y por eso acudieron brujas a practicar necromancia y se creó el oficio para perseguirlas, y que llegó a Velmora con exiliados y mercenarios (antes: un cuerpo paramilitar creado por la Inquisición; la Inquisición lo sigue tolerando, sin afiliación). La sal de calidad y los Frascos de sal vienen del Califato. Dado, atributos, salvaciones, rasgos y equipo, **sin cambios**.
- **Berserker de Ceniza:** nuevo rasgo de lore «Origen: Skandia…». «Elegido de Æsir» y el resto, **intactos**; adaptación al frío (inmune) como siempre.
- En el prompt fijo, el texto del Cazador pasó de «nació de un cuerpo paramilitar de la Inquisición, que lo tolera» a «nació en el Califato y llegó con exiliados; la Inquisición lo tolera» y, con la cadena de Zhal, a «nació en el Califato para cazar a las brujas necromantes de Zhal y llegó con exiliados; la Inquisición lo tolera».

## Buscados

El tablón de buscados es de la Llama Gris: **no se añade tablón en el Califato ni en Skandia**. `generarBuscado` con una de esas regiones cae en el cartel de Aldenmar (antes habría fallado). Si el dueño quiere carteles propios (p. ej. de las aduanas del Califato), es una ampliación aparte.

## Idiomas (propuesta, sin implementar)

No se crean idiomas nuevos. Propuestas documentadas por si el dueño las confirma: **«zhalsemenida»** (Califato) y **«skandio»** (Skandia). Patrón existente (`src/idiomas_base.ts`): `IDIOMAS_NOMBRES`, `POR_RAZA` y `POR_CLASE`. El Cazador de Brujas ya habla «Sol viejo» por clase; si se confirma el origen en el Califato, podría pasar a hablar zhalsemenida (decisión del dueño). Una prueba vigila que no exista ninguno por error.

## Prompt fijo

El prompt fijo pasó de **67.465 a 67.537** caracteres y, con la cadena de Zhal, a **67.561** (tope 67.600; margen 39: el único texto fijo que cambió es la primera línea de `REGLAS_CAZADOR`, que sustituye «Se parece más a un mercenario que a un inquisidor» por «Más mercenario que inquisidor» y añade «para cazar a las brujas necromantes de Zhal»): una frase corta en la línea «Regiones» («por mar, Califato zhalsemenida (desierto, monopolio de la sal) y Skandia (islas heladas)»), compensada acortando «monasterios de flagelantes» a «flagelantes» y el texto del Cazador. Todo el lore largo va bajo demanda: `consultar_reglas {tema: "mapa"}` (regiones, lugares, travesías), `{tema: "ambientacion"}`, `{tema: "razas_clases"}`, `{tema: "clima"}`, `{tema: "lugar", nombre}` (un lugar fijo o una región, aunque aún no esté en el mapa de la partida) y `{tema: "tesoro"}`. Pruebas: `t-zonas-nuevas` vigila el tope y que el lore largo no esté en el prompt fijo.

## Bestiario del grupo: bajas fuera del catálogo

**Causa del fallo** («el bestiario no se actualiza aunque matamos al Juez sin ojos»): `actualizarCodice` (`src/codice.ts`) solo miraba `partida.jefes` y, de ellos, solo las criaturas cuyo nombre estaba en el catálogo `BESTIARIO`. Así, (1) un PNJ nombrado de la trama que moría con `pnj {estado: "muerto"}` no pasaba nunca por ese código (el Juez es PNJ, no está en `jefes`); (2) un combatiente sin ficha (`iniciativa {pnj}`) que caía se perdía al cerrar el combate; (3) una criatura creada con `definicion` ad hoc que no estaba en el catálogo se ignoraba, y el panel solo listaba nombres del catálogo.

**Criterio (simple):** todo ser derrotado en combate o dado por muerto entra en el bestiario del grupo.
- Criatura del catálogo (por nombre sin artículo o alias: «Juez sin ojos» = «El Juez Sin Ojos»), esté en `jefes` o sea un PNJ muerto: cuenta como vista y derrotada en SU ficha (las capas de `saber.ts` no cambian; un rasgo que cita un nombre que solo aparece en la capa secreta no se enseña hasta que el secreto sea público).
- Criatura ad hoc o PNJ nombrado/combatiente sin ficha: `p.codice[clave].ficha` guarda lo mínimo (nombre, categoría, peligro, descripción y los ataques y rasgos de la definición; de un PNJ, solo su rol; nunca su voz, lo que quiere ni su estado). Máximo 60 seres fuera del catálogo (los más antiguos se olvidan).
- Solo entran al caer: ver a una criatura ad hoc no la registra; un aliado que cae en combate no es una baja; «herido, no muerto» no cuenta.
- El panel los muestra con la misma marca «● actualizada» que las demás; los PNJ salen como «personaje», sin peligro y como «dado por muerto». El bestiario no enseña imágenes, así que `urlArte` no interviene.
- Sin cambios en el prompt fijo. Pruebas: `tests/motor/t-codice.ts`, `tests/ui/bestiario.mjs`.

## Dos aventureros retirados y la Casa Llamabrillante (solo partidas nuevas; decisión del dueño)
- **Dónde se siembran:** `nuevaPartida()` (`src/estado.ts`) copia de `src/retirados.ts` dos PNJ en `partida.pnjs` y la mansión en `mapa.lugares`. Una partida guardada (`normalizarPartida`) no los recibe nunca: ni ellos ni la mansión; el prompt fijo no cambia (59.187) y no nombra a nadie.
- **Varok Llamabrillante:** Humano del Faro, Hechicero de fuego, noble de linaje, nivel 10, veterano, calculador y arrogante; retirado en la mansión de su casa, en Aldenmar. **Haldor «el Rompehuesos»:** Humano del Faro, Berserker de Ceniza, nivel 10, curtido, prudente y sereno; antiguo herrero de una aldea de los fiordos del norte que los Jarls de Hierro quemaron; retirado y acogido en la Casa; hacha a dos manos, hachas de mano y jabalinas. Ambos empiezan fuera de escena, con voz, lo que quieren, actitud neutral o neutral-amistosa, una agenda sobria y 3 semillas de conversación (historias de sus aventuras, sin secretos nuevos).
- **Campos nuevos en `Pnj` (`src/narrativa.ts`):** `ficha` (la ficha de combate en texto: los datos de `iniciativa {pnj}`) y `semillas` (temas que cuenta si se le pregunta). Se ven en el detalle del PNJ (estado de un PNJ activo, `pnj`, `consultar_reglas {tema: "pnj", nombre}`), solo para el DM; `pnj` al actualizarlos no los toca.
- **Fichas (nivel 10, competencia +4; el bono de veteranía lo suma el motor):** Varok, bono_ataque +8 (INT +4), CA 12, 62 PV, des 14, 1 ataque por asalto; Haldor, bono_ataque +8 (FUE +4), CA 15 (pieles), 115 PV (d12 + CON +3 y +1 PV/nivel de la Fortaleza), des 12, 2 ataques por asalto, furia con +2 al daño y resistencia a contundente, cortante y perforante.
- **La Casa Llamabrillante (lore público):** casa noble de Aldenmar, la línea dinástica de Varok. Tema de `saber` (`src/saber.ts`, solo capa pública; sin rumor ni secretos) y lugar «Mansión de la Casa Llamabrillante» (región Aldenmar, posición fija; no toca el Plano de la escena ni la posición del grupo). El tema de saber es una tabla estática: se consulta en cualquier partida, pero solo contiene lo público.
- Prueba: `t-retirados`.

## Visión en la oscuridad racial (aviso para el DM)

La ven en la oscuridad a 18 m el Tritón de las Mareas (también en aguas turbias), el Enano de Karak-Dûm, el Elfo Marchito, el Nacido Pálido y el Cenizo; el Tritón Pez linterna, a 36 m; y el Degollador con Ojos de gato (18 m, el doble si ya la tenía; con Pez linterna se toma el máximo, 36 m, sin acumular). Los metros salen de `visionEnOscuridad` (`src/degollador_base.ts`), la única fuente. El motor solo la usa en los nervios de combate; fuera de ahí lo resuelve el DM, y por eso la ficha del DM («Rasgos de raza que decides y narras tú») lleva un aviso fijo: cuenta como luz a esa distancia (sin desventaja de vista por noche ni oscuridad no mágica) y la oscuridad MÁGICA sí la sufre salvo el Pez linterna. Una `prueba` cuyo motivo hable de oscuridad, «a oscuras», «sin luz» o «noche» añade además una nota con la visión del personaje (no cambia la tirada). Solo texto de lectura: no cambia ninguna partida ni tirada existente.

## La Tarasca (solo partidas nuevas, `reglas_tarasca`; diseño del dueño, cifras propuestas)

La tarrasca de Velmora. Todo lo grande de Velmora es alguien con planes; ella no odia, no negocia ni habla: despierta, come y vuelve a dormir. Duerme bajo tierra desde antes del Sol Herido y el pueblo la cree un cuento. No está en `BESTIARIO`: ni encuentros, ni rumores, ni tablón de buscados; una sola en el mundo. Código: `src/tarasca.ts`. Imagen: `web/criaturas/la-tarasca.webp` (opcional).

**Cómo se maneja (DM).** La despierta `aparecer_criatura {nombre: "La Tarasca"}` (o «Tarrasca») o `encuentro {tarasca: {accion: "despertar", origen?, dias?}}`. El campo `tarasca` de `encuentro` va fuera del esquema a propósito: dormida no cuesta ni un carácter; la guía es `consultar_reglas {tema: "tarasca"}` y, despierta, el estado del DM añade ≤ 350 caracteres. Exige algún personaje vivo de nivel 15 o más y el reloj fijado.

**Ruta.** Estado en `partida.tarasca`. Presagios (3-14 días, 4 por defecto); brota y camina a 3 km/h hacia el sitio habitado más cercano de su masa de tierra (lugares conocidos, puertos y fortalezas fijos y «las aldeas de» cada región). Come 24 h y lo arrasa (el lugar no se borra: queda marcado; crónica en las notas del mundo). Fortalezas, capitales y sedes (Aldenmar ciudad, la catedral, Vel Morhal, las fosas de la Madre, la capital del Califato, Karak) la frenan 48 h y no caen. Tras 6 pueblos vuelve a dormir. Si el grupo está donde llega, no arrasa en esa pasada: es una escena (si se queda y no hace nada, o se va, lo arrasa al terminar de comer). La avanza el motor tras cada herramienta y en el turno automático; mientras se la combate no camina. En la página no se dibuja en el mapa: se sabe por los avisos.

**Lo que puede hacer el grupo.** `evacuar` (prueba CD 17, 4 h; con éxito no muere nadie, las casas caen igual), `cebo` (200 po, prueba CD 17; cambia el destino; uno por tramo), `retrasar` (CD 17; +12 h o +2 h; dos por tramo), `dormir` (pista `nana`, salvación de SAB CD 17; precio: −2 CON permanente de quien canta, con aviso previo), `escena` (plantar cara), `dejarse_tragar` (avisa antes).

**Combate.** Lenta (no puede correr: se puede huir). Caparazón: rayos, líneas y proyectiles mágicos rebotan (d6: con 6 vuelven). Traga a dos como mucho, regenera 10 PV por asalto y derriba lo que dé cobertura. A 0 PV no muere: cae y se levanta a los 3 días. **Solo muere** si le destruyen el corazón (CA 17, 150 PV) desde dentro, con ella caída o a un tercio de sus PV o menos; cualquier arma o conjuro vale. Caída ya no digiere y se entra y se sale sin tirada. Al morir salen todos, hay 50.000 PX, placas del caparazón y dientes (materiales: `crear_objeto` para forjar algo único) y una hazaña de magnitud 5.

**Pistas** (`accion: "pista"`): cicatriz antigua, una anciana testigo, un códice, un esqueleto dentro de su rastro; y aparte la nana. El bestiario del grupo solo enseña la leyenda popular.

## El mímico (solo partidas nuevas, `reglas_criaturas` 2)

- **Ficha:** peligro 2, VD 2 (`src/bestiario.ts`). Se pega a quien lo toca, muerde con ventaja al agarrado, inmune al ácido y a `derribado`; el fuego le hace soltar. Botín: Cola de mímico y monedas de sus víctimas.
- **Cofres (`src/mimico.ts`):** al colocar una trampa con `contiene`, o al pedir `generar_botin` de un cofre (`hallazgo` con `cofre: true`, o cofre/arcón/baúl en `region`), el motor tira 1d8 en secreto: con un 1 es un mímico. Como mucho uno cada 10 días y nunca con un combate en marcha. Si el DM pone «mímico» en el nombre de la trampa, lo es seguro.
- **Notarlo:** la trampa usa su CD de detectar; el cofre sin trampa, Percepción pasiva 15. Notado = sin sorpresa; si no, un ataque con ventaja antes de la iniciativa.
- **Lo que guardaba** no se pierde: sale al matarlo con `trampa {accion: "abrir"}`; vivo, el motor se niega.
- **Encuentro:** `mimico` (cualquier región, peso 1,5).
- **Partidas anteriores:** ni cofres, ni encuentro, ni cuenta en el bestiario del grupo.
