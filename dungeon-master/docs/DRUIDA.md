# Druida, invocador de Velmora (clase nueva; propuesta a confirmar; solo partidas nuevas)

Sustituye a la idea del «Invocador / Ligador de Ascuas» (ese nombre queda descartado). Petición del dueño: un druida que también sea **invocador**, con **magia elemental y media** y **hechizos elementales fuertes** (agua incluida); regulado después con **espacios de conjuro** (en lugar del tributo de magia) y con Marea y Diluvio como rasgos de nivel alto. Todo lo marcado «a confirmar» es propuesta. Código: `src/druida_base.ts` (datos y reglas), `src/druida.ts` (motor), `tests/motor/t-druida.ts`; equilibrio en `docs/BALANCE.md` §44.

## Para el jugador
- **Ficha.** d8 de golpe, atributo principal SAB, salvaciones INT y SAB. Armadura ligera de cuero y pieles y rodela; **ni la media ni la pesada cuentan** (sin metal). Armas simples, bastón, hoz y honda. Sin Ataque adicional (decisión documentada: es una clase de apoyo; su daño viene de los invocados y de los hechizos). Aumentos de característica en los niveles 4, 8, 12, 16 y 19.
- **Competencias:** Naturaleza, Supervivencia, Trato con animales, Medicina y Percepción, más ventaja por el *motivo*: Rastreo (seguir un rastro), Saber del páramo (hierbas, clima, venenos naturales) y Oficio de bestias (calmar y entender animales).
- **Invocar** (`usar_recurso`, gasta la acción, solo en combate): «Llamar espíritu elemental» (fuego, hielo, rayo, viento, agua o tierra) o «Llamar bestia» (lobo, halcón, jabalí; oso desde el nivel 7). **Gastan espacios de conjuro** (la misma reserva que los hechizos; ya no hay reserva de llamadas): la **bestia cuesta 1** y el **espíritu elemental el DOBLE, 2 espacios del mismo círculo** (el más bajo que tenga). El invocado es un aliado con PV, CA y ataque según el nivel del Druida y dura hasta el final del combate; si cae, se desvanece y el Druida puede volver a llamar si le quedan espacios.
- **Topes:** 1 invocado activo hasta el nivel 6 y **2 desde el 7** (el segundo, con la mitad de PV y 2 menos de daño); **nunca 3**; 4 entre todos los Druidas de la mesa.
- **Mando:** el invocado no entra en la iniciativa. En su turno, el Druida gasta su **acción adicional** (una por asalto, vale para todos) y el invocado ataca una vez. El programa pone bono, daño y tipo.
- **Tejer savia** (acción adicional, 3 usos por descanso corto, 4 desde el 7): cura 1d8 + SAB a un invocado.
- **Espacios de conjuro** (se recuperan con el **descanso largo**; la ficha los muestra como «Espacio de conjuro (círculo N) a/b»):

| Nivel | c1 | c2 | c3 | c4 | Total |
|---|---|---|---|---|---|
| 1 | 2 | | | | 2 |
| 4 | 3 | 1 | | | 4 |
| 7 | 3 | 2 | | | 5 |
| 11 | 3 | 2 | 1 | | 6 |
| 15 | 3 | 3 | 2 | 1 | 9 |

  Cada hechizo de círculo 1 o más gasta **un espacio del círculo o de uno superior** (el más bajo que le quede); los **trucos son gratis**; no hay tributo de magia (ni aliento, ni calor, ni años) para el Druida; la pifia conserva su revés. No fuerza hechizos por encima de sus espacios. Si no queda espacio, no se lanza (y no se gasta nada).
