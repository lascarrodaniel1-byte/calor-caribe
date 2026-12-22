# Votos vinculantes a la magia

Estado: **implementado; propuesta a confirmar** (petición del usuario: «votos vinculantes a la magia, parecidos al juramento del caballero, para obtener X cosa a cambio de X cosa, pero que no se pueda hacer fácilmente: con un pergamino especial, grimorios o alguien que sepa de magia»; romper el voto tiene una **maldición mecánica**, confirmado). Solo partidas **nuevas**.

Código: `src/votos_base.ts` (versión, catálogo, bonos, penalización, ecos, textos de ficha y ayuda; sin dependencias), `src/votos.ts` (botín raro, sellar/romper/expiar/disolver, `REGLAS_VOTOS`), enganches en `reglas.ts` (`valor`, `salvacion`), `pruebas.ts`, `combate.ts` (ataque y daño), `magia.ts` (lanzamiento y CD), `recursos.ts` (descanso largo), `botin.ts`, `estado.ts`, `ayuda.ts` y `herramientas.ts` (`modificar_personaje {voto}`). Pruebas: `tests/motor/t-votos.ts`. Medición: `docs/BALANCE.md` §48.

## Interruptor

`Partida.reglas_votos = 1`, escrito **solo por `nuevaPartida()`** (patrón `reglas_armadura`). `normalizarPartida` nunca lo activa. Sin él: ningún generador de botín saca un papel de voto (ni gasta un dado), `voto {accion: sellar…}` responde que la partida no usa votos y todo queda idéntico. Los efectos cuelgan de `Personaje.votos`, que solo existe si se selló: sin votos no hay bonos ni penalizaciones. La partida de Varok y Haldor y cualquier partida empezada no cambian.

## Qué es un voto

Un **beneficio** a cambio de una **carga** que el personaje promete cumplir, con una **maldición** si la rompe. Magnitud por nivel: **plena** +1 (nivel 1-4), +2 (5-12), +3 (13+); **media** +1, +1, +2. Dos votos suman como mucho +3 por clase de tirada.

| Voto | Beneficio (lo aplica el motor) | Carga (la juzga el DM; eco cuando puede violarse) | Maldición (−2; −3 desde el nivel 13) |
|---|---|---|---|
| **Hierro** | ataque (media) | no huye de un combate ni pide cuartel mientras queden enemigos en pie | FUE |
| **Temple** | salvaciones (plena) | ninguna pieza de armadura ni escudo (eco al atacar con armadura puesta) | DES |
| **Verdad** | Persuasión, Perspicacia e Intimidación (plena) | no miente ni engaña (eco en pruebas de Engaño) | CAR |
| **Vigilia** | Percepción, Supervivencia e Investigación (plena) | no duerme bajo techo (eco en el descanso largo) | SAB |
| **Piedad** | daño (media) | no hiere a quien se rinde, huye o está indefenso (eco al atacar a rendido, inconsciente, apresado, paralizado, dormido, incapacitado, inmovilizado o aturdido) | SAB |
| **Sangre** | ataque y daño (media) | **tributo automático:** cada descanso largo empieza con el 20 % de los PV máximos menos | CON |
| **Pobreza** | salvaciones y todas las pruebas de habilidad (media) | no guarda más de 20 po por nivel (eco al ganar oro por encima) | INT |
| **Hilo** | ataque y CD de hechizos (media) | no lanza magia negra: sombra ni necromancia (eco al lanzarla) | INT |
| **Camino** | Atletismo, Acrobacias y Supervivencia (plena) | no pasa dos noches seguidas en el mismo lugar (solo el DM) | CON |
| **Libre** (solo ante un oficiante) | una categoría a elegir —ataque, daño, salvaciones, pruebas o hechizos— con magnitud **media** | la que proponga el DM, concreta y que cueste (≥ 20 caracteres) | el atributo que el DM elija |

El eco es un aviso al DM («⛓ X lleva el voto de Y: ¿esto lo vulnera?»), **nunca** una ruptura automática: decide el DM según la historia.

## Cómo se sella (difícil a propósito)

`modificar_personaje {nombre, voto: {accion: "sellar", medio, cual, oficiante?, libre?}}` (sin herramientas nuevas; siguen 89). **Hace falta uno de tres medios**; sin ninguno el programa rechaza el voto con un error claro, sin gastar oro, reloj ni papel:

