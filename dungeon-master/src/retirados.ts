// Mundo de partidas NUEVAS: dos aventureros retirados de nivel 10 (Varok Llamabrillante y Haldor «el Rompehuesos») y la Casa
// Llamabrillante a la que pertenece Varok. Los siembra `nuevaPartida()`; una partida guardada no los recibe nunca (docs/MUNDO.md).
// Todo es lore PÚBLICO: ningún secreto del DM ni arco. La ficha de combate usa los datos de `iniciativa {pnj}` (bono_ataque, CA, PV,
// veteranía); las semillas son historias que cuentan si se les pregunta.
import type { Lugar } from "./mapa.js";
import type { Pnj } from "./narrativa.js";

export const MANSION_LLAMABRILLANTE = "Mansión de la Casa Llamabrillante";

/** La mansión de la casa en Aldenmar (posición fija junto al centro de la región; sin tocar el Plano de la escena). */
export const lugarMansion = (id: string): Lugar => ({
  id, nombre: MANSION_LLAMABRILLANTE, region: "Aldenmar", tipo: "otro", x: 1160, y: 392,
  descripcion: "La mansión de la Casa Llamabrillante, en los barrios altos de Aldenmar: piedra clara, verjas de hierro y un hogar que no se apaga. Vive en ella Varok y acoge a aventureros retirados.",
});


/** Los dos PNJ retirados, por nombre. Se copian al sembrar para que cada partida tenga los suyos. */
export function pnjsRetirados(): Record<string, Pnj> {
  return {
    "Varok Llamabrillante": {
      nombre: "Varok Llamabrillante",
      rol: "noble de la Casa Llamabrillante, hechicero de fuego retirado (nivel 10)",
      voz: "Seca, pulida y de sobremesa: frases largas y bien armadas, «vos» a quien no le debe nada y «tú» a quien juzga útil. Corrige con una sonrisa fina, mide a cada visitante antes de responder y jamás alza la voz, suplica ni admite un error en público.",
      quiere: "Que el apellido Llamabrillante siga pesando en Aldenmar y que se le trate como el gran hechicero que fue; tantea qué puede ofrecerle el grupo antes de dar nada.",
      actitud: "neutral, cortés y algo condescendiente: escucha si ve algo que ganar",
      en_escena: false,
      dicho: [],
      estado: "vivo; retirado en la mansión de su casa en Aldenmar",
      saber: "alto",
      agenda: "Vive retirado en la mansión de su casa, en Aldenmar: estudia, recibe visitas escogidas y juzga a cada una.",
      ficha: "Humano del Faro, Hechicero (magia: fuego), nivel 10, veterano, calculador y arrogante. iniciativa {pnj}: bono_ataque +8 (competencia +4 e INT +4; el +2 de veterano lo suma el motor), CA 12, 62 PV, des 14, sab 12, 1 ataque por asalto, personalidad calculador y arrogante. Su fuerza es el fuego (hechizos con lanzar_hechizo, que le cobran su precio; dominio de círculo 4); de cerca es frágil y se protege con distancia y tiempo.",
      semillas: [
        "El incendio de una torre de vigía en la Marca Hueca: la prendió de lejos para cortar una carga de no-muertos y aún presume de haberlo hecho sin perder a nadie de su compañía.",
        "Cómo entró de joven en una escuela de hechicería de Aldenmar y por qué el apellido Llamabrillante le abrió las puertas, pero el fuego lo ganó él.",
        "Su opinión de Haldor: lo recogió la casa tras perderlo todo y lo cuenta como una inversión que salió bien; en el fondo le tiene aprecio y no lo diría en voz alta.",
      ],
    },
    "Haldor «el Rompehuesos»": {
      nombre: "Haldor «el Rompehuesos»",
      rol: "berserker de ceniza retirado, antiguo herrero de los fiordos del norte, acogido en la Casa Llamabrillante (nivel 10)",
      voz: "Pausada y grave, de pocas palabras y sin prisa; habla como quien mide el hierro antes de golpearlo. Acento norteño suave, refranes de forja («el hierro no miente»), nunca presume de la furia y no la nombra a la ligera.",
      quiere: "Una vida tranquila en la casa que lo acogió; ayudaría a quien lo merezca, y no se fía de quien ofrece oro por su hacha.",
      actitud: "neutral-amistoso: sereno y atento, abre la puerta a quien llega en paz",
      en_escena: false,
      dicho: [],
      estado: "vivo; retirado, acogido en la mansión de la Casa Llamabrillante en Aldenmar",
      agenda: "Vive en la mansión de la Casa Llamabrillante: trabaja el hierro por gusto y vigila la casa.",
      ficha: "Humano del Faro, Berserker de Ceniza, nivel 10, curtido, prudente y sereno; hacha a dos manos (gran hacha), hachas de mano y jabalinas. iniciativa {pnj}: bono_ataque +8 (competencia +4 y FUE +4; el +1 de curtido lo suma el motor), CA 15 (pieles), 115 PV, des 12, sab 12, 2 ataques por asalto (ataque adicional), personalidad prudente y sereno. En furia: +2 al daño y resistencia a contundente, cortante y perforante; la furia se aclara a partir del nivel 5 y le cobra Ceniza si hiere a un compañero.",
      semillas: [
        "Su aldea en los fiordos del norte, donde era el herrero, y la noche en que los Jarls de Hierro la quemaron: lo cuenta sin adornos y sin pedir lástima.",
        "Cómo se ganó el mote de «el Rompehuesos» con hachas de mano y jabalinas en una emboscada, y por qué ya no se enorgullece de él.",
        "Cómo la Casa Llamabrillante lo acogió cuando llegó a Aldenmar sin nada, y la deuda que siente hacia ella.",
      ],
    },
  };
}
