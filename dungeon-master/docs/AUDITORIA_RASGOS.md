# Auditoría de rasgos: qué hace el motor y qué queda al DM

Tres estados:
- **AUTO**: el motor lo aplica solo en las tiradas (el DM no tiene que acordarse; además el estado que recibe el DM lo lista en «Rasgos que el MOTOR aplica solo»).
- **HERRAMIENTA**: existe una herramienta o recurso que lo resuelve (`usar_recurso`, `paso_elusivo`, `sellar_alma`…), pero el DM debe llamarla.
- **DM**: texto en la ficha; lo aplica el DM al narrar y tirar. Es lo que puede olvidarse.

Los niveles de la tabla son los **reales** (tabla base + 2; ver `src/niveles.ts`). Los aumentos de característica (4, 8, 12, 16, 19) no se desplazan.

## Razas

| Raza | Rasgo | Estado |
|---|---|---|
| Humano del Faro | Obstinación (ventaja contra el miedo) | **AUTO** (salvaciones cuyo motivo hable de miedo/asustado/terror) |
| | Competencia de habilidad adicional | **AUTO**: se guarda con `habilidad_extra` al crear la ficha y suma la competencia en esa habilidad |
| Enano de Karak-Dûm | Ventaja en salvaciones contra veneno | **AUTO** (motivo con «veneno») |
| | Resistencia al daño de veneno | **AUTO** en viales, habilidades de criaturas y `modificar_personaje {tipo_dano: "veneno"}` (mitad de daño) |
| | Temple de combate (+1 cuerpo a cuerpo, −1 iniciativa) | **AUTO** |
| | Visión en la oscuridad | Informativo: el motor no modela la luz |
| | Competencia con hachas y martillos | No aplica: el motor no distingue competencia por arma |
| Elfo Marchito | Ventaja contra ser hechizado | **AUTO** (motivo con hechizo/encantar/dominar) |
| | Temple (+2 iniciativa, +1 distancia, +1 emboscadas) | **AUTO** |
| | Visión en la oscuridad, Trance (4 h = dormir) | Informativo |
| Draconiano de Hollín | Cabezazo y Golpe de cola (ataques naturales; la cola, acción adicional), Aliento de ácido (1 por descanso corto, `usar_recurso` con `objetivos`), Escamas (resistencia al ácido), Cola (ventaja para no ser derribado) y Palabra de dragón (ventaja en Persuasión al negociar) | **AUTO** |
| | Quién queda en la línea del aliento, qué cuenta como negociar, aspecto | **DM** (narrativo; ver BALANCE §24) |
| Varg | Temple (+1 iniciativa y cuerpo a cuerpo, −1 distancia, olfato +2 emboscadas) | **AUTO** |
| | Olfato de lobo | **AUTO** (ventaja en Percepción si el motivo habla de olfato/rastro/olor) |
| | Mordisco | **AUTO**: `atacar {arma: "Mordisco"}` sin `dano` tira 1d6 + FUE punta; no hay que empuñarlo |
| | Furia de la luna | **AUTO**: `usar_recurso` (1 por descanso largo); +2 al daño cuerpo a cuerpo 10 asaltos |
| Nacido Pálido | Temple (+2 iniciativa, +1 emboscadas) | **AUTO** |
| | Mordisco vampírico | **AUTO**: `atacar {arma: "Mordisco vampírico"}` gasta el uso (1 por descanso corto), tira 1d4 + CON y le cura lo que hiere |
| | Andar de araña | HERRAMIENTA: `usar_recurso` lleva el uso y deja la condición hasta el descanso |
| | Visión en la oscuridad | Informativo |
| Cenizo | Resistencia al fuego | **AUTO** (`modificar_personaje {tipo_dano: "fuego"}` y habilidades de criaturas: mitad de daño) |
| | Brasa interior | **AUTO**: `usar_recurso {objetivo}` cauteriza la hemorragia y lo gasta (1 por descanso largo) |
| | Llama sagrada | **AUTO**: `atacar {arma: "Llama sagrada"}` tira SAB a distancia con 1d8 (2d8 nv. 5, 3d8 nv. 11, 4d8 nv. 17); es un truco y no gasta el ataque de la acción |

## Clases (nivel real en que se desbloquean)

