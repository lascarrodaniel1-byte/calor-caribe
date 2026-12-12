# Tramas con finalidad

Objetivo: que cada arco responda, en frases cortas y concretas, a «¿para qué?». Lo obliga el motor (`src/narrativa.ts`, herramienta `trama`) además del texto del prompt (`consultar_reglas {tema: "arcos"}`).

**Son notas internas del DM, no se muestran a la mesa.** `quien`, `quiere`, `porque`, `si_nadie_lo_frena`, `situacion`, la amenaza y `conseguido`/`costo` viven en el estado que ve el modelo (bloque `## Trama`), pero ni la página ni los avisos de turno los enseñan (la barra de objetivo y los avisos 📖/🧭 quedan como antes). Los rechazos del motor son errores de herramienta para el DM, sin aviso visible. El DM los hace sentir con la narración (actos, diálogos, consecuencias, pistas) y nunca los cita ni los enumera; que los personajes descubran «qué quiere X y para qué» jugando.

## Abrir un arco (`abrir_arco`)

Campos obligatorios, cada uno una frase de al menos 12 caracteres y 2 palabras, que no sea «algo», «desconocido», «misterio»…:

| Campo | Pregunta |
|---|---|
| `quien` | ¿Quién mueve esto? (nombre o grupo concreto) |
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

## Partidas antiguas

Los arcos abiertos sin los campos nuevos siguen cargando y avanzando: no se les exige nada, no se muestran en «Mueve:» y solo al cerrarlos se aplican `conseguido` y `costo`. Con arcos abiertos y amenaza vacía, el estado muestra una línea fija «Amenaza: (sin fijar)», sin aviso escalado.
