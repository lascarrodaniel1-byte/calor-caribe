# Cantor de Pira (Bardo): la clase completa, fases 1 a 3

Propuesta del dueño, aprobada por fases y **a confirmar en cifras** (las mediciones están en `docs/BALANCE.md` §30 y §32). Código: `src/bardo_base.ts` (datos y reglas puras), `src/bardo.ts` (recursos, cantos, Canción de descanso, actitud y arenga), `src/magia.ts` (restricción de los Secretos), `src/pruebas.ts` (Pericia y Aprendiz de mucho), `src/progresion.ts` y `src/mundo.ts` (rasgos por nivel). Pruebas: `tests/motor/t-bardo.ts`, `tests/ui/cantor.mjs`, `tests/balance/bardo.ts`.

## 0. Qué es

El Bardo de la campaña: **juglar de las piras del rito de sal y fuego**. Canta junto a las hogueras para que los muertos no se alcen y los vivos aguanten otra noche. Es **apoyo y oficio, no magia**: sus cantos no cobran tributo, no dejan Ceniza y no cuentan como «hechizo». Solo los **Secretos mágicos** (fase 3), unos pocos hechizos prestados, son magia de verdad y pagan su tributo.

- d8 de golpe; atributos principales CAR y DES; salvaciones DES y CAR.
- **+1 CAR de clase al crear** (campo `bonoAtributo` de la clase) y **CAR hasta 22** (el resto de clases, hasta 20).
- Cuero y armas muy ligeras (daga, espada corta, sable de abordaje, kunai, honda); **sin escudo** (la mano libre es del instrumento) y **sin Ataque adicional**.
- El **Draconiano de Hollín no puede ser Cantor** (no aprende magia arcana): lo rechazan el formulario y `guardar_personaje`.
- **Instrumento de oficio** (narrativo, en el inventario): uno al empezar y hasta 3 de flauta de hueso, zanfona, arpa de tripa, tambor de pellejo, cuerno de latón o laúd de oficio.
- **Cantar exige voz**: no canta quien está incapacitado, a 0 PV o sin voz («sin voz» de la magia o secuela «mudo»); no lo oye quien está ensordecido o tiene los oídos tapados.
- Dos Cantores **no acumulan** (Himno, Inspiración y Canción de descanso del de mayor nivel; un aliado lleva un solo dado).

## 1. Fase 1: Inspiración, Canto, Pericia

| Rasgo | Nivel | Regla |
|---|---|---|
| **Inspiración** (`usar_recurso {recurso: «Inspiración», objetivo}`, acción adicional) | 1 | `max(2, mod CAR)` usos por **descanso largo**, +1 en 7, 11 y 15. Da a UN aliado que oye (18 m; 36 desde el 11; no a sí mismo) un dado d6 (d8 en 7, d10 en 11, d12 en 15). Un dado por aliado: no se reasigna hasta gastarse o caducar con un descanso. |
| **Canto** (`usar_recurso {recurso: «Canto», opcion}`, acción adicional) | 1 | 2 usos por **descanso corto**, 3 desde el nivel 4, 4 desde el 11. Opciones: himno, contracanto, disonancia (fase 2), actitud y arenga (fase 3). |
| **Himno de pira** (Canto, `opcion: himno`, solo en combate) | 1 | Hasta el fin del combate (máx. 10 asaltos), los aliados que oyen tienen **una presión de miedo menos** en sus nervios y ventaja en las salvaciones contra el miedo. No se suma a «sereno» ni «confiado» (vale el mayor), no afecta a quien no teme (sin terror) ni quita «golpea después» o «malherido». |
| **Oído entrenado** | 1 | Ventaja en las salvaciones contra voces, cantos, lamentos, aullidos y gritos. |
| **Pericia** (competencia doble) | 1 y 7 | En 2 habilidades al crear (a elegir entre Persuasión, Engaño, Interpretación, Percepción, Sigilo, Perspicacia e Historia; por defecto Persuasión y Engaño) y en 2 más desde el nivel 7 (por defecto Percepción y Sigilo). Solo pruebas de habilidad. Ficha: `guardar_personaje {pericias}` y `modificar_personaje {pericias}`. |
| **Aprendiz de mucho** | 1 | En las pruebas de habilidad sin competencia suma la mitad de la competencia (redondeando abajo); no se suma a la Pericia ni cuenta para la iniciativa. |

