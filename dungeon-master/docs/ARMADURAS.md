# Armaduras por clase (reforma de armaduras; decisión del dueño)

Qué armadura cuenta para cada clase, qué armaduras especiales hay y qué cuesta llevar la pesada. Código: `src/armadura_clase_base.ts` (puro), `src/armadura.ts`, `src/armaduras_catalogo.ts`, `src/manos.ts` (`caEfectiva`), `src/pruebas.ts`, `src/reglas.ts`, `src/sustento.ts`, `src/rasgos.ts`, `src/velocidad.ts`. Medidas de equilibrio: `docs/BALANCE.md` §36. Suites: `tests/motor/t-armadura-clase.ts` y `tests/motor/t-armadura-costes.ts`.

## Interruptor por partida

Todo lo de aquí depende de `reglas_armadura` (en la partida y copiado a cada personaje). **Lo trae `nuevaPartida()`** (versión 1) y `guardar_personaje` lo copia al personaje al crearlo. Una partida guardada antes **no lo tiene y sigue exactamente con las reglas antiguas**: la misma CA, la misma protección por regiones, la misma velocidad, sin costes nuevos y sin armaduras especiales en el botín ni en las tiendas. `normalizarPartida` nunca lo activa (solo marca a los personajes de una partida que ya lo trae). La prueba está en `t-armadura-clase` (ficha antigua: CA, `armaduraPuesta = armaduraDe`, regiones, resistencias, furia) y `t-armadura-costes` (cada coste, con la partida antigua sin efecto).

## Quién lleva qué («la armadura no cuenta»)

| Clase | Ligera (cuero, tachonado, gambesón, pieles) | Media (escamas, coraza, brigantina) | Pesada (mallas, loriga, placas, brazales, grebas, gorjal) | Escudo |
|---|---|---|---|---|
| Caballero Juramentado | sí | sí | **sí** | sí |
| Mercenario del Cuervo | sí | sí (su kit: escamas) | no cuenta | sí |
| Cazador de Brujas | sí | sí | no cuenta | sí |
| Degollador | sí (y solo ligera para el furtivo) | no cuenta para el furtivo, da CA | no cuenta | sí |
| Berserker de Ceniza | sí (pieles y cuero) | no cuenta | no cuenta | sí |
| Hechicero, Segador, Barbero, Cantor… | sí | sí | no cuenta | sí |
| Flagelante | **ninguna del catálogo** | no cuenta | no cuenta | no cuenta |

Yelmo y almófar son libres para todos (menos el Flagelante, que solo cuenta con lo suyo). Loriga = pesada (como Cota de mallas, CA 16); brigantina = media (como escamas, CA 14). **Nunca se rechaza**: la pieza se apunta, se vende y se recibe como botín; solo no da CA, ni protección por regiones, ni la resistencia de su encantamiento. La ficha y el estado compacto del DM lo avisan («🚫 no cuenta»). Con las reglas nuevas, la armadura media o pesada que no cuenta ya no bloquea la furia ni el furtivo. La CA se ajusta restando lo que daba la pieza descartada frente a la mejor alternativa permitida (aproximación: la CA de la ficha la escribe el DM).

## Defensa sin armadura

- **Berserker:** CA 10 + DES + CON (+2 con escudo). Suelo: si lleva solo pieles, la CA no baja de ahí.
- **Flagelante:** CA 10 + DES + SAB + 1, sin escudo. Cicatrices de la penitencia: protección física natural en todo el cuerpo (cortante, perforante y contundente) de 2 (hasta el nivel 8), 3 (9-12) y 4 (13+), sin tirada y sin metal. Movimiento sin armadura: +3 m desde el nivel 4 (el nivel 2 de su tabla de progresión).
- El estilo de combate Defensa (+1 CA) solo vale con una armadura que cuente.

## Armaduras especiales

Sin penalización de Sigilo, modestas, solo cuentan para su clase (para las demás son ropa) y **no sustituyen** la fórmula de Defensa. Aparecen en el botín (tesoro), en las tiendas y en el kit inicial solo en partidas nuevas.

| Clase | Pieza | Regiones | Protección (cortante/perforante/contundente) | Rareza | Precio |
|---|---|---|---|---|---|
| Berserker | Pieles de ceniza | torso, abdomen, brazos | 3/2/3 | común | 45 po |
| Berserker | Capucha de trofeo de caza | cabeza, cuello | 3/3/2 | poco común | 70 po |
| Berserker | Calzas de cuero ceniciento | piernas | 3/2/3 | común | 35 po |
| Flagelante | Hábito de penitente | cuerpo salvo cabeza | 2/2/2 | común | 20 po |
| Flagelante | Vendajes de sangre | torso, abdomen, brazos | 3/3/3 | poco común | 60 po |
| Flagelante | Cilicio de Haema | torso, abdomen | 5/4/2 | rara (hallazgos y jefes) | 150 po |

Kits iniciales nuevos: Mercenario del Cuervo, **Armadura de escamas y escudo** (antes cota de mallas; su rasgo ya no dice «todas las armaduras»); Berserker, Pieles de ceniza; Flagelante, Hábito de penitente.

## Costes de la armadura pesada (solo la que cuenta: el Caballero)

| | Cota de mallas / loriga | Armadura de placas |
|---|---|---|
| Sigilo | desventaja (salvo «silenciosa») | desventaja (salvo «silenciosa») |
| Acrobacias y Juego de manos | desventaja | desventaja (es prueba de DES) |
| Resto de pruebas de DES | normal | desventaja |
| Salvaciones de DES | normal | desventaja |
| Sed | +25 % (con sed a las 9,6 h) | +50 % (con sed a las 8 h) |
| Vulnerabilidad | eléctrico (doble) | eléctrico y trueno (doble) |
| FUE mínima | 13 | 15 |

Con menos FUE, −3 m de velocidad (con su motivo en `velocidadDe`). Una resistencia al mismo tipo (armadura «de pararrayos», «del campanario», Anguila) anula la vulnerabilidad: daño normal, como siempre. Sin vulnerabilidad al fuego. La armadura de escamas conserva su desventaja de Sigilo del catálogo. Las pruebas de iniciativa no llevan la desventaja de las placas. Un Mercenario con placas en el inventario no paga nada de esto: no le cuentan.

## Consulta

El texto de detalle vive en `consultar_reglas` (temas «equipo» y «clase», solo en partidas nuevas); el prompt fijo no crece (59.187 caracteres, antes y después).
