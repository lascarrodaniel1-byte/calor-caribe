# Artificiero (ingeniero de reliquias)

> **Todo lo de este documento es propuesta a confirmar** (cifras, cupos, costes y alcance). El dueño decidió el concepto («ingeniero de reliquias»), la magia media con infusiones, la fusión con el autómata y las competencias de oficio; los números son interpretación mía y se ajustan en `AJUSTE` (`src/artificiero_base.ts`) y en `docs/BALANCE.md` §43. **Solo partidas nuevas**: una clase nueva no cambia ningún personaje existente.

## Concepto

En la ruina de Velmora hay huesos de dioses muertos y ceniza que aún guardan fuerza. El Artificiero los **repara y activa como ingenios**: marca objetos (infusiones), lleva un autómata de ceniza y lanza artefactos. No es el Invocador (clase aún por hacer), ni el Hechicero (don arcano), ni el Barbero-Cirujano (frascos), ni el herrero del Berserker.

- d8 de golpe, atributo principal **INT**, salvaciones **CON e INT**. Ataque adicional en el nivel 4.
- Armadura ligera y media y escudo (la pesada no cuenta, como el resto de clases salvo el Caballero); armas simples y ballesta; herramientas de ingeniero.
- Equipo inicial: cuero tachonado, escudo, martillo de guerra, ballesta ligera y 20 virotes, herramientas de ingeniero y 10 po.
- Sin idiomas nuevos. Sin lista de hechizos grande.

## Rasgos por nivel

Los niveles de rasgo van desplazados (+2, salvo el 1) como las demás clases: base 2 → nivel 4, base 5 → 7, base 9 → 11, base 13 → 15. La Pericia y la fusión llegan en niveles reales 5 y 9 (excepción deliberada, como la Presa marcada).

| Nivel | Rasgos |
|---|---|
| 1 | Infusiones (1 activa, 3 planos conocidos), autómata de ceniza (sin fusión hasta el nivel 5), Granada de ceniza (2 usos), Ancla magnética, Pulso eléctrico, Torreta de campaña, Reparar (3 usos), 2 hechizos de apoyo, competencias de oficio |
| 4 | Infusiones: 3 activas, 4 planos. Ataque adicional |
| 5 (real) | **Fusión con el autómata** (CA 12 + DES + 1), **Pericia** en una competencia fija |
| 7 | Infusiones 4 y 5 planos; autómata 1d8; Granada +1d6; Ancla 2 usos; 3 hechizos; 3.ª competencia a elegir |
| 9 (real) | **2.ª Pericia** y **fusión +1 CA** más |
| 11 | Infusiones 5 y 6 planos; Arma de ceniza +2; autómata 1d10; Granada +1d6 y 3 usos; Pulso y Torreta 2 usos; Reparar 4 usos; 4 hechizos y círculo 3 |
| 15 | Granada +1d6 |

## Infusiones (`artificiero {accion: planos | infundir | quitar}`)

Una infusión marca un objeto del inventario de **quien lo lleva** (el grupo, no solo el Artificiero) con un plano. Dura **hasta el próximo descanso largo**, cuesta **1 hora de reloj** y solo se hace **fuera de combate**. Cupo de activas a la vez: 1 / 3 / 4 / 5 (niveles 1, 4, 7, 11; decisión del dueño: a nivel 1 con 2 rendía de más; el salto 1 → 3 se deja así). Planos conocidos: cupo + 1 (3 en el nivel 1), a elegir de estos seis:

| Plano | Sobre | Efecto |
|---|---|---|
| Arma de ceniza | arma | +1 al ataque y al daño (+2 desde el 11); el arma cuenta como mágica |
| Filo de brasa | arma | +1d4 de fuego por golpe (mágico; un solo dado extra por golpe, como runas y Descarga) |
| Escudo de pulsos | armadura o escudo | +1 CA |
| Coraza de resonancia | armadura o escudo | resistencia a un tipo elegido: fuego, frío, eléctrico, ácido, veneno o necrótico |
| Botas de impulso | calzado | +3 m de velocidad |
| Lente de vigía | yelmo o lente | ventaja en Percepción para notar emboscadas y trampas |