## 2. Fase 2: Inspiración automática, Contracanto, Disonancia, Canción de descanso

- **Inspiración automática** (`inspiracionAlFallar`): si el aliado con dado FALLA una tirada de ataque, salvación o prueba por un margen que el dado puede cubrir (nunca con 1 natural en un ataque), el motor lo tira, lo suma y lo gasta aunque no baste; si el margen es mayor, se conserva. Topes: **una por asalto y dos por combate** entre todo el grupo; nunca en salvaciones de muerte, daño ni CA. A un PNJ, el DM suma el dado a su siguiente tirada (no hay ficha de dado).
- **Contracanto** (nivel 4; Canto, `opcion: contracanto`): quita **asustado y hechizado** a 1 aliado que oye (2 desde el 7, 3 desde el 9); a quien está bajo el canto de la Falsa hidra le da su salvación con ventaja para romperlo. No se gasta si nadie lo sufre.
- **Disonancia** (nivel 4; Canto, `opcion: disonancia`): 1 enemigo a 9 m (2 desde el 7); salvación de SAB contra 8 + competencia + CAR o **asustado** hasta el final de su siguiente turno. Sin daño, no encadena, respeta las inmunidades a la condición.
- **Canción de descanso** (nivel 4; automática en `descanso {tipo: corto}` si un Cantor vivo, con voz, de nivel 4 o más descansa con ellos): cada aliado que oye recupera **un dado (d6; d8 desde el 11; d10 desde el 15) más el mod. de CAR del Cantor (mín. +0)**, sin pasar de la **mitad de sus PV máximos**; una vez por aliado y descanso corto y como mucho **dos** entre descansos largos. No cierra heridas ni hemorragias, no levanta a nadie a 0 PV, no es magia (cura también al Nacido Pálido y al Varg) y el propio Cantor no se cura con ella.

## 3. Fase 3: Secretos mágicos

Unos pocos hechizos **prestados de otras clases**, a la manera de los «Secretos mágicos» del Bardo de D&D.

- **Lista cerrada de 12**, sin daño, sin sombra ni necromancia, de círculo 2 como mucho (`SECRETOS_CANTOR`; la prueba comprueba que coinciden con el catálogo de `magia.ts`):
  - Trucos (círculo 0, ni se tiran ni cuestan): **Aliento tibio** (curación breve: estabiliza a alguien a 0 PV o le devuelve 1d4 PV), Resguardo, Presentir, Luz, Susurro.
  - Círculo 1: Piel de hierro, Leer el rastro, Ojo de bruja, Encantar.
  - Círculo 2: Escudo de sal, Ilusión mayor, Hablar con los muertos.
  - **Sin «Cerrar la carne»** ni ninguna curación mayor (son del Caballero y el Flagelante), sin hechizos de daño (son del Hechicero).
- **Cupo**: 2 secretos desde el nivel 7, **4** desde el 11 y **6** desde el 15. El jugador los elige con `modificar_personaje {agregar_hechizos}`; el motor rechaza los que no están en la lista o pasan del cupo (la ficha no cambia).
- **Desde el nivel 7 es adepto** (círculo 2 como mucho; +2 al lanzar) con **CAR como atributo mágico**; sus escuelas son las de los secretos que sabe. El Cantor no entra en `MAGIA_CLASE` (así no cambia el prompt fijo): `ajustarMagiaCantor` lo coloca al subir de nivel o al aprender.
- **Solo lanza lo que ha aprendido** (`lanzar`): ni un secreto de la lista que no eligió, ni un hechizo de otra clase, ni uno improvisado con `hechizo_nuevo`. El tributo es el normal de la escuela (los trucos, ninguno).
- No cambia el simulador de victorias: ningún secreto hace daño.

