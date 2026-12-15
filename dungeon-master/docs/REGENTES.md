# Regentes: política en segundo plano y caída de un regente

Los tres regentes (el Juez Sin Ojos, Ysolde y la Madre de los Hambrientos) mueven ficha fuera de su dominio con la herramienta `regente` (`src/regentes.ts`): influencia por región (0-5), espías, relaciones entre ellos y jugadas. Las reglas cortas viven en `REGLAS_REGENTES` (prompt fijo); el detalle de la caída va en el retorno de la herramienta, bajo demanda.

## La caída de un regente (BALANCE §39)

**Solo partidas nuevas.** Interruptor `reglas_caida` (versión 1) en `Partida`, escrito únicamente por `nuevaPartida()`, igual que `reglas_armadura` y `reglas_fama`. Sin él, `regente accion=caida` da error («esta partida usa las reglas antiguas») y todo se comporta como siempre (la partida donde el Juez ya murió no cambia). **No hay regreso**: un regente caído no vuelve.

`regente accion=caida regente=… motivo=… [quien=…]` (el motivo es obligatorio):

1. **Marca** al regente en `EstadoRegentes.caidos` (paso, día del reloj si hay, motivo, quien, turnos). Deja de mover ficha: una `jugada` o una `relacion` suyas dan error y el aviso «llevan N turnos sin mover ficha» solo cuenta a los vivos (sin vivos, no avisa). Deja de salir como jefe o emisario fuera de zona (`encuentroDeJefe`).
2. **Su influencia se desmorona**, no se borra: `contarTurno` quita 1 punto por región cada `TURNOS_POR_PUNTO` (6) turnos hasta 0. `pesoPorInfluencia` lee el valor decreciente, así que el peso de su familia en los encuentros baja solo. Sus agentes que aún salen (familia `inquisicion`, `corte_palida`, `no-muertos` o `culto`) llevan una nota: no vienen de su parte, son desertores, fanáticos sin amo o tropa sin mando.
3. **Reacción de los vivos** (nota interna según su relación con el caído: oportunidad, alianza rota, tregua rota o neutral). Las relaciones fijadas con el caído pasan a `archivadas` y no se muestran como activas. **Ocupar su vacío:** una jugada de un regente vivo que sube influencia en una región donde al caído le queda algo da +1 extra al que la hace y resta 1 al caído; el DM decide cuándo mover ficha, nada es automático.
4. **Eco para el DM:** el retorno trae una NOTA INTERNA (carteles quemados, tropas sin mando, facciones que se mueven) para narrar sin mecánica y sin nombrar a un regente secreto. Es lore público.
5. **Sugerencia, no aplicada:** anotar una `hazana` de magnitud 5; tono gloria si lo sabrán sus víctimas o enemigos, infamia si lo sabrán sus fieles. La guía de gloria e infamia vive en `src/leyenda.ts` y `consultar_reglas fama`.
6. **Estado:** `regente accion=estado` y el texto de regentes muestran «caído el día X: motivo», la influencia residual y cuántas relaciones están archivadas.
7. **Sucesor:** el regente no vuelve, pero un lugarteniente disputado PUEDE ocupar el puesto como figura nueva con ficha propia, a criterio del DM (no se automatiza).

Límites conocidos: el dominio propio del caído (no está en `influencia`) no pierde su bonus de región ni su territorio del mapa; eso es decisión narrativa del DM. Pruebas: `tests/motor/t-caida.ts`.
