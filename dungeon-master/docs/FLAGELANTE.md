# Flagelante de Haema

Monje guerrero de los devotos de Haema, la diosa de la sangre. Sin armadura (CA 10 + DES + SAB); lleva maza, cadenas y 10 kunais. Cifras y reglas de las runas y los cestos: **propuesta a confirmar** (BALANCE §33).

## Rasgos de siempre

- **Comunión del dolor** (pasiva). Los PV máximos se dividen en cuatro cuartos = cuatro niveles de dolor; su daño sube +1/+2/+3/+4 en todos sus ataques. No da desventaja al atacar.
- **Sangre fría** (pasiva). La hemorragia no le quita PV y tiene ventaja en las salvaciones contra muerte.
- **Sangre ajena.** Niveles 1-2: acción adicional, bebe la sangre de un enemigo vivo y herido (2d6 + nivel PV). Desde el nivel 3 es pasiva (1d6 PV, una vez por asalto) con el golpe cuerpo a cuerpo. No sirve con no-muertos, objetos, construcciones, autómatas ni elementales.
- Devolver el dolor, Cadenas (6 m; 9 m con la Cadena de Haema), Paso elusivo, Golpe aturdidor, Desviar proyectiles.

## Runas de Haema (tatuajes)

`grabar_runa {quien, runa, region}`. Casillas: **1 / 2 / 3 / 4** a los niveles **1 / 5 / 9 / 13** (el grado de cada valor sigue la misma escala). **Sin coste:** grabar gasta 1 hora de reloj y nada más (ni tinta, ni PV, ni herida, ni sueño); no en combate; quitar es libre. Cada runa va una sola vez y en regiones concretas (`region`: cabeza, torso, abdomen, cuello, brazo izquierdo/derecho, pierna izquierda/derecha; «brazo» o «pierna» sin lado eligen el primero libre). Las heridas son solo notas de lectura (DANOS.md): no hay debilidad ni vulnerabilidad por llevar tatuajes ni apagado por heridas.

| Runa | Región | Grado 1 / 2 / 3 / 4 |
|---|---|---|
| Mano del penitente | brazos | +1 / +1 / +1 / +2 al daño cuerpo a cuerpo (plano, no se dobla en crítico, no en kunais) |
| Estigma del dolor | cabeza | +1d4 / 1d4 / 1d6 / 1d6 psíquico mágico |
| Estigma del hierro | brazos, torso | igual, de fuego |
| Estigma de Haema | torso, abdomen | igual, necrótico; **cura al portador la mitad del dado** (mín. 1) si el objetivo tiene sangre |
| Corazón de Haema | torso, abdomen | +2 / +5 / +7 / +9 PV máximos (se reajusta al subir de nivel y se conserva al guardar el personaje) |
| Costra del cauterio | abdomen, piernas | −2 / −2 / −3 / −4 al daño de fuego y ventaja contra «quemado» (no suma a una resistencia completa) |
| Paso del penitente | piernas | +1,5 / +1,5 / +3 / +3 m de velocidad |
| Cadena de Haema | cuello, brazos | cadenas a 9 m y +2 a Atletismo con ellas |

**Estigmas:** un solo Estigma activo; un único dado extra por golpe cuerpo a cuerpo (no a distancia, no con kunais). Pasa por `aplicarDano` con `fuente.magico = true`: aplica resistencias, vulnerabilidades e inmunidades, y la resistencia al daño «no mágico» no lo frena; una sola mitad por tipo. En crítico el dado se dobla; en roce, mitad. Prioridad: Descarga > runa de forja del Enano > Estigma (nunca dos dados extra).

## Cestos de sangre (interpretación mía, a confirmar)

`usar_recurso {quien, recurso: «Cestos de sangre»}`: acción adicional, solo en combate, con usos por descanso corto. La sangre del devoto se endurece en guanteletes.

| Grado (nivel 1 / 5 / 9 / 13) | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Usos por descanso corto | 1 | 2 | 2 | 3 |
| Duración (asaltos, el de activación cuenta) | 3 | 4 | 4 | 5 |
| Ataque cuerpo a cuerpo | +1 | +1 | +1 | +1 |
| Daño cuerpo a cuerpo (plano) | +1 | +2 | +2 | +2 |
| Tope de cura por asalto | 3 | 6 | 7 | 7 |

- Cada golpe que hiere (daño > 0) deja **hemorragia** en el objetivo con sangre (−1 PV por asalto; criaturas y PNJ también la sufren en combate; la de una criatura acaba con el combate) y cura al portador la **mitad del daño** (mín. 1), con el tope por asalto y sin pasar de pv_max.
- Sin sangre (no-muertos, objetos, construcciones, autómatas, elementales): ni hemorragia ni cura. Un golpe que no hiere, tampoco.
- Un solo conjuro activo: no se renueva ni se acumula, y no se gasta el uso. Se disipan al acabar el tiempo, al caer a 0 PV, al terminar el combate y con un descanso.
- **Alternativa no implementada:** que la hemorragia fuera también autoinfligida como coste. Su Sangre fría ya la anularía, así que no aportaría coste real.

## Armadura y Defensa (reforma de armaduras; solo partidas nuevas)

El Flagelante no lleva armadura del catálogo ni escudo (no cuentan, aunque los apunte). Defensa sin armadura **CA 10 + DES + SAB + 1**, calculada por el motor. **Cicatrices de la penitencia:** protección física natural en todo el cuerpo, 2 (hasta el nivel 8), 3 (9-12), 4 (13+). Sus armaduras especiales (hábito de penitente, vendajes de sangre, cilicio de Haema) suman protección por regiones sin cambiar la Defensa. **+3 m** de velocidad desde el nivel 4. Las partidas antiguas siguen como estaban. Tabla y medidas: `docs/ARMADURAS.md`, `docs/BALANCE.md` §36.

## Dónde está

`src/runas_haema_base.ts` (tablas y reglas puras), `src/runas_haema.ts` (grabar), `src/flagelante.ts` (cestos, comunión), `src/combate.ts` (Estigma, +ataque), `src/estados.ts` (tick de hemorragia ajena). Detalle para el DM: `consultar_reglas {tema: «clase», nombre: «Flagelante»}`. Pruebas: `tests/motor/t-runas-haema.ts`, `t-cestos.ts`. Simulador: `npx tsx tests/balance/simular.ts --flagelante --n 800 --variantes base,runas,cestos,ambos`.
