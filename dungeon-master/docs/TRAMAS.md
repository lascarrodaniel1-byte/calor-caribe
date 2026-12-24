# Tramas con finalidad

Objetivo: que cada arco responda, en frases cortas y concretas, a «¿para qué?». Lo obliga el motor (`src/narrativa.ts`, herramienta `trama`) además del texto del prompt (`consultar_reglas {tema: "arcos"}`).

**Son notas internas del DM, no se muestran a la mesa.** `quien`, `quiere`, `porque`, `si_nadie_lo_frena`, `situacion`, la amenaza y `conseguido`/`costo` viven en el estado que ve el modelo (bloque `## Trama`), pero ni la página ni los avisos de turno los enseñan (la barra de objetivo y los avisos 📖/🧭 quedan como antes). Los rechazos del motor son errores de herramienta para el DM, sin aviso visible. El DM los hace sentir con la narración (actos, diálogos, consecuencias, pistas) y nunca los cita ni los enumera; que los personajes descubran «qué quiere X y para qué» jugando.

## Abrir un arco (`abrir_arco`)

Campos obligatorios, cada uno una frase de al menos 12 caracteres y 2 palabras, que no sea «algo», «desconocido», «misterio»…:

| Campo | Pregunta |
|---|---|
| `quien` | ¿Quién mueve esto? (nombre o grupo concreto; un nombre propio de dos palabras vale aunque sea corto: «Maese Hugón») |
| `quiere` | ¿Qué quiere conseguir? |
| `porque` | ¿Por qué? Motivo humano: dinero, poder, miedo, venganza, familia, herencia, lealtad |
| `si_nadie_lo_frena` | ¿Qué pasa, qué se pierde y a quién afecta? |

Además, la `amenaza` de la trama tiene que estar fijada (puede ir en la misma llamada): quién es, qué quiere y su plan en marcha. Si falta cualquier cosa, la llamada se rechaza y no cambia nada. Una amenaza no se puede vaciar mientras queden arcos abiertos.

```
trama { amenaza: "El prestamista Orlo compra las deudas del puerto para quedarse el astillero",
        abrir_arco: "El astillero", premisa: "Deudas que ahogan al puerto",
        quien: "El prestamista Orlo", quiere: "quedarse con el astillero",
        porque: "venganza: el gremio lo arruinó", si_nadie_lo_frena: "40 familias pierden el trabajo",
        situacion: "Orlo compra deudas; el grupo conoce los pagarés y sospecha del escribano" }
```

Bueno: motor terrenal, lo fantástico es el medio («un veneno», «un fantasma testigo»). Malo: «una sombra antigua despierta el Libro de nombres», «dar nombre a la ceniza», «decidir quién responde a X» (una pregunta no es un objetivo) o una amenaza vacía.

## Situación («qué está pasando»)

`trama {situacion}`: una frase (máx. 300 caracteres) con quién mueve qué, qué sabe el grupo y qué solo sospecha. Se siembra con `quien` y `quiere` al abrir el primer arco y el DM la actualiza al abrir o cerrar arcos y cuando cambie. Solo se ve en el estado del DM (`## Trama`); no sale en la página ni en los avisos.

## Cerrar un arco (`cerrar_arco`)

`conseguido` (qué se logró) y `costo` (qué costó o se perdió), obligatorios; `desenlace` opcional (qué cambia). Se guardan como «conseguido. Costó: costo. desenlace» para el DM; el aviso 📖 de la mesa solo dice que el arco se cerró. No se cierra dejando «una puerta, un nombre o una llave más» que abra otro misterio.

## Otras reglas

- Un solo misterio abierto a la vez (y como mucho 3 arcos).
- Todo objeto, cargo, ser o nombre nuevo se explica en una frase y la segunda vez que sale ya tiene dueño y utilidad, o se descarta de forma explícita.
- PNJ nuevo con nombre: `quiere` obligatorio y utilidad en la trama.
- Antagonista con plan en marcha y recursos; si el grupo lo ignora, golpea algo cercano.
- Máximo una misión secundaria o rumor a la vez.
- Punto de partida: una base de operaciones y un gancho directo en la primera escena (el mapa ya está predefinido).