El objeto debe encajar con el plano. Un mismo objeto no lleva dos infusiones. Las infusiones se guardan en el portador (con el nombre del Artificiero) y se muestran en su ficha.

## Autómata de ceniza (`automata_crear`, `automata_atacar`)

Compañero con **PV 5 + 4 por nivel**, **CA 13 + nivel/4** y **Golpe de pistón** (competencia + INT; 1d6, 1d8 desde el 7, 1d10 desde el 11, + INT, contundente). Actúa con la **acción adicional** del Artificiero. A 0 PV queda **inutilizado** hasta que lo cure Reparar. Para el motor, el golpe es un ataque del Artificiero (atributo INT) con su competencia.

## Fusión con el autómata como armadura (`artificiero {accion: fusionar | separar}`)

**Desde el nivel real 5** (decisión del dueño: a nivel 1 sería demasiado fuerte; antes, `fusionar` da el error «la fusión llega en el nivel 5»). Acción adicional. Solo con el autómata en pie y **adyacente** (lo confirma el DM por el plano).

- Fusionado, el autómata **no actúa por su cuenta**.
- CA = 12 + DES (máx. +2) + 1 desde el nivel real 5 + 1 desde el 9. Cuenta como **armadura media** para costes y desventajas, vía la reforma de armaduras (`src/armadura_clase_base.ts`). Ninguna otra armadura de cuerpo cuenta (el escudo sí); no cuenta como pesada.
- **El daño que reciba el Artificiero se descuenta primero de los PV del autómata**; el sobrante pasa a él. A 0 PV, el autómata se **desfusiona** y queda inutilizado hasta Reparar.
- **No da +3 m de movimiento.** El autómata fusionado puede recibir Reparar. Dura hasta separarse o hasta que el autómata caiga. No hay interruptor extra: va con las partidas nuevas.
- Interacciones: la CA fusionada sustituye a la armadura y suma el Escudo de pulsos (+1) y el escudo (+2). No se documenta nada más con Cestos u otros efectos de armadura mientras no existan interacciones previas.

## Artefactos (`usar_recurso`; CD 8 + competencia + INT)

| Artefacto | Efecto | Usos |
|---|---|---|
| Granada de ceniza | hasta 4 objetivos en 3 m, salvación de DES: 2d6 de fuego (1d6 en el nivel 1 de las partidas nuevas; +1d6 en 7, 11 y 15), mitad si salvan | 2 por descanso corto (3 desde el 11) |
| Ancla magnética | objetivo METÁLICO (armadura, constructo…): salvación de FUE o retenido 2 asaltos y jalado hasta 4,5 m | 1 por descanso corto (2 desde el 7) |
| Pulso eléctrico | hasta 2 objetivos no vivos o metálicos a 9 m, salvación de CON: eléctrico y aturdido | 1 por descanso corto (2 desde el 11) |
| Torreta de campaña | solo en combate: 1d8 perforante automático contra un blanco (a 36 m) al inicio de cada asalto, 3 asaltos (lo aplica `siguiente_asalto`) | 1 por descanso corto (2 desde el 11) |
| Reparar | 1d8 + INT al autómata, a un constructo aliado o quita « (dañado)» de una pieza | 3 por descanso corto (4 desde el 11) |

## Competencias de oficio (`artificiero {accion: competencias}`)

- **Fijas:** Arcanos, Historia, Investigación y Juego de manos (más herramientas de ingeniero).
- **A elegir:** 2 más (3 desde el nivel 7) entre Medicina, Percepción, Naturaleza, Supervivencia, Perspicacia y Sigilo. Por defecto: Medicina, Percepción y Naturaleza.
- **Pericia** (competencia doble): una desde el nivel real 5 y otra desde el 9, entre las fijas (por defecto Arcanos e Investigación).
- **Ventajas por motivo** (patrón de `pruebas.ts`, por el texto del `motivo`): *Manitas de ingeniero* (Juego de manos, Investigación o Arcanos al reparar, desactivar, abrir cerraduras o mecanismos, constructos, trampas mecánicas); *Ojo de reliquias* (Arcanos, Historia o Investigación al descifrar reliquias, inscripciones, runas, huesos de dioses, ceniza); *Forja de ceniza* (al forjar, fundir, templar o soldar). La Lente de vigía (infusión) da ventaja en Percepción contra emboscadas y trampas.

