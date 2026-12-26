# Catálogo de tipos de daño

Estado: **cableado (fases A, B y C hechas)**: catálogo (`src/danos.ts`), alias en todas las herramientas, función única de aplicación del daño y datos de resistencias por criatura. Lo que sigue abierto está al final como **PROPUESTA** hasta que el dueño lo confirme.

## Por qué

Había dos vocabularios sin puente: el físico de armadura (`corte | punta | contundente`, ahora `TIPOS_DANO_ARMADURA` y `TipoDanoArmadura` en `src/armadura.ts`) y el libre (`z.string()` en criaturas, guaridas, trampas y `modificar_personaje`), con alias dispersos (cortante/corte, perforante/punta, frío/hielo, eléctrico/rayo…). `atacar` rechazaba «perforante» y `tipoHerida` mandaba a «contusión» casi todo lo no físico. Y las resistencias vivían en regex sobre texto libre y en prosa.

## Tipos canónicos

Se reconocen sin distinguir mayúsculas, tildes ni espacios sobrantes, y con prefijo «daño de/por/del» («daño de fuego» → fuego).

| Canónico | Alias reconocidos | En el juego |
|---|---|---|
| cortante (físico) | corte, filo, tajo, cortantes | Armadura: «corte». Furia lo resiste. |
| perforante (físico) | punta, penetrante, perforación, pinchazo, perforantes | Armadura: «punta». Furia lo resiste. |
| contundente (físico) | contusión, golpe, aplastante, contundentes | Armadura: «contundente». Furia lo resiste. |
| fuego | llama, llamas, ígneo, abrasador, ardiente, **calor** | Doble daño a naves; vulnerabilidades (Elemental, Llama Gris). |
| frío | frio, gélido, helado, congelante, escarcha, **hielo** | Inmunidad del Frío del invierno. |
| eléctrico | electrico, eléctrica, electricidad, relámpago, voltaico, **rayo** | Tragado de la Bakunawa. |
| trueno | sónico, sonora, sonoro, atronador | No hay «sónico» aparte: es trueno. |
| ácido | acido, corrosivo, corrosión | |
| veneno | tóxico, toxina, ponzoña, venenoso | El Enano lo resiste. |
| necrótico | necrotico, necrosis | |
| radiante | sagrado, sagrada, resplandeciente, **luz** | Castigo del Caballero; Descanso. |
| psíquico | psiquico, mental | |
| fuerza | energia de fuerza | Hoy no lo usa nadie; reservado. |

`ALIAS_DE_DANO` (en `src/danos.ts`) es la lista verificable; la prueba comprueba cada alias contra su canónico.

### Alias dudosos (en negrita arriba; llevan su justificación en `dudoso`)

- **calor → fuego:** el calor ambiental se trata como fuego; no hay tipo «calor».
- **hielo → frío:** «hielo» es además un id de magia (`herramientas.ts`); como tipo de daño es frío.
- **rayo → eléctrico:** «rayo» también es id de magia; como daño es eléctrico. Trueno es un tipo distinto.
- **luz → radiante:** la luz que quema (Grieta de luz) es radiante; la luz sin daño no es un tipo.
- Dejados fuera a propósito: «quemadura» (ambiguo entre fuego y ácido; es una causa de herida, no un tipo), «divino» (no equivale a radiante), «energía» a secas, «muerte» y «sangrado».

## Qué NO es un tipo de daño

«mágico», «no mágico», «plata», «adamantina», «hierro frío»: describen la **fuente** del daño, no el elemento. El catálogo los rechaza (`normalizarTipo` devuelve `undefined`; el esquema zod dice que no son tipos). `src/danos.ts` exporta la estructura `FuenteDano` (`magico?`, `material?`) solo como documentación para la fase C; todavía no se usa. Ejemplo: «resiste el daño de corte no mágico salvo plata» será tipo `cortante` + fuente (no mágica, sin plata).

## Puente con armadura

`aVocabularioArmadura` (cortante→corte, perforante→punta, contundente→contundente; lo no físico →`undefined`) y su inverso `deVocabularioArmadura`. `src/armadura.ts` conserva sus valores; solo se renombró su tipo (`TipoDanoArmadura`) para no chocar con `TipoDano` del catálogo. En `atacar` el tipo canónico se traduce para la armadura por regiones; un tipo no físico (fuego, frío…) no pasa por la armadura y no da el aviso «sin tipo de daño».

## Qué hay cableado