| Clase | Rasgo | Nivel | Estado |
|---|---|---|---|
| Mercenario del Cuervo | Estilo de la Compañía (+1 a todo ataque con armas) | 1 | **AUTO** |
| | Segundo aliento | 1 | HERRAMIENTA (`usar_recurso`) |
| | Acción súbita | 4 (2 usos en el 17, partidas nuevas) | HERRAMIENTA; el motor da luego otra acción de Atacar completa; una por turno |
| | Indómito (partidas nuevas, `reglas_clases` 3) | 9 (2 usos en el 13, 3 en el 17) | HERRAMIENTA (`usar_recurso`): repite la salvación recién fallada o queda preparado y entonces **AUTO** |
| | Veterano de compañía (crítico 19-20) | 3 (excepción al desplazamiento) | **AUTO** |
| | Ataque adicional (excepción al desplazamiento) | 4 | **AUTO** (2 ataques por acción de Atacar; avisa del tercero) |
| Berserker de Ceniza | Furia (usos, trance, daño, resistencia, heridas) | 1 | HERRAMIENTA (`furia`); lo demás **AUTO** mientras dura |
| | Ataque temerario | 4 | **AUTO** (ventaja propia y de los enemigos hasta su próximo turno; `temerario:false` lo evita) |
| | Sentido del peligro (ventaja en salvaciones de DES) | 4 | **AUTO** |
| | Furia lúcida, Senda de la Ceniza | 5 | **AUTO** |
| | Ataque adicional (excepción al desplazamiento) | 4 | **AUTO** |
| | Movimiento rápido | 7 | DM |
| | Furia que cierra las heridas | 7 | **AUTO** |
| Caballero Juramentado | Estilo de combate | 4 | HERRAMIENTA (`estilo_combate`) |
| | Castigo divino | 4 | HERRAMIENTA (`atacar {castigo}`) |
| | Salud divina, Ventaja de cada voto | 5 | **AUTO** |
| | Sentido divino mayor (36 m) | 6 | **AUTO** |
| | Ataque adicional (excepción al desplazamiento) | 4 | **AUTO** |
| | Luz contra la Podre | 7 | **AUTO** (al tratar herida con magia divina) |
| Cazador de Brujas | Estilo de combate | 4 | HERRAMIENTA |
| | Presa marcada (+1d8 a una criatura herida, una vez por turno) | 3 (excepción al desplazamiento) | **AUTO** |
| | Marca del cazador (partidas nuevas; con runas, ventaja y desventaja) | 1, 2 usos en el 9 | HERRAMIENTA (`usar_recurso`) y **AUTO** al atacar, salvarse y pasar de presa |
| | Filos de cazador (partidas nuevas); filos contra no-muertos (todas) | 1 | **AUTO** |
| | Táctica de supervivencia (partidas nuevas) | 7 | HERRAMIENTA para elegirla; **AUTO** después |
| | Conciencia primigenia (sentir no-muertos a 9 m) | 5 | DM |
| | Runas, rastro y curación de las runas | 5–14 | HERRAMIENTA / **AUTO** según el caso |
| | Ataque adicional (excepción al desplazamiento) | 4 | **AUTO** |
| | Urumi | 7 | DM |
| Degollador | Acción astuta, Ataque furtivo, Filo del asesino, Entrar y salir | 4–5 | HERRAMIENTA / **AUTO** en el ataque |
| | Ojos de gato, Ojos en la espalda | 6–10 | **AUTO** |
| | Esquiva asombrosa (nivel real nvl(5) = 7: reacción, mitad de daño —hacia abajo— de un ataque que impacta y que ve; no con cegado/incapacitado ni atacante invisible) | 7 | **AUTO** real (`atacar`, usa su reacción; sin reservarla, como Fluir) |
| Flagelante | Devolver el dolor, Contacto con la sangre | 4–5 | **AUTO** |
| | Desviar proyectiles (reduce 1d10 + DES + nivel el daño de un proyectil) | 5 | **AUTO** (usa su reacción) |
| | Caída lenta, Movimiento sin armadura | 4–6 | DM |
| | Paso elusivo | 7 | HERRAMIENTA (`paso_elusivo`); automático con el dolor al máximo |
| | Ataque adicional (excepción al desplazamiento) | 4 | **AUTO** |
| | Golpe aturdidor | 7 | HERRAMIENTA (`usar_recurso`, 1 uso por descanso corto) |
| Segador | Invocaciones, Sellar almas, Descarga | 4 | HERRAMIENTA |
| | Don del pacto | 5 | **AUTO** (guadaña mágica) |
| | Ataque adicional (excepción al desplazamiento) | 4 | **AUTO** |
| | Descarga de dos rayos | 7 | **AUTO** |
| Hechicero | Recuperación arcana | 4 | HERRAMIENTA |
| | Dominio de lo menor | 5 | **AUTO** (precios de los hechizos) |
| | Maestro / Archimago / Ascendido (círculo y bono de lanzamiento) | 7 / 11 / 15 | **AUTO** |
| Barbero-Cirujano | Mano de cirujano mejorada, Corte limpio | 4–5 | **AUTO** en el tratamiento |
| | Ataque adicional (excepción al desplazamiento) | 4 | **AUTO** |
| | Mano firme | 7 | HERRAMIENTA |

## Dotes

Todas las dotes con efecto mecánico están cableadas en el motor (ver `src/dotes.ts`): las que aplican bonos, ventajas, CA, maniobras o salvaciones son **AUTO**; las que habilitan una acción (Golpe demoledor, Centinela) se activan con el parámetro del ataque o la acción correspondiente.

## Cómo se evita el olvido

1. El estado que recibe el DM incluye el bloque «Rasgos que el MOTOR aplica solo»: lo que está ahí no se repite ni se olvida.
2. El libro de sucesos y el repaso (casilla «Repaso») vigilan lo que el DM debe registrar a mano.
3. Lo marcado **DM** es lo que sigue dependiendo de que el DM lo aplique; si algún caso se nota flojo en la partida, se cablea igual que los anteriores.