## Trasfondo y ganchos (solo partidas nuevas; propuesta a confirmar)

Interruptor por partida `reglas_trasfondo` (versión 1; lo escribe solo `nuevaPartida()`; una partida empezada antes no lo tiene y todo sigue como era: sin campos, sin notas, sin bloque en el estado). Todo es **interno del DM**: no sale en la ficha pública, en los avisos de la mesa ni en la narración (`src/trasfondo.ts`).

- **Datos.** `Personaje.trasfondo` (texto del jugador, se guarda recortado a 600 caracteres) y `Personaje.ganchos`: hasta 6 `{id, tipo, texto, usado?, ultimo?, resuelto?}`; `tipo` = persona, deuda, enemigo, secreto, meta o lugar; `usado` cuenta las veces que una trama lo tocó, `ultimo` es el paso de la secuencia y `resuelto` el desenlace del último arco que lo tocó. Se escriben con `guardar_personaje {trasfondo, ganchos: [«texto» | {tipo, texto}]}` (volver a guardar la ficha los conserva y suma los nuevos) o con `trama {ganchos: {accion: añadir | usar | ver | trasfondo, quien, texto, tipo, gancho, nota}}`. No hay herramienta nueva. Sin el interruptor, `guardar_personaje` descarta ambos campos y `trama {ganchos}` da error.
- **Creación.** El texto que el formulario web manda al DM añade «guarda el trasfondo y extrae 2-3 ganchos» solo con el interruptor; y el retorno de `guardar_personaje` (solo para el DM) lo recuerda si el personaje nuevo no tiene trasfondo o tiene menos de dos ganchos.
- **Estado del DM.** Un bloque `## Trasfondo y ganchos`: por personaje, `Trasfondo: <≤160 car.> · Ganchos: g1 deuda «texto» (sin usar | usado N, resuelto: …)`. Con foco (turnos), el que no actúa va solo con los ganchos y textos más cortos. Cierra con «A X aún no le hemos tocado su historia» para quien tiene todos los ganchos sin usar. No sale si nadie tiene trasfondo ni ganchos, ni muestra a los muertos. Coste medido: ~0,5 KB por personaje con 3 ganchos.
- **Arcos.** `abrir_arco` acepta `vincula: [{pj, gancho}]` (`gancho` = id o un trozo del texto). Vincular cuenta el uso. Si el arco no toca a algún personaje con ganchos sin usar, el retorno trae una NOTA interna con ellos («tramas que toquen a todos los jugadores»). Nada bloquea: una referencia que no existe sale como aviso y el arco se abre igual. `cerrar_arco` escribe el desenlace en el gancho vinculado (campo `resuelto`; a propósito **no** en las `notas` de la ficha, que ve la mesa).
- **Instrucciones.** Bajo demanda: `consultar_reglas {tema: "arcos"}` (o «narrativa») añade la sección con las reglas de uso (usar el trasfondo para tramas, PNJ y escenas; ganchos distintos a cada jugador por turnos; no revelar la mecánica; pedir UN gancho, no un secreto vital, si el trasfondo es vago; no contradecirlo; respetar el lore público). El prompt fijo no crece (59.187).
- **A confirmar:** el tope de 6 ganchos, los seis tipos, los 160 caracteres del resumen, que la nota salga en cada `abrir_arco` sin vincular y que no haya una acción para borrar ganchos.

## Ataduras y secuelas (solo partidas nuevas)

Interruptor `reglas_ataduras` (versión 1; lo escribe solo `nuevaPartida()`; `src/ataduras.ts`). Sin él no hay validaciones, líneas en el estado ni campos en las firmas. Todo es **interno del DM**: nada en la página ni en los avisos, y la narración nunca dice «te ata».

