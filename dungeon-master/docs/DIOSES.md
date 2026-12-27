# Los dioses de Velmora

> Si vas a jugar, lee solo «Lo que sabe cualquiera»: el resto tiene secretos.

Dato único: `src/dioses_base.ts` (de él beben `saber.ts`, `consultar_reglas {tema: "dioses"}` y las astillas). El lore vale en todas las partidas y no toca el prompt fijo.

## Lo que sabe cualquiera
| Dios | Dominio |
|---|---|
| Æsir | guerra y fuerza; el más antiguo y el principal de Skandia |
| Ka'i | sol, honor y juramentos |
| Kashi | luna, lobos y mareas |
| Haema | sangre y sacrificio |
| Neter | cosechas y vegetación |
| Sehra, la Que Cierra los Ojos | la muerte y el último viaje |
| Zhal, el Paciente | sal, desierto y lo que perdura |
| Yorr, el Hogar Encendido | invierno, fuego de casa y hospitalidad |
| Durn, el Primer Martillo | piedra, forja y obra bien hecha |
| Velia, la Que Recuerda | memoria, sueños y nombres |

Cada uno trae dos costumbres vivas (en `dioses_base.ts`): lo que se hace, se jura o se ofrece. No se dice en ningún texto cuántos dioses hubo.

## Capas
- **Público**: nombres, dominios y costumbres (también en la guía del jugador).
- **Erudito**: lo que explica cada muerte, las relaciones (Ka'i y Kashi hermanos, Sehra y Neter esposos, Haema y Sehra rivales, Durn y Yorr amigos), el rito de sal y fuego y una pista en los cantos a Velia. Æsir no tiene muerte explicada ni relaciones: no se inventan.
- **Secreto del DM**: el Olvidado (deseos y promesas; dueño del Hueso Mayor; amante de Velia) y que el fuego de Æsir sobrevive en los Berserkers de Ceniza. Quién mató a los dioses no está decidido.

## En juego
`saber {accion: consultar, tema, quien}` con «dioses», «Æsir» o el nombre de un dios. Para la maldición, «kashi» a secas sigue siendo el tema de los Varg (el dios es «dios de la luna»); «zhal» a secas sigue siendo el Califato (el dios es «Zhal el Paciente»).

Al llegar a un sitio, `ubicacion` añade para el DM (no en el aviso) una costumbre pública de la región: `costumbreDelLugar`, siempre la misma en cada lugar y sin gastar dados. En las pruebas con un DM de verdad, sin este recordatorio no salían solas.
