# Huesos de dioses

> Si vas a jugar, no leas `src/huesos_base.ts`: ahí están los secretos (custodios, guardianes y rivales). Este documento no los cuenta.

Interruptor por partida `reglas_huesos`: solo lo escribe `nuevaPartida()`. Una partida empezada antes no cambia.

Todo va por `usar_recurso {quien, recurso, opcion, objetivo, hueso}` (campos fuera del esquema: sin herramientas nuevas). La guía completa del DM es `consultar_reglas {tema: "huesos"}`.

## Quemar una astilla (una por persona y combate; se gasta)
| opcion | efecto |
|---|---|
| `repetir` | Repite la tirada propia recién fallada (`prueba`, incluidas salvaciones pedidas con ella, o `atacar`). Sin acción. |
| `golpe` | El próximo golpe propio que acierte es mágico y suma 2d6 radiante. La astilla se gasta al acertar. |
| `levantar` | Un caído a su lado recupera 1 PV. Cuesta la acción. |

## Engarzar (permanente)
`engarzar` en un arma, armadura o amuleto, con `hueso: {monta}`: un Artificiero o un Enano de Karak-Dûm del grupo (4 h) o un herrero (8 h). Máximo dos; con dos se oyen cosas (−2 a salvaciones de SAB y a Percepción). `quitar` deshace una. `examinar` dice de qué dios es (Arcanos CD 13; el Artificiero, sin tirada).

- Sol (Ka'i): da luz; +1d4 radiante a no-muertos.
- Luna (atribuida a Kashi): visión en la oscuridad 18 m; ventaja contra el miedo.
- Sin nombre: una fila al azar de seis (dos malas). El Artificiero nunca saca las malas.

## Rastro
Quemar suma 2, engarzar 1; lo que se lleva encima suma hasta 3; baja 1 al día; tope 8. Cada punto sube un 35 % el peso de los encuentros que buscan huesos (Inquisición, contrabandistas, saqueadores).

## El Hueso Mayor
Un hueso de «un dios olvidado, sin nombre» (dato único: `DIOS_HUESO`), en tres piezas, una por tierra. Al crear la partida se sortea en secreto el custodio de cada una y un rival. Las tres juntas dan **un** deseo, sin precio: revivir, curar, romper un juramento, salvar un pueblo, +2 a una característica o un objeto legendario. No resucita dioses, no enciende el sol, no mata regentes ni jefes, no dice quién mató a los dioses ni da más deseos. Pide confirmación antes de gastarse.

## Guardianes «tocados por el hueso»
Casi todos los custodios traen defensa o dificultad propia: una bestia del bestiario con plantilla, un monstruo nacido del hueso (tres en total, sin ilustración: **La Cosida**, **El Aguador de Sal**, **El Mascarón**) o un sitio torcido. La plantilla reescribe PV, CA y ataques según el nivel medio del grupo (mínimo, el de nivel 5) y añade un rasgo de la tierra. Al sacar la pieza la bestia vuelve a ser normal y lo nacido del hueso muere en paz. A partir del nivel 5, un 2 % de los encuentros es una bestia tocada suelta, con una astilla dentro.

## Astillas
En partidas con la regla, cada botín peleado o hallado tiene un 10 % (+4 por punto de peligro sobre 1) de traer una. Cifras en `BALANCE.md` §58.
