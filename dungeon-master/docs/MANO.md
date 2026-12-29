# La Mano Vacía (`reglas_mano`; solo partidas nuevas)

Versión 1: la trama secreta. Versión 2 (partidas nuevas desde ahora): además, «La Mano en el mundo» (abajo). Una partida empezada conserva la suya sin cambios.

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

## El Cirujano (`reglas_mano` ≥ 4; `src/negador.ts` y `src/negador_base.ts`)
Maese Aubin, uno de los Cinco: el primero con ficha de combate. Desde el nivel 9, con `usar_recurso {recurso: "Mano Vacía", opcion: "cinco", objetivo: "cirujano"}`. Si ya lo convencieron no pelea; si muere, cuenta como uno de los Cinco que la Primera Mano pierde.

- **Sangre:** el ataque que hiere deja una muestra. «Frotarse la sangre» (acción adicional) la gasta: CON o **negado** hasta 1 minuto. Uno a la vez; dos por debajo de la mitad de sus PV. La salvación se repite al acabar cada asalto.
- **Negado:** `sinPoderes` retira los rasgos de clase mientras se resuelve cada golpe o salvación y los devuelve después; `exigirSinNegar` y `usarRecurso` cierran las acciones de clase. Furia, Forma salvaje y concentración acaban en el acto. Quedan el cuerpo a cuerpo (con Ataque adicional), armadura, competencias, oficio, raza y dotes.
- **Agua:** `usar_recurso {quien, recurso: "Lavar la sangre"}` a 3 m, en lugar de un ataque; también Conjurar agua o que caiga al agua. Corta toda negación, le quita las muestras y no puede frotarse otra hasta que pase el asalto siguiente.
- **Otras artes:** Ceniza a los ojos, Estacas de sutura y Sin rastro (una vez por combate, junto a alguien de quien tenga sangre).
- Pruebas: `t-cirujano`. Medida: BALANCE §63.

## Devolver el fuego
Un Berserker en la Sala, con ella en pie. El programa avisa primero y solo actúa con `confirmar` y la cita de sus palabras. Pierde la furia para siempre; Æsir golpea (20 % de sus PV máximos, nunca la mata) y le queda FUE +2, +2 al daño cuerpo a cuerpo y resistencia al daño físico. Sin Berserker en el grupo, un PNJ puede hacerlo (`objetivo`: su nombre).

## La Mano en el mundo (`reglas_mano` ≥ 2; `src/mano_mundo_base.ts` y `src/mano_mundo.ts`)

Lo público es solo «la palma de ceniza». La vieja norma de una señal por tramo sigue valiendo para lo secreto; golpes y carteles van aparte.

El mundo avanza al cambiar de día, con el grupo en un lugar del mapa y fuera de combate. Cada revisión da **un paso como mucho**, así que un viaje largo no encadena golpes.

### Golpes (uno a la vez)
- El primero llega 4-7 días después de la primera revisión; el siguiente, 14-21 días después de frenarse o consumarse el anterior.
- Tipos: pueblo tomado (nivel 5+), caravana secuestrada, sacerdotes raptados (no en el Califato), asesinatos (Llama, guardias del Califa o hirdmen), recurso ocupado (mina, molinos, salinas, astillero).
- Se sortean tierra (pesa la del grupo), lugar, qué quieren, quién manda (a veces un cartel), cómo se entera el grupo (cartel, rumor, camino, refugiados, perseguidor, mercader, defensor) y 2-3 sucesos, uno cada 4-6 días. No repite seguidos tipo, lugar ni forma.
- La mitad de los pueblos tomados lleva un dilema para el DM (viven mejor con ellos que con la Inquisición).
- El DM: `usar_recurso {recurso: "Mano Vacía", opcion: "golpe"}` y `{opcion: "frenar", objetivo: "fuerza|negociar|infiltrar|rescatar", mano: {como}}` (desde la misma tierra). El estado lleva 2-4 líneas; una sola si ya hay otro bloque secreto largo. No están en la línea de catálogo: viajan en el estado y en la guía.

