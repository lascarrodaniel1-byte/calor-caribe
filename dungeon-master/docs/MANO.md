# La Mano Vacía (`reglas_mano`; solo partidas nuevas)

**Secreto del DM** (este archivo es para quien mantiene el juego). En público solo existen la palma de ceniza y el rumor.

## Qué es
Creen que los dioses eran amos y que su muerte fue una liberación; reliquias, huesos, votos y fe son cadenas. Aciertan en parte: la Inquisición quema inocentes. Queman templos, revientan procesiones, envenenan sal de rito y matan sacerdotes; la mesa solo ve las consecuencias. Células de cinco que no se conocen; rangos Dedo, Palma y los Cinco. La cúpula quiere, en el Centenario, apagar lo último de los dioses: se irían la magia divina y el rito de sal y fuego.

## Lo que se sortea en cada partida (`src/mano_base.ts`)
- **Quién mató a los dioses:** una de cinco respuestas (el rito de Vaskar terminado por otros, un deseo al Olvidado, Æsir, los primeros sacerdotes, un hambre anterior), cada una con la mentira de la Primera Mano y tres pistas.
- **Dónde está la Sala Sin Cielo:** uno de cuatro sitios, partido en tres trozos.
- **Seis células** (dos por tierra) de una reserva de doce, cada una con quién es de día, qué perdió, qué hace, qué pista guarda y cómo se rompe. Los Cinco son fijos.

## Cómo se juega
`consultar_reglas {tema: "mano"}` y `usar_recurso {quien, recurso: "Mano Vacía", opcion, objetivo, mano}`: `senal`, `atentado`, `celula`, `infiltrar` (un PNJ querido resulta ser de ellos), `romper`, `pista`, `convencer`, `sala`, `salir`, `jefa`, `apagar`, `sacar` (con `mano.como`), `regresa`, `dudar`, `devolver`, `fin`.

- **Ritmo:** como mucho una señal (o atentado) por tramo de niveles (1-4, 5-8, 9-12, 13-14, 15+). La línea del estado solo sale cuando toca y nunca a la vez que la de los huesos. Las células se abren desde el nivel 5.
- **Centenario:** día 361 de la campaña (la misma fecha, un año después). Avisos a 90 y 30 días si la Mano ya se ha dejado ver. Si llegan tarde: apagón del rito y la magia divina a ratos en una tierra, y otra cada 90 días. No acaba la partida; vencerla lo revierte. El apagón lo narra el DM: el motor no lo aplica.
- **Sala Sin Cielo:** se halla con tres trozos de tres células. Dentro no responden los rasgos de Juramentado y Segador, el castigo divino, la guadaña ni los huesos. El Berserker tiene +2 usos de furia y +1d6 cuerpo a cuerpo; al apagarla, SAB CD 14 o arde un asalto más en trance (una vez).

## La Primera Mano
De niña tocó a un dios que moría. Tres límites explican que no lo haya hecho todo ella: fuera de la Sala la alcanzan sus años (pierde 4 % de PV por asalto; muere en una hora, y eso lo lleva el DM), solo apaga lo que toca, y cada apagón le borra un recuerdo (cinco; con el último olvida quién mató a los dioses). `apagar`: CON CD 18 (20 desde el nivel 17), 10d8 a quien lleva algo divino o 5d8 a los demás, mitad si la supera; si falla y llevaba algo, se le apaga hasta un descanso largo (y pierde Deuda y Ceniza). Se gana peleando, sacándola, gastando sus recuerdos, con la duda (`dudar`, dos pistas delante) o volviendo a tres de los Cinco contra ella.

## Devolver el fuego
Un Berserker en la Sala, con ella en pie. El programa avisa primero y solo actúa con `confirmar` y la cita de sus palabras. Pierde la furia para siempre; Æsir golpea (20 % de sus PV máximos, nunca la mata) y le queda FUE +2, +2 al daño cuerpo a cuerpo y resistencia al daño físico. Sin Berserker en el grupo, un PNJ puede hacerlo (`objetivo`: su nombre).
