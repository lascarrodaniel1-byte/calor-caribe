# La fama atrae perseguidores

Código en `src/notoriedad.ts` (y el sorteo en `src/encuentros.ts`, `sortearEncuentro`); pruebas en `tests/motor/t-fama.ts`. Cifras = decisión del dueño, a afinar con la mesa.

## Interruptor por partida

`reglas_fama` (versión 1) lo escribe solo `nuevaPartida()`, igual que `reglas_armadura`. Una partida guardada sin el campo NO cambia en nada (ni la de Varok y Haldor): el sorteo ni mira la fama.

## Quién cuenta

El PERSONAJE MÁS FAMOSO del grupo: el de más puntos de `puntos(p.leyenda).total` (`nivelDeFama`, `src/leyenda.ts`). No se suman las famas de varios personajes y los muertos no cuentan. «Desconocido» no activa nada.

| Fama (puntos) | Persecución | Cuántos vienen | Tope de peligro | Jefe fuera de zona (prob) |
|---|---|---|---|---|
| conocido por su región (4) | ×1,3 | — | — | — |
| renombrado (12) | ×1,7 | ×1,25 | +1 (máx. 5) | +3 % |
| famoso en todo el reino (25) | ×2,2 | ×1,5 | +1 (máx. 5) | +6 % |
| legendaria (40) | ×3 | ×1,5 | +1 (máx. 5) | +9 % |

## Tono

Cada plantilla de persecución tiene una afinidad con la gloria y con la infamia (`AFINIDAD_FAMA`): cazarrecompensas, Inquisición y cazadores de brujas del Califato suben sobre todo con INFAMIA (van tras un buscado); bandoleros, saqueadores, desertores, bandidos de las dunas y la emboscada de la ruta de la sal, con GLORIA (quieren medirse o robar), y algo con la infamia. El incremento es `(multiplicador − 1) × (fracción de gloria × afinidad gloria + fracción de infamia × afinidad infamia)`: con las dos, suma ambas en proporción a sus puntos. El resto de plantillas (monstruos, culto, hallazgos…) no cambia. Los emisarios de regentes y los jefes suben por el bonus de `prob`; en «legendaria» un regente puede mandar a sus servidores en grupo (lo dice el texto del encuentro; la lógica base no cambia).

## Texto para el DM

El encuentro añade «Por qué vienen» (nota interna: fama, nivel, tono y motivo) para que el DM lo teja en la narrativa SIN cifras ni niveles ante los jugadores. Con infamia ≥ 12 sugiere abrir un cartel nuevo contra el personaje (`buscados {accion: cartel}`, `docs/BUSCADOS.md`): solo lo menciona, no lo automatiza.

## Qué da gloria y qué infamia

Guía bajo demanda para el DM (`consultar_reglas {tema: "fama"}`, `GUIA_FAMA` en `src/leyenda.ts`; `hazana` la recuerda en su texto de retorno). No va en el prompt fijo.

- El tono depende de ANTE QUIÉN se sabrá: matar a un inquisidor es infamia ante la Llama Gris y gloria menor ante el pueblo que la sufre; se anota el tono dominante y se cuenta la otra cara en la descripción.
- Gloria: salvar un pueblo, vencer al jefe o monstruo que aterraba una región, liberar cautivos, romper una maldición, defender a inocentes.
- Infamia: masacrar civiles, traicionar a un aliado o romper un juramento, saquear un templo, vender a alguien a la Inquisición, hundir una ciudad.
- Sin testigos no hay fama; lo cotidiano no se anota; una hazaña por hecho, no por golpe.
- Magnitud tacaña: 1 un pueblo, 2 una región, 3 el reino, 4 épica, 5 cambia el reino.

## No toca

El Plano de la escena, los arcos de trama, los jefes parlantes ni las armaduras. Sin idiomas nuevos. El prompt fijo no crece (la regla vive solo en el texto del encuentro, bajo demanda).
