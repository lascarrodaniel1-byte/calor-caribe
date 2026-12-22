# Dureza: un mundo más difícil (decisión del usuario: «Duro», jefes exentos; solo partidas nuevas)

El estudio previo mostró que el mundo era fácil a partir del nivel 5 (victoria del grupo 94-100 %, combates de 2-3 asaltos) y que **más de un tercio de los combates sorteados son humanos con una línea fija de `stats`** que no escalaba con el nivel. La dureza endurece a las criaturas **no jefe** según el nivel medio del grupo. Las cifras medidas, en `docs/BALANCE.md` §46.

## Cómo se activa
- Interruptor por partida: `reglas_dureza` (patrón de `reglas_armadura`; módulo `src/dureza_base.ts`). Solo `nuevaPartida()` lo escribe (**2 = Duro**; 1 = Moderado, solo de referencia); `normalizarPartida` **nunca** lo activa.
- Una partida empezada antes (la de Varok y Haldor, las pruebas viejas) no lo trae y sigue idéntica: ni PV, ni ataque, ni daño, ni secuaces, ni stats de humanos cambian.
- El simulador (`tests/balance/simular.ts`) usa `nuevaPartida()`, así que hereda Duro; `--sin-dureza` reproduce la base histórica de BALANCE (§1-§44) y `--dureza` mide el paquete (`--dureza-v 1` para Moderado).

## Para el DM (el modelo)
- **Lo que aplica el programa solo:** al hacer `aparecer_criatura`, los PV se multiplican; en `atacar` de una criatura, el desglose trae «dureza +N» (ataque) y el daño suma un plano («2d8 + 4 + 3»). No tienes que hacer nada: usa la ficha como siempre.
- **Secuaces (los pones tú):** el encuentro sorteado de combate con criatura del bestiario trae «DUREZA: añade N criaturas de peligro P−1 (otra plantilla afín)». Hazlo con `aparecer_criatura` de otra plantilla del bestiario del peligro indicado y de la misma zona o tema. Desde el nivel 4.
- **Humanos y PNJ sin plantilla** (bandoleros, desertores, saqueadores, inquisición…): el sorteo trae ya sus stats escalados («ataque +8, CA 13, 18 PV, daño 1d6+4») y puede traer más enemigos. Úsalos tal cual en `iniciativa` con `pnj`.
- **Exentos:** jefes, regentes, quien tenga «N acciones legendarias» y los PNJ retirados/fichados. El daño de las habilidades de criatura (aliento, canto…) tampoco sube. Los espíritus invocados del Druida y el autómata del Artificiero no son criaturas del bestiario en escena: no cambian.
- Detalle bajo demanda: `consultar_reglas {tema: "combate"}` (sección «Dureza»). El prompt fijo no lleva nada de esto.

## Para el jugador
- Los enemigos comunes son más duros y más numerosos según el nivel: los combates ya no se ganan en dos asaltos. Los jefes son los de siempre.
- Los humanos con los que se cruzan (salteadores, soldados) van mejor armados cuanto más fuerte es el grupo.

## Tablas (nivel medio real del grupo)
**Criaturas no jefe** (`TABLAS[2].criaturas`):

| Tramo | PV | Ataque | Daño | Secuaces |
|---|---|---|---|---|
| 1-2 | ×1,00 | +1 | +0 % | 0 |
| 3 | ×1,10 | +2 | +0 % | 0 |
| 4-8 | ×1,25 | +2 | +25 % | 2 de peligro−1 |
| 9-12 | ×1,50 | +3 | +50 % | 2 |
| 13+ | ×1,50 | +3 | +50 % | 2 |

**Niveles 1-2 más suaves que el estudio** (que proponía ×1,1 y +2 desde el nivel 1): dejaba al 47 % de los PJ a 0 PV por combate en el nivel 1; con +1 y ×1,0 baja al ≈ 40 % (los números de Moderado).

El daño extra es ese % del daño medio de la tirada (mínimo +1), sumado como plano. **El nivel 4 entra en el tramo 4-8**: con el tramo 1-4 del estudio se quedaba en el 99,7 % (el Ataque adicional y el aumento de característica llegan en el nivel real 4, con tope de peligro 3); con él baja al ≈ 88 %.

**Humanos y PNJ sin plantilla** (`TABLAS[2].humanos`; se aplican sobre su línea «ataque +A, CA C, P PV»):

| Tramo | PV | Ataque | Daño (% del medio de su dado) | CA | Enemigos de más |
|---|---|---|---|---|---|
| 1-2 | ×1,1 | +1 | +0 % | +0 | +1 |
| 3 | ×1,2 | +2 | +0 % | +0 | +1 |
| 4-8 | ×2 | +5 | +70 % | +1 | +2 |
| 9-12 | ×3,5 | +7 | +120 % | +1 | +2 |
| 13+ | ×3,5 | +8 | +150 % | +1 | +3 |

Dados de daño base por peligro: 1d6+1, 1d8+2, 2d6+3, 2d8+4, 3d8+5 (antes el DM los inventaba). El número extra de enemigos solo se suma a las plantillas de varios (cuantos > 1).

## Dónde vive (código)
- PV: `aparecer` (`src/bestiario.ts`); ataque y daño: `atacar` rama criatura (`src/combate.ts`); secuaces, stats y enemigos extra: `sortearEncuentro` (`src/encuentros.ts`). Todo lo demás (tablas, exención, escalado de `stats`) en `src/dureza_base.ts`.
- Exención: `exentaDeDureza` = categoría «jefe», `regente` o rasgo «acciones legendarias».
- Prueba: `tests/motor/t-dureza.ts`. Simulador: `--dureza`, `--sin-dureza`, `--dureza-v`, `--ajuste-hum`, `--tabla-cr`.

## Límites y riesgos
- Los secuaces son una **indicación al DM**, no una orden del programa: si no los añade, la victoria real sube ~6-10 puntos en los niveles 5-13.
- El simulador no usa habilidades de criatura, hechizos de PJ ni curación: el peligro real es algo mayor y la defensa real también.
- Nivel 1: Duro deja el 48 % de PJ a 0 PV por combate del bestiario (ver BALANCE §46).
