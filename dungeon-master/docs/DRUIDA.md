# Druida, invocador de Velmora (clase nueva; propuesta a confirmar; solo partidas nuevas)

Sustituye a la idea del «Invocador / Ligador de Ascuas» (ese nombre queda descartado). Petición del dueño: un druida que también sea **invocador**, con **magia elemental y media** y **hechizos elementales fuertes** (agua incluida). Todo lo marcado «a confirmar» es propuesta. Código: `src/druida_base.ts` (datos y reglas), `src/druida.ts` (motor), `tests/motor/t-druida.ts`; equilibrio en `docs/BALANCE.md` §44.

## Para el jugador
- **Ficha.** d8 de golpe, atributo principal SAB, salvaciones INT y SAB. Armadura ligera de cuero y pieles y rodela; **ni la media ni la pesada cuentan** (sin metal). Armas simples, bastón, hoz y honda. Sin Ataque adicional (decisión documentada: es una clase de apoyo; su daño viene de los invocados y de los hechizos). Aumentos de característica en los niveles 4, 8, 12, 16 y 19.
- **Competencias:** Naturaleza, Supervivencia, Trato con animales, Medicina y Percepción, más ventaja por el *motivo*: Rastreo (seguir un rastro), Saber del páramo (hierbas, clima, venenos naturales) y Oficio de bestias (calmar y entender animales).
- **Invocar** (`usar_recurso`, gasta la acción, solo en combate): «Llamar espíritu elemental» (fuego, hielo, rayo, viento, agua o tierra) o «Llamar bestia» (lobo, halcón, jabalí; oso desde el nivel 7). Las dos comparten una reserva por descanso largo: **1 llamada al empezar, 3 desde el nivel 4, 4 desde el 7 y 5 desde el 11**. El invocado es un aliado con PV, CA y ataque según el nivel del Druida y dura hasta el final del combate; si cae, se desvanece y el Druida puede volver a llamar.
- **Topes:** 1 invocado activo hasta el nivel 6 y **2 desde el 7** (el segundo, con la mitad de PV y 2 menos de daño); **nunca 3**; 4 entre todos los Druidas de la mesa.
- **Mando:** el invocado no entra en la iniciativa. En su turno, el Druida gasta su **acción adicional** (una por asalto, vale para todos) y el invocado ataca una vez. El programa pone bono, daño y tipo.
- **Tejer savia** (acción adicional, 3 usos por descanso corto, 4 desde el 7): cura 1d8 + SAB a un invocado.
- **Magia elemental media:** solo escuela elemental, lista cerrada de 17 hechizos, con cupo de **2 hechizos (3 desde el nivel 7, 4 desde el 11)**, círculo máximo 2 (3 desde el nivel 11 y 4 desde el 15). Lanza con SAB y paga el tributo normal. Hechizos: trucos Chispa, Escarcha, Gota de rocío, Esquirla; c1 Rayo, Lanza de piedra, Látigo de agua, Ráfaga; c2 Aguas curativas, Chorro a presión, Piel de roca, Cuchilla de viento, Raíces; c3 Ola, Llamarada, Temblor; c4 Cárcel de agua. **Marea y Diluvio quedan fuera** (no se dieron como capacidad de clase; a confirmar si se quieren como rasgo del nivel 19).

### Potencia del invocado (por nivel real del Druida; el simulador aplica ×0,75 de PV y −1 de daño, ya incluidos)
| Nivel | PV (espíritu de fuego) | CA | Ataque | Daño |
|---|---|---|---|---|
| 1 | 4 | 12 | +3 | 1d6 |
| 4 | 8 | 13 | +4 | 1d6+1 |
| 7 | 14 (2.º: 7) | 14 | +6 | 1d8+2 |
| 11 | 22 (2.º: 11) | 15 | +7 | 1d10+3 |
| 15 | 30 (2.º: 15) | 16 | +9 | 2d6+4 |

Cada forma ajusta PV, CA y daño (tierra y jabalí, más duros; rayo y halcón, frágiles; el rayo ataca a distancia). Los espíritus son inmunes a su elemento y no tienen nervios; sus golpes pueden dejar estados por tipo de daño (quemado, ralentizado) con la CD del Druida (8 + competencia + SAB).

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
- Coste de prompt: +108 caracteres (59.346 → 59.454); el detalle va por `consultar_reglas {tema: «clase», nombre: «Druida»}`.

## Puntos a confirmar
1. Cifras de potencia, usos (1 llamada en el nivel 1, rebajada desde 2 tras el simulador), cupo de hechizos y círculos.
2. Que no tenga Ataque adicional.
3. Marea y Diluvio como rasgo de nivel alto (hoy fuera).
4. Que la media armadura no cuente (decisión: nada de metal).
