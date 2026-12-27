# Magia del Hechicero: hechizos propios y tipos sin maestro

Estado: **implementado; propuesta a confirmar** (las dos reglas las ha decidido el dueño; la tabla de daño y de estados es de la implementación y se puede ajustar con los números de más abajo).

Pruebas: `tests/motor/t-invencion-hechizos.ts`. Código: `src/hechicero.ts` (`inventarHechizo`, `aprenderTipo`), `src/magia.ts` (`buscarHechizoDe`, `capitulosPorEstudiar`, `textoMagia`, `lanzar`) y `src/herramientas.ts` (`inventar_hechizo`, `aprender_tipo`).

## Niveles reales

Todo se mide con `nvl()` (los niveles reales están desplazados +2 respecto a la tabla base):

| Rango | Tabla base | Nivel real | Círculo máximo (`CIRCULO_MAX`) | Qué desbloquea aquí |
|---|---|---|---|---|
| maestro | 5 | **7** (`nvl(5)`) | 3 | primera invención · segundo tipo de magia |
| archimago | 9 | **11** (`nvl(9)`) | 4 | segunda invención · tercer tipo de magia |
| ascendido (solo con don arcano) | 13 | 15 (`nvl(13)`) | 5 | sigue inventando hasta el círculo 4 |

## A) Inventar hechizos (`inventar_hechizo`)

`inventar_hechizo {quien, nombre, circulo, efecto, salvacion?, dano?, tipo_dano?, estado?, duracion?, cita}`

- **Quién y cuántos:** solo el Hechicero con rango maestro o más. **Uno** al llegar a maestro (nivel 7) y **otro** al llegar a archimago (nivel 11): **2 en total** por personaje.
- **De qué tipo:** siempre del **primer** tipo de magia (`magia.tipos[0]`); no hay parámetro para elegir otro, así que no puede inventar de un tipo que no domina. Hereda la escuela y el tema (fuego, hielo…) de ese tipo, y con ellos el tributo (calor, aliento, sangre, cordura o años).
- **Círculo:** cualquiera de 0 hasta el de su rango (maestro 3, archimago 4; el ascendido también 4).
- **Cita:** obligatoria y literal, de la acción de un jugador de este turno que pide inventarlo (la misma comprobación que las demás guardas del DM). Sin ella o con una frase que nadie dijo, error con la lista de acciones del turno.
- **Nombre:** 3-40 letras, único en toda la partida (sin distinguir mayúsculas ni tildes) y sin chocar con el catálogo (`buscarHechizo`).
- **Efecto:** 15-240 caracteres, sin dados (el daño va en `dano`) y sin muerte, petrificación o sueño (son del círculo 5).

### Tabla por círculo

Se mide con la **media** de los dados (`NdM`, M en d4, d6, d8, d10 o d12), para que 5d10 valga lo mismo que 8d6. Es coherente con el catálogo (Lanza de hielo 2d10, Drenar vida 4d8, Bola de fuego 8d6, Cadena de relámpagos 10d8):

| Círculo | Daño máximo | Media | Estados que puede dejar |
|---|---|---|---|
| 0 | 1d6 | 3,5 | — |
| 1 | 2d10 | 11 | cegado, ensordecido, ralentizado, derribado, asustado, envenenado, debilitado, quemado |
| 2 | 4d8 | 18 | + retenido, hechizado, agarrado |
| 3 | 8d6 | 28 | + aturdido, paralizado |
| 4 | 10d8 | 45 | los mismos |

- Cada estado exige su círculo mínimo (el de la columna donde aparece) y **siempre una salvación** (FUE, DES, CON, INT, SAB o CAR; la CD es la del lanzador).
- **Duración máxima** (en asaltos): 3 si el hechizo está en el círculo mínimo del estado, 5 con un círculo más y 10 (un minuto) con dos o más. Sin `duracion`, se guarda el máximo.
- Petrificado, dormido e inconsciente no se pueden inventar.
- `tipo_dano` se normaliza con `src/danos.ts` (alias como «hielo» pasan a «frío»); es obligatorio con `dano` y no vale sin él.
- Si algo pasa de la tabla, el error dice el máximo permitido («En el círculo 3 el daño máximo es 8d6 (media 28)») y no se guarda nada.

### Cómo se guarda y se lanza