- **Alias en cada entrada (fase A).** `atacar.tipo_dano`, las habilidades de criatura (`habilidad_nueva`, aparecer/registrar), guaridas, trampas, `modificar_personaje.tipo_dano`, naves (`nave danar`) y `danar_criatura.tipo_dano` pasan por `tipoDanoSchema`: aceptan cualquier alias y el código trabaja con el tipo canónico. `atacar` ya no rechaza «perforante» ni «cortante». Un valor desconocido o una fuente («mágico», «plata») da un error claro. El fuego de las naves se decide por el tipo (`fuego`, con alias llama/incendiario…).
- **`tipoHerida`** (heridas por habilidad) usa el catálogo: cortante→corte, perforante→perforación, contundente→contusión, fuego/ácido/**frío/eléctrico/radiante**→quemadura, veneno/necrótico→necrótica, trueno/psíquico/fuerza→contusión (valor neutro). Elección de criterio, **a confirmar**; las heridas solo son descriptivas salvo que corte, perforación y mordedura se pueden cauterizar.
- **Raciales y Furia por tipo canónico.** Enano/veneno, Tritón/frío, Cenizo/fuego, Draconiano/ácido y Furia/físico ya no usan regex sobre texto libre: arreglado el falso positivo «llama sagrada» y los falsos negativos «calor» y «abrasador». `esDanoFisico` desapareció (usa `esFisico` del catálogo).
- **Función única `aplicarDano`** (`src/danos.ts`; `perfilDePersonaje` y `aplicarDanoAPersonaje` en `src/rasgos.ts`). Orden 5e: bonificadores y armadura ya incluidos → mitad por salvación (redondeo abajo) → inmunidad (0) → resistencia (mitad, abajo) y vulnerabilidad (doble), que **se anulan** si coinciden en el mismo tipo; varias resistencias al mismo tipo no se acumulan. Devuelve `{ final, detalle }`; el aviso muestra «(Resistencia al frío del Tritón: 10 → 5)» solo donde ya había nota. Sustituye a `danoConResistencia` en `atacar`, habilidades y trampas, caída, tragado y `modificar_personaje`. Para un PJ: raciales, Furia (físico) y el **voto de Luz** del Caballero (necrótico; desde el nivel 5 y con el juramento sin romper: antes era solo texto), y en `atacar` también las raciales y la Luz (antes solo la Furia). El resultado de las pruebas existentes no cambió.
- **Resistencias por criatura (fase C).** `resistencias`, `inmunidades` y `vulnerabilidades` en la ficha (`tipo`, `soloNoMagico`, `salvoMaterial`, `soloMaterial`), migradas solo de lo que la prosa ya decía (20 de 46 criaturas; ver `docs/BALANCE.md` §13). `atacar` y `danar_criatura` (con `tipo_dano`) las aplican; la ficha de la criatura lo dice («Daño por tipo… no lo restes tú»). Sin `tipo_dano`, `danar_criatura` sigue siendo «daño final» como siempre.
- **Fuente del daño.** `fuente.magico` (arma mágica): `atacar` lo deduce de un objeto encantado, maldito, reliquia o legendario del inventario; el DM lo fuerza con `atacar {magico}` o `danar_criatura {magico}`; el castigo radiante es mágico; sin dato = no mágico. `material` (plata, llama gris…) se pasa igual.
- **Armadura y ficha no se duplican.** La armadura por regiones se aplica antes; donde el blindaje ya frena el golpe no se suma la resistencia física de la ficha, y donde lo agrava no se suma la vulnerabilidad física (propuesta a confirmar, medida en el simulador).

## Qué NO es un tipo de daño

«mágico», «no mágico», «plata», «adamantina», «hierro frío»: describen la **fuente**, no el elemento. El catálogo los rechaza como tipo; van en `FuenteDano` (`magico`, `material`). «Resiste el corte no mágico salvo plata» es tipo `cortante` + `soloNoMagico` + `salvoMaterial: "plata"`.

## Propuestas que siguen abiertas (el dueño confirma)

- El mapa de heridas por tipo (arriba), la lectura de «resistencia al daño no mágico» sin tipo como físico, y que la armadura mande sobre la resistencia de la ficha.
- Las incoherencias de datos de §13 ya están corregidas (`docs/BALANCE.md` §14: inmunidades de no-muertos al veneno y al necrótico, Hombre oso con ficha propia, redacción daño ↔ condición; Vaerth queda sin cambio y las dudosas están listadas ahí). Siguen abiertas las criaturas que dejan de encajar con su peligro/VD sin armas mágicas. Las incoherencias restantes (psíquico de Banshee e Ilvara, fuego del Juez, luz solar de Ysolde, agua del Elemental de fuego y hierro frío del Duende) están corregidas en §14 bis; el **agua** y el **hierro frío** no son tipos: se modelan como un tipo físico con `material` («agua» como contundente, «hierro frío» como cortante/perforante/contundente), y la resistencia que chocaría con ellos lleva `salvoMaterial`.
- **Hecho en la fase 2 (BALANCE §17):** inmunidades a condiciones como dato (`inmunidadesCondicion`, las rechaza `condicion`), materiales «sal» (ácido) y «hierro caliente» (fuego), defensas condicionadas por estado («varada» de la Bakunawa), adaptación de Kuru (solo tipos no físicos, desde el siguiente asalto) y PNJ con `criatura`. Caída, Hiel y Senda de la Ceniza sobre criaturas pasan por `aplicarDano`.
- Pendiente: resistencias de objetos (hoy prosa) y el dolor del Flagelante (sin tipo).
- Daño de conjuros a criaturas: `lanzar_hechizo` no daña enemigos; el DM aplica `danar_criatura {tipo_dano, magico: true}` y, si olvida `tipo_dano` ante una criatura con defensas por tipo, el resultado se lo recuerda.

## Estados por tipo de daño (fase 3; todo el mapa es PROPUESTA A CONFIRMAR)

El dueño pidió: «Que los daños de los ataques puedan dar estados. Por ejemplo, el de fuego quemado, rayo y hielo paralizado y así.» Código en `src/estados.ts` (lógica) y `src/estados_base.ts` (registro, sin dependencias); reglas bajo demanda en `consultar_reglas {tema: "estados"}`. Cifras y simulación en `docs/BALANCE.md` §18.

| Tipo | Salvación | Fallo normal | Fallo por 5 o más, o crítico | Duración |
|---|---|---|---|---|
| fuego | DES | **quemado**: 1d4 de fuego al empezar cada asalto | igual | 3 asaltos, o hasta apagarlo (`accion_combate {apagarse}`, una acción, o agua) |
| eléctrico | CON | **paralizado** | igual | breve: hasta el final de SU siguiente turno |
| frío | CON | **ralentizado** (velocidad a la mitad, desventaja en salvaciones de DES) | **paralizado** | 3 asaltos / breve |
| ácido | DES | **corroído**: CA −1 | igual | hasta el descanso |
| veneno | CON | **envenenado** | igual | 3 asaltos |
| necrótico | CON | **debilitado** (desventaja en pruebas) | igual | 3 asaltos |
| radiante | CON | **cegado** | igual | breve |
| trueno | CON | **ensordecido** | ensordecido + **derribado** | 3 asaltos / 1 asalto |
| psíquico | SAB | **asustado** | **aturdido** | 2 asaltos / breve |
| fuerza | FUE | **derribado** | igual | 1 asalto |

«Rayo y hielo paralizado» se respeta como base: el eléctrico paraliza siempre que falla (breve) y el frío, que es el más habitual en Velmora (Tritones, Frío del invierno), **modula**: fallo normal = ralentizado, fallo por 5 o más o crítico del atacante = paralizado. Las condiciones nuevas (`quemado`, `ralentizado`, `corroído`, `debilitado`; `varada` es de la fase 2) están en el catálogo con sus efectos en `efectos(...)` (mitad de velocidad en `velocidad.ts`, −1 a la CA en `atacar`, 1d4 por asalto en `siguiente_asalto`). El «corroído» es −1 a la CA porque no hay mecanismo de desgaste de piezas de armadura. «quemado por la sal» (del círculo de sal) sigue siendo otra cosa.

**Reglas de aplicación.** (1) Solo si el golpe causa daño **final > 0** de ese tipo tras `aplicarDano` y el objetivo sigue en pie (un inmune, o quien cae a 0 PV, no sufre el estado; el inmune a la condición de su ficha tampoco, con aviso). (2) **Salvación** del objetivo contra una **CD fija**: criatura, la mediana de las CD de sus habilidades o 8 + competencia (por peligro) + su mejor mod; PJ, 8 + competencia + mod de FUE/DES (o del atributo de lanzamiento si ataca con INT/SAB/CAR); trampa, su CD; `danar_criatura`, `cd_estado` o la de quien lo causa (`por`) o 13. Resistir el tipo da **ventaja** en esa salvación. En habilidades de criatura y trampas con salvación propia, quien supera la de la habilidad no sufre además el estado. (3) **Opt-out** por golpe (`atacar` y `danar_criatura {sin_estado: true}`), por habilidad (`estado: false`, o un texto para dar otra condición) y por criatura (`sinEstados`); una habilidad que ya trae `condicion` no suma estado. (4) **No se acumula**: quien ya lo sufre solo lo renueva (alarga su plazo), salvo los de control (paralizado, aturdido, cegado), que no se alargan. (5) **Límite de control encadenado**: al acabar cualquier estado, el objetivo es **inmune a él un asalto**; la parálisis nunca encadena dos turnos. (6) Acaban solos al abrirse el asalto (`siguiente_asalto`), al acabar el combate y al descansar (corroído, solo el descanso); fuera de combate duran hasta el descanso o hasta quitarlos. (7) **Tragado: decisión (a confirmar):** el daño de dentro (eléctrico o ácido de la Bakunawa) NO da estado: el tragado ya está cegado y retenido. (8) El daño físico no cambia: ninguna arma da estado por sí sola. No cubierto (el DM usa `condicion`): daño de `modificar_personaje` con `tipo_dano` (peligros ambientales) y el radiante del Castigo del Caballero.

**Aviso.** El de pantalla lleva una línea compacta («🔥 Ogro: quemado (3 asaltos)», «⚡ Aldo: paralizado (1 turno)»); el texto al DM detalla la salvación y recuerda que ya está aplicado. Los emojis nuevos (⚡ ☀ 🔔 💫 🧠) están en `EMOJIS_AVISO` de `secuencia.ts` para que `limpiarNarracion` siga quitando los avisos copiados.

### Revisión de puntos ciegos de los estados (fase A de la tanda «vial y resistencia»; PROPUESTA A CONFIRMAR)

- **Caducidad por reloj fuera de combate.** Un estado puesto fuera de combate no tiene asaltos que contar: lleva `seg` (segundos de reloj; «breve» = 1 asalto = 6 s, N asaltos = 6·N s) y lo resta `ejecutar` cuando el reloj avanza (`pasar_tiempo`, `tiempo avanzar`, `avanzar_asaltos`; sin reloj fijado cuentan los días o asaltos pedidos). Al vencer, avisa («⏱ X ya no está quemado»). Fuera de combate no arde. **Al iniciar un combate (`iniciativa`, no `sumar`) se purgan los estados que venían de fuera**, salvo «corroído» (hasta el descanso) y los que `persisten` (Hiel). Antes un paralizado o un quemado de fuera se heredaba para siempre al combate siguiente.
- **«Quemado» a mano** (`condicion` o `agregar_condiciones`) se registra igual que el de un golpe (3 asaltos; fuera de combate, 18 s): arde, caduca y lo limpia `terminar_combate`. Sin duplicados.
- **El agua apaga el fuego:** `agua {sumergir|entrar}` quita «quemado» (y su registro); «sumergido resiste el fuego» es ya un dato de `perfilDePersonaje`.
- **`modificar_personaje {pv_cambio < 0, tipo_dano}` sobre un PJ da estado** con los mismos parámetros que `danar_criatura` (`cd_estado`, `atributo`, `sin_estado`): simetría PJ/criatura. Ya no es un caso «no cubierto».
- **Solo cuenta el daño del arma:** el Castigo radiante no dispara el estado del tipo del arma (un arma de fuego con daño propio 0 no quema por el Castigo).
- **Ventajas raciales en la salvación del estado** (`contra`: miedo para asustado, veneno para envenenado…): Obstinación, Elfo y Enano cuentan, y la tirada dice de dónde viene la ventaja.
- **Quemado a 0 PV:** un PJ caído que sigue quemado recibe el fuego como daño en el suelo (un fallo de salvación contra muerte por asalto): el código (`danoEnSuelo`) existía pero no se alcanzaba. Coherente con la regla de los caídos del proyecto (todo daño a 0 PV es un fallo).
- **Hiel de Víbora Gris** pasa por el registro: «envenenado (Hiel: 1 hora)» = 3600 s y «paralizado (Hiel: 1 minuto)» = 60 s, por reloj y con `persiste` (sobreviven al fin del combate); no duplica con un «envenenado» manual.
- **Avance automático de la mesa:** además de «⚔ Asalto N», los avisos de pantalla llevan las quemaduras («🔥 … arde») y las caducidades («⏱ …») para que se vea por qué bajan los PV.
- **Ficha:** con «corroído», la CA se muestra efectiva: «CA 11 (12, −1 corroído)».

## Resistencia elemental en el equipo (dos niveles; PROPUESTA A CONFIRMAR)

Datos en `src/resistencia_objeto.ts` (sin dependencias del motor); los aplica `perfilDePersonaje` (`rasgos.ts`) leyendo el inventario, como ya se deduce si un arma es mágica.

1. **Fuerte: encantamiento.** Armaduras, escudos y accesorios **con [O#]** (el objeto registrado por `generar_botin`/`crear_objeto`) cuyo nombre lleva el encantamiento dan **resistencia completa (mitad)** a un tipo, con el mismo mecanismo que las raciales. `ignífuga` → fuego y `de los vivos` → necrótico (antes solo texto) y siete nuevos de armadura: `del Turno del Hielo` → frío, `de pararrayos` → eléctrico, `del lodo negro` → ácido, `de la víbora gris` → veneno, `de la penumbra` → radiante, `del campanario` → trueno, `del Velo Mudo` → psíquico; y tres de accesorio: `de brasa mansa` (fuego), `del sudario` (necrótico), `del cierzo` (frío). Precio por `precioEquipo` (base×10+200; reliquia +5.000). Las **reliquias** de armadura o accesorio con resistencia dan **dos tipos** (los «mayor»). Los objetos malditos siguen dando la resistencia (el efecto es real; la maldición va aparte); un objeto defectuoso o sin [O#] no da nada; si se vende o se pierde, deja de darla.
2. **Leve: material.** Ocho prendas baratas (5-20 po, categoría `material` del tesoro, con región y criatura): `Pieles de bárbaro` (frío; Agujas, Velo Rojo), `Piel helada de wendigo` (frío; la deja el Wendigo), `Lana empapada en cera` (frío), `Cuero de dragón de ceniza` (fuego; lo deja el Dragón joven de ceniza), `Cuero engrasado` (eléctrico), `Cuero curtido en lejía` (ácido), `Mandil de curtidor` (veneno), `Velo de luto` (radiante). Efecto: **−2 puntos por golpe del tipo** (tras la mitad por salvación, antes de la vulnerabilidad, nunca bajo 0) y **ventaja** en la salvación del estado de ese tipo.
3. **Una sola mitad.** Racial, Furia, Voto de Luz, sumergido y encantamiento del MISMO tipo no se acumulan (`aplicarDano` toma una sola resistencia): Cenizo + ignífuga = una mitad (el aviso dice el motivo racial); Voto de Luz + «de los vivos» = una mitad. Si hay resistencia completa al tipo, la leve no suma (manda la mayor); la ventaja del estado cuenta una sola vez. Varios materiales del mismo tipo restan 2 una sola vez.
4. **Pantalla y ficha.** El aviso de daño reutiliza el mecanismo existente («Cota ignífuga [O1]: resistencia a fuego: 10 → 5», «pieles de bárbaro (leve, −2): 10 → 8»); la ficha del DM añade «Resiste por equipo: …» solo si hay algo. La armadura por regiones (`armadura.ts`) no cambia: los elementales no pasan por regiones. Descrito en `consultar_reglas {tema: "equipo"|"tesoro"|"estados"}`; nada en el prompt fijo.

## Hemorragia y heridas de lectura (sustituye al antiguo «recuento de heridas y de PV»)

**Decisión del dueño:** «Que los ataques solo quiten vida y ya está y las heridas sean meramente de lectura. Eso sí, agrega el estado de hemorragia.»

- **Los ataques solo quitan PV.** No hay máximo efectivo (`pvMaxEfectivo` desaparece: todo usa `pv_max`) ni heridas automáticas por crítico, golpe masivo, caída a 0 PV, caída desde altura o juramento roto. La armadura por región sigue reduciendo el daño (`armadura.ts`, `tirarUbicacion`); solo se retiró lo que servía a la gravedad de la herida (`modGravedad`, efecto `brutal`, `tipoHerida`/`HERIDA_DE_TIPO`).
- **Heridas de lectura.** `Personaje.heridas` es `{ id, texto, fecha? }`: notas narrativas (lugar y descripción) sin efecto en el juego. Una sola herramienta, `anotar_herida {nombre, texto, fecha?, quitar?, cita?}` (conserva la guarda de cita fuera de combate). Se eliminan `tratar_herida`, `amputar`, `diagnosticar` (dependía de heridas) y todo lo suyo: zonas verde/ámbar/roja, infección, convalecencia, relojes, Podre mecánica, amputación y cicatrices mecánicas.
- **Hemorragia (condición real).** Pierde **1 PV por asalto** (en combate, al cambiar de asalto; fuera, con `avanzar_asaltos`). A 0 PV cada asalto cuenta como golpe en el suelo (salvaciones contra muerte). Nace de: críticos **cortantes o perforantes** contra un PJ, habilidades de criatura con `sangrante: true` (Desgarro, Devorar, Lluvia de púas…), efectos de equipo/hechizos y la herramienta de estado (`modificar_personaje {agregar_condiciones: ["hemorragia"]}`). Se detiene con **`detener_hemorragia`** (Medicina vs CD 10, o la que pase el DM; vendaje con kit o vendas, sin tirada), con **cualquier curación mágica** y con la Brasa cauterizadora/Brasa interior. Un día entero sin detenerla (`pasar_tiempo`) mata.
- **Hemorragia y descansos.** Un descanso (corto o largo) no detiene la hemorragia: quien sangra no recupera PV ni gasta dados de golpe hasta `detener_hemorragia` (ver `consultar_reglas descansos`, README punto 128). La Medicina contra la hemorragia ya no tiene 20 natural automático (README 129).
- **Sin anemia.** Se retiran `anemia`, `sangrado` y `anemia_progreso`, la penalización de FUE y el «inconsciente (anemia)». «De sangre firme» (equipo) pasa a dar ventaja en las salvaciones contra muerte mientras se sangra; «de sutura» corta solas las hemorragias a los 3 asaltos; Sangre de Santo y el tributo de sangre ya no restan sangre, solo PV.
- **Partidas antiguas.** `normalizarPartida` convierte cada herida (gravedad/ubicación/descripción) en nota «gravedad ubicación, descripción»; las que sangraban activan `hemorragia`. Los PV pueden superar el máximo efectivo antiguo; solo manda `pv_max`.
- **Hemorragia de criaturas y PNJ.** Solo la ponen los Cestos de sangre del Flagelante (`docs/FLAGELANTE.md`): condición `hemorragia (cestos de <Nombre>)`; en combate, al cambiar de asalto, pierden 1 PV (`sangrarEnemigos`; a 0 caen) y la de una criatura acaba con el combate. No toca la escalada del aviso de arcos.
- **Flagelante.** «Sangre fría» ya no reduce penalizaciones (no existen): ahora **la hemorragia no le quita PV y tiene ventaja en las salvaciones contra muerte** (mejora, no recorte). Las runas de fuego/frío/rayo/piedra no dependían de heridas y no cambian. `sangre_ajena` se conserva (cura PV y detiene la hemorragia del que bebe).
- **Barbero-Cirujano.** Su `detener_hemorragia` suma +2/+3 de Mano firme, Triaje (+2 en combate) y, con éxito, la «sutura de campo» le devuelve al paciente tantos PV como su nivel; cura y kit trabajan sobre PV y hemorragia (sin cirugía ni amputación).
- **Cenizo.** Brasa interior / Brasa interior (corta) pasan a `usar_recurso {objetivo}`: cauterizan la hemorragia sin daño.
- **Consumo.** Se retira `REGLAS_HERIDAS` (tema `consultar_reglas «heridas»` jubilado) y la sección del prompt fijo pasa a 3 líneas.

## Vulnerabilidades por la armadura pesada (reforma de armaduras; solo partidas nuevas)

La armadura de mallas o loriga que CUENTA (Caballero Juramentado) hace vulnerable al daño **eléctrico**; la de placas, al **eléctrico y al trueno** (daño doble). Entra en `perfilDePersonaje` como `vulnerable` con su motivo; como siempre, una resistencia al mismo tipo (armadura «de pararrayos» o «del campanario», Anguila) la anula y el daño es normal. Sin vulnerabilidad al fuego. La armadura que no cuenta (otra clase) y las partidas antiguas no la tienen. Detalle en `docs/ARMADURAS.md`.

## Material por el nombre del arma

Con `reglas_criaturas` (partidas nuevas), `atacar` lee el material del nombre del arma o del objeto que lleva el personaje («de plata», «plateada», «de hierro frío») si el DM no pasa `material` (src/regeneracion.ts). Si lleva dos armas que encajan y son de materiales distintos, no adivina.
