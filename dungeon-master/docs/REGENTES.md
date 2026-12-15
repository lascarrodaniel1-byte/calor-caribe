# Regentes: política en segundo plano, caída de un regente y el cuarto regente (el Califa)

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

## El cuarto regente: el Califa Khosrau I, «el alma inmortal» (BALANCE §40)

**Solo partidas nuevas.** Interruptor `reglas_califa` (versión 1) en `Partida`, escrito únicamente por `nuevaPartida()` (como `reglas_fama` y `reglas_caida`). **Sin él, todo queda idéntico a antes:** `REGENTES` sigue con tres, `resolverRegente("califa")` da «no es un regente», `regente accion=estado` solo muestra 3 relaciones, el sorteo de jefes fuera de zona no lo incluye (ni forzando `jefe: "califa"`) y el bestiario del grupo (códice) no lo cuenta. La partida de Varok y Haldor no cambia. Con él, el Califa participa en `resolverRegente` (alias «califa», «el califa», «khosrau», «Khosrau I», «Califa Khosrau», «alma inmortal»), `estado`, jugadas, relaciones, influencia, caída y encuentros de jefe. Su id es `Khosrau I`; su ficha, «Khosrau I, el Alma Inmortal» (`src/bestiario.ts`, con `soloConCalifa`); su trato, en `src/tratos_datos.ts`.

**Decisiones del dueño (lore).** Khosrau I es el califa y la cabeza pública del Califato zhalsemenida, rey del imperio. Es un **invocador** (golems elementales y djinns bajo su control) y además hábil con la **espada** (combatiente mixto). Avala la esclavitud. Conoce todos los secretos de los cazadores de brujas «del oficio original» y puede usar sus técnicas como herramientas. **No es enemigo de ningún regente:** los usa comercialmente por la **sal**. Como los otros, **delega**: casi nunca da la cara fuera del Califato; actúa por emisarios y servidores (cazadores de brujas, esclavistas, djinns atados, golems; el gusano de arena, solo dentro del Califato). Su base y su influencia 5 es el Califato (`Califato zhalsemenida` 5/5 «su base» en el estado); su política llega por la sal a Aldenmar, las Ciénagas y los puertos (comprar voluntades con licencias y tasas, espiar con factores de sal, emisario, alianza y chantaje con la sal; el sabotaje y la propaganda no son lo suyo y el programa lo avisa).

**Las tres relaciones nuevas** (en `BASE`, con motivo y «qué la cambia»):

| Pareja | Valor | Por qué |
|---|---|---|
| Califa ↔ Juez Sin Ojos | +1 tregua | necesidad mutua: la sal para el rito de sal y fuego depende de su relación con el Califa |
| Califa ↔ Madre de los Hambrientos | −2 rivalidad | la Madre odia su imperio por lo que representa; él no le hace la guerra (la rivalidad es de ella) |
| Califa ↔ Ysolde | 0 neutral | indiferencia mutua, con respeto por las habilidades de los cazadores de brujas |

Las tres de siempre no cambian (−2, −3 y 0). Con él, el estado trae 6 parejas en lugar de 3.

**Caída.** Funciona igual que la de los demás (`regente accion=caida`), con su eco propio (aduanas sin cobrar, cazadores y esclavistas sin amo, golems quietos, djinns que ya no obedecen) y una línea que recuerda que su inmortalidad está por definir: el DM marca la caída solo cuando la historia la dé por definitiva. Los encuentros «Cazadores de brujas del oficio original» y «Caravana de esclavistas» llevan la nota «su amo ha caído» (`notaSinAmo` recibe el id del encuentro). No hay un territorio nuevo en el mapa (`TERRITORIOS` sigue en 3: el Califato ya es una región con su propio lore); su influencia en el Califato se desmorona como cualquier otra.

**Qué es PROPUESTA A CONFIRMAR (no es canon):**

- **La inmortalidad.** El título «el alma inmortal» es público; la naturaleza de su inmortalidad es secreta y está por definir. El campo secreto del DM (`trato.secreto`) es una sola línea prudente: no se inventa ningún origen, inmunidad ni resurrección, y todo texto que el DM pueda decir en voz alta es lore público. El campo `abierto` de su trasfondo la deja como pregunta.
- **El nombre del califa (decidido por el dueño).** Ṣalāḥ ad-Dīn es el **título dinástico** de Khosrau I: el califa que el lore público (`src/zonas.ts` `CALIFA`, `src/saber.ts` tema «califato», encuentros y mundo) llama así ES Khosrau; el pueblo y los forasteros lo nombran por el título, y Khosrau es su nombre propio. Los textos públicos NO se tocan (partidas sin `reglas_califa` no cambian). Con el interruptor, `resolverRegente` acepta «salah ad-din» como alias y `regente accion=estado` lo recuerda bajo demanda; sin él sigue dando «no es un regente».
- **El gusano de arena como agente.** Solo en el sentido de que su guardia lo esquiva o lo azuza dentro del Califato; no lo controla como a los djinns. Fuera de Zhal nunca sale como su servidor.
- **Cifras de la ficha** (CA 18, 230 PV, alfanje ×2 +10, CD 17, golems y djinn «a la mitad de sus PV»): propuesta de balance, ver BALANCE §40.

**Qué no se toca:** la clase Invocador (esto es solo un stat block de jefe), el Plano de la escena, arcos de trama, armaduras (la ficha no lleva `blindaje`) ni idiomas (habla Común). El prompt fijo no crece (59.187): el Califa va en datos y retornos bajo demanda. Pruebas: `tests/motor/t-califa.ts`.
