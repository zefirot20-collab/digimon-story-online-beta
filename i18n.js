(() => {
  const KEY = "dso-language-v1";
  const EN = Object.create(null);
  const pairs = [
    ["Aventura local · prototipo jugable", "Local adventure · playable beta"], ["Sector 01 / Mundo Digital", "Sector 01 / Digital World"], ["TP DIGITAL", "DIGITAL TELEPORT"], ["ATRAVESAR", "STEP THROUGH"],
    ["E · ENTRAR TALLER", "E · ENTER WORKSHOP"], ["E · ENTRAR ARCHIVO", "E · ENTER ARCHIVE"], ["E · SALIR A LA PLAZA", "E · EXIT TO PLAZA"], ["E · VOLVER A LA PLAZA", "E · RETURN TO PLAZA"], ["UMBRAL · PLAZA CENTRAL", "GATE · CENTRAL PLAZA"], ["TP · PLAZA CENTRAL", "TELEPORT · CENTRAL PLAZA"], ["TP · TALLER DE EQUIPO", "TELEPORT · EQUIPMENT WORKSHOP"], ["TP · ARCHIVO DE TAMERS", "TELEPORT · TAMER ARCHIVE"], ["TALLER · UMBRAL TEMPORAL", "WORKSHOP · TIME GATE"], ["ARCHIVO · UMBRAL TEMPORAL", "ARCHIVE · TIME GATE"], ["E · TP TALLER", "E · TELEPORT TO WORKSHOP"], ["E · TP ARCHIVO", "E · TELEPORT TO ARCHIVE"],
    ["Inventario", "Inventory"], ["Duelo", "Battle"], ["Novedades", "Updates"], ["Salir", "Log out"], ["Partida en cuenta", "Account save"], ["Reiniciar", "Reset"], ["Guardar", "Save"],
    ["Ubicación actual", "Current location"], ["Señal salvaje activa", "Wild signal active"], ["Señal estabilizada", "Signal stabilized"], ["Datos estables", "Data stable"], ["Mapa de zona", "Area map"],
    ["Caminar", "Move"], ["Interactuar", "Interact"], ["Habla con un Digimon", "Talk to a Digimon"], ["E para hablar o investigar", "E to talk or investigate"], ["Pradera de Datos", "Data Meadow"], ["Bosque de Raíces", "Rootwood Forest"], ["Paso del Torrente", "Torrent Crossing"],
    ["Archivo de Tamer", "Tamer profile"], ["Nombre", "Name"], ["Nivel", "Level"], ["Compañero", "Partner"], ["Cambiar Digimon", "Change Digimon"], ["Cambiar personaje", "Change character"],
    ["Técnicas registradas", "Registered techniques"], ["Atributo de combate", "Combat attribute"], ["Buscar en las hojas extraídas", "Search extracted sprites"], ["Buscar por nombre o elemento…", "Search by name or element…"], ["Preparando datos…", "Loading data…"],
    ["Objetivo de campo", "Field objective"], ["Una señal en la ciudad", "A signal in the city"], ["El centro de datos", "The data center"], ["Servicios fuera de tiempo", "Services out of sync"], ["La señal bajo el mar", "The signal beneath the sea"], ["La ciudad reflejada", "The mirrored city"], ["El llamado de las raíces", "Call of the Roots"], ["El puente sobre la grieta", "Bridge over the Rift"],
    ["BASES JUGABLES · CICLO DE CAMPO", "GAMEPLAY FOUNDATIONS · FIELD LOOP"], ["Cada expedición deja una huella", "Every expedition leaves a mark"], ["Prepara a tu compañero, sigue señales, enfréntate a los guardianes y lleva los datos de vuelta al Nexo.", "Prepare your partner, follow signals, face the guardians, and bring the data back to the Nexus."], ["FASE ACTUAL", "CURRENT PHASE"], ["PREPARAR", "PREPARE"], ["RASTREAR", "TRACK"], ["COMBATIR", "BATTLE"], ["INFORMAR", "REPORT"], ["01 · NEXO", "01 · NEXUS"], ["02 · ZONA", "02 · FIELD"], ["03 · DUELO", "03 · BATTLE"], ["04 · REGRESO", "04 · RETURN"], ["Preparar", "Prepare"], ["Rastrear", "Track"], ["Enfrentar", "Face"], ["Informar", "Report"],
    ["Elige compañero y equipo. Revisa el objetivo y toma el tren hacia el sector activo.", "Choose your partner and gear. Check the objective and take the train to the active sector."], ["Recorre rutas caminables, observa a los Digimon y habla con quienes conocen la señal.", "Follow walkable routes, observe Digimon, and talk to those who know about the signal."], ["Usa elementos y técnicas con intención. Las victorias dan experiencia, vínculo, datos y DigiPlatinos.", "Use elements and techniques with purpose. Victories grant experience, bond, data, and DigiPlatinum."], ["Entrega la evidencia a Iris, cobra la recompensa y abre la siguiente ruta de la campaña.", "Give the evidence to Iris, collect your reward, and open the next campaign route."], ["RECURSO · EQUIPO Y SUMINISTROS", "LOOP · GEAR AND SUPPLIES"], ["RECURSO · PISTAS Y MATERIALES", "LOOP · CLUES AND MATERIALS"], ["RECURSO · EXP · VÍNCULO · DP", "LOOP · XP · BOND · DP"], ["PROGRESIÓN · EPISODIO Y DIGIEVOLUCIÓN", "PROGRESSION · CHAPTER AND DIGIVOLUTION"], ["CAMPAÑA CERRADA", "CAMPAIGN COMPLETE"], ["Regresa al Nexo Central y lleva la evidencia a Iris.", "Return to Central Nexus and bring the evidence to Iris."], ["Acércate a Iris en el Nexo Central y acepta la investigación.", "Talk to Iris at Central Nexus and accept the investigation."], ["En Pradera de Datos, gana combates y reúne residuos de señal:", "In Data Meadow, win battles and gather signal residue:"], ["Activa el Estabilizador en la Pradera y derrota al Guardián de la Brecha.", "Activate the Stabilizer in Data Meadow and defeat the Rift Guardian."], ["Habla con Iris en el Nexo para decidir el destino del puente entre mundos.", "Talk to Iris at the Nexus to decide the fate of the bridge between worlds."],
    ["señales estabilizadas", "signals stabilized"], ["Progreso guardado en este dispositivo", "Progress saved on this device"], ["Versión de desarrollo", "Development build"], ["Historia y evolución", "Story and evolution"],
    ["Encuentro en el sector", "Area encounter"], ["Sociabilidad", "Personality"], ["Continuar", "Continue"], ["Siguiente", "Next"], ["Responder", "Choose a response"], ["Elige una pregunta", "Choose a question"], ["Elige una pregunta", "Choose a question"],
    ["¿Quién eres?", "Who are you?"], ["¿Qué está pasando en el mundo humano?", "What's happening in the human world?"], ["¿Qué hacen los otros Digimon?", "What are the other Digimon doing?"], ["¿Qué recuerdas de antes de la grieta?", "What do you remember from before the rift?"], ["Quedémonos un rato juntos", "Let's spend some time together"], ["¿Quieres unirte a mi equipo?", "Would you join my team?"], ["Ya compartiste tus datos", "You've already shared your data"], ["Proponer combate", "Challenge to a battle"], ["Despedirse", "Say goodbye"],
    ["ARSENAL DEL COMPAÑERO", "PARTNER ARSENAL"], ["ELEMENTO · POTENCIA · COSTE DE CARGA", "ELEMENT · POWER · CHARGE COST"], ["CARGA DE DATOS", "DATA CHARGE"], ["Ataque básico", "Basic attack"], ["Defender", "Guard"], ["Huir", "Flee"], ["Técnica", "Technique"], ["Encuentro salvaje", "Wild encounter"], ["Ventaja elemental", "Elemental advantage"], ["Tu turno", "Your turn"], ["Turno enemigo", "Enemy turn"], ["Victoria", "Victory"],
    ["Débil a", "Weak to"], ["Resiste", "Resists"], ["Técnica:", "Technique:"], ["Señal", "Signal"], ["Guardián", "Guardian"], ["Compañero", "Partner"], ["Carga", "Charge"], ["Daño", "damage"], ["Ventaja de atributo", "attribute advantage"], ["Desventaja de atributo", "attribute disadvantage"], ["Resistencia", "resistance"], ["Crítico", "critical hit"],
    ["Todo", "All"], ["Consumibles", "Consumables"], ["Materiales", "Materials"], ["Equipo", "Equipment"], ["Almacén", "Storage"], ["Buscar objeto…", "Search items…"], ["espacios", "slots"], ["Selecciona un objeto", "Select an item"], ["Sus detalles y acciones aparecerán aquí.", "Item details and actions will appear here."], ["El inventario se guarda en esta partida.", "Inventory is saved with this game."], ["No hay objetos en esta categoría.", "No items in this category."],
    ["Consumible", "Consumable"], ["Material", "Material"], ["Misión", "Quest"], ["Común", "Common"], ["Inusual", "Uncommon"], ["Raro", "Rare"], ["Épico", "Epic"], ["Legendario", "Legendary"], ["Usar", "Use"], ["Detalles", "Details"], ["Eclosionar", "Hatch"], ["Parche de recuperación", "Recovery patch"], ["Celda nano", "Nano cell"], ["Escáner de datos", "Data scanner"], ["Bomba de datos", "Data bomb"], ["Suero de campo", "Field serum"], ["Prisma de vínculo", "Bond prism"], ["Baliza rastreadora", "Tracking beacon"], ["Residuo de señal", "Signal residue"], ["Estabilizador de señal", "Signal stabilizer"], ["Núcleo de la brecha", "Rift core"], ["Fragmento de datos", "Data fragment"], ["Chip de Kernel", "Kernel chip"], ["Chaleco de exploración", "Field vest"], ["Sable de Kernel", "Kernel blade"], ["Armadura de fibra", "Fiber armor"], ["Botas de impulso", "Impulse boots"], ["Digiegg", "Digiegg"], ["Sus datos están completos", "Its data is complete"], ["Estás en", "Added to"],
    ["Restaura 30 HP al compañero fuera de combate.", "Restores 30 HP to your partner outside combat."], ["En combate, restaura 1 carga de datos y consume el turno del compañero.", "Restores 1 data charge in combat and uses your partner's turn."], ["En el campo, añade 50% de escaneo al Digimon salvaje cercano.", "Adds 50% scan data to a nearby wild Digimon."], ["En combate, inflige 35 de daño eléctrico y consume el turno.", "Deals 35 electric damage in combat and uses your turn."], ["Restaura 60 HP al compañero fuera de combate.", "Restores 60 HP to your partner outside combat."], ["Aumenta 15 puntos el vínculo con tu compañero.", "Raises your bond with your partner by 15."], ["Marca al Digimon salvaje más cercano como destino en el minimapa.", "Marks the nearest wild Digimon as a minimap waypoint."], ["Chaleco reforzado para exploración. DEF +8.", "Reinforced field vest. DEF +8."], ["Hoja de datos calibrada. ATQ +8.", "Calibrated data blade. ATK +8."], ["Ajuste de movimiento digital. VEL +7.", "Digital movement upgrade. SPD +7."], ["Rastro de la transmisión anómala de Pradera de Datos. Iris necesita 3.", "Trace of the anomalous Data Meadow signal. Iris needs 3."], ["Actívalo en Pradera de Datos para hacer visible al Guardián de la Brecha.", "Activate it in Data Meadow to reveal the Rift Guardian."], ["Núcleo estabilizado del guardián. Prueba que la transmisión tenía un origen físico.", "The guardian's stabilized core, proof the signal has a physical source."], ["Chaleco ligero del Archivo. DEF +4.", "Light vest from the Archive. DEF +4."],
    ["Tienda del Nexo", "Nexus Shop"], ["DIGIPLATINOS DISPONIBLES", "DIGIPLATINUM AVAILABLE"], ["DigiPlatinos", "DigiPlatinum"], ["TIENDA DEL NEXO", "NEXUS SHOP"], ["Misión", "Mission"], ["Gana DigiPlatinos al vencer Digimon y completar informes de campaña.", "Earn DigiPlatinum by defeating Digimon and completing campaign reports."], ["Canjea DigiPlatinos por suministros, equipo y mejoras para tu compañero. El equipo comprado aparece en Inventario; los Fragmentos de datos quedan reservados para la investigación y las digievoluciones.", "Exchange DigiPlatinum for supplies, equipment, and partner upgrades. Purchased gear appears in Inventory; Data Fragments remain for research and Digivolution."], ["Registro de Proyecto Faro", "Project Faro Record"], ["Cronocubo detenido", "Stopped Chronocube"], ["Núcleo de la Marea", "Tide Core"], ["Esquirla de Ciudad Espejo", "Mirror City Shard"], ["Semilla de la Red", "Network Seed"], ["Llave del Nexo Primario", "Primary Nexus Key"],
    ["Copia cifrada del primer contacto humano. Entrégala a Iris para avanzar el episodio de las Ruinas de Kernel.", "Encrypted copy of the first human contact. Give it to Iris to advance the Kernel Ruins episode."], ["El reloj congelado conserva la hora del primer pulso. Evidencia para el informe del Bosque Corrupto.", "This frozen clock preserves the time of the first pulse. Evidence for the Corrupted Forest report."], ["Ancla de datos recuperada del cable submarino. Llévala a Iris desde el Puerto de Comandos.", "Data anchor recovered from the undersea cable. Bring it to Iris from Command Harbor."], ["Fragmento de una calle copiada entre mundos. Evidencia para el informe de Ciudad Espejo.", "A shard of a street copied between worlds. Evidence for the Mirror City report."], ["Núcleo vivo que conecta el laboratorio humano con el bosque. Entrégalo a Iris desde el Bosque de Raíces.", "A living core connecting the human lab to the forest. Give it to Iris in Rootwood Forest."], ["Clave de autorización del sistema que une las siete brechas. Es la evidencia final para decidir el destino del puente.", "Authorization key for the system linking all seven rifts. This is the final evidence needed to decide the bridge's fate."],
    ["Historia desde el otro lado", "A story from the other side"], ["Una señal desde el otro lado", "A signal from the other side"], ["Campaña principal", "Main campaign"], ["Digievolución", "Digivolution"], ["Vínculo + investigación", "Bond + investigation"], ["Habla con Digimon salvajes, estabiliza señales y reúne Fragmentos de datos para abrir una ruta evolutiva.", "Talk to wild Digimon, stabilize signals, and gather Data Fragments to unlock an evolution route."], ["Lista", "Ready"], ["Requisitos", "Requirements"], ["Digievolucionar a", "Digivolve to"], ["La ruta aún no está descubierta", "This route has not been discovered yet"], ["Episodios", "Episodes"],
    ["Duelo PvP", "PvP battle"], ["Arena de Tamers / beta sin ranking", "Tamer arena / unranked beta"], ["Tu Digimon", "Your Digimon"], ["Crear duelo", "Create battle"], ["Código de sala", "Room code"], ["Unirse", "Join"], ["Esperando rival", "Waiting for opponent"], ["Copiar invitación", "Copy invite"], ["Elige un ataque, técnica o defensa.", "Choose an attack, technique, or guard."], ["Esperando al rival…", "Waiting for your opponent…"],
    ["Elegí tu protagonista", "Choose your protagonist"], ["Usar este Tamer", "Choose this Tamer"], ["Elegí", "Choose"], ["Cerrar", "Close"], ["Cancelar", "Cancel"], ["Aceptar", "Confirm"], ["Actualizar juego", "Update game"], ["Hay una nueva versión lista.", "A new version is ready."], ["Novedades beta", "Beta updates"], ["Conectando con el canal beta…", "Connecting to beta updates…"], ["Todavía no hay novedades publicadas.", "No updates have been posted yet."],
    ["Una señal cruzó a la red humana.", "A signal crossed into the human network."], ["La ciudad que no existe", "The city that doesn't exist"], ["El centro de datos vacío", "The empty data center"], ["Semáforos fuera de tiempo", "Traffic lights out of sync"], ["La señal bajo el mar", "The signal beneath the sea"], ["La ciudad reflejada", "The mirrored city"], ["Red móvil humana", "Human mobile network"], ["Infraestructura digital", "Digital infrastructure"], ["Servicios conectados", "Connected services"], ["Red global", "Global network"], ["Frontera entre mundos", "World boundary"],
    ["Día", "Day"], ["Noche", "Night"], ["Amanecer", "Dawn"], ["Atardecer", "Dusk"], ["Despejado", "Clear"], ["Lluvia", "Rain"], ["Niebla", "Fog"], ["Tormenta", "Storm"], ["Esporas", "Spores"], ["Viento", "Wind"],
    ["Fuego", "Fire"], ["Agua", "Water"], ["Planta", "Plant"], ["Hielo", "Ice"], ["Viento", "Wind"], ["Eléctrico", "Electric"], ["Tierra", "Earth"], ["Acero", "Steel"], ["Luz", "Light"], ["Oscuridad", "Dark"], ["Nulo", "Neutral"],
    ["Una anomalía cruzó a la red humana.", "An anomaly crossed into the human network."], ["Los Digimon curiosos y sociables pueden acercarse a tu equipo", "Curious and friendly Digimon may join your team"],
    ["Pista del capítulo", "Chapter clue"], ["Señal del capítulo", "Chapter signal"], ["estabilizada", "stabilized"], ["Nivel de compañero", "Partner level"], ["Vínculo", "Bond"], ["Habla con los Digimon de la zona", "Talk to the Digimon in this area"], ["Pista registrada", "Clue recorded"], ["Brecha estabilizada", "Rift stabilized"], ["Pista humana registrada", "Human clue recorded"],
    ["No se pudo guardar en este navegador", "Could not save on this browser"], ["Progreso guardado", "Progress saved"], ["Parche aplicado", "Patch used"], ["Escaneo", "Scan"], ["Digiegg de", "Digiegg for"], ["añadido al inventario", "added to your inventory"], ["añadido al almacén", "added to storage"], ["gana más combates contra esta especie", "win more battles against this species"], ["ya está en tu equipo", "is already on your team"], ["ya está listo para eclosionar", "is ready to hatch"],
    ["La señal bajo el mar", "The signal beneath the sea"], ["El mundo Digital", "The Digital World"], ["Digital World", "Digital World"], ["CAMBIAR PERSONAJE", "CHANGE CHARACTER"], ["INVENTARIO", "INVENTORY"], ["JOGRESS", "JOGRESS"], ["DUELO", "BATTLE"], ["NOVEDADES", "UPDATES"], ["SALIR", "LOG OUT"], ["GUARDAR", "SAVE"], ["REINICIAR", "RESET"], ["NOMBRE", "NAME"], ["NIVEL", "LEVEL"], ["COMPAÑERO", "PARTNER"], ["OBJETIVO DE CAMPO", "FIELD OBJECTIVE"], ["CAMINAR", "MOVE"], ["INTERACTUAR", "INTERACT"], ["UBICACIÓN ACTUAL", "CURRENT LOCATION"], ["MAPA DE ZONA", "AREA MAP"], ["ENCUENTRO SALVAJE", "WILD ENCOUNTER"], ["ARSENAL DEL COMPAÑERO", "PARTNER ARSENAL"], ["VICTORIA", "VICTORY"], ["TURNO ENEMIGO", "ENEMY TURN"], ["TU TURNO", "YOUR TURN"], ["VENTAJA ELEMENTAL", "ELEMENTAL ADVANTAGE"], ["CARGA DE DATOS", "DATA CHARGE"], ["DEBIL A", "WEAK TO"], ["RESISTE", "RESISTS"], ["TÉCNICAS REGISTRADAS", "REGISTERED TECHNIQUES"], ["ATRIBUTO DE COMBATE", "COMBAT ATTRIBUTE"], ["CAMBIAR DIGIMON", "CHANGE DIGIMON"], ["ARCHIVO DE TAMER", "TAMER PROFILE"], ["TÉCNICAS", "TECHNIQUES"], ["CARGA", "CHARGE"], ["DAÑO", "DAMAGE"], ["ATQ", "ATK"], ["DEF", "DEF"], ["VEL", "SPD"],
    ["FUERZA", "STRENGTH"], ["AGUA", "WATER"], ["PLANTA", "PLANT"], ["FUEGO", "FIRE"], ["HIELO", "ICE"], ["VIENTO", "WIND"], ["ELÉCTRICO", "ELECTRIC"], ["TIERRA", "EARTH"], ["ACERO", "STEEL"], ["LUZ", "LIGHT"], ["OSCURIDAD", "DARK"], ["NULO", "NEUTRAL"],
    ["Una anomalía cruzó a la red humana.", "An anomaly crossed into the human network."],
    ["Alertas de celulares, mapas de transporte y sensores urbanos empiezan a mostrar lugares que no existen. Quien lleva el Digivice y su compañero siguen esas señales desde la Pradera de Datos para impedir que la brecha conecte ambos mundos.", "Phone alerts, transit maps, and city sensors are starting to show places that do not exist. A Tamer and their partner follow the signals from Data Meadow to stop the rift from connecting both worlds."],
    ["Habla con Digimon salvajes, estabiliza señales y reúne Fragmentos de datos para abrir una ruta evolutiva.", "Talk to wild Digimon, stabilize signals, and gather Data Fragments to unlock an evolution route."],
    ["Los dos protagonistas de Digimon World DS y 34 candidatos NPC de las láminas aportadas. Los candidatos conservan sus colores originales; su juego de origen está pendiente de identificar.", "Choose from both Digimon World DS protagonists and 34 NPC candidates from the supplied sprite sheets. Candidates keep their original colors; their game of origin has not been identified yet."],
    ["El nombre y el progreso se conservan al cambiar de protagonista.", "Your name and progress are kept when you change protagonists."],
    ["Una fusión permanente debe tener receta, compatibilidad y resultado registrados. Esta vista prepara esa operación sin consumir Digimon ni materiales.", "A permanent fusion needs a registered recipe, compatible Digimon, and a known result. This screen previews the process without consuming Digimon or materials."],
    ["Compatibilidad sin verificar", "Compatibility not verified"], ["Faltan registros de especie, etapa, atributo y recetas Jogress validadas.", "Species, stage, attribute, and verified Jogress recipe records are missing."], ["Coste de datos", "Data cost"], ["Se mostrará el coste solo con una receta válida.", "The cost appears when a valid recipe is available."], ["Receta no disponible", "Recipe unavailable"],
    ["Cambios publicados en esta versión. La lista se actualiza mientras jugás cuando llega una nueva build.", "Changes in this version. The list refreshes while you play when a new build is available."], ["La partida y el progreso siguen guardados en este navegador.", "Your game and progress remain saved in this browser."], ["Buscando versión…", "Checking version…"],
    ["Invitá a otro tester por código. Cada jugador usa un Digimon de su roster; el servidor resuelve el daño y los turnos.", "Invite another tester with a room code. Each player brings a Digimon from their roster; the server handles damage and turns."], ["Elige tu Digimon para crear o aceptar una invitación.", "Choose a Digimon to create or accept an invite."], ["Crear duelo", "Create battle"], ["Copiar invitación", "Copy invite"], ["Conectando a la sala", "Joining room"], ["Creando sala privada…", "Creating private room…"], ["Esperando Tamer…", "Waiting for Tamer…"],
    ["Pista registrada. Investiga la brecha y conversa con el grupo antes de estabilizar la señal.", "Clue recorded. Investigate the rift and talk with the group before stabilizing the signal."], ["Habla con los Digimon de la zona y pregunta qué servicio humano empezó a fallar.", "Talk to the Digimon in this area and ask which human service started failing."], ["Pista humana registrada. Conversa con el grupo y luego decide si vas a desafiar a un Digimon.", "Human clue recorded. Talk with the group, then decide whether to challenge a Digimon."], ["Brecha estabilizada con una pista humana registrada. Explora la zona y contrasta lo que cuentan los Digimon.", "Rift stabilized with a human clue recorded. Explore the area and compare what the Digimon tell you."], ["Brecha estabilizada. Habla con el grupo para averiguar qué cambió en la red humana.", "Rift stabilized. Talk with the group to learn what changed in the human network."],
    ["¿Qué recuerdas de antes de la grieta?", "What do you remember from before the rift?"], ["Quedémonos un rato juntos", "Let's spend some time together"], ["¿Qué está pasando en el mundo humano?", "What's happening in the human world?"], ["¿Qué hacen los otros Digimon?", "What are the other Digimon doing?"],
    ["Un celular humano empezó a recibir avisos de una ciudad que no aparece en ningún mapa.", "A human phone started receiving alerts from a city that is not on any map."], ["Después, las pantallas de los ómnibus repitieron esta pradera. El ruido viene de la red de telecomunicaciones.", "Then bus displays started showing this meadow. The interference is coming from the telecom network."], ["La señal cruza de este lado al mundo humano. Si no cerramos las brechas, ambos mundos van a mezclarse.", "The signal crosses from this side into the human world. If we do not close the rifts, both worlds will merge."],
    ["Un centro de datos del mundo humano está respondiendo a consultas que nadie envió.", "A human data center is answering queries that no one sent."], ["Cada respuesta trae coordenadas de estas ruinas. Los técnicos creen que es una falla; nosotros sentimos que alguien busca una salida.", "Every response contains coordinates to these ruins. Engineers think it is a glitch; we feel that someone is looking for a way out."], ["Hay que seguir los fragmentos de Kernel antes de que el error alcance servicios esenciales.", "We have to follow the Kernel fragments before the error reaches essential services."],
    ["Los sensores de energía humana registran pulsos con ritmo de corazón.", "Human energy sensors are picking up pulses with a heartbeat rhythm."], ["La corrupción se está colando por sistemas conectados: alarmas, redes eléctricas y señales de tránsito.", "The corruption is spreading through connected systems: alarms, power grids, and traffic signals."], ["No es una invasión todavía. Es una puerta que se abre desde los dos lados.", "It is not an invasion yet. It is a door opening from both sides."],
    ["Un cable submarino empezó a transmitir datos aunque estaba desconectado.", "An undersea cable started transmitting data even though it was disconnected."], ["El pulso se extiende por la costa y apunta a una terminal humana. Hay una Jogress antigua intentando contenerlo.", "The pulse is spreading along the coast toward a human terminal. An ancient Jogress is trying to contain it."], ["Si la señal llega a la red global, el mundo real verá lo que vive aquí… y también quedará expuesto.", "If the signal reaches the global network, the real world will see what lives here… and it will be exposed too."],
    ["Las ventanas muestran calles de una ciudad humana que no está conectada a esta red.", "Windows show streets from a human city that is not connected to this network."], ["Algunos Digimon reconocen sus casas del otro lado, pero los recuerdos aparecen mezclados con datos de este mundo.", "Some Digimon recognize their homes on the other side, but their memories are mixed with data from this world."], ["La brecha ya no solo cruza mensajes: está copiando lugares enteros. Encontremos su origen antes de que alcance a quienes viven allí.", "The rift is no longer just crossing messages; it is copying entire places. Let's find its source before it reaches the people who live there."],
    ["Ya compartiste tus datos", "You've already shared your data"], ["Ya compartió la mitad de sus datos contigo.", "They have already shared half of their data with you."], ["Un combate amistoso terminará el escaneo. Después podrás incubar mi Digiegg en el laboratorio.", "One friendly battle will finish the scan. Then you can hatch my Digiegg in the lab."], ["Te confiaré mis datos. Completa mi escaneo en un combate y podré renacer en tu laboratorio.", "I'll trust you with my data. Finish my scan in battle, and I can be reborn in your lab."],
    ["Acércate a un Digimon y pulsa E para conversar. Pregunta qué anomalía llegó al mundo humano.", "Approach a Digimon and press E to talk. Ask what anomaly reached the human world."],
    ["Técnica: —", "Technique: —"], ["Débil a fuego · resiste oscuridad", "Weak to fire · resists dark"], ["Digimon compañero", "Digimon partner"],
    ["Archivo de Tamer / equipo", "Tamer profile / gear"], ["Selecciona del roster…", "Choose from your roster…"], ["Selecciona del roster", "Choose from your roster"], ["Digieggs", "Digieggs"],
    ["El catálogo de sprites extraídos no contiene por sí solo nombres, etapas ni reglas de evolución. No se deducirán esos datos de la apariencia.", "The extracted sprite catalog does not include names, stages, or evolution rules on its own. Those details will not be inferred from appearance."],
    ["No se encontraron hojas compatibles", "No compatible sprite sheets found"], ["Nombre o elemento…", "Name or element…"], ["Sin resultados", "No results"], ["Restaura 30 HP al compañero fuera de combate.", "Restores 30 HP to your partner outside battle."], ["Material para estabilizar señales y activar digievoluciones.", "Material used to stabilize signals and activate Digivolution."], ["Componente recuperado de las Ruinas de Kernel.", "A component recovered from Kernel Ruins."], ["Equipo de campo. El sistema de estadísticas y espacios de equipo está pendiente.", "Field gear. Equipment stats and slots are not available yet."],
    ["¡Ganaste el duelo!", "You won the battle!"], ["El rival ganó el duelo.", "Your opponent won the battle."], ["El duelo terminó en empate.", "The battle ended in a draw."], ["Esperando al rival…", "Waiting for your opponent…"], ["El duelo comenzará cuando se una el rival.", "The battle will begin when your opponent joins."], ["Invitación copiada. El rival necesita su propio acceso beta.", "Invite copied. Your opponent needs their own beta access."],
    ["Los portales conectan las regiones del Mundo Digital.", "Portals connect regions of the Digital World."],
    ["Candidato", "Candidate"], ["Heroína", "Hero"], ["Héroe", "Hero"], ["Usar este Tamer", "Choose this Tamer"], ["Pulsa", "Press"], ["Pulsá", "Press"],
    ["El combate comenzará cuando se una el rival.", "The battle starts when your opponent joins."], ["El código debe tener seis letras o números hexadecimales.", "The code must have six hexadecimal letters or numbers."], ["Escanea y eclosiona un Digimon para poder entrar al duelo.", "Scan and hatch a Digimon to enter a battle."], ["Escaneá y eclosioná un Digimon para poder entrar al duelo.", "Scan and hatch a Digimon to enter a battle."],
    ["Tamer", "Tamer"], ["Owner", "Owner"], ["Fundador", "Founder"], ["Propietario", "Owner"], ["Jugador", "Player"], ["Rival", "Opponent"], ["Pista del mundo humano registrada", "Human world clue recorded"], ["Señal salvaje activa", "Wild signal active"],
    ["Curioso", "Curious"], ["Tímido", "Shy"], ["Errante", "Wandering"], ["Sociable", "Friendly"], ["Territorial", "Territorial"], ["Sociabilidad", "Personality"], ["Vaccine", "Vaccine"], ["Virus", "Virus"], ["Data", "Data"], ["Free", "Free"],
    ["Ruinas de Kernel", "Kernel Ruins"], ["Bosque Corrupto", "Corrupted Forest"], ["Puerto de Comandos", "Command Harbor"], ["Ciudad Espejo", "Mirror City"], ["ÁRBOL MADRE", "MOTHER TREE"], ["LABORATORIO", "LABORATORY"], ["PUENTE VIEJO", "OLD BRIDGE"], ["SANTUARIO", "SANCTUARY"],
    ["Completado", "Completed"], ["En curso", "In progress"], ["Bloqueado", "Locked"], ["Pista registrada", "Clue recorded"], ["Habla con los Digimon de la zona", "Talk to the Digimon in the area"],
    ["ENTER / E PARA CONTINUAR", "ENTER / E TO CONTINUE"], ["ELIGE UNA PREGUNTA", "CHOOSE A QUESTION"], ["PISTA AGREGADA A LA CRÓNICA", "CLUE ADDED TO CHRONICLE"], ["HISTORIA Y EVOLUCIÓN", "STORY AND EVOLUTION"],
    ["¿Oíste esa señal?", "Did you hear that signal?"], ["Viene del mundo humano…", "It's coming from the human world…"], ["No estás solo.", "You are not alone."], ["La brecha vuelve a latir.", "The rift is pulsing again."], ["Compartamos los datos.", "Let's share our data."],
    ["Crónica de", "Chronicle of"], ["Progresión", "Progression"], ["Pradera de Datos", "Data Meadow"], ["Núcleo roto", "Broken Kernel"], ["Nido digital", "Digital Nest"], ["Raíz madre", "Mother Root"], ["Torre de carga", "Power Tower"], ["Muelle", "Dock"], ["Refugio", "Shelter"], ["Archivo", "Archive"], ["Obelisco", "Obelisk"], ["Plaza espejo", "Mirror Plaza"], ["Estación humana", "Human Station"],
    ["Ahora puedes jugar en español o inglés", "You can now play in English or Spanish"], ["Al entrar por primera vez, elige el idioma del juego. La preferencia queda guardada y puedes cambiarla después desde el botón ES/EN.", "Choose your game language the first time you enter. Your preference is saved, and you can change it later with the EN/ES button."],
    ["Cada compañero puede usar técnicas elementales", "Every partner can use elemental techniques"], ["El arsenal ahora ofrece cuatro técnicas con potencia y coste de carga, incluso al elegir sprites sin ficha de ataques propia. En esos casos puedes escoger su elemento; las técnicas registradas de las especies Dawn y Dusk se mantienen.", "The arsenal now offers four techniques with power and charge costs, even for sprites without their own attack record. You can choose their element in those cases; registered Dawn and Dusk species techniques remain unchanged."],
    ["El portal y el clima cambian con la hora", "Portals and weather change with the time of day"], ["El portal ahora brilla, gira y deja escapar partículas. En cada zona cambian la hora, el clima, la iluminación y los efectos del ambiente; algunos Digimon también descansan durante la noche.", "The portal now glows, spins, and releases particles. Time, weather, lighting, and ambient effects change in each area; some Digimon also rest at night."],
    ["Nuevos diálogos, vínculos y rutas de evolución", "New dialogue, bonds, and evolution routes"], ["Los Digimon curiosos y sociables pueden acercarse a tu equipo; conversa con ellos, gana su confianza y completa sus escaneos. Las señales estabilizadas entregan materiales. La campaña continúa en Ciudad Espejo, donde una ciudad humana aparece dentro del Mundo Digital.", "Curious and friendly Digimon may join your team. Talk with them, earn their trust, and complete their scans. Stabilized signals award materials. The story continues in Mirror City, where a human city appears inside the Digital World."],
    ["Brasa Relámpago", "Flash Ember"], ["Garra Ígnea", "Blazing Claw"], ["Llamarada", "Flame Burst"], ["Estallido Carmesí", "Crimson Burst"],
    ["Burbuja", "Bubble"], ["Marea Cortante", "Tidal Slash"], ["Chorro Acuático", "Water Jet"], ["Oleaje Profundo", "Deep Surge"],
    ["Semilla Veloz", "Swift Seed"], ["Látigo Verde", "Verdant Whip"], ["Ráfaga de Polen", "Pollen Gust"], ["Raíces Salvajes", "Wild Roots"],
    ["Fragmento Frío", "Cold Shard"], ["Colmillo Glacial", "Glacial Fang"], ["Ventisca", "Blizzard"], ["Prisión de Hielo", "Ice Prison"],
    ["Ráfaga", "Gust"], ["Corte de Aire", "Air Cutter"], ["Tornado", "Tornado"], ["Vendaval", "Gale"],
    ["Chispa", "Spark"], ["Garra Voltio", "Volt Claw"], ["Descarga", "Discharge"], ["Tormenta Eléctrica", "Thunderstorm"],
    ["Piedra Veloz", "Quick Stone"], ["Golpe Sísmico", "Seismic Strike"], ["Avalancha", "Avalanche"], ["Falla Terrestre", "Ground Fault"],
    ["Fragmento Metálico", "Metal Shard"], ["Corte de Acero", "Steel Cutter"], ["Lluvia de Clavos", "Nail Rain"], ["Impacto Blindado", "Armored Impact"],
    ["Destello", "Flash"], ["Rayo Sagrado", "Holy Ray"], ["Lanza de Luz", "Light Lance"], ["Prisma Radiante", "Radiant Prism"],
    ["Sombra Errante", "Wandering Shadow"], ["Garra Oscura", "Dark Claw"], ["Esfera Umbría", "Shadow Orb"], ["Noche Profunda", "Deep Night"],
    ["Pulso Digital", "Digital Pulse"], ["Onda de Datos", "Data Wave"], ["Ráfaga Binaria", "Binary Burst"], ["Sobrecarga", "Overload"],
  ];
  for (const [es, en] of pairs) EN[es.toLocaleLowerCase("es")] = en;
  const originals = new WeakMap();
  const originalAttributes = new WeakMap();
  let language = "es";
  let applying = false;

  function translateText(source) {
    const trimmed = source.trim();
    if (!trimmed) return source;
    let translated = EN[trimmed.toLocaleLowerCase("es")];
    if (translated) {
      if (trimmed === trimmed.toLocaleUpperCase("es")) translated = translated.toLocaleUpperCase("en");
      else if (trimmed[0] === trimmed[0].toLocaleUpperCase("es")) translated = translated[0].toLocaleUpperCase("en") + translated.slice(1);
    } else {
      translated = trimmed
        .replace(/DÉBIL A/gi, "Weak to").replace(/RESISTE/gi, "Resists")
        .replace(/TÉCNICA:/gi, "Technique:").replace(/TÉCNICAS/gi, "Techniques")
        .replace(/CARGA DE DATOS/gi, "Data charge").replace(/CARGA/gi, "Charge")
        .replace(/SEÑAL/gi, "Signal").replace(/GUARDIÁN/gi, "Guardian").replace(/COMPAÑERO/gi, "Partner")
        .replace(/NIVEL/gi, "Level").replace(/VÍNCULO/gi, "Bond").replace(/DAÑO/gi, "damage")
        .replace(/VENTAJA/gi, "Advantage").replace(/DESVENTAJA/gi, "Disadvantage")
        .replace(/VICTORIA/gi, "Victory").replace(/TURNO/gi, "Turn").replace(/HUIR/gi, "Flee")
        .replace(/ESTABILIZADA/gi, "stabilized").replace(/ESTABILIZADO/gi, "stabilized")
        .replace(/NOMBRE/gi, "Name").replace(/ATRIBUTO/gi, "Attribute")
        .replace(/ELEMENTO/gi, "Element").replace(/POTENCIA/gi, "Power")
        .replace(/TAMER/gi, "Tamer").replace(/DIGIEVOLUCIÓN/gi, "Digivolution")
        .replace(/DIGIMON/gi, "Digimon").replace(/DIGIEGG/gi, "Digiegg");
      const fragments = [
        ["Episodio", "Episode"], ["Digiplatinos", "DigiPlatinum"], ["brechas estabilizadas", "rifts stabilized"], ["Entregar evidencia", "Turn in evidence"], ["Revisar expediente", "Review case file"], ["COMPRAR ·", "BUY ·"], ["MOCHILA LLENA", "BAG FULL"], ["YA ADQUIRIDO", "OWNED"], ["Gana más con combates y misiones.", "Earn more from battles and missions."], ["No tienes suficientes DigiPlatinos.", "You don't have enough DigiPlatinum."], ["Ya tienes este equipo.", "You already own this gear."],
        ["Centinela de Kernel", "Kernel Sentinel"], ["Cronista Cero", "Zero Chronicler"], ["Leviatán de la Marea", "Tide Leviathan"], ["Reflejo Hueco", "Hollow Reflection"], ["Raíz de la Red", "Network Root"], ["Nexo Primario", "Primary Nexus"], ["El puente entre mundos", "Bridge Between Worlds"], ["La pista reveló al guardián.", "The clue revealed the guardian."], ["Encuentra y derrota a", "Find and defeat"], ["Habla con un Digimon y pregúntale por el mundo humano para descubrir qué alimenta la brecha.", "Talk to a Digimon and ask about the human world to find what is feeding the rift."],
        ["La señal bajo el muelle", "The signal beneath the pier"], ["El Guardián de la Brecha", "The Rift Guardian"], ["Informe de campo", "Field report"],
        ["Una transmisión está cruzando de mundo.", "A transmission is crossing between worlds."], ["Estabilizador activado · el guardián respondió a la señal.", "Stabilizer activated · the guardian responded to the signal."],
        ["Habla con Iris en el Nexo Central para iniciar la investigación.", "Talk to Iris at Central Nexus to begin the investigation."],
        ["Reúne residuos de señal en Pradera de Datos.", "Collect signal residue in Data Meadow."],
        ["Vuelve a Pradera de Datos y usa el Estabilizador desde el inventario.", "Return to Data Meadow and use the Stabilizer from your inventory."],
        ["Encuentra al guardián que reveló la señal y véncelo.", "Find and defeat the guardian revealed by the signal."],
        ["Regresa al Nexo Central y habla con Iris sobre el Guardián.", "Return to Central Nexus and report to Iris about the Guardian."],
        ["Soy Iris, analista de señales del Nexo.", "I'm Iris, the Nexus signal analyst."],
        ["Una transmisión bajo los muelles está alterando los datos de la Pradera. Trae tres residuos de señal; necesito calibrar un estabilizador antes de que la brecha se abra más.", "A transmission beneath the piers is corrupting Data Meadow. Bring me three signal residues so I can calibrate a stabilizer before the rift widens."],
        ["La señal de Pradera de Datos está afectando conexiones del mundo humano.", "The Data Meadow signal is affecting connections in the human world."], ["¿Me ayudas a localizar su origen?", "Will you help me find its source?"],
        ["Sigo la transmisión que viene de Pradera de Datos.", "I'm tracking the transmission from Data Meadow."], ["Trae tres residuos para calibrar el estabilizador.", "Bring me three residues to calibrate the stabilizer."],
        ["Los residuos encajan. Ya calibré el estabilizador; actívalo en Pradera de Datos desde el inventario.", "The residues fit. I've calibrated the stabilizer; activate it in Data Meadow from your inventory."],
        ["Tenemos que cerrar la brecha antes de que alcance la red humana.", "We must close the rift before it reaches the human network."],
        ["Buen trabajo. El guardián dejó un núcleo estable y la señal dejó de expandirse hacia el mundo humano.", "Well done. The guardian left a stable core, and the signal has stopped spreading toward the human world."],
        ["El siguiente rastro apunta al centro de datos humano.", "The next trace points to the human data center."],
        ["Ayudarte con la señal", "Help investigate the signal"], ["Entregar residuos", "Turn in residue"], ["Revisar residuos", "Check residue"],
        ["DERROTA AL GUARDIÁN", "DEFEAT THE GUARDIAN"], ["INFORMA A IRIS", "REPORT TO IRIS"], ["REGISTRO CERRADO", "CASE CLOSED"],
        ["inclina la cabeza", "tilts its head"], ["No todos los humanos se detienen a escuchar", "Not every human stops to listen"],
        ["Me gusta conversar. Cuando el grupo se asusta, intento mantenerlo unido.", "I like to talk. When the group gets scared, I try to keep everyone together."],
        ["Cada Digimon siente la grieta de una manera distinta.", "Every Digimon feels the rift differently."], ["mantener distancia", "keep my distance"], ["seguir las señales", "follow the signals"],
        ["cierra los ojos", "closes its eyes"], ["Antes de la grieta, seguía una ruta que olía a lluvia y cables calientes.", "Before the rift, I followed a path that smelled of rain and warm wires."],
        ["No recuerdo todo, pero alguien del mundo humano intentó responder a nuestra señal. Por eso todavía tengo esperanza.", "I don't remember everything, but someone in the human world tried to answer our signal. That's why I still have hope."],
        ["se acomoda a tu lado, atento al bosque", "settles beside you, watching the forest"], ["A veces alcanza con quedarse y escuchar. Voy a recordar que no me dejaste solo.", "Sometimes it is enough to stay and listen. I'll remember that you didn't leave me alone."],
        ["Hola,", "Hello,"], ["Esa grieta también está haciendo ruido en tu mundo, ¿verdad?", "That rift is making noise in your world too, isn't it?"],
        ["No te acerques de golpe… ¿querías hablar,", "Don't come too close… did you want to talk,"], ["Te vi seguir la señal. Dime qué buscas,", "I saw you following the signal. Tell me what you're looking for,"],
        ["Justo estaba contando historias. ¿Te quedas un rato?", "I was just telling stories. Want to stay a while?"], ["¡Un humano! ¿Tu mundo también tiene lunas, lluvia y caminos? Quiero saberlo todo.", "A human! Does your world have moons, rain, and roads too? I want to know everything."],
        ["de daño", " damage"], ["apareció en la zona.", " appeared in the area."], ["contraataca.", " strikes back."], ["toma posición defensiva.", " takes a defensive stance."],
        ["Falta carga:", "Not enough charge:"], ["necesita", "needs"], ["Ataca o defiende para recuperarla.", "Attack or guard to recover it."], ["perdió el combate.", " lost the battle."],
        ["Señal estabilizada", "Signal stabilized"], ["señal estabilizada", "signal stabilized"], ["Habla con los Digimon", "Talk to the Digimon"],
        ["Entraste a", "You entered"], ["Fragmentos de datos", "Data Fragments"], ["Chip de Kernel", "Kernel Chip"], ["Progreso guardado", "Progress saved"], ["Parche aplicado", "Patch applied"],
        ["Pradera de Datos", "Data Meadow"], ["Ruinas de Kernel", "Kernel Ruins"], ["Bosque Corrupto", "Corrupted Forest"], ["Puerto de Comandos", "Command Harbor"], ["Ciudad Espejo", "Mirror City"], ["Bosque de Raíces", "Rootwood Forest"], ["Paso del Torrente", "Torrent Crossing"],
        ["Escaneo de", "Scan for"], ["Escaneo 100%", "Scan 100%"], ["Digievolución completada", "Digivolution complete"], ["+35 EXP", "+35 XP"],
      ];
      for (const [es, en] of fragments) translated = translated.replace(new RegExp(es.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), en);
      const elements = [["Eléctrico", "Electric"], ["Oscuridad", "Dark"], ["Fuego", "Fire"], ["Agua", "Water"], ["Planta", "Plant"], ["Hielo", "Ice"], ["Viento", "Wind"], ["Tierra", "Earth"], ["Acero", "Steel"], ["Luz", "Light"], ["Nulo", "Neutral"]];
      for (const [es, en] of elements) translated = translated.replace(new RegExp(`\\b${es}\\b`, "gi"), en);
      translated = `${source.slice(0, source.search(/\S/))}${translated}${source.slice(source.search(/\S/) + trimmed.length)}`;
      if (raw === trimmed && trimmed === trimmed.toLocaleUpperCase("es")) translated = translated.toLocaleUpperCase("en");
      return translated;
    }
    return `${source.slice(0, source.search(/\S/))}${translated}${source.slice(source.search(/\S/) + trimmed.length)}`;
  }

  function translateNode(node) {
    if (language !== "en" || applying) return;
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    const target = translateText(originals.get(node));
    if (node.nodeValue !== target) { applying = true; node.nodeValue = target; applying = false; }
  }
  function translateAttributes(element) {
    if (language !== "en") return;
    for (const name of ["title", "aria-label", "placeholder", "alt"]) {
      if (!element.hasAttribute(name)) continue;
      let map = originalAttributes.get(element);
      if (!map) { map = new Map(); originalAttributes.set(element, map); }
      if (!map.has(name)) map.set(name, element.getAttribute(name));
      const target = translateText(map.get(name));
      if (element.getAttribute(name) !== target) element.setAttribute(name, target);
    }
  }
  function walk(root) {
    if (root.nodeType === Node.TEXT_NODE) { translateNode(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE && root !== document) return;
    if (root instanceof Element && root.matches("script,style,noscript")) return;
    if (root instanceof HTMLElement && root.matches("input,textarea,[contenteditable='true']")) { translateAttributes(root); return; }
    if (root instanceof Element) translateAttributes(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) { return node.nodeType === Node.ELEMENT_NODE && node.matches("script,style,noscript") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; },
    });
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === Node.TEXT_NODE) translateNode(node);
      else if (node instanceof Element) translateAttributes(node);
    }
  }
  function applyLanguage(value) {
    language = value === "en" ? "en" : "es";
    try { localStorage.setItem(KEY, language); } catch (_) {}
    document.documentElement.lang = language;
    document.title = language === "en" ? "Digimon Story — Data Meadow" : "Digimon Story — Pradera de Datos";
    if (language === "es") {
      applying = true;
      const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) if (originals.has(node) && node.nodeValue !== originals.get(node)) node.nodeValue = originals.get(node);
      for (const element of document.querySelectorAll("[title],[aria-label],[placeholder],[alt]")) {
        const map = originalAttributes.get(element);
        if (map) for (const [name, value] of map) element.setAttribute(name, value);
      }
      applying = false;
    } else walk(document);
    const toggle = document.getElementById("languageToggle");
    if (toggle) {
      toggle.textContent = language.toUpperCase();
      toggle.title = language === "en" ? "Switch to Spanish" : "Cambiar a inglés";
      toggle.setAttribute("aria-label", toggle.title);
      let map = originalAttributes.get(toggle); if (!map) { map = new Map(); originalAttributes.set(toggle, map); }
      map.set("title", toggle.title); map.set("aria-label", toggle.title);
    }
    document.dispatchEvent(new CustomEvent("dso-language-changed", { detail: { language } }));
  }
  window.dsoT = (text) => language === "en" ? translateText(String(text)) : String(text);
  window.dsoGetLanguage = () => language;
  window.dsoSetLanguage = applyLanguage;
  window.dsoLanguagePending = true;

  const chooser = document.createElement("section");
  chooser.id = "languageChooser";
  chooser.className = "language-chooser";
  chooser.setAttribute("role", "dialog"); chooser.setAttribute("aria-modal", "true"); chooser.setAttribute("aria-labelledby", "languageTitle");
  chooser.innerHTML = `<div class="language-card"><span class="language-mark">D</span><small>DIGIMON STORY · DIGITAL WORLD</small><h1 id="languageTitle">Elegí el idioma / Choose your language</h1><p>Podés cambiarlo más tarde desde la barra del juego.<br>You can change it later from the game bar.</p><div class="language-options"><button type="button" data-language="es"><b>ES</b><span>Español</span></button><button type="button" data-language="en"><b>EN</b><span>English</span></button></div></div>`;
  document.body.append(chooser);
  const savedLanguage = (() => { try { return localStorage.getItem(KEY); } catch (_) { return null; } })();
  if (savedLanguage === "en" || savedLanguage === "es") { applyLanguage(savedLanguage); chooser.remove(); window.dsoLanguagePending = false; }
  else chooser.querySelector('[data-language="es"]').focus();
  chooser.querySelectorAll("[data-language]").forEach((button) => button.addEventListener("click", () => {
    applyLanguage(button.dataset.language); chooser.remove(); window.dsoLanguagePending = false;
  }));
  document.addEventListener("keydown", (event) => {
    if (window.dsoLanguagePending && !["Tab", "Enter", " ", "Shift"].includes(event.key)) {
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener("click", (event) => {
    if (event.target.closest("#languageToggle") && !window.dsoLanguagePending) {
      event.preventDefault(); applyLanguage(language === "es" ? "en" : "es");
    }
  });
  const observer = new MutationObserver((records) => {
    if (language !== "en" || applying) return;
    for (const record of records) {
      if (record.type === "characterData") translateNode(record.target);
      else if (record.type === "attributes") translateAttributes(record.target);
      else record.addedNodes.forEach((node) => walk(node));
    }
  });
  observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["title", "aria-label", "placeholder", "alt"] });
  document.addEventListener("DOMContentLoaded", () => { const actions = document.querySelector(".top-actions"); if (actions && !document.getElementById("languageToggle")) { const toggle = document.createElement("button"); toggle.type = "button"; toggle.className = "menu-button language-toggle"; toggle.id = "languageToggle"; toggle.textContent = language.toUpperCase(); toggle.title = "Cambiar idioma / Change language"; actions.insertBefore(toggle, actions.firstChild); } });
})();
