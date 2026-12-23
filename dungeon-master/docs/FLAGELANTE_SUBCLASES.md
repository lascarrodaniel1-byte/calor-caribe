# Subclases del Flagelante

Decisión del usuario; **cifras = propuesta a confirmar** (medidas en `docs/BALANCE.md`, §47 «Subclases del Flagelante»). Solo **partidas nuevas**: `nuevaPartida()` escribe `reglas_subclases: 2` y el personaje lo hereda de su partida al crearse (patrón de `reglas_armadura`). Sin el interruptor no se puede elegir subclase y todo lo de aquí devuelve «nada»: los Flagelantes de partidas empezadas antes, la partida de Varok y Haldor y las pruebas anteriores no cambian. `normalizarPartida` nunca lo activa.

**Versión 2 (nivel 17 recortado, `docs/BALANCE.md` §53).** Las partidas guardadas con la versión 1 conservan sus cifras exactas; las de abajo son las de la versión 2 y entre paréntesis va la de la versión 1 donde cambió (`RANGO4_V1`). Ningún rango por debajo del 4 cambia.

## Decisiones confirmadas por el usuario

- La subclase se elige **una sola vez y no se cambia**.
- La Merced **cura a otros, pero no a sí misma** (Mano piadosa, Bálsamo de dolor e Intercesión). El Contacto con la sangre, del Flagelante base, la sigue curando como a cualquier Flagelante.

## Cómo se elige

- **Nivel real 3** (`NIVEL_SUBCLASE`, excepción documentada al desplazamiento de `nvl()`, como la Presa marcada del Cazador: un hueco hasta el nivel 7 sería peor).
- El DM la fija **una sola vez** con `modificar_personaje {nombre, subclase, elemento?}` (sin herramientas nuevas). Acepta el nombre con o sin tildes («Merced»/«Piedad», «Yo astral», «Dragón ascendente», «Maestro borracho»). El Dragón ascendente elige elemento: fuego (por defecto), frío, eléctrico, ácido o veneno.
- Antes del nivel 3, sin interruptor, de otra clase o repetida: error claro y la ficha no cambia. Volver a guardar la ficha conserva `subclase`.
- La ficha avisa «aún sin elegir» a partir del nivel 3 y luego muestra la subclase, su rango y los rasgos activos; el formulario lo explica en una línea y el prompt fijo lleva una sola línea (neto +0: se recortó texto de la clase); el detalle: `consultar_reglas {tema: "clase", nombre: "Flagelante"}`.

## Rangos (rasgos por nivel)

| Rango | Nivel real | Cómo se calcula |
|---|---|---|
| 1 | 3 | `NIVEL_SUBCLASE` (sin desplazar) |
| 2 | 6 | `nvl(4)` |
| 3 | 11 | `nvl(9)` |
| 4 | 17 | `nvl(15)` |

Las cifras viven en `TABLA_SUB` y `RANGO4_V1` (`src/subclases_flagelante_base.ts`); la mecánica, en `src/subclases_flagelante.ts`. Los usos limitados son recursos normales (`usar_recurso`, ficha «Usos», descanso corto o largo) a través del gancho `RECURSOS_DINAMICOS` de `recursos.ts`. La CD de todos es 8 + competencia + SAB.

## Merced (Piedad): golpes y curación

- **Mano piadosa** (rango 1, pasiva): una vez por asalto, el primer golpe cuerpo a cuerpo que hiere cura al aliado más herido (a 9 m si hay plano; también PNJ aliados): 1d4; **1d6 + SAB** (rango 2); 1d8 + SAB; en el rango 4, **1d8 + SAB y a dos aliados** (el segundo, la mitad; versión 1: 2d6). Sin heridos, no se gasta.
- **Bálsamo de dolor** (rango 2, acción adicional, 2/descanso corto; versión 1: 3 en el rango 4; `usar_recurso {objetivo}`): toca a un aliado a 2 m: 2d6 / 3d6 (desde el rango 3; versión 1: 4d6 en el 4) + SAB, cierra su hemorragia y quita una condición (dos en el rango 4): envenenado, asustado, cegado, aturdido, ensordecido, hechizado, paralizado, ralentizado, quemado, corroído.
- **Intercesión** (rango 3, reacción, 1/descanso largo; versión 1: 2 en el rango 4): un aliado a 9 m, incluso a 0 PV, recupera 3d8 (versión 1: 4d8 en el 4) + SAB, se levanta y se cierra su hemorragia.