**Abrir.** `trama {abrir_arco, …, ata: [{pj, tipo, pierde, gancho?, secuela?}]}` o `libre: true`. `pierde` = ¿qué pierde este personaje si se va? Tipos: `suyo`, `culpa`, `acusado`, `deuda`, `busca`, `cuerpo`, `paga`.

| Regla | Qué hace |
|---|---|
| Declarar | sin `ata` ni `libre` (o con los dos) se rechaza |
| `pierde` genérico («morirá gente inocente», «el pueblo sufrirá») y sin nada suyo | rechazo con ejemplo |
| `pierde` concreto que no se apoya en gancho, trasfondo, objeto, PNJ, nota o hecho jugado | aviso, se abre |
| Primer arco y el que fija el objetivo | atan |
| Libre | nunca los dos primeros ni con otro libre entre los dos anteriores (como mucho uno de cada tres) |
| Turno | toca a quien menos arcos atados lleve (vivos); elegir a otro avisa; saltado dos veces, rechaza. No con un solo personaje |
| Repetir | no el mismo tipo dos veces seguidas por personaje; `suyo`, una de cada cuatro (de los suyos) |
| `paga` solo | exige `secuela` prevista |

Los fallos de una apertura llegan juntos en un solo rechazo. `ata[].gancho` cuenta como `vincula`.

**Irse.** El DM no obliga: el arco atado avanza, `pierde` se cumple por pasos y vuelve a por él; uno libre se resuelve sin ellos. El reloj de la amenaza y el escalado de avisos de arcos no cambian.

**Cerrar.** `lo_suyo: salvado | perdido` (opcional; aviso si falta en un arco atado). Con `paga`, `secuela: {pj, tipo?, texto}` es obligatoria; en los demás, opcional.

**Secuelas.** Consecuencia con nombre y dueño (no un enigma: la regla de «no dejar otra puerta abierta» sigue). Tipos: `usado`, `venganza`, `paga`, `fichado`, `testigo`, `trato` y los leves `contacto`, `fama`, `rencor`. No se repite el tipo dos veces seguidas al cerrar. Quedan «pendientes» en el estado hasta que un arco se apoya en ellas (`ata[].gancho: "s1"`) o se cierran (`cerrar_secuela`); con más de 3 no se abre otro arco. El siguiente arco atado debería apoyarse en una (aviso). Se anotan además como gancho del personaje; **con los 6 ganchos llenos viven solo en la lista de secuelas**, sin borrar nada.

**Cobros.** Los contratos del tablón (`buscados entregar`, `datos.secuela` opcional) y los encargos sueltos (`experiencia {accion: mision}`, `secuela` opcional) no cuentan en la mezcla. El retorno pide la secuela (`trama {secuela}`); **uno de cada dos cobros la deja pendiente y el otro solo algo leve** (cuenta fija, sin azar). El pago nunca se bloquea ni se retrasa. Un pago hecho solo con `modificar_personaje {oro_cambio}` no se detecta.

**Estado del DM.** En `## Trama`: cada arco lleva `Ata: … pierde «…»` o `Libre`; una línea `⛓` dice a quién atar (con los campos cuando no hay arco o uno está en desenlace) y otra `↪` las secuelas pendientes. En modo ahorro, decidir solo recibe esto (más ganchos y hechos) cuando va a abrirse un arco. Coste medido (4 personajes, ciclo sintético de arcos): ≈ 400 caracteres de media por turno en el modo actual y ≈ 520 en ahorro. Reglas y ejemplos: `consultar_reglas {tema: "arcos"}`.

## Partidas antiguas

Los arcos abiertos sin los campos nuevos siguen cargando y avanzando: no se les exige nada, no se muestran en «Mueve:» y solo al cerrarlos se aplican `conseguido` y `costo`. Con arcos abiertos y amenaza vacía, el estado muestra una línea fija «Amenaza: (sin fijar)», sin aviso escalado.
