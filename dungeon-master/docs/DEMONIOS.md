# Los demonios (`reglas_demonios`; solo partidas nuevas)

**Secreto del DM** (este archivo es para quien mantiene el juego). Código: `src/demonios_base.ts` (datos y lecturas puras) y `src/demonios.ts` (reglas). Pruebas: `t-demonios`. Medida: BALANCE §64.

## Qué son
Al morir los dioses, las almas que guardaban quedaron sueltas y de los cadáveres nació algo que se las come. No se dice si tuvieron que ver con la muerte de los dioses: quién los mató sigue siendo el sorteo de la Mano. Los señores del Coro dan el poder a los behelits y los Apóstoles son suyos. La Mano Vacía es su mejor culto y no lo sabe.

## Rangos
| Demonio | Peligro | Qué hace |
|---|---|---|
| Larva | 2 | Vive en una reliquia falsa. `favor` cura la mitad de los PV y cobra 1 SAB, que vuelve al matarla |
| Huésped | 3 | Posee a un PNJ. Se expulsa con tres pruebas (nombre, sal, vínculo; CD 14); matarlo antes mata a la persona |
| Máscara | 3 a 5 | Ocupa un cargo de poder: suplanta, posee o es un Apóstol |
| Señores del Coro | 5 | Nhazar, Velith, Orgoth y Tharn, desde el nivel 13. El quinto asiento, vacío, es el del Behelit Carmesí |

## La Máscara
Desde el nivel 3, una a la vez. Se sortean tierra (pesa la del grupo), cargo, nombre, clase y a qué señor sirve. Devora un alma cada 4 a 6 días según el rango del cargo; con siete deja de esconderse. Cada alma suma un 4 % de PV. Tres pistas y un testigo la desenmascaran; con una pista se la puede forzar con sal y fuego. Acusar sin pruebas proscribe al grupo 30 días (la ley pesa el triple en los encuentros de esa tierra). Al caer, el cargo queda vacío y la siguiente llega a los 30-45 días. Los cuatro regentes nunca son Máscaras.

## Reglas comunes
- **Nombre verdadero** (`nombrar`): sin resistencias, sin regeneración y −2 de CA. Lo dan la tercera pista o la prueba de nombre del exorcismo.
- **Almas devoradas:** quien muere con un demonio en escena no puede revivir ni responder hasta que caiga. Vale para la condición «muerto», el deseo y Hablar con los muertos.
- **Posesión de un personaje** (`poseer`): aviso y dos salvaciones de SAB; como mucho un turno, uno a la vez y una vez al día.
- **Clases:** el Cazador huele demonios una vez al día y sus runas valen contra ellos; Juramentados y Cenizos tienen ventaja en el exorcismo; el Segador arranca almas.
- **Forma demoníaca** del Apóstol jugador: acción adicional, +2d8 a cada golpe cuerpo a cuerpo, 10 PV por asalto, inmune a miedo y veneno. El Apóstol del bestiario se regenera solo (fuego y plata lo cortan).
- **Coro:** cada señor caído quita 15 puntos a la probabilidad de despertar un behelit común; con los cuatro, callan.

## Solo narrado
Las reacciones de la Máscara según su sospecha, los candidatos al cargo vacío, los PNJ devorados, el turno del poseído y el primer horror al ver la forma demoníaca.