## Yo astral: alcance y Sabiduría

- **Brazos astrales** (rango 1): sus golpes sin armas (Haemajitsu) atacan y dañan con **SAB**; todos sus golpes cuerpo a cuerpo alcanzan **4 m** (6 m desde el rango 3). El puñetazo sin armas sigue funcionando igual (`SIN_ARMAS`, `ajustarAtaque`).
- **Ráfaga astral** (rango 2, acción adicional, 2/descanso corto; versión 1: 3 en el rango 4; `usar_recurso {objetivos}`): hasta 2 enemigos (3 en el rango 4) a 9 m, salvación de CON, 2d8 / 3d8 / 4d8 de fuerza (mitad si salva).
- **Mente astral** (rango 3): ventaja en las salvaciones contra miedo y hechizos, y el Paso elusivo se tira con el mejor de DES y SAB.
- Rango 4: **un uso más del Golpe aturdidor**.

## Dragón ascendente: daño elemental y aliento

- **Sangre dracónica** (rango 1): resistencia a su elemento y **+1d4** (1d6 desde el rango 3; versión 1: 1d8 en el 4) mágico de ese tipo en cada golpe cuerpo a cuerpo. Es un solo dado extra por golpe (comparte la ranura con Descarga, runa de forja, Estigma de Haema y Filo de brasa; no se suma a ellos). Pasa por `aplicarDano`: respeta resistencias e inmunidades del objetivo.
- **Aliento ascendente** (rango 2, 1/descanso corto; versión 1: 2 en el rango 4; `usar_recurso {objetivos}`): hasta 3 enemigos a 6 m, salvación de DES, 3d6 / 4d6 / 5d6 del elemento (mitad si salva) y el estado del tipo (quemado, ralentizado…) a quien falla.

## Maestro borracho: fintas y caos posicional

- **Paso tambaleante** (rango 1): se mueve sin provocar ataques de oportunidad (como el Cien pasos de la Danza marchita).
- **Finta ebria** (rango 2, acción adicional, 3/descanso corto, 4 en el rango 4; `usar_recurso {objetivo}`): Acrobacias contra el mejor de Atletismo o Acrobacias del enemigo a su alcance; si gana, su siguiente ataque contra él tiene **ventaja** (la que ya existe como «ayuda»).
- **Remolino de borracho** (rango 3, acción adicional, 2/descanso corto, 3 en el rango 4): como la finta y, si gana, desplaza al enemigo **3 m** (4,5 m en el rango 4) lejos de él (no a criaturas de peligro 4 o más).
- **Tambaleo** (rango 3): con dolor 3 o más (2 en el rango 4), el **primer ataque cuerpo a cuerpo de cada asalto** contra él tiene desventaja.

## Equilibrio con ataques de oportunidad

`tests/balance/simular.ts --subclase --oportunidad` mide con movimiento y ataques de oportunidad (modelo, supuestos y cifras en `docs/BALANCE.md`, §47.1). Con n=1000 por celda, niveles 5, 9, 13 y 17 y dos semillas, con y sin dureza, las cuatro subclases quedan dentro de ±8 puntos de victoria del Flagelante base (máximo +2,9, Dragón en el 17). El **Maestro borracho sigue casi plano** (de −0,3 a +1,2): en ese modelo hay pocos ataques de oportunidad y el Remolino no le suma. El simulador no mide sus usos tácticos fuera del combate en campo abierto (pasillos, rescates, rodear).

## Dónde está cada cosa

`src/subclases_flagelante_base.ts` (interruptor, rangos, `TABLA_SUB`, texto de ficha y reglas), `src/subclases_flagelante.ts` (elección, recursos, Mano piadosa, Bálsamo, Intercesión, áreas, fintas), enganches mínimos en `estado.ts`, `herramientas.ts` (esquema `subclase`/`elemento`, alcance, gancho tras el golpe, `usar_recurso`), `combate.ts` (dado dracónico, Tambaleo, Paso elusivo con SAB, reinicio de banderas por asalto), `acciones.ts` (sin provocar), `estilos.ts` (golpe sin armas con SAB), `rasgos.ts` (resistencia, ventaja), `recursos.ts` (`RECURSOS_DINAMICOS`) y `flagelante.ts` (Golpe aturdidor extra). Pruebas: `tests/motor/t-flagelante-subclases.ts`. Simulador: `tests/balance/simular.ts --subclase`.