- **Magia elemental media:** solo escuela elemental, lista cerrada de 17 hechizos, con cupo de **2 hechizos (3 desde el nivel 7, 4 desde el 11)**; el círculo máximo es el de sus espacios (**1, 2 desde el nivel 4, 3 desde el 11 y 4 desde el 15**). Los aprende con `modificar_personaje {agregar_hechizos}` (la preparación de siempre) y lanza con SAB. Hechizos: trucos Chispa, Escarcha, Gota de rocío, Esquirla; c1 Rayo, Lanza de piedra, Látigo de agua, Ráfaga; c2 Aguas curativas, Chorro a presión, Piel de roca, Cuchilla de viento, Raíces; c3 Ola, Llamarada, Temblor; c4 Cárcel de agua.
- **Marea y Diluvio (rasgos de nivel alto; no están en la lista de 17 ni gastan espacios):** «Marea» desde el nivel **15** (círculo 4: 18 m, 10d8 contundente, salvación de FUE, deja a los afectados en el suelo) y «Diluvio» desde el **19** (círculo 5: 30 m durante 1 minuto, 10d6 por asalto, salvación de FUE, apaga todo fuego y vuelve el suelo un lodazal). **1 vez cada uno por descanso largo** (decisión del implementador; a confirmar). Se usan con `usar_recurso {recurso: «Marea»}`: el programa tira el daño y da la CD (8 + competencia + SAB) con el mismo motor que los hechizos del catálogo, **sin tirada de lanzamiento y sin tributo**; el DM aplica el daño y el estado a quienes fallen. Niveles: 13 y 17 de la tabla base, 15 y 19 reales (`nvl`).

### Potencia del invocado (por nivel real del Druida; el simulador aplica ×0,75 de PV y −1 de daño, ya incluidos)
| Nivel | PV (espíritu de fuego) | CA | Ataque | Daño |
|---|---|---|---|---|
| 1 | 4 | 12 | +3 | 1d6 |
| 4 | 8 | 13 | +4 | 1d6+1 |
| 7 | 14 (2.º: 7) | 14 | +6 | 1d8+2 |
| 11 | 22 (2.º: 11) | 15 | +7 | 1d10+3 |
| 15 | 30 (2.º: 15) | 16 | +9 | 2d6+4 |

Cada forma ajusta PV, CA y daño (tierra y jabalí, más duros; rayo y halcón, frágiles; el rayo ataca a distancia). Los espíritus son inmunes a su elemento y no tienen nervios; sus golpes pueden dejar estados por tipo de daño (quemado, ralentizado) con la CD del Druida (8 + competencia + SAB).

## Forma salvaje (`reglas_forma`; solo partidas nuevas)

El Druida se vuelve animal. Se pide con `usar_recurso {quien, recurso: "Forma salvaje", opcion}`.

| Nivel | Formas | Pelean |
|---|---|---|
| 3 | rata, gato, cuervo (vuela), ciervo | no: explorar, colarse, huir |
| 5 | lobo, jabalí | sí |
| 9 | oso, serpiente gigante, águila gigante (vuela) | sí |
| 13 | la bestia grande de la región (camello de guerra, oso blanco, uro del Velo…) | sí |

- **Coste:** un espacio de conjuro; la primera forma de explorar entre descansos es gratis. Transformarse gasta la acción; volver es libre.
- **PV propios.** Lo que daña a la forma no toca al Druida; **el daño que sobra pasa a él**. A 0 PV de la forma vuelve a ser quien era, con los PV que tenía. Si volaba, cae (9 m).
- **Equipo:** se funde con la forma; no cuenta su armadura (la CA es la del animal) ni puede usar objetos hasta volver.
- **No habla ni lanza hechizos ni usa otros rasgos.** No puede tener a la vez una bestia o un espíritu llamados (en ningún orden).
- **Concentración ya iniciada:** se mantiene. El daño a la forma también obliga a la salvación de CON.
- **Condiciones** (veneno, derribado, miedo…): siguen en él, dentro y fuera de la forma.
- **Fin del combate:** sigue siendo animal. **Descansar** (corto, largo o varios días) lo devuelve.
- **El olvido** (así murió Velia): a las 4 h acumuladas como animal, desventaja en pruebas de INT; a las 8 h, en INT y CAR. Se ve en la ficha. Nunca se pierde el control del personaje: el programa no decide por el jugador. Lo cura que **alguien le diga su nombre** (`opcion: "recordar", objetivo: quién`) y cada descanso largo quita 4 h.

