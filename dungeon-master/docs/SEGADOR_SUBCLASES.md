# Las cuatro subclases del Segador

Código: `src/segador_subclases_base.ts` (nombres, cifras, predicados, textos) y `src/segador_subclases.ts` (mecánica), con ganchos en `src/combate.ts`, `src/segador.ts`, `src/manos.ts` y `src/herramientas.ts`. Pruebas: `tests/motor/t-segador-subclases.ts`. Cifras: `docs/BALANCE.md` §50. Sin herramientas nuevas (89) y sin crecer el prompt fijo: el detalle para el DM está en `consultar_reglas {tema: "clase", nombre: "Segador"}`.

## Interruptor y elección

- Las subclases piden `reglas_segador` **2** o más (1 = reglas nuevas sin subclases). Las partidas nuevas reciben la **4**. La 3 solo cambió el tope de Deuda traspasada del Acreedor (3 por combate; la versión 2 conserva el 6) y la 4 solo el daño de *Que pague la marca* (1d6; las versiones 2 y 3 conservan 4d6; `docs/BALANCE.md` §54). Solo `nuevaPartida()` la escribe: ninguna partida guardada, tampoco una de la versión 1, cambia sola.
- El DM la fija con `modificar_personaje {nombre, subclase}` en el **nivel 3**. **Una sola vez: no se cambia.** Desde ese nivel la ficha avisa «aún sin elegir».
- Rasgos en los niveles reales **3, 6, 10 y 14**.

| Subclase | 3 | 6 | 10 | 14 |
|---|---|---|---|---|
| **Filo de la siega** | *Segada sin pausa*: si mata con la guadaña, otro golpe con ella a otro enemigo a su alcance (1 por asalto) | *Guardia del filo*: +1 CA con la guadaña empuñada, sin armadura media ni pesada | *Siega de heridos*: crítico con 19-20 con la guadaña contra enemigos por debajo de la mitad de sus PV | *Cosecha total* (1 por descanso largo): un golpe a cada enemigo al alcance, en vez de la acción de atacar. Al entrar en el Avatar (nivel 17) ocurre sola y no gasta el uso |
| **Sembrador** | *Raíces de Neter*: donde muere un enemigo bajo su guadaña o Descarga, FUE o retenido en 3 m (CD 8 + competencia + CAR; 1 por asalto). Atrapan a todos menos a él, **aliados incluidos** | *Savia compartida*: puede quemar un alma **para curarse** y un aliado a 9 m cura lo mismo (`objetivos: ["aliado"]`; si no, el más herido) | *Campo sembrado*: 6 m y ya no atrapan a los aliados | *Raíz de vida* (1 por descanso largo, sola): un PJ aliado que cae a 0 PV queda en 1 |
| **Pastor de sombras** | *Sombra del caído* (`usar_recurso`, acción adicional): un PNJ aliado compacto. Una a la vez y una por combate; se la ordena con la acción adicional (`atacar`); se borra al terminar el combate | *Sombra que distrae* (1 por asalto): ventaja al siguiente ataque de un aliado | *Ojos de la sombra*: ve y oye por ella hasta 100 m; fuera de combate puede enviarla (narrativo, nota al DM) | *Alma para la sombra*: al quemar un alma, la sombra recupera todos sus PV (o vuelve) |
| **Acreedor** | *Marca del acreedor* (acción adicional, una a la vez): si el marcado muere, lo mate quien lo mate, paga el doble de Deuda | *Traspasar la deuda* (1 por asalto, `opcion` 1-3): baja esa Deuda y la marca sufre lo mismo en daño necrótico; **tope 3 por combate** (6 en las partidas de la versión 2) | *Deuda afilada*: +1 / +2 / +3 al daño de guadaña con Deuda 5 / 10 / 13 | *Que pague la marca* (1 por descanso largo, sola): cuando Neter va a cobrar, la marca sufre 1d6 necrótico (4d6 en las versiones 2 y 3) y la Deuda baja 5 sin castigo para él |

**La sombra:** PV 4 + nivel; CA 10/10/11/12; ataque +2/+3/+4/+5; Garras de sombra 1d4/1d4/1d6/1d8 (rango 1/2/3/4). Sin magia, sin dureza, fuera de la iniciativa (no cuenta como rival ni para el tope de invocados del Druida). Los enemigos pueden atacarla.

**Sin cadenas:** el golpe extra del Filo es uno por asalto (si mata otra vez, no encadena); la Siega ancha sigue siendo 1 por descanso corto y no se gasta dentro de la Cosecha total.

## Decisiones confirmadas (usuario)

- **Raíces de Neter:** atrapan también a los aliados hasta el nivel 10 (nunca al Segador); desde *Campo sembrado* ya no.
- **Acreedor:** el tope de Deuda traspasada por combate es **3** (antes 6). Solo en partidas con `reglas_segador` 3; las de la versión 2 siguen con 6.

## Interpretaciones (a confirmar)

- «Herido» = por debajo de la mitad de sus PV (la misma función que la Guadaña hambrienta).
- El Avatar llega en el 17: por eso la Cosecha total tiene un uso propio desde el 14.
- El golpe extra del Filo busca el enemigo más cercano a 3 m. Sin plano, el siguiente en la iniciativa.
- Las raíces nunca atrapan al Segador y retienen un turno (duración «breve»). Sin plano, el DM decide a quién alcanzan.
- Quemar un alma llega en el 7: el Sembrador puede hacerlo **solo para curar** desde el 6.
- La sombra no exige que haya caído alguien en ese combate.
- El tercer escalón de Deuda afilada es 13 (en 15 Neter cobra).
- La Raíz de vida cubre a los PJ, no a los PNJ aliados.