## Magia media

Lista cerrada de 13 hechizos de apoyo (círculos 0-3, sin daño) tomados de `src/magia.ts`. Se guardan con `modificar_personaje {agregar_hechizos}`. Aprende 2 (3 desde el nivel 7, 4 desde el 11), círculo máximo 2 (3 desde el 11). Lanza con INT y paga el tributo normal. Al crearlo, el DM elige 2 según el trasfondo (y las 2 competencias extra y los planos). El formulario de creación solo lo recuerda al DM; no tiene controles propios.

## Para el DM

- El prompt fijo solo lleva una sección corta cuando hay Artificiero en la mesa; el detalle va en `consultar_reglas {tema: "clase", nombre: "Artificiero"}`.
- Herramienta nueva: `artificiero` (ver, planos, competencias, infundir, quitar, automata_crear, automata_atacar, fusionar, separar). Los artefactos van por `usar_recurso`.
- Pruebas: `tests/motor/t-artificiero.ts`. Balance: `npx tsx tests/balance/simular.ts --artificiero`.

## Partidas nuevas: paquete de hechizos, don arcano mágico, arma del autómata y ficha (`reglas_clases`; propuesta a confirmar)

Interruptor `Partida.reglas_clases = 1` (solo `nuevaPartida()`; el personaje lo hereda al crearse, como `reglas_armadura`). Sin él, todo igual que antes. Código: `src/reglas_clases_base.ts`, `src/artificiero_base.ts`, `src/artificiero.ts`. Pruebas: `t-artificiero.ts` (bloque 9).

- **Hechizos**: el Artificiero **no elige** en el formulario. `guardar_personaje` le guarda un paquete fijo de **protección y mejora**: **Piel de hierro** (círculo 1; +2 CA) y **Vigor de ceniza** (círculo 1; +2 FUE y ventaja en agarrar y empujar). Escudo de sal (círculo 2) solo vale contra no-muertos y no es de «nivel 1». Duda para el dueño: de los 13 hechizos de su lista, **no son de protección ni de mejora** Aliento tibio, Cerrar la carne, Sutura arcana y Restaurar (curación), Presentir y Leer el rastro (adivinación) y Luz (elemental); no se han tocado.
- **Don arcano mágico = «Ingenio innato»** (el mismo don del motor que lee pergaminos): **+1 a la CD de sus ingenios** desde el nivel 1 y, **desde el nivel real 4**, **+1 infusión activa** y **+1 uso** de Granada, Ancla, Pulso y Torreta (Reparar no). Empieza en el 4 porque el nivel 1 del Artificiero ya estaba al borde del ±10. Solo con `reglas_clases`.
- **Arma del autómata** (nivel real **9**, `nvl(7)`; `artificiero {accion: automata_arma, objeto}` fuera de combate; `automata_desarmar` la devuelve): el arma **sale del inventario** del Artificiero y la lleva el autómata (si cae, la conserva hasta que se repare). Golpea con el **mayor** de su dado y el del arma (dado y tipo de la ficha del catálogo, p. ej. 1d12 cortante del hacha a dos manos) + INT y, con cada orden, hace un **golpe adicional** con el dado del arma, sin INT (si el blanco ya cayó, no hay segundo golpe).
- **Ficha**: línea «Rasgos» con cada rasgo por nombre (infusiones, autómata, fusión desde el nivel 5, artefactos, competencias, pericia, magia de apoyo, ingenio innato, arma) y un pop-up breve por rasgo (`AYUDA_ARTIFICIERO`; tipo de ayuda «rasgo»). Es presentación: también en partidas antiguas. El formulario muestra las 2 competencias extra a elegir y los hechizos fijos.
- **Medición** (simulador, `--artificiero [--don] [--arma]`, dureza de las partidas nuevas, n = 400, política completa; BALANCE §43): ver la sección.