### Qué está conectado al motor (se quita al frenar; si se consuma, dura hasta el siguiente golpe)
| Golpe | Efecto |
|---|---|
| caravana, recurso | `generar_botin {origen: compra}` en la región: precios +30 % (los de `crear_objeto` los pone el DM) |
| sacerdotes | encuentros en la región: no-muertos pesan ×2,5 y viene uno más |
| asesinatos | inquisición, cazadores de brujas y perseguidores pesan ×3 |
| pueblo | descanso largo en ese lugar: con 1-2 en 1d6 se queda en corto (`pasar_tiempo` no lo mira) |

Con un golpe, carteles o represalia vivos, el sorteo de `encuentro` suma plantillas propias: refugiados, mercader arruinado, escuadra de la Llama / agentes de la sal / gente del jarl, cazarrecompensas rivales y, 20 días tras frenar un golpe, gente de la palma contra el grupo.

**Solo narrado:** lo que quieren, los sucesos de cada plazo (salvo su efecto de la tabla), quién manda si no es un cartel, los rehenes, los roces entre perseguidores y la postura de los regentes (Juez: la combate; Califa: solo por la sal o sus caravanas; Ysolde: calla y la usa; la Madre: no la conoce y sus Devotos la celebran).

### Fuerza de la Mano
Contador de −4 a +4: frenar −1, dejar consumar +1. Cada punto cambia un 1,25 % los PV de la Primera Mano (±5 %). Con 1.000 combates por celda (`npx tsx tests/balance/mano.ts --jefa --mundo 4`):

| La Primera Mano | 3 PJ nv 15 | 3 PJ nv 17 | 4 PJ nv 15 | 4 PJ nv 17 |
|---|---|---|---|---|
| fuerza −4 | 72 % | 67 % | 74 % | 77 % |
| fuerza 0 | 63 % | 56 % | 61 % | 66 % |
| fuerza +4 | 54 % | 46 % | 51 % | 56 % |

No medidos: las plantillas de encuentro nuevas.

### Carteles
Doce (M01-M12; detalle en docs/BUSCADOS.md). Entregar al que manda un golpe lo frena. Entregarlo vivo suelta una cosa: un rumor, el aviso del siguiente golpe (que será ese) o señala a alguien de una célula sorteada (nivel 5+; no la rompe ni da trozos de la Sala).

### Comprobado con un DM de verdad
Tres escenas a nivel 7: enterarse de una caravana secuestrada, frenar un pueblo tomado negociando y mirar el tablón de Skandia. En la primera pasada el DM se inventó el cartel de Skandia (y un jarl): por eso `lineaBuscados` lleva hasta tres carteles de la palma del lugar en el estado, y al pasar por un sitio con tablón ya hay uno puesto. Con eso usó el cartel, su firma y `aceptar`.
Ritmo medido (30 campañas de 120 días, en Velmora): 4 golpes cada 120 días, alguno activo el 43 % de los días, 9 % de los encuentros son de la palma.

## El gran golpe (`reglas_mano` 3; `src/mano_grande.ts`)
Un ataque mayor con cuenta atrás (12 a 18 días) cuya misión es evitarlo. No es el Centenario ni lo adelanta.
- **Quién lo lanza:** el DM cuando la historia lo pide, `opcion: "gran_golpe"` con `objetivo` (ciudad, tierra o id de un blanco) y, si quiere el suyo, `mano.como` con el plan. Si no lo usa, llega solo tras tres golpes pequeños cerrados. Desde nivel 5, uno a la vez, nunca junto a un golpe pequeño y con 45 días entre uno y otro.
- **Blancos:** tres en Aldenmar (catedral, reserva de sal, Casa de Registros), dos en el Califato (oasis, flota de la sal) y uno en Skandia (asamblea de los jarls). No se repiten mientras quede otro en esa tierra.
- **Indicios:** `opcion: "indicio"` con `mano.como`; tres: blanco, fecha y punto débil. Un buscado de la palma entregado vivo da uno.
- **Evitarlo:** `frenar`, con al menos un indicio o estando allí el día señalado. Con menos de dos indicios se evita, pero algo se pierde (lo cuenta el DM). Fuerza −2, pago sugerido de 100 po por nivel y 30 días de represalia.
- **Si pasa el día:** ocurre. Fuerza +2 y 40 días de efectos en la región (dos de los de los golpes pequeños). Aviso público.
- Solo narrado: las señales, quién cree al grupo, lo que se pierde y las consecuencias políticas.
