# Enemigos y aliados con raza y clase (`reglas_enemigos`)

Solo partidas nuevas (lo escribe `nuevaPartida()`). Sin él todo es como antes: misma firma, mismos encuentros, y `clase`, `raza` y `rango` se ignoran.

## Qué hace el DM

`iniciativa.pnj: [{nombre, clase?, raza?, rango?: tropa|profesional|rival, nivel?}]`. El motor pone ataque, CA, PV, atributos, arma, daño, ataques y habilidades a partir del matón sin ficha de la dureza (§46 de BALANCE) al nivel del grupo. Las cifras que el DM dé mandan (ataque y CA hasta +4, PV hasta el doble). No hay herramienta nueva: lo activo va con `usar_recurso {quien: enemigo, recurso, objetivo}` (o `habilidad_criatura`), el castigo con `atacar {castigo: true}`. Al atacar, el enemigo puede ir sin `arma` ni `dano`.

El retorno de `iniciativa` trae, solo para el DM, lo que se ve de cada uno (pluma del Cuervo, mecha gris, cicatrices…). El estado añade una línea `↳` por enemigo con clase (≤ 110 caracteres): qué le queda y a por quién le conviene ir. Los avisos a los jugadores no dicen clase, nivel ni habilidad.

## Niveles y límites

- **Tropa:** raza y arma. **Profesional:** clase y 1-2 habilidades. **Rival:** 3-5, con nombre y motivos.
- Por combate, 3 con clase como mucho y además un rival. Los que sobran entran de tropa. Los aliados no cuentan.
- Un profesional pesa como 2 matones y un rival como 3: los encuentros traen menos gente. La experiencia por derribarlos se multiplica igual.
- En el primer asalto solo uno de ellos gasta usos.
- Un enemigo con ficha no mata de un golpe a un PJ con todos sus PV.

## Clases

| Clase | Profesional | El rival suma |
|---|---|---|
| Mercenario del Cuervo | crítico 19-20; +1 ataque y CA con un compañero en pie | Segundo aliento |
| Berserker de Ceniza | furia (se enciende sola al atacar: +2 daño, medio daño físico) | ataque temerario |
| Caballero Juramentado | cubre a los suyos (reacción, desventaja al atacante); castigo +2d8 | imposición de manos |
| Cazador de Brujas | ventaja contra quien lanzó magia; papeles que quitan la voz | +1d8 al herido |
| Degollador | furtivo con ventaja o contra el que está solo | esquiva asombrosa |
| Flagelante | más daño cuanto más herido | se cierra las heridas |
| Segador | crítico 19-20 contra quien está bajo la mitad | +1d8 contra él |
| Hechicero | Saeta de fuego y Rayo | Marchitar |
| Barbero-Cirujano | cura o levanta a un caído (una vez a cada uno) | +1d6 por asalto |
| Cantor de Pira | Disonancia (asustado) | Himno: +1 al ataque de los suyos |
| Artificiero | Granada de ceniza (hasta 3) | remienda a los suyos |
| Druida | Látigo de agua; cura con savia | Lanza de piedra |

Las condiciones que ponen (sin voz, asustado) duran hasta el final del asalto siguiente y se quitan si cae quien las puso o acaba el combate. Una habilidad sellada por un Segador no se usa.

## Razas

Además del temple de siempre: el Humano del Faro pierde una presión de miedo; el Enano aguanta el veneno, el Elfo lo necrótico, el Draconiano el ácido, el Tritón el frío y el Cenizo el fuego; al Varg no se le sorprende; el Nacido Pálido tiene −1 al ataque de día.

## Encuentros y tablón

`encuentro` (gente) devuelve la composición hecha según el bando (Cuervo, Inquisición, Skandia, cultos, Corte Pálida, Califato, bandidos) y `buscados detalle` propone la del cartel. Las reglas para el DM: `consultar_reglas {tema: "combate"}`.

## Simplificaciones

Son versiones cortas de las reglas de los jugadores, no copias: no hay dolor de furia (trance, INT y CAR a la mitad), ni voto del Juramentado, ni tributo de la magia, ni deuda del Segador. La respiración bajo el agua del Tritón no tiene efecto propio en los PNJ.