1. **Pergamino especial** («Pergamino de voto: X»): objeto de botín raro, registrado con [O#]. Lo lee quien lo lleve (1 h de reloj) y se consume. Cualquiera puede.
2. **Grimorio** («Grimorio de voto: X»): botín más raro todavía. Solo lo sella un **Hechicero o un Druida con el don arcano mágico** (2 h) y **no se gasta**.
3. **Oficiante**: alguien que sepa de magia. Un **PNJ en escena** cuyo `rol` diga hechicero/a, druida, cantor, mago/a, bruja/o, sacerdote/isa, arcano, nigromante, ilusionista, oráculo, chamán, alquimista, clérigo, vidente o adivino (el PNJ se registra con `pnj {nombre, rol, en_escena}`; los retirados de la Casa Llamabrillante sirven), o un **PJ Hechicero, Druida o Cantor de Pira** distinto del propio personaje. Coste: **ofrenda de 100 + 50 × nivel po**, **4 h de reloj** y, con un PNJ, **negociación de Persuasión** (CD 13; 15 desde el nivel 5; 17 desde el 13). Si falla, pasan las 4 h, no se paga y se puede volver a intentar. Con un PJ oficiante no hay tirada (lo interpretan los jugadores).

**Un solo voto activo por personaje; dos con el don arcano mágico.** No se anula a voluntad: solo se **rompe** (maldición) o se **disuelve** (`accion: "disolver"`, ante un oficiante, **ofrenda doble**, 8 h y CD +2; no vale con el voto roto: antes hay que expiarlo).

El voto libre exige oficiante y que el DM pase `libre: {beneficio, carga, atributo}`; el motor fija la magnitud media y rechaza cargas vagas.

## Romperlo: maldición mecánica

`voto {accion: "romper", cual?, motivo}` (el DM decide qué cuenta como romperlo):

- **−2 al atributo ligado** (−3 desde el nivel 13): la aplica `valor()`, así que cuenta en todas las tiradas, salvaciones, CA por DES, etc.; la ficha lo marca («FUE 12(+1) [maldición del voto −2]»).
- **Pierde el beneficio** del voto (y el tributo de Sangre deja de cobrarse).
- **No puede sellar otro voto** mientras dure.
- Ficha: «⛓ Voto de Hierro: ROTO (…) · maldición activa»; estado compacto: «⛓ Hierro (maldición)».

Se levanta con una **expiación** (`accion: "expiar"`): (a) **rito ante un oficiante** (misma ofrenda, 8 h y negociación CD +2) o (b) una **misión o penitencia** que el DM da por cumplida (`medio: "mision"`, `motivo` ≥ 20 caracteres). Al expiar recupera el beneficio y vuelve a deber la carga.

## Botín

Solo **jefes** y **hallazgos** de peligro 2 o más, nunca saqueos ni tiendas, ni con equipo o clase pedidos, ni con `categorias` sin «documento». Probabilidad por botín: base × (0,6 + 0,2 × peligro) con base **10 %** (jefe) y **2,5 %** (hallazgo): un jefe de peligro 4, ~14 %; un hallazgo de peligro 3, ~3 %. El 75 % son pergaminos (400 po) y el 25 % grimorios (900 po); calidad «encantado». Las líneas del botín dicen el voto, su carga y cómo sellarlo.

## Fuera de alcance / a confirmar

1. **Solo PJ llevan voto** (los PNJ importantes no tienen ficha de personaje en el motor): un PNJ mago solo oficia. Un PNJ con voto sería narrativo.
2. Cifras: magnitudes por nivel, tope +3, ofrenda 100 + 50 × nivel, CD 13/15/17, 20 % de tributo de Sangre, −2/−3 de maldición, probabilidades de botín (10 % / 2,5 %), 75/25 pergamino/grimorio.
3. Que la expiación devuelva el voto vigente (en vez de extinguirlo) y que «disolver» cueste el doble.
4. Las cargas sin eco (Hierro, Camino) y las que lo tienen pero no se detectan solas (p. ej., Vigilia exige que el DM sepa dónde durmió) dependen del DM.
5. El tributo de Sangre se cobra con `descanso` (largo), no con `pasar_tiempo`.
6. El «grimorio» de voto lo lee solo un lanzador con don mágico (decisión del encargo); un Hechicero/Druida sin don necesita un pergamino o un oficiante.