- `partida.personajes[x].magia.inventados: Hechizo[]` (campos `inventado`, `tipo_dano`, `estado`, `duracion`), y el nombre entra además en `magia.hechizos` (el grimorio). Es **permanente**: bajar el nivel no lo borra, y exportar/importar la partida lo conserva. Una partida antigua no tiene el campo y todo funciona como antes.
- Aparece en la ficha («Hechizos inventados (1/2): …») y en el estado del DM.
- Se lanza con `lanzar_hechizo {lanzador, hechizo: «nombre»}` (`buscarHechizoDe` mira primero lo inventado y luego el catálogo; no es improvisado, no hay −2). **Coste = el de un hechizo normal de ese círculo**: círculo × 1 en el tributo de su tipo (calor para los elementales, aliento para protección, sangre para curación, cordura para mente/sombra/adivinación y años para necromancia); el dominio de lo menor lo rebaja (un círculo por debajo del máximo, la mitad; dos, nada). El programa tira los dados del daño y anuncia el estado y su duración; el daño a los enemigos sigue aplicándolo el DM con `danar_criatura`, como con cualquier hechizo.

## B) Segundo y tercer tipo de magia sin maestro (`aprender_tipo`)

`aprender_tipo {quien, tipo, cita}` (el parámetro antiguo `maestro` es opcional y se ignora con un aviso).

- Al llegar a su segundo (nivel 7) y su tercer tipo (nivel 11; `tiposMax`, +1 con Discípulo de escuela) el Hechicero tiene **hueco de tipo**, y el grimorio lo muestra como **«Capítulos por estudiar»** en la ficha y en el estado del DM: los licenciados por un lado y la magia negra (sombra, necromancia) aparte.
- Lo estudia él mismo: **8 horas de reloj**, con `avanzarSiHay` (la función de `pasar_tiempo`) y con la guarda de cita de los saltos de 6 h o más: la cita es la frase del jugador que pide estudiar. Sin cita (con turno en marcha) no se toca nada.
- La licencia es **sabor y aviso al DM**: la Escuela de ese tipo, con licencia de la Inquisición, «enseña» los licenciados y le da su licencia; la magia negra no la tiene. Ninguna exige maestro.
- Un tipo que ya domina no se estudia otra vez; sin hueco de tipo, o en pleno combate, se rechaza sin gastar reloj. El del don arcano ya los domina todos (ni cita ni reloj).

## Prompt

La herramienta se anuncia solo en el catálogo compacto y en `consultar_reglas {tema: magia}` (con la tabla de arriba). En el prompt fijo hay una alusión de una línea en las reglas del Hechicero, compensada recortando otras (67.260 caracteres, antes 67.216; tope 67.600).

## Treinta hechizos más (`reglas_hechizos`, solo partidas nuevas)

Datos en `src/hechizos_base.ts`, efectos en `src/hechizos.ts`. No cambian los 99 de siempre; las partidas empezadas no los ven, no los aprenden ni salen en sus pergaminos.

- Mente: Confundir (1), Sueño pesado (2), Borrar el rostro (3), Pesadilla compartida (4).
- Protección: Umbral cerrado (0), Cadena de guardia (2), Romper el hechizo (3), Silencio sagrado (4).
- Necromancia: Voz de tumba (0), Manos bajo la tierra (2), Cambio de deuda (3), Ancla de alma (5).
- Elemental: Mano de mago (0, viento), Reparar (0, tierra), Conjurar agua (1), Caída de pluma (1, viento), Abrir cerraduras (2), Trepar como araña (2), Telaraña (2), Volar (3, viento), Respirar bajo el agua (3), Puerta dimensional (4, viento).
- Mente: Prestidigitación (0), Disfrazarse (1), Convertir en bestia (4). Protección: Armadura de mago (1). Curación: Conjurar comida (2), Agrandar o reducir (2), Acelerar (3). Adivinación: Hablar lenguas (3).

**Quién los aprende.** El Hechicero, los de su tipo (con el don, viéndolos); el Druida, el Cantor y el Artificiero, los de su lista cerrada (`NUEVOS_DRUIDA`, `NUEVOS_CANTOR`, `NUEVOS_ARTIFICIERO`). El tributo es el de su escuela. Conjurar agua y Conjurar comida cuestan siempre: el dominio del Hechicero no los abarata.

**Reglas del motor.** `objetivo` admite varios nombres con comas. Una concentración por lanzador (se rompe al caer, quedar incapacitado o fallar CON tras un daño); `hechizo: "Soltar"` la acaba sin caídas. Vuelo (`volando`, reutilizable): el cuerpo a cuerpo desde el suelo no llega sin arma de alcance o alas; quien cae pierde 9 m (salvo Caída de pluma).

**Lo que el motor no vigila.** El Silencio sagrado bloquea a los personajes y a los enemigos con oficio; las habilidades mágicas de una criatura del bestiario las decide el DM. Mano de mago y Prestidigitación son narrativos.

**Conjurar agua** crea 40 litros (+40 por círculo de más) para lo que haga falta: sin objetivo o nombrando a los suyos, el grupo bebe y llena los odres; a quien arde o a un fuego, lo apaga; cualquier otra cosa (un pozo, una cuba, un hueco, una mancha) se llena, lava, empapa o inunda según lo que pidió el jugador. Admite varios a la vez.
