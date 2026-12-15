// Los tratos de los jefes parlantes (Criatura.trato; plantilla y reglas en docs/JEFES.md). Es un archivo de DATOS: la lógica (fases, peldaños,
// semillas sin usar) está en trato.ts y el formato de la ficha, en bestiario.ts. Añadir un jefe nuevo es añadir una entrada aquí, con su nombre
// exacto del bestiario; no hace falta tocar nada más. Todo sale del lore PÚBLICO (saber.ts); lo secreto solo puede ir en `secreto`.
// Tanda 1: Juez, Ysolde, la Madre y Vaskar. Cuarto regente (reglas_califa): Khosrau I. Tanda 2 (pendiente): Kharoth, Ilvara, Vaerth, Hugin, Munin. Tanda 3: Lich, Djinn y demás.
import type { Trato } from "./bestiario.js";

export const TRATOS: Record<string, Trato> = {
  "El Juez Sin Ojos": {
    rol: "el Primer Inquisidor, regente de la Inquisición de la Llama Gris",
    habla: { idiomas: ["comun", "solar"], nota: "la audiencia, en Común; las sentencias, en Sol viejo: quien no lo sepa pide que se las traduzcan" },
    voz: "Jurídico-litúrgico, sin alzar la voz: frases cortas, silencios, cargos de tres en tres. «Consta», «Oído el reo», «Sea». Nombra a cada uno por su pecado, no por su oficio. Pregunta lo que ya sabe. Nunca grita, miente ni pide perdón; no regatea: fija una pena y la conmuta. Dice «veo» y «se me ha mostrado» aunque no tenga ojos.",
    quiere: "Ejecutar su sentencia sobre el culpable, custodiar lo divino, quemar lo maldito y que el reo confiese.",
    ofrece: "Conmutar la pena por confesión y penitencia (una reliquia divina que no sea suya, quemar una fosa, entregar a un culpable); salvoconducto con licencia sellada; absolución firmada; acceso a los archivos de la Inquisición.",
    noPerdona: "Mentir ante la sala, vender o profanar lo divino, la magia negra con intención, quemar a un inocente por conveniencia, esconder a un condenado.",
    secreto: "Algo en él vacila ante quien se queda junto a un moribundo hasta el final y ante la palabra «tarde». Si el grupo ya conoce su verdad (saber reveladas) o se la muestra con actos, puede conceder lo que no concedería (el Rayo de luz solar primigenia de su botín). Nunca lo digas con palabras.",
    peldanos: [
      { nombre: "Audiencia", actitud: "frío y cortés: pregunta nombre, oficio y qué traen; no ataca primero", cuando: "sube con la verdad o entregando de buen grado algo divino o maldito" },
      { nombre: "Cargos", actitud: "recelo: enumera lo que «ve» en ellos y ofrece conmutación por penitencia", cuando: "sube con una confesión real; baja con una mentira cazada" },
      { nombre: "Sentencia", actitud: "decidido: ejecuta, una frase por asalto; Persuasión CD 18 solo para conmutar, nunca para irse sin pena", cuando: "fase II o una ofensa grave a lo divino" },
      { nombre: "Última audiencia", actitud: "voz baja, casi cortés: oferta única; se acepta o sigue", cuando: "al cruzar 90 PV; suspende un asalto" },
      { nombre: "Expiación", actitud: "ya no usa la voz de sala: frases cortas y humanas", cuando: "fase III" },
    ],
    fases: [
      { nombre: "Audiencia", hasta: 100, peldano: "Audiencia", voz: "Jurídica e impersonal; pregunta lo que ya sabe." },
      { nombre: "Sentencia firme", hasta: 50, peldano: "Sentencia", voz: "Seca: una orden por asalto y a cada uno por su pecado.", aviso: "Dictar sentencia admite dos reos a la vez y se abre Sentencia firme. PAUSA: suspende un asalto y ofrece UNA vez la conmutación (un nombre o una reliquia); si la rechazan, sigue." },
      { nombre: "Expiación", hasta: 25, peldano: "Expiación", voz: "La voz de sala se agrieta: frases de 6-8 palabras, sin fórmula.", aviso: "No usa más Convocar a los suyos; el Veredicto se recarga sin tirar una vez; una sola frase corta por turno." },
    ],
    conPJ: [
      { quien: "Ceniza 3+", trato: "«Tu piel confiesa por ti»: lo trata como reo o cómplice involuntario; la Mirada que expone lo alcanza" },
      { quien: "reliquia o hueso de dios", trato: "«Eso no es tuyo»: exige la entrega; es su conmutación más barata" },
      { quien: "varg", trato: "veredicto automático: rebaja el peldaño a cero; solo lo salva un acto, no una palabra" },
      { quien: "pálido o vampiro", trato: "hostil pero preciso: pregunta de quién es la sangre" },
      { quien: "Caballero Juramentado", trato: "distinto del resto: reconoce una luz que «no es tuya, pero la sostienes bien»; sube un peldaño" },
      { quien: "Berserker de Ceniza", trato: "su fuego no encaja en divino ni en maldito: se detiene un instante" },
      { quien: "Cazador de Brujas", trato: "colega con reservas: de igual a igual, exige pruebas" },
      { quien: "Mercenario del Cuervo", trato: "desprecio frío: «los que cobran por no ver»" },
    ],
    reacciones: [
      { cuando: "un golpe notable (crítico o el mayor del combate)", dice: ["Fue un buen golpe. Consta.", "El fuego me conoce, reo; prueba con otra cosa."] },
      { cuando: "una mentira cazada", dice: ["No te he preguntado eso.", "Eso consta como cargo nuevo."] },
      { cuando: "dicen una verdad costosa", dice: ["Eso es cierto.", "Oído el reo. Se anota."] },
      { cuando: "matan a un acólito", dice: ["Un testigo menos."] },
      { cuando: "lo hiere el sentenciado (Réplica de la llama)", dice: ["La sentencia responde. Cargo por cargo."] },
    ],
    dichos: {
      apertura: [
        { t: "Se abre la audiencia. Sois cuatro y consta que uno ha mentido ya al cruzar esa puerta. No diré cuál: lo diréis vosotros, o lo dirá la llama.", fase: "Audiencia" },
        "Nombre, oficio y qué traéis. En ese orden. No repetiré la pregunta.",
        "Se me ha mostrado lo que lleváis encima. Prefiero que lo digáis vosotros: pesa menos.",
        "El que esconde algo ya ha empezado a confesar. Sigue.",
      ],
      oferta: [
        "La pena es firme, pero no inmutable. Se conmuta por penitencia: traedme lo que es de los dioses y no os pertenece, y esta sala olvidará que lo tuvisteis en la mano.",
        "Confesad y reparad, y la sentencia se conmuta. Mentid, y se ejecuta.",
        "Hay licencia sellada para quien repare lo quemado. Se paga con verdad, no con oro.",
        "Un culpable a cambio de tres. Piénsalo: la sala no tiene prisa.",
      ],
      amenaza: [
        "No elevo la voz porque no hace falta. Os oí bajar la escalera. Tú, el tercero, respiras como quien carga ceniza.",
        { t: "Esta sala no regatea: fija y conmuta. Elegid cuál de las dos os conviene.", fase: "Audiencia" },
        { t: "Sentencia firme. Una orden por asalto: de rodillas, el que miente.", fase: "Sentencia firme" },
        { t: "Ya no hay sala. Solo yo. Y ahora, tú.", fase: "Expiación" },
      ],
      sorpresa: [
        "Eso no lo vi. Anótese. Hace mucho que nada me sorprende: el reo queda advertido.",
        "Eso no encaja ni en lo divino ni en lo maldito. Interesante.",
        "Fue un buen golpe. Consta.",
      ],
      rendicion: [
        "Confesar no borra el pecado: lo pone en pie. Dime tu nombre y tu culpa, en ese orden.",
        "Oído el reo. Eso es cierto. Se anota.",
        { t: "Se suspende la sentencia. No por clemencia: por precisión. Dadme un nombre, o una reliquia, y la llama calla.", fase: "Sentencia firme" },
        "Sea. La pena se conmuta. La penitencia, no.",
      ],
      muerte: [
        { t: "Firme… la sentencia. Consta que no fue la llama ni el hierro, sino… vosotros. Se levanta… la sala.", fase: "Expiación" },
        { t: "Consta… que no fui yo… quien… juzgó mal.", fase: "Expiación" },
        { t: "Sea… la última audiencia… y la sala… calla.", fase: "Expiación" },
      ],
    },
  },

  "Ysolde, la Reina Pálida": {
    rol: "reina de la Corte Pálida",
    habla: { idiomas: ["comun", "palido"], nota: "la Lengua pálida con los suyos; Común con los invitados, que le divierte" },
    voz: "Cortesía exquisita y peligrosa: vos y usted mientras quiere a alguien cerca, «querido» cuando va a vaciarlo. Invita antes de herir («¿Os quedáis a cenar? Siempre sobra algo»). Jamás alza la voz ni pregunta lo que no le interesa. Trata a los caballeros de Vel Morhal como muebles y a los PJ como invitados. Nunca habla de cómo llegó al trono.",
    quiere: "Que quien entra en su casa se rinda: invitados que acaben sirviéndola, y sangre y obediencia de la Marca a cambio de protegerla.",
    ofrece: "Hospitalidad (cena, alojamiento, salvoconducto de la Corte), paso por la Marca Hueca, un título o un favor a quien se arrodille; a cambio, sangre, un nombre o un servicio.",
    noPerdona: "La grosería y el ruido, una invitación rechazada con desprecio, la luz del sol, las estacas y el fuego en su sala.",
    secreto: "Cómo reina: una pregunta sobre quién ocupó antes su trono, o sobre quienes aún lo recuerdan, la hiela un instante. Nunca lo confirma. Se usa con actos, no con palabras.",
    peldanos: [
      { nombre: "Invitación", actitud: "anfitriona exquisita: invita, pregunta, los mide", cuando: "sube con atención, elegancia y compañía; baja con prisa o con ruido" },
      { nombre: "Interés", actitud: "los llama «querido» y pide algo pequeño: sangre «de cortesía», un nombre, un favor", cuando: "sube si ceden; baja si la contradicen en público" },
      { nombre: "Orden", actitud: "ya los trata como sirvientes: ordena con dulzura", cuando: "fase II o una descortesía grave" },
      { nombre: "Furia fría", actitud: "silencio y voz baja: ya no hay cortesía", cuando: "una afrenta a su corte o a su casa" },
    ],
    fases: [
      { nombre: "Corte", hasta: 100, peldano: "Invitación", voz: "Anfitriona: usted, «querido», invitaciones." },
      { nombre: "Orden", hasta: 50, peldano: "Orden", voz: "Deja de pedir y ordena, sin alzar la voz.", aviso: "Convoca a la Corte sin gastar acción (Orden de la Reina, acción adicional); Etiqueta ya no la detiene." },
    ],
    conPJ: [
      { quien: "Caballero Juramentado o Cazador de Brujas", trato: "huele la llama gris: los recibe con sonrisa y cortesía helada, como futuro postre" },
      { quien: "Nacido Pálido", trato: "pariente lejano: lo invita a su mesa y espera lealtad" },
      { quien: "Ceniza o reliquia", trato: "le interesa quién se la dio: pregunta con dulzura" },
      { quien: "varg", trato: "los desprecia («perros»), pero no ataca primero" },
      { quien: "quien se arrodilla", trato: "«así se empieza»: lo premia con atención y lo ata con favores" },
    ],
    reacciones: [
      { cuando: "le dirigen una cortesía formal o una invitación", dice: ["Qué amable. Sentaos.", "Una invitación se agradece; un insulto, se recuerda."] },
      { cuando: "la hieren", dice: ["Oh, querido. Qué prisa."] },
      { cuando: "luz solar, estaca o fuego", dice: ["Eso es de mal gusto. Muy de mal gusto."] },
      { cuando: "alguien se arrodilla", dice: ["Así se empieza."] },
    ],
    dichos: {
      apertura: [
        "Pasad, pasad. Los invitados rara vez llegan a tiempo, pero siempre llegan.",
        "Vaya, caras nuevas. Hace tanto que nadie sube a Vel Morhal por su propio pie…",
        "Decidme vuestro nombre, querido. Me gusta saber a quién voy a recordar.",
        "¿Os quedáis a cenar? Siempre sobra algo.",
      ],
      oferta: [
        "Una copa por una historia. Es un precio justo; mis otros huéspedes pagaron más.",
        "Arrodillaos y tendréis un título: la Marca recuerda a quien sabe elegir.",
        "Mi protección es barata: una gota por cabeza y por aldea. No pedimos más que lo que ya se nos debe.",
        "Un salvoconducto de la Corte vale más que una espada. Decidme qué os falta.",
      ],
      amenaza: [
        "No levantaré la voz. Las palabras gritadas son cosa de bestias.",
        "Oh, querido… qué prisa. Aún no hemos tomado el postre.",
        { t: "Basta de cortesías. Servidme. Ahora.", fase: "Orden" },
        "Ese tono. Lo recordaré cuando seáis más amables.",
      ],
      sorpresa: [
        "Qué descortés. Y qué interesante.",
        "Me habéis hecho daño. Hacía siglos que nadie me daba ese gusto.",
        "Eso es de mal gusto. Muy de mal gusto.",
      ],
      rendicion: [
        "Así se empieza: una rodilla, luego otra, y un día ya ni os acordáis de haber estado de pie.",
        "Sensato. La Corte premia la sensatez con años.",
        "Bien. Os alojaré en el ala este. Las puertas se cierran solas; no os alarméis.",
        "Sed bienvenido, querido. Ya sois de la casa.",
      ],
      muerte: [
        { t: "No… así no. Una reina no se acaba en una sala vacía.", fase: "Orden" },
        { t: "Niebla… vuelve a mí. Aún no me despido.", fase: "Orden" },
        { t: "Recordadme con respeto. Si queda alguien para recordar.", fase: "Orden" },
      ],
    },
  },

  "La Madre de los Hambrientos": {
    rol: "madre de los Hambrientos (muda; hablan por ella)",
    habla: { mudo: true, portavoz: "un ghul portavoz (el único que conserva palabras: excepción a «los ghuls no hablan») y los Devotos del Dios Hambriento, con cuchillos de hueso" },
    voz: "La Madre no habla: su presencia es un murmullo de cientos, un olor a carne vieja y ruido de masticar bajo el suelo. Habla su ghul, ronco y servicial: «La Madre tiene hambre. La Madre es justa: cada uno trae lo suyo». Los Devotos susurran, dulces y devotos. Nunca hay palabras suyas, solo lo que se oye que «quiere».",
    quiere: "Alimentarse y alimentar a los suyos: carne a cambio de que nadie vuelva a pasar hambre ni a morir solo.",
    ofrece: "Lo que cualquier madre: alimentar a quien traiga carne, un lugar entre los suyos y la promesa de no volver a pasar hambre; los Devotos ofrecen guía y refugio en las Ciénagas.",
    noPerdona: "La sal y el fuego en sus fosas, matar a sus hijos sin traer nada a cambio, burlarse de su hambre, no traer lo suyo.",
    secreto: "Es un fenómeno, no un orador: no le des palabras ni intención más allá del hambre. Lo que «quiere» lo traduce el ghul, y siempre cuesta carne.",
    peldanos: [
      { nombre: "Ofrenda", actitud: "el ghul invita: entrad, traed lo vuestro, la Madre es justa", cuando: "sube si traen carne o un moribundo; baja si traen fuego o sal" },
      { nombre: "Cuenta", actitud: "exige: «cada uno trae lo suyo»; los Devotos rodean al grupo", cuando: "sube si se niegan; baja si pagan" },
      { nombre: "Marea", actitud: "el ghul calla: la Madre ya no pide, pare", cuando: "fase II, o sal y fuego en su fosa" },
    ],
    fases: [
      { nombre: "Fosa", hasta: 100, peldano: "Ofrenda", voz: "El ghul ruega y exige a partes iguales; los Devotos susurran." },
      { nombre: "Parto doble", hasta: 50, peldano: "Cuenta", voz: "El ghul gime: «La Madre duele», y los hijos se desbordan.", aviso: "El parto de cada ronda pasa a 2d4 Hambrientos." },
    ],
    conPJ: [
      { quien: "Cazador de Brujas o Caballero Juramentado", trato: "los Devotos los llaman «los que no dejan descansar» y los odian en voz baja" },
      { quien: "Barbero-Cirujano", trato: "el ghul olfatea la sangre y las heridas: «esos curan lo que es de la Madre»" },
      { quien: "quien lleva sal o antorcha", trato: "el ghul se encoge: «el fuego no, el fuego no»" },
      { quien: "un moribundo o un herido", trato: "el ghul se acerca: «uno vale por diez»" },
    ],
    reacciones: [
      { cuando: "sal o fuego en sus fosas (más de 10)", dice: ["¡Duele! ¡La Madre duele!", "El fuego no. El fuego no."] },
      { cuando: "matan a un Devoto", dice: ["Un hijo menos. La Madre tiene más."] },
      { cuando: "alguien ofrece carne", dice: ["Eso, eso. Cada uno trae lo suyo."] },
    ],
    dichos: {
      apertura: [
        "La Madre tiene hambre. La Madre es justa: cada uno trae lo suyo.",
        "Entrad, entrad. La fosa os conoce el olor.",
        "Los hijos preguntan quién viene. Siempre preguntan primero con los dientes.",
        "Quien trae carne, trae paz. Quien no trae nada… trae carne.",
      ],
      oferta: [
        "Traed lo vuestro y nadie volverá a pasar hambre. Ni a morir solo.",
        "Un moribundo vale por diez. Dejad aquí al que no llega a la mañana.",
        "La Madre no pide mucho: lo que ya no vais a usar.",
        "Dejad las antorchas fuera. Dentro hace calor sin ellas.",
      ],
      amenaza: [
        "Los hijos tienen hambre. La Madre ya no puede tenerlos callados.",
        { t: "Dos por cada uno. Dos por cada cabeza. La Madre da.", fase: "Parto doble" },
        "Os oímos masticar el miedo. A los hijos les gusta el miedo.",
        "Bajo el suelo, algo se ha callado. Eso es peor.",
      ],
      sorpresa: [
        "¡Duele! ¡La Madre duele!",
        "Eso no es carne. ¿Qué es eso?",
        "No hay fuego aquí. No hay fuego aquí…",
      ],
      rendicion: [
        "Eso, eso. Cada uno trae lo suyo.",
        "La Madre es justa. La Madre os guardará… dentro.",
        "Sed bienvenidos al hambre. Pronto no sentiréis ninguna.",
        "Quien se entrega no cae solo.",
      ],
      muerte: [
        { t: "Madre… la Madre se calla… se calla…", fase: "Parto doble" },
        { t: "¡Los hijos! ¡Los hijos se caen!", fase: "Parto doble" },
        { t: "Hambre… ya no hay… hambre…", fase: "Parto doble" },
      ],
    },
  },

  "Vaskar, el Lobo del Eclipse": {
    rol: "lobo antiguo del Bosque de Velo Rojo",
    habla: { idiomas: ["comun", "varg"], nota: "habla siendo lobo: bestial y cortés, de antiguo; entre varg, en Aullido varg" },
    voz: "Bestial y cortés: habla despacio, dulce y de antiguo, con rastros de hombre bajo el gruñido. Trata al grupo como futuros «aliados» y no lo disimula; cuando no le sirve, vuelve a gruñir. Muletillas animales: «quieto», «olfateo», «ya huelo qué buscas». Nunca dice «lo siento». Nunca habla de su origen. Miente con dulzura.",
    quiere: "Romper su maldición: busca un objeto de poder y manos ajenas que lo busquen por él.",
    ofrece: "Un trato «justo»: paso y amparo en el bosque, información y un lugar entre los suyos, y la promesa de curar a quien sufra su maldición, a cambio de buscar para él lo que busca.",
    noPerdona: "Que lo llamen bestia, que lo traicionen (él sí puede), que le mientan cuando él ha dicho la verdad, que pisen su claro sin invitación.",
    secreto: "Por dentro sigue siendo el hombre: astuto, vil, negociador y traidor. Persuasión CD alta; Perspicacia lo desmonta si preguntan por sus pactos pasados. Cumple un trato solo mientras le sirva.",
    peldanos: [
      { nombre: "Cortesía", actitud: "dulce y antiguo: acoge, olfatea, los trata como aliados", cuando: "sube si traen algo que busca; baja si lo llaman bestia" },
      { nombre: "Pacto", actitud: "ofrece un trato «justo», siempre media verdad", cuando: "sube si lo aceptan; baja si preguntan por sus pactos pasados" },
      { nombre: "Gruñido", actitud: "sin cortesía: gruñe, mide, ataca", cuando: "fase II sin pacto, o una traición" },
      { nombre: "Furia", actitud: "acorralado: solo dientes", cuando: "fase III" },
    ],
    fases: [
      { nombre: "Lobo antiguo", hasta: 100, peldano: "Cortesía", voz: "Dulce y antiguo; olfatea y sonríe con los dientes." },
      { nombre: "Tregua rota", hasta: 50, peldano: "Pacto", voz: "Pide una tregua con voz de hombre.", aviso: "Ofrece un pacto («un trato justo») a quien tenga más cerca: siempre es media verdad y lo rompe en cuanto le sirva." },
      { nombre: "Acorralado", hasta: 25, peldano: "Furia", voz: "Sin cortesía: solo gruñidos y alguna palabra de hombre." },
    ],
    conPJ: [
      { quien: "varg", trato: "los siente suyos: no los ataca primero y les habla como a una manada" },
      { quien: "Cazador de Brujas o Inquisición", trato: "enemigos de siempre: gruñe y no ofrece nada" },
      { quien: "plata o fuego", trato: "recula, receloso: huele el daño" },
      { quien: "humanos con manos hábiles", trato: "futuros «aliados»: los halaga y los mide" },
    ],
    reacciones: [
      { cuando: "lo llaman bestia", dice: ["Bestia. Hacía siglos que nadie me daba ese nombre."] },
      { cuando: "le preguntan por sus pactos pasados", dice: ["Los pactos se olvidan, cachorro. Se olvidan los que los rompen."] },
      { cuando: "le ofrecen curarlo", dice: ["Eso… eso sí lo huelo."] },
      { cuando: "plata o fuego en una herida", dice: ["Eso quema. Eso recuerda."] },
    ],
    dichos: {
      apertura: [
        "Quieto, cachorro. Quieto. Ya huelo qué buscas.",
        "Hace mucho que nadie viene a hablar. Hablemos, pues, antes de los dientes.",
        "Olfateo miedo y hierro. Y algo más: necesidad. Eso me gusta.",
        "Bienvenidos a mi bosque. Sentaos en el suelo: es lo más cómodo que hay.",
      ],
      oferta: [
        "Un trato justo, entre nosotros: lo que busco por lo que ansiáis. Nadie sale perdiendo.",
        "Ayudadme a romper lo que me ata y el bosque será vuestro aliado, no vuestra tumba.",
        "Sé de caminos que ya no existen y de nombres que ya nadie dice. Todo puede ser vuestro.",
        "No pido una promesa. Pido manos.",
      ],
      amenaza: [
        "Los trato como aliados… mientras me sirvan. Quietos.",
        { t: "Ya no hay trato. Ya no hay palabras. Solo hambre.", fase: "Acorralado" },
        "Corred, si queréis. Os huelo desde aquí.",
        "Mi manada es antigua. Mucho más que vuestros dioses.",
      ],
      sorpresa: [
        "Vaya… hacía siglos que nadie me hacía sangrar.",
        "¿Ofrecéis curarme? Eso sí lo huelo.",
        "Bestia. Hacía siglos que nadie me daba ese nombre.",
      ],
      rendicion: [
        "Bien, bien. Sois listos. Mi manada recuerda a los listos.",
        "Dadme lo que pido y os dejo marchar. Palabra de lobo.",
        "Quietos. No os haré daño. Todavía.",
      ],
      muerte: [
        { t: "Ya me iba a descansar… qué ironía.", fase: "Acorralado" },
        { t: "La luna… ya no me mira…", fase: "Acorralado" },
        { t: "Lobo fui. Lobo me voy.", fase: "Acorralado" },
      ],
    },
  },
  "Khosrau I, el Alma Inmortal": {
    rol: "soberano del imperio zhalsemenida (Khosrau es su nombre propio; el pueblo y los forasteros lo nombran por su título dinástico, Ṣalāḥ ad-Dīn)",
    habla: { idiomas: ["comun"], nota: "en Común, con una cortesía de corte que no necesita alzar la voz; con los suyos, en su propia lengua (no hace falta fijarla)" },
    voz: "Monarca sereno y cortés: frases largas y medidas, hospitalidad antes que negocio, «amigo mío» y «permitidme» sin una gota de prisa. Habla de la sal, del agua y de los caminos como quien lo posee todo y no necesita presumirlo. Nunca amenaza: constata. Nunca grita; cuando algo le molesta, se vuelve más amable. Da las órdenes como favores.",
    quiere: "Que la sal siga siendo suya y que todos, amigos o no, sigan comprándola; tratos antes que guerras.",
    ofrece: "Hospitalidad en su capital, sal con precinto y rebaja de tasas, un salvoconducto de las aduanas del Califato, un cazador de brujas como rastreador a sueldo o un favor de su corte; a cambio, un trato, un servicio o una deuda.",
    noPerdona: "El contrabando de sal sin tasar y los sellos falsos, dañar las salinas o las caravanas, la grosería ante su corte, romper un trato de sal y dar la espalda a su hospitalidad.",
    secreto: "PROPUESTA a confirmar: «el alma inmortal» es su título público; la naturaleza de su inmortalidad es un secreto por definir. No inventes nada: si se lo preguntan, sonríe, agradece la curiosidad y cambia de tema con cortesía.",
    peldanos: [
      { nombre: "Audiencia", actitud: "anfitrión sereno: hospitalidad, preguntas corteses, deja hablar", cuando: "sube con tacto, regalos o un trato de sal; baja con prisa o con grosería" },
      { nombre: "Tasación", actitud: "los mide como mercancía y socios: propone un trato de sal, siempre con precio", cuando: "sube si ceden o negocian; baja si lo contradicen en público" },
      { nombre: "Orden", actitud: "ya manda: ordena a sus cazadores, su golem o su djinn como quien pide un té", cuando: "fase II, o una ofensa a su corte o a sus salinas" },
      { nombre: "Acero", actitud: "desenvaina sin alzar la voz: cortesía helada y una sola frase por asalto", cuando: "una afrenta grave o la caída de su golem y su djinn" },
    ],
    fases: [
      { nombre: "Audiencia", hasta: 100, peldano: "Audiencia", voz: "Monarca sereno y anfitrión; invoca antes que desenvainar." },
      { nombre: "Espada y elementos", hasta: 50, peldano: "Orden", voz: "Cortés y frío: ya no pide, constata, y el acero habla.", aviso: "Segundo golem (acción adicional, 1/combate): puede tener dos golems a la vez; pasa de mandar a rematar él mismo con el alfanje." },
    ],
    conPJ: [
      { quien: "Cazador de Brujas", trato: "colega con distancia: conoce sus secretos del oficio original y se lo hace notar con una sonrisa; los trata como parientes lejanos" },
      { quien: "sal o Frascos de sal del Califato", trato: "los aprecia como a sus clientes: ofrece un trato mejor" },
      { quien: "djinn o lámpara", trato: "se interesa mucho: «un siervo así es un buen amigo»; pregunta quién lo ató" },
      { quien: "liberador de cautivos", trato: "no pierde la cortesía, pero cuenta el coste: «todo lo que sale de mis caravanas se paga»" },
      { quien: "Caballero Juramentado o inquisidor", trato: "cortesía de socio: sabe que su sal sostiene el rito de sal y fuego de Velmora" },
    ],
    reacciones: [
      { cuando: "un golpe notable (crítico o el mayor del combate)", dice: ["Un buen golpe. Anotadlo, amigos míos: es raro.", "Vaya. La sal también escuece al que la vende."] },
      { cuando: "matan a su golem", dice: ["Es solo arena y palabra. Otro vendrá."] },
      { cuando: "liberan a su djinn", dice: ["Qué generoso. Lo recordaré cuando os convenga."] },
      { cuando: "le ofrecen un trato de sal", dice: ["Hablemos entonces de precio."] },
      { cuando: "le ofenden ante su corte", dice: ["Qué pena. Lo habríamos arreglado con té."] },
    ],
    dichos: {
      apertura: [
        "Sed bienvenidos, amigos míos. Un viaje así pide agua y conversación; tengo de ambas.",
        "Permitidme presentarme: soy el califa. Pasad, que el sol no es buen consejero.",
        "Es raro que alguien llegue tan lejos sin una razón. Contádmela con calma: tengo tiempo, y vosotros también.",
        "Mi casa es vuestra casa mientras la sal no falte en la mesa. Y no falta.",
      ],
      oferta: [
        "Os ofrezco algo sencillo: sal con precinto a buen precio y mi salvoconducto para que ninguna aduana os moleste.",
        "Un favor de mi corte vale más que mil monedas. Pedídmelo y hablaremos del precio.",
        "Un cazador de brujas a sueldo es un amigo que rastrea. ¿Os interesa uno?",
        "Todos los reinos necesitan sal, y todos los reinos terminan siendo amigos míos.",
      ],
      amenaza: [
        "No levantaré la voz, amigo mío. No hace falta: la sal ya os rodea.",
        "Qué pena. Habría preferido arreglarlo con té.",
        { t: "Basta de cortesías. Que hable el acero.", fase: "Espada y elementos" },
        "Mis golems no entienden de cortesía. Yo sí, y estoy casi a punto de olvidarla.",
      ],
      sorpresa: [
        "Vaya. Hacía mucho que nadie me sorprendía. Os lo agradezco, de verdad.",
        "Un buen golpe. Anotadlo, es raro.",
        "Interesante. Pocos llegan tan lejos con tan poca sal.",
      ],
      rendicion: [
        "Sensato. La sal premia a quienes no la malgastan.",
        "Bien. Mi hospitalidad os espera; mi enfado, no.",
        "Un trato es un trato. Escribamos las condiciones, y que ninguno de los dos las olvide.",
        { t: "Aceptado. Que se retire el acero; se acabó la prisa.", fase: "Espada y elementos" },
      ],
      muerte: [
        { t: "Qué descortés… haberos hecho esperar… tanto.", fase: "Espada y elementos" },
        { t: "Cuidad la sal… amigos… cuidad la sal…", fase: "Espada y elementos" },
        { t: "Una cortesía final… cerrad la puerta al salir.", fase: "Espada y elementos" },
      ],
    },
  },
};