## Hechizos nuevos (en `src/magia.ts`, escuela elemental; los puede aprender cualquier lanzador elemental)
| Hechizo | Círculo | Dados | Efecto |
|---|---|---|---|
| Aguas curativas | 2 (agua) | cura 2d8 | cura a un aliado y detiene su hemorragia |
| Chorro a presión | 2 (agua) | 4d8 contundente | ataque de hechizo a 18 m |
| Cárcel de agua | 4 (agua) | 6d6 contundente | retiene un minuto, sin aire; salvación de FUE |
| Piel de roca | 2 (tierra) | — | +2 CA a un aliado durante 1 minuto |
| Cuchilla de viento | 2 (viento) | 3d8 cortante | ataque de hechizo a 18 m |
| Llamarada | 3 (fuego) | 6d6 fuego | cono de 6 m, salvación de DES (mitad) |

Efecto lateral: el grimorio del Hechicero toma solos los hechizos del catálogo de sus tipos hasta su círculo, así que los hechizos nuevos entran en sus grimorios cuando se sincronizan (partidas empezadas solo si se resincroniza).

## Para el DM
- Invocar: `usar_recurso {quien, recurso: «Llamar espíritu elemental», opcion: fuego}`. El mensaje explica cómo dar órdenes: `atacar {atacante: «<invocado>», objetivo}` (no pasar `dano`).
- Los invocados son PNJ aliados: no dan XP, no cuentan como rivales en las presiones de situación (arreglado en 5b8e024; test en `t-druida`), y `terminar_combate` los borra.
- Un invocado no se llama fuera de combate. Si el Druida ya usó su acción adicional en otra cosa, la orden se rechaza.
- Coste de prompt: +108 caracteres respecto al Artificiero (59.346 → 59.454); **los espacios, el doble coste y los rasgos de agua no añaden nada** al prompt fijo (59.454; el detalle va por `consultar_reglas {tema: «clase», nombre: «Druida»}`).

## Puntos a confirmar
1. Cifras de potencia, la tabla de espacios (2/4/5/6/9) y el cupo de hechizos.
2. **«Que el elemental gaste el doble del hechizo solo»**: interpretado como que el espíritu elemental cuesta **2 espacios del mismo círculo** (frente a 1 de la bestia y 1 de un hechizo normal). Otras lecturas posibles: el doble de círculo (un espacio de círculo 2 en el nivel 1, imposible) o el doble solo en el momento de lanzarlo junto a otro hechizo. A confirmar.
3. Que los espacios **sustituyan** la reserva de llamadas (así está hecho) y no convivan con ella; los topes de invocados (1, 2 desde el 7, nunca 3) y Tejer savia (descanso corto) no cambian.
4. Marea (nivel 15) y Diluvio (nivel 19) como rasgos de 1 uso por descanso largo; sin espacio ni tirada de lanzamiento.
5. Que no tenga Ataque adicional.
6. Que la media armadura no cuente (decisión: nada de metal).

## Partidas nuevas: hechizos al crear, don arcano mágico y ficha (`reglas_clases`; propuesta a confirmar)

Mismo interruptor `reglas_clases` que el Artificiero (solo `nuevaPartida()`). Pruebas: `t-druida.ts` (último bloque).

- **Hechizos iniciales en el formulario**: el Druida elige **2** hechizos de su lista cerrada (círculo 1 como mucho al empezar; el selector muestra círculo, tema y efecto) y el motor los guarda al crear la ficha: `guardar_personaje {hechizos: [..]}`. Se validan **antes** de guardar nada ni gastar el don (lista, círculo, sin repetir, máximo 2). En partidas antiguas el parámetro se ignora y los guarda el DM como siempre.
- **Don arcano mágico = 2 espacios de conjuro de círculo 1 más** que la tabla, **desde el nivel real 4** (5 en el 4; en el 1 el Druida ya rinde +7,5 y con ellos pasaba de +8), siempre de círculo 1 (`ESPACIOS_DON_DRUIDA`). Recursos y ficha lo muestran. Además lee los pergaminos sin estudiarlos (docs/PERGAMINOS.md). Definición propia, **a confirmar**.
- **Pergaminos**: aprende hechizos de su lista con `comprender_magia {pergamino}`; con el cupo lleno, `sustituir`.
- **Ficha**: línea «Rasgos» (Llamar espíritu elemental (2 espacios), Llamar bestia (1), Mando de invocados, Tejer savia, Espacios de conjuro, Magia elemental, Marea y Diluvio a nivel alto, Don arcano) y línea de hechizos conocidos con su círculo; cada rasgo es pulsable con un pop-up breve (`AYUDA_DRUIDA`).