## 4. Fase 3: la voz que mueve a la gente (capa social)

Sin herramientas nuevas: `usar_recurso` (Canto), el PNJ (`pnj {actitud}`) y la prueba (`Personaje.pericias`).

- **Actitud en cinco peldaños**: hostil · receloso · neutral · amistoso · devoto. Se lee del texto libre de `Pnj.actitud` (`peldanoDe`: sin palabra reconocible cuenta como neutral) y se escribe como el nombre del peldaño al moverla.
- **`usar_recurso {recurso: «Canto», opcion: «actitud», objetivo: PNJ}`** (desde el nivel 1; cuesta un Canto; fuera de combate): el motor tira **Persuasión** del Cantor (con su Pericia y su CAR) contra la CD para subir un peldaño desde el actual: **hostil 18, receloso 15, neutral 13, amistoso 16**. Si sale, el PNJ **sube un peldaño**; si falla por 5 o más, **baja uno**; si no, sigue igual. **Una vez por PNJ y día** (reloj de la partida; `Pnj.cantada`) y no se sube de devoto.
- **`opcion: «arenga»`**: lo mismo ante un gentío (el PNJ que lo representa), con **Interpretación** y **CD +2**. En combate solo vale para un PNJ aliado (`iniciativa {pnj: [{aliado: true}]}`): si sale, el grupo que representa recibe **un solo dado de Inspiración** para su primera tirada (apoyo breve, sin daño; el DM lo suma, como a cualquier PNJ).
- **Hazaña por el canto**: una arenga que sale por **5 o más** ofrece anotar una hazaña (`hazana {magnitud 1 o 2, tono gloria}`); **una oferta por arco** (`Personaje.hazana_arco`, marca del arco). Es reputación narrativa: ningún punto de Leyenda automático; la anota el DM.
- El peldaño no manda sobre el PNJ: el DM lo interpreta desde su `quiere` (un devoto no hace lo que va contra lo que le importa). Los PNJ muertos no oyen.

## 5. Por nivel (niveles reales; `nvl()` desplaza +2)

| Nivel | Competencia | Inspiración | Canto | Novedades |
|---|---|---|---|---|
| 1 | +2 | d6 · `max(2, mod CAR)` | 2 | Inspiración, Himno de pira, Oído entrenado, Pericia ×2, Aprendiz de mucho, actitud y arenga, +1 CAR de clase, instrumento |
| 4 | +2 | d6 | 3 | Contracanto, Disonancia, Canción de descanso (d6) |
| 7 | +3 | d8 · +1 uso | 3 | Pericia ×2 más, Disonancia a 2, Contracanto a 2, **Secretos mágicos (2, adepto)** |
| 9 | +4 | d8 | 3 | Contracanto a 3 |
| 11 | +4 | d10 · +1 uso | 4 | Canción de descanso d8, Himno a 36 m, **Secretos (4)** |
| 15 | +5 | d12 · +1 uso | 4 | Canción de descanso d10, **Secretos (6)** |

## 6. Prompt y consumo

- El prompt fijo no crece: sin mesa conocida solo va una línea de la clase (`REGLAS_CANTOR_STUB`). Con un Cantor en la mesa va su regla completa (`REGLAS_CANTOR`, con Secretos y capa social); sin él, no. Siempre disponible con `consultar_reglas {tema: «clase», nombre: «Cantor de Pira»}`. Cifras en `docs/BALANCE.md` §32.

## 7. Qué no es (decisiones)

Sin ataque adicional, sin Cerrar la carne, sin hechizos de daño, sin sombra ni necromancia, sin Draconiano, sin instrumentos con matiz mecánico (solo narrativos), sin puntos de Leyenda automáticos, sin herramientas nuevas, sin idiomas nuevos.
