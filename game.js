const $ = (id) => document.getElementById(id);
const TILE = 32;
const MAP_COLS = 80;
const MAP_ROWS = 56;
const MAP_WIDTH = MAP_COLS * TILE;
const MAP_HEIGHT = MAP_ROWS * TILE;
const APP_ASSET_VERSION = document.querySelector('meta[name="dso-version"]')?.content || "local";
const HUB_PRESENCE_REGION = 7;
const HUB_INTERIOR_PRESENCE_START = 8;
// Centro de Tamers armado sobre el mapa de Bosque Raíces (tools/build_nexo_from_field.py). Coordenadas locales del mapa;
// si cambia el layout, cambiar también el generador.
const HUB_SCALE = 1;
const HUB_LOCAL = { width: 2560, height: 1792 };
const HUB_TOWN = { x: 80, y: 560, width: HUB_LOCAL.width * HUB_SCALE, height: HUB_LOCAL.height * HUB_SCALE };
const HUB_INTERIOR_MAP = { x: 680, y: 608, width: 768 * HUB_SCALE, height: 384 * HUB_SCALE };
const HUB_SPAWN = { x: HUB_TOWN.x + 2008 * HUB_SCALE, y: HUB_TOWN.y + 580 * HUB_SCALE };
const HUB_TRAIN = { x: HUB_TOWN.x + 2228 * HUB_SCALE, y: HUB_TOWN.y + 382 * HUB_SCALE };
const HUB_NAMEPLATE = { x: HUB_TOWN.x + 2048 * HUB_SCALE, y: HUB_TOWN.y + 360 * HUB_SCALE };
const HUB_PALETTE = { name: "Nexo Central", kind: "hub", base: "#10333a", light: "#245a61", dark: "#0c242d", path: "#4a6e6a", stone: "#71918a", accent: "#74e4db", sky: "#71c9fa" };
function loadHubMapImage(filename) {
  const image = new Image();
  image.onerror = () => console.error(`[Nexo Central] No se pudo cargar /assets/world-maps/${filename}`);
  image.src = `/assets/world-maps/${filename}?v=${encodeURIComponent(APP_ASSET_VERSION)}`;
  return image;
}
// Arte opcional que todavía no está extraído en el repo. Estas regiones usan su dibujo procedural
// (ver docs/MAP_ASSET_CATALOG.md). Si se agrega el archivo, quitarlo de este conjunto.
const UNAVAILABLE_SCENE_ART = new Set([
  "field-pradera-ground.png", "field-pradera-foreground.png", "field-pradera-walkmask.png",
  "field-ruinas-ground.png", "field-ruinas-foreground.png", "field-ruinas-walkmask.png",
  "field-bosque-ground.png", "field-bosque-foreground.png", "field-bosque-walkmask.png",
  "field-puerto-ground.png", "field-puerto-foreground.png", "field-puerto-walkmask.png",
  "field-ciudad-ground.png", "field-ciudad-foreground.png", "field-ciudad-walkmask.png",
  "interior-taller-walkmask.png", "zone-art/landmark-city.png",
]);
function loadOptionalSceneImage(filename) {
  const image = new Image();
  if (!UNAVAILABLE_SCENE_ART.has(filename)) image.src = `/assets/world-maps/${filename}?v=${encodeURIComponent(APP_ASSET_VERSION)}`;
  return image;
}
const HUB_TOWN_IMAGE = loadHubMapImage("nexo-central.png");
const HUB_TOWN_GROUND_IMAGE = HUB_TOWN_IMAGE; // el Nexo generado es un solo PNG
const HUB_TOWN_FOREGROUND_IMAGE = new Image(); // sin capa superior: nunca se carga
const HUB_WALK_MASK_IMAGE = loadHubMapImage("nexo-central-walkmask.png");
let HUB_WALK_MASK_PIXELS = null;
let HUB_WALK_MASK_WIDTH = 0;
let HUB_WALK_MASK_HEIGHT = 0;
HUB_WALK_MASK_IMAGE.onload = () => {
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = HUB_WALK_MASK_IMAGE.naturalWidth;
  maskCanvas.height = HUB_WALK_MASK_IMAGE.naturalHeight;
  const maskContext = maskCanvas.getContext("2d", { willReadFrequently: true });
  maskContext.drawImage(HUB_WALK_MASK_IMAGE, 0, 0);
  HUB_WALK_MASK_WIDTH = maskCanvas.width;
  HUB_WALK_MASK_HEIGHT = maskCanvas.height;
  HUB_WALK_MASK_PIXELS = maskContext.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;
  resetPartnerTrail();
};
const HUB_INTERIOR_IMAGES = [loadHubMapImage("interior-casa.png"), loadHubMapImage("interior-taller.png")];
const HUB_TEMPORAL_RIFT_IMAGE = loadHubMapImage("temporal-rift.png");
const HUB_HOUSES = [
  { id: "residence", name: "ARCHIVO DE TAMERS", role: "SERVICIOS", x: HUB_TOWN.x + 1088 * HUB_SCALE, y: HUB_TOWN.y + 340 * HUB_SCALE, interior: 0 },
  { id: "armory", name: "TALLER DE EQUIPO", role: "SERVICIOS", x: HUB_TOWN.x + 1896 * HUB_SCALE, y: HUB_TOWN.y + 816 * HUB_SCALE, interior: 1 },
];
const canvas = $("worldCanvas");
const ctx = canvas.getContext("2d");
const combatModal = $("combatModal");

const regions = [
  { name: "Pradera de Datos", kind: "meadow", enemyAttribute: "Virus", weakElement: "Agua", resistElement: "Planta", enemyAttackElement: "Fuego", partnerWeakElement: "Fuego", partnerResistElement: "Oscuridad", base: "#314d36", light: "#416544", dark: "#263e2e", path: "#847753", stone: "#72816b", accent: "#91da6f", sky: "#39b9c1", portal: { x: 40, y: 8, arrivalX: 40, arrivalY: 14, rgb: "54,221,227" } },
  { name: "Ruinas de Kernel", kind: "ruins", enemyAttribute: "Data", weakElement: "Eléctrico", resistElement: "Acero", enemyAttackElement: "Tierra", partnerWeakElement: "Tierra", partnerResistElement: "Eléctrico", base: "#344252", light: "#465c68", dark: "#263340", path: "#8a836a", stone: "#7f9698", accent: "#70d8df", sky: "#45b7d9", portal: { x: 12, y: 25, arrivalX: 20, arrivalY: 25, rgb: "86,179,255" } },
  { name: "Bosque Corrupto", kind: "corrupt", enemyAttribute: "Vaccine", weakElement: "Fuego", resistElement: "Oscuridad", enemyAttackElement: "Agua", partnerWeakElement: "Agua", partnerResistElement: "Fuego", base: "#283d37", light: "#3c5944", dark: "#1c302d", path: "#6f6848", stone: "#768070", accent: "#a4df61", sky: "#5ac49a", portal: { x: 65, y: 45, arrivalX: 57, arrivalY: 45, rgb: "195,123,255" } },
  { name: "Puerto de Comandos", kind: "harbor", enemyAttribute: "Virus", weakElement: "Planta", resistElement: "Agua", enemyAttackElement: "Acero", partnerWeakElement: "Acero", partnerResistElement: "Agua", base: "#304649", light: "#45676a", dark: "#24383c", path: "#8c7f5c", stone: "#778f8c", accent: "#e1b45e", sky: "#61c9d0", portal: { x: 68, y: 20, arrivalX: 60, arrivalY: 20, rgb: "255,181,83" } },
  { name: "Ciudad Espejo", kind: "city", enemyAttribute: "Data", weakElement: "Luz", resistElement: "Eléctrico", enemyAttackElement: "Oscuridad", partnerWeakElement: "Oscuridad", partnerResistElement: "Luz", base: "#35434b", light: "#526574", dark: "#202f3a", path: "#827d76", stone: "#8998a0", accent: "#df9f75", sky: "#7da9d3", portal: { x: 12, y: 39, arrivalX: 20, arrivalY: 39, rgb: "255,116,182" } },
  { name: "Bosque de Raíces", kind: "meadow", sceneArt: true, enemyAttribute: "Data", weakElement: "Fuego", resistElement: "Agua", enemyAttackElement: "Planta", partnerWeakElement: "Fuego", partnerResistElement: "Planta", base: "#315e3d", light: "#5a8b50", dark: "#193528", path: "#c6c694", stone: "#668356", accent: "#9be776", sky: "#68b7a0", digimonSpawns: [[15,25],[20,40],[25,28],[30,30],[40,25],[50,30],[65,12]], portal: { x: 65, y: 12, arrivalX: 20, arrivalY: 40, rgb: "153,234,108" } },
  { name: "Paso del Torrente", kind: "harbor", sceneArt: true, enemyAttribute: "Virus", weakElement: "Eléctrico", resistElement: "Agua", enemyAttackElement: "Agua", partnerWeakElement: "Tierra", partnerResistElement: "Agua", base: "#35636a", light: "#5ab2a0", dark: "#163b4b", path: "#c6c694", stone: "#668a83", accent: "#8ee6d2", sky: "#61c9d0", digimonSpawns: [[32,42],[25,42],[35,45],[30,12],[52,18],[60,20],[65,12]], portal: { x: 60, y: 20, arrivalX: 32, arrivalY: 42, rgb: "87,220,212" } },
];
const STORY_BOSSES = [
  "Guardián de la Brecha", "Centinela de Kernel", "Cronista Cero", "Leviatán de la Marea",
  "Reflejo Hueco", "Raíz de la Red", "Nexo Primario",
];
const CAMPAIGN_EVIDENCE_IDS = ["breach-core", "faro-record", "chronicle-cube", "tide-core", "mirror-fragment", "root-seed", "nexus-key"];
const STORY_BRIEFINGS = [
  "La primera brecha se abrió bajo los muelles. Reúne residuos en la Pradera, activa el estabilizador y vuelve a contarle a Iris qué respondió.",
  "El registro de la Pradera apunta a un centro de datos humano. En las Ruinas de Kernel, encuentra a un Digimon que recuerde quién envió las coordenadas.",
  "El centinela protegía un reloj que marca la hora exacta del primer pulso. En el Bosque Corrupto, averigua qué servicio humano lo repitió.",
  "El cable submarino es el siguiente ancla. En el Puerto de Comandos, escucha a los Digimon y localiza al guardián de la corriente.",
  "La brecha empezó a copiar calles enteras. En Ciudad Espejo, descubre por qué el sistema está construyendo un segundo mundo.",
  "Las señales llegan desde una reserva natural y convergen bajo las raíces. Investiga el laboratorio humano del Bosque de Raíces.",
  "El puente del Paso del Torrente lleva al origen: el Nexo Primario, una defensa que intenta cerrar ambos mundos para protegerlos.",
];
const STORY_BOSS_LINES = [
  ["El Guardián no abrió la brecha; estaba sosteniendo el borde para que no creciera.", "Su núcleo conserva el primer pulso. Llévaselo a Iris."],
  ["El Centinela recibió una orden desde un centro de datos humano que figuraba como apagado.", "La orden tiene una firma: PROYECTO FARO."],
  ["El Cronista Cero repitió durante días la hora del primer contacto.", "El pulso no era una invasión: era una llamada de emergencia."],
  ["El Leviatán desvió la señal lejos de la red global.", "La antigua Jogress del cable ya no puede contenerla sola."],
  ["El Reflejo Hueco copió la ciudad para que los humanos pudieran vernos.", "Cada copia volvió la brecha más inestable."],
  ["La Raíz de la Red conectó el laboratorio humano con este bosque.", "En el registro final, Faro pide respuesta a una señal que nunca debía cruzar."],
  ["El Nexo Primario es una defensa automática. Detectó dos mundos en riesgo y eligió sellarlos juntos.", "La última decisión ya no es suya. Llevemos el registro a Iris y elijamos qué hacer con el puente."],
];
const FIELD_FAVOR_REQUESTS = [
  "Perdí el recuerdo de la primera voz humana que escuchamos. Tráeme 2 Fragmentos de datos para reconstruirlo.",
  "Este archivo se dañó cuando el centro de datos despertó. Tráeme 2 Fragmentos de datos y recuperaré el registro.",
  "La señal mezcló mi memoria con las alarmas de la ciudad. Tráeme 2 Fragmentos de datos para separar ambas voces.",
  "La corriente borró el mensaje que viajaba por este cable. Tráeme 2 Fragmentos de datos para oírlo otra vez.",
  "Alguien dejó una calle humana guardada en mi memoria. Tráeme 2 Fragmentos de datos y podré recordar a quién pertenece.",
  "Encontré una grabación bajo las raíces, pero está incompleta. Tráeme 2 Fragmentos de datos para descifrarla.",
  "El constructor de este puente dejó una marca en mi memoria. Tráeme 2 Fragmentos de datos para encontrarla.",
];
const FIELD_FAVOR_MEMORIES = [
  "La voz dijo que estaba buscando a alguien. No era una orden: era una respuesta.",
  "El servidor guardó una pregunta humana y la contestó con nuestras coordenadas. Así comenzó el contacto.",
  "Las alarmas repetían el pulso para pedir ayuda, no para anunciar una amenaza.",
  "El mensaje del cable decía: «Los escuchamos. ¿Pueden responder?»",
  "La calle copiada pertenece a alguien que también está buscando una señal de regreso.",
  "La grabación confirma que el laboratorio intentó responder a los Digimon.",
  "La marca señala el paso seguro sobre la grieta. El puente fue construido para que ambos lados pudieran encontrarse.",
];
const FIELD_AMBIENT_CHATTER = [
  ["El rocío de la pradera brilla cuando alguien recuerda algo.", "Ese eco volvió a sonar debajo de la hierba.", "Las luces del camino apuntan hacia los muelles."],
  ["El archivo vuelve a escribir datos aunque nadie lo toque.", "Escuché un reloj dentro de la piedra.", "No borres las marcas azules; alguien las dejó como guía."],
  ["Las esporas repiten palabras que todavía no entendemos.", "La raíz de aquí se mueve cuando pasa la señal.", "Si ves un destello violeta, espera a que el bosque se calme."],
  ["La marea trae paquetes de datos desde el cable.", "Ese faro parpadeó antes de que llegara la tormenta.", "Hay un mensaje viajando bajo el muelle."],
  ["Ayer la plaza reflejó una calle que no existe aquí.", "Las ventanas cambian cuando alguien cruza el portal.", "No todos los reflejos pertenecen a este lado."],
  ["Las raíces guardan sonidos del laboratorio.", "El sendero está más tranquilo desde que nos escuchamos.", "Las hojas se iluminan cuando el pulso baja."],
  ["El puente cruje, pero las marcas indican por dónde pasar.", "Debajo del agua todavía circula la señal.", "Alguien construyó este paso para que no tuviéramos que separarnos."],
];
const FIELD_CLUE_CHATTER = [
  ["El estabilizador despertó algo bajo la pradera.", "El guardián ya sabe que registramos la señal."],
  ["La respuesta de Kernel tiene la misma firma que la transmisión.", "El Centinela protegía el registro, no la brecha."],
  ["El pulso de la corrupción ya tiene una hora de origen.", "El Cronista Cero espera cerca del reloj detenido."],
  ["La corriente se abrió alrededor del cable submarino.", "El Leviatán está conteniendo la señal bajo el muelle."],
  ["La ciudad reflejada ya no es un reflejo vacío.", "El guardián copió sus calles para que pudiéramos verlas."],
  ["La reserva y el laboratorio comparten el mismo registro.", "La Raíz de la Red dejó una señal bajo el sendero."],
  ["La grieta llega hasta el último tramo del puente.", "El Nexo Primario está esperando nuestra respuesta."],
];
const FIELD_RESOLVED_CHATTER = [
  ["La pradera dejó de repetir la llamada. Gracias por escucharla.", "Ahora podemos descansar sin que la señal nos despierte."],
  ["El archivo volvió a guardar nuestros nombres.", "Kernel ya no responde a una orden desconocida."],
  ["El bosque vuelve a marcar su propio ritmo.", "Las esporas dejaron de repetir la alarma."],
  ["La marea está en calma; el cable ya no llama al guardián.", "El faro vuelve a enviar una señal de bienvenida."],
  ["La plaza ya muestra sus calles reales.", "Los reflejos dejaron de mezclarse con nuestros recuerdos."],
  ["Las raíces guardan una respuesta, no una alarma.", "El laboratorio dejó de transmitir a escondidas."],
  ["El puente sigue abierto y ahora sabemos por qué.", "Las marcas del camino ya no parpadean como una advertencia."],
];
const FIELD_SCENE_IDS = ["pradera", "ruinas", "bosque", "puerto", "ciudad", "bosque-raices", "paso-torrente"];
const FIELD_SCENE_FILES = FIELD_SCENE_IDS.map((id) => ({
  ground: loadOptionalSceneImage(`field-${id}-ground.png`),
  foreground: loadOptionalSceneImage(`field-${id}-foreground.png`),
  walkmask: loadOptionalSceneImage(`field-${id}-walkmask.png`),
}));
const ZONE_ART_FILES = [
  ...["meadow", "ruins", "corrupt", "harbor", "city"].flatMap((kind) => [
    `house-${kind}`, `landmark-${kind}`,
    `tree-${kind}-1`, `tree-${kind}-2`, `tree-${kind}-3`,
    `ground-${kind}-1`, `ground-${kind}-2`,
  ]),
  "grass-tuft", "flower-patch", "field-rock", "signal-crystal", "data-beacon", "spore-cluster", "dock-planks", "broken-ruin",
];
// Tiles de suelo extraídos de las composiciones de mapa de los juegos (assets/terrain-tiles/, 64 px).
const TERRAIN_TILES = Object.fromEntries(Object.entries({
  grass: ["grass-1", "grass-2", "grass-3", "grass-4"],
  sand: ["sand-1", "sand-2", "sand-3", "sand-4"],
  "stone-dark": ["stone-dark-1", "stone-dark-2", "stone-dark-3"],
  "stone-light": ["stone-light-1", "stone-light-2", "stone-light-3"],
}).map(([surface, names]) => [surface, names.map((name) => {
  const image = new Image();
  image.src = `/assets/terrain-tiles/${name}.png?v=${encodeURIComponent(APP_ASSET_VERSION)}`;
  return image;
})]));
const TERRAIN_GROUND_SURFACE = { meadow: "grass", corrupt: "grass", harbor: "sand", ruins: "stone-dark", city: "stone-dark" };
const TERRAIN_PATH_SURFACE = { meadow: "sand", corrupt: "sand", harbor: "stone-light", ruins: "stone-light", city: "stone-light" };
const ZONE_ART = Object.fromEntries(ZONE_ART_FILES.map((name) => [name, loadOptionalSceneImage(`zone-art/${name}.png`)]));
const FIELD_WALK_MASK_PIXELS = Array(FIELD_SCENE_FILES.length).fill(null);
FIELD_SCENE_FILES.forEach((scene, index) => {
  scene.walkmask.onload = () => {
    if (!scene.walkmask.naturalWidth) return;
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = scene.walkmask.naturalWidth; maskCanvas.height = scene.walkmask.naturalHeight;
    const maskContext = maskCanvas.getContext("2d", { willReadFrequently: true });
    maskContext.drawImage(scene.walkmask, 0, 0);
    FIELD_WALK_MASK_PIXELS[index] = { width: maskCanvas.width, height: maskCanvas.height,
      data: maskContext.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data };
  };
});
const HUB_INTERIOR_WALK_MASK_IMAGES = ["interior-casa-walkmask.png", "interior-taller-walkmask.png"].map(loadOptionalSceneImage);
const HUB_INTERIOR_WALK_MASK_PIXELS = Array(HUB_INTERIOR_WALK_MASK_IMAGES.length).fill(null);
HUB_INTERIOR_WALK_MASK_IMAGES.forEach((image, index) => {
  image.onload = () => {
    if (!image.naturalWidth) return;
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = image.naturalWidth; maskCanvas.height = image.naturalHeight;
    const maskContext = maskCanvas.getContext("2d", { willReadFrequently: true });
    maskContext.drawImage(image, 0, 0);
    HUB_INTERIOR_WALK_MASK_PIXELS[index] = { width: maskCanvas.width, height: maskCanvas.height,
      data: maskContext.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data };
  };
});

function reloadLocalSceneAssets(version) {
  const reload = (image, filename) => {
    if (UNAVAILABLE_SCENE_ART.has(filename)) return;
    image.src = `/assets/world-maps/${filename}?v=${encodeURIComponent(version)}`;
  };
  reload(HUB_TOWN_IMAGE, "nexo-central.png");
  reload(HUB_WALK_MASK_IMAGE, "nexo-central-walkmask.png");
  ["interior-casa.png", "interior-taller.png"].forEach((name, index) => reload(HUB_INTERIOR_IMAGES[index], name));
  ["interior-casa-walkmask.png", "interior-taller-walkmask.png"].forEach((name, index) => reload(HUB_INTERIOR_WALK_MASK_IMAGES[index], name));
  FIELD_SCENE_IDS.forEach((id, index) => {
    reload(FIELD_SCENE_FILES[index].ground, `field-${id}-ground.png`);
    reload(FIELD_SCENE_FILES[index].foreground, `field-${id}-foreground.png`);
    reload(FIELD_SCENE_FILES[index].walkmask, `field-${id}-walkmask.png`);
  });
}

if (["localhost", "127.0.0.1"].includes(location.hostname)) {
  let localSceneVersion = null;
  window.setInterval(async () => {
    try {
      const response = await fetch("/api/local-map-version", { cache: "no-store" });
      if (!response.ok) return;
      const { version } = await response.json();
      if (!version) return;
      if (localSceneVersion !== null && localSceneVersion !== version) reloadLocalSceneAssets(version);
      localSceneVersion = version;
    } catch (_) { /* Local map hot reload is optional outside development. */ }
  }, 1200);
}
const ATTRIBUTES = ["Vaccine", "Virus", "Data", "Free"];
const ATTRIBUTE_ADVANTAGE = { Vaccine: "Virus", Virus: "Data", Data: "Vaccine" };
const ELEMENTS = ["Fuego", "Agua", "Planta", "Hielo", "Viento", "Eléctrico", "Tierra", "Acero", "Luz", "Oscuridad", "Nulo"];
const ELEMENT_COLORS = { Fuego: "#f08c65", Agua: "#65c4ec", Planta: "#95d76f", Hielo: "#a8e4ef", Viento: "#a2dbbb", Eléctrico: "#ebd36c", Tierra: "#d4a56e", Acero: "#aeb9c2", Luz: "#f2e6a1", Oscuridad: "#b58ad2", Nulo: "#d2d9c8" };
const BATTLE_STAGES = ["data_meadow.png", "kernel_ruins.png", "corrupt_forest.png", "command_harbor.png", "dawn_training_arena.png", "corrupt_forest.png", "command_harbor.png"];
const state = {
  player: { x: 40 * TILE, y: 29 * TILE, name: "Akira", level: 1, xp: 0, lookId: "dwds-hero-male", direction: "down" },
  regionIndex: 0,
  inHub: true,
  interiorIndex: -1,
  exteriorPosition: null,
  objective: 0,
  inCombat: false,
  guarding: false,
  combatBusy: false,
  energy: 2,
  partnerHp: 100,
  enemyHp: 100,
  enemyMaxHp: 120,
  enemyIsBoss: false,
  bossEnraged: false,
  isNewGame: true,
  starterEggInitialized: false,
  betaEggGiftInitialized: false,
  betaEggGiftNotified: false,
  betaEggGiftGranted: false,
  partnerId: "digimon_world_dawn_battle_0001",
  skillMoveIndex: 0,
  partnerAttribute: "Vaccine",
  skillElement: "Agua",
  enemyWeakElement: "Agua",
  enemyResistElement: "Planta",
  enemyAttackElement: "Fuego",
  partnerWeakElement: "Fuego",
  partnerResistElement: "Oscuridad",
  enemyAttribute: "Virus",
  enemyId: "digimon_world_dawn_battle_0002",
  worldDigimon: [],
  mapWaypoint: null,
  portalTravelLockedUntil: 0,
  activeWorldDigimonUid: null,
  dialogueOpen: false,
  dialogueEntityUid: null,
  dialogueLines: [],
  dialogueLineIndex: 0,
  storyClues: Array(regions.length).fill(false),
  fieldFavors: Array(regions.length).fill(null),
  defeated: Array(regions.length).fill(false),
  storyStage: 0,
  campaignChapter: 0,
  campaignBosses: Array(regions.length).fill(false),
  masaruBriefingSeen: false,
  masaruReports: Array(regions.length).fill(false),
  masaruActorPosition: null,
  endingChoice: "",
  endingSeen: false,
  partnerLevel: 1,
  bond: 0,
  evolutionFamilyExp: {},
  evolutionSpeciesExp: {},
  evolutionTraining: { atk: 0, def: 0, spi: 0, spd: 0 },
  evolutionTrainingPoints: 0,
  evolutionHistory: [],
  digimonProgress: {},
};
const IS_BETA_MODE = window.DSO_RUNTIME?.betaMode !== false;
if (!IS_BETA_MODE) window.dsoState = state;
const pressed = new Set();
let sprites = [];
let spriteById = new Map();
let spriteImages = new Map();
const fallbackImages = new Map();
const actorClocks = new Map();
let deco = [];
let resizeObserver;
let lastTick = performance.now();
let lastAutoSave = performance.now();
let saveToastTimer;
let showSpriteDebug = false;
let showHubCollisionDebug = false;
const camera = { x: 0, y: 0, initialized: false, follow: true };
let lastMinimapDraw = 0;
const partnerWorld = { x: 0, y: 0, direction: "down", moving: false };
let partnerTrail = [];
let worldZoom = 1;
const WEATHER_SETS = {
  meadow: ["clear", "clear", "clear", "rain", "rain", "mist"],
  ruins: ["clear", "clear", "mist", "mist", "rain"],
  corrupt: ["spores", "spores", "mist", "mist", "rain"],
  harbor: ["clear", "clear", "rain", "mist", "storm"],
  city: ["clear", "clear", "rain", "mist", "wind"],
};
const WEATHER_LABELS = { clear: ["DESPEJADO", "☀"], rain: ["LLUVIA", "☂"], mist: ["NIEBLA", "≋"], storm: ["TORMENTA", "ϟ"], spores: ["ESPORAS", "✦"], wind: ["VIENTO", "〰"] };
function worldConditions() {
  const epochSeconds = Math.floor(Date.now() / 1000);
  const minuteOfDay = epochSeconds % (24 * 60);
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  const palette = state.inHub ? HUB_PALETTE : regions[state.regionIndex];
  const weatherSet = WEATHER_SETS[palette.kind] || WEATHER_SETS.meadow;
  const weatherBlock = Math.floor(epochSeconds / 480);
  const weather = weatherSet[Math.floor(seeded(weatherBlock + (state.inHub ? HUB_PRESENCE_REGION : state.regionIndex) * 947) * weatherSet.length)];
  const timeOfDay = hour < 5 || hour >= 21 ? "NOCHE" : hour < 8 ? "AMANECER" : hour < 17 ? "DÍA" : hour < 20 ? "ATARDECER" : "NOCHE";
  return { epochSeconds, hour, minute, timeOfDay, weather, night: (1 + Math.cos(((hour + minute / 60 - 12) / 12) * Math.PI)) / 2 };
}

function updateAtmosphereHud(conditions) {
  const clock = $("worldClock"), phase = $("worldPhase"), label = $("weatherLabel"), icon = $("weatherIcon");
  if (!clock || !phase || !label || !icon) return;
  const time = `${String(conditions.hour).padStart(2, "0")}:${String(conditions.minute).padStart(2, "0")}`;
  const weatherInfo = WEATHER_LABELS[conditions.weather] || WEATHER_LABELS.clear;
  const phaseText = window.dsoT?.(conditions.timeOfDay) || conditions.timeOfDay;
  const weatherText = window.dsoT?.(weatherInfo[0]) || weatherInfo[0];
  if (clock.textContent !== time) clock.textContent = time;
  if (phase.textContent !== phaseText) phase.textContent = phaseText;
  if (label.textContent !== weatherText) label.textContent = weatherText;
  if (icon.textContent !== weatherInfo[1]) icon.textContent = weatherInfo[1];
}

function setWorldZoom(value) {
  worldZoom = Math.max(.75, Math.min(2, Math.round(value * 4) / 4));
  const readout = $("zoomReadout");
  if (readout) readout.textContent = `${Math.round(worldZoom * 100)}%`;
  drawWorld(performance.now());
}

function gameLabel(id) {
  if (id.startsWith("digimon_world_ds")) return "World DS";
  if (id.startsWith("digimon_world_dawn")) return "Dawn";
  if (id.startsWith("digimon_world_dusk")) return "Dusk";
  if (id.startsWith("digimon_story_lost")) return "Lost Evolution";
  if (id.startsWith("5611_digimon_story_super")) return "Super Xros Wars";
  return "Digital World";
}

function spriteLabel(sprite) {
  const species = digimonRecord(sprite);
  return species ? `${species.family} · ${species.element}`
    : `${gameLabel(sprite.id)} · #${String(sprite.sourceIndex).padStart(3, "0")}`;
}

function digimonRecord(sprite) {
  if (!sprite || !/^digimon_world_(dawn|dusk)_battle_/.test(sprite.id)) return null;
  return window.digimonCatalog?.get(sprite.sourceIndex) || null;
}

const GENERIC_TECHNIQUES = {
  Fuego: ["Brasa Relámpago", "Garra Ígnea", "Llamarada", "Estallido Carmesí"],
  Agua: ["Burbuja", "Marea Cortante", "Chorro Acuático", "Oleaje Profundo"],
  Planta: ["Semilla Veloz", "Látigo Verde", "Ráfaga de Polen", "Raíces Salvajes"],
  Hielo: ["Fragmento Frío", "Colmillo Glacial", "Ventisca", "Prisión de Hielo"],
  Viento: ["Ráfaga", "Corte de Aire", "Tornado", "Vendaval"],
  Eléctrico: ["Chispa", "Garra Voltio", "Descarga", "Tormenta Eléctrica"],
  Tierra: ["Piedra Veloz", "Golpe Sísmico", "Avalancha", "Falla Terrestre"],
  Acero: ["Fragmento Metálico", "Corte de Acero", "Lluvia de Clavos", "Impacto Blindado"],
  Luz: ["Destello", "Rayo Sagrado", "Lanza de Luz", "Prisma Radiante"],
  Oscuridad: ["Sombra Errante", "Garra Oscura", "Esfera Umbría", "Noche Profunda"],
  Nulo: ["Pulso Digital", "Onda de Datos", "Ráfaga Binaria", "Sobrecarga"],
};
function techniquesFor(sprite, species = digimonRecord(sprite), fallbackElement = "") {
  if (Array.isArray(species?.attacks) && species.attacks.length) return species.attacks;
  const element = ELEMENTS.includes(fallbackElement) ? fallbackElement
    : ELEMENTS[(Math.abs(Number(sprite?.sourceIndex) || 0)) % ELEMENTS.length];
  return (GENERIC_TECHNIQUES[element] || GENERIC_TECHNIQUES.Nulo).map((name) => ({ name, element, role: "technique" }));
}

function digimonDisplayName(sprite) {
  const species = digimonRecord(sprite);
  return species?.name || `Digimon ${String(sprite?.sourceIndex ?? 0).padStart(3, "0")}`;
}

function attributeMultiplier(attacker, defender) {
  if (attacker === "Free" || defender === "Free") return 1;
  if (ATTRIBUTE_ADVANTAGE[attacker] === defender) return 2;
  if (ATTRIBUTE_ADVANTAGE[defender] === attacker) return .5;
  return 1;
}

function elementalMultiplier(element, weak, resist) {
  if (element && element === weak) return 1.5;
  if (element && element === resist) return .5;
  return 1;
}

function calculateDamage(base, attackerAttribute, defenderAttribute, element, weak, resist, critical = false) {
  const attribute = attributeMultiplier(attackerAttribute, defenderAttribute);
  const elemental = elementalMultiplier(element, weak, resist);
  const combined = Math.max(.5, Math.min(3, attribute * elemental * (critical ? 1.25 : 1)));
  return { damage: Math.max(1, Math.round(base * combined)), attribute, elemental, combined };
}

function updateSkillPresentation() {
  const sprite = spriteById.get(state.partnerId);
  const species = digimonRecord(sprite);
  const nativeMoves = Array.isArray(species?.attacks) && species.attacks.length > 0;
  const moves = techniquesFor(sprite, species, state.partnerAttackElement || state.skillElement);
  const selector = $("skillElement");
  const grid = $("techniqueGrid");
  selector.classList.toggle("fallback-visible", !nativeMoves);
  selector.setAttribute("aria-hidden", String(nativeMoves));
  selector.setAttribute("aria-label", nativeMoves ? "Técnica seleccionada" : "Elemento de las técnicas del compañero");
  selector.title = nativeMoves ? "Técnicas registradas para este Digimon" : "Elegí el elemento de las técnicas de este compañero";
  selector.tabIndex = nativeMoves ? -1 : 0;
  if (nativeMoves && (selector.options.length !== moves.length
      || moves.some((move, index) => selector.options[index]?.textContent !== `${move.name} · ${move.element}`))) {
    selector.replaceChildren(...moves.map((move, index) => new Option(`${move.name} · ${move.element}`, String(index))));
    state.skillMoveIndex = 0;
  } else if (!nativeMoves && (selector.options.length !== ELEMENTS.length || selector.options[0]?.value !== ELEMENTS[0])) {
    selector.replaceChildren(...ELEMENTS.map((value) => new Option(value, value)));
  }
  const chosen = moves[state.skillMoveIndex] || moves[0];
  const element = nativeMoves ? (chosen?.element || species?.element || state.skillElement)
    : (state.partnerAttackElement || chosen?.element || "Nulo");
  const names = { Fuego: "Llama digital", Agua: "Marea de datos", Planta: "Látigo de brotes", Hielo: "Pulso glacial", Viento: "Corte de viento", Eléctrico: "Rayo de datos", Tierra: "Impacto sísmico", Acero: "Filo de acero", Luz: "Destello", Oscuridad: "Pulso oscuro", Nulo: "Onda nula" };
  state.skillElement = element;
  if (chosen) $("skillActionName").textContent = chosen.name;
  else $("skillActionName").textContent = names[element] || "Ataque elemental";
  const skillCostLabel = $("skillButton").querySelector("small");
  if (skillCostLabel && chosen) skillCostLabel.textContent = `CARGA ${techniqueCost(chosen, state.skillMoveIndex)}`;
  selector.value = nativeMoves ? String(state.skillMoveIndex) : element;
  selector.disabled = false;
  grid.replaceChildren();
  moves.forEach((move, index) => {
      const cost = techniqueCost(move, index);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "technique-card";
      button.dataset.technique = String(index);
      button.style.setProperty("--move-color", ELEMENT_COLORS[move.element] || ELEMENT_COLORS.Nulo);
      button.innerHTML = `<span class="technique-index">${String(index + 1).padStart(2, "0")}</span><strong></strong><small class="technique-element"><img class="technique-type-icon" alt="" aria-hidden="true"><span class="technique-type-name"></span><span class="technique-meta"></span></small><small class="technique-cost">CARGA ${cost}</small>`;
      button.querySelector("strong").textContent = move.name;
      const typeIcon = button.querySelector(".technique-type-icon");
      typeIcon.src = `${BATTLE_ICON_PATH}${ELEMENT_ICONS[move.element] || ELEMENT_ICONS.Nulo}`;
      const elementName = button.querySelector(".technique-type-name");
      elementName.textContent = move.element;
      const techniqueMeta = button.querySelector(".technique-meta");
      techniqueMeta.textContent = `P ${techniquePower(move, index)} · ${move.role === "signature" ? "PROPIA" : "TÉCNICA"}`;
      if (move.role === "signature") {
        const signatureIcon = document.createElement("img");
        signatureIcon.className = "technique-signature-icon";
        signatureIcon.src = `${BATTLE_ICON_PATH}signature.png`;
        signatureIcon.alt = "";
        signatureIcon.setAttribute("aria-hidden", "true");
        techniqueMeta.prepend(signatureIcon);
      }
      button.querySelector(".technique-element").title = `${move.element} · ${techniqueMeta.textContent}`;
      button.addEventListener("click", () => playerAttack(true, index));
      grid.append(button);
  });
  const techniques = $("partnerTechniques");
  if (techniques) techniques.textContent = moves.map((attack) => attack.name).join(" · ");
  document.documentElement.style.setProperty("--skill-color", ELEMENT_COLORS[element] || ELEMENT_COLORS.Nulo);
}

function techniqueCost(move, index) {
  if (move?.role === "signature") return 2;
  return index <= 1 ? 1 : index === 2 ? 2 : 3;
}

function techniquePower(move, index) {
  const physical = state.partnerStats?.atk || 40;
  const spirit = state.partnerStats?.spi || 40;
  const powerStat = Math.round(physical * .65 + spirit * .35);
  return 17 + Math.round(powerStat * .12) + index * 2 + (move?.role === "signature" ? 6 : 0);
}

function enemyTechniquePower(move, index, species) {
  return 14 + Math.round((species?.stats?.atk || 40) * .1) + index * 2 + (move?.role === "signature" ? 5 : 0);
}

function hasCombatClips(sprite) {
  const names = Object.keys(sprite?.animations || {});
  const isBattleEffect = (sprite?.id.startsWith("digimon_world_dawn_battle_")
    || sprite?.id.startsWith("digimon_world_dusk_battle_")) && sprite.sourceIndex === 0
    || sprite?.id.startsWith("digimon_world_ds_battle_") && sprite.sourceIndex >= 256;
  if (isBattleEffect) return false;
  const cellTracks = names.reduce((tracks, name) => {
    const match = name.match(/^CellAnime0?(\d+)$/i);
    if (match) tracks[Number(match[1])] = true;
    return tracks;
  }, {});
  const hasCellTracks = [0, 1, 2].every((index) => cellTracks[index])
    || [1, 2, 3].every((index) => cellTracks[index]);
  return sprite?.sourceBank === "battle"
    && (hasCellTracks || (names.some((name) => /atck|attack|atk|skill|shot/i.test(name))
      && names.some((name) => /dmge|hurt|damage|hit/i.test(name))));
}

function findDefaultSprite(game, index) {
  return sprites.find((sprite) => hasCombatClips(sprite) && sprite.id.startsWith(`${game}_battle_`) && sprite.sourceIndex === index)?.id
    || sprites.find(hasCombatClips)?.id
    || sprites.find((sprite) => sprite.sourceBank === "battle")?.id
    || "";
}

function starterEggCandidates() {
  const catalog = [...(window.digimonCatalog?.values?.() || [])];
  const playable = new Set(sprites.filter((sprite) => hasCombatClips(sprite)
    && /^digimon_world_(dawn|dusk)_battle_/.test(sprite.id)).map((sprite) => digimonRecord(sprite)?.id).filter(Boolean));
  const stages = EVOLUTION_DATA.stageOrder || ["BABY", "IN-TRAINING", "ROOKIE", "CHAMPION", "ULTIMATE", "MEGA"];
  const stageIndex = (stage) => stages.indexOf(stage);
  const byId = new Map(catalog.map((species) => [species.id, species]));
  const outgoing = new Map();
  for (const route of EVOLUTION_DATA.standardRoutes || []) {
    if (!playable.has(route.from) || !playable.has(route.to)
      || stageIndex(route.toStage) <= stageIndex(route.fromStage)) continue;
    if (!outgoing.has(route.from)) outgoing.set(route.from, []);
    outgoing.get(route.from).push(route.to);
  }
  const reachesMega = (id, visited = new Set()) => {
    const species = byId.get(id);
    if (!species || !playable.has(id) || visited.has(id)) return false;
    if (EVOLUTION_DATA.stageById?.[species.sourceId] === "MEGA") return true;
    const nextVisited = new Set(visited).add(id);
    return (outgoing.get(id) || []).some((next) => reachesMega(next, nextVisited));
  };
  return catalog.filter((species) => EVOLUTION_DATA.stageById?.[species.sourceId] === "IN-TRAINING"
    && reachesMega(species.id));
}

function openStarterEgg(egg) {
  if (!egg) return;
  const species = [...(window.digimonCatalog?.values?.() || [])].find((entry) => entry.id === egg.speciesId);
  if (!species) return;
  const element = String(species.element || "Luz").toLowerCase();
  const iconElement = ["agua", "acero", "fuego", "hielo", "luz", "oscuridad", "planta", "tierra"].includes(element) ? element : "luz";
  $("starterEggArt").src = `./assets/digieggs/egg-${iconElement}.png`;
  $("starterEggName").textContent = species.name;
  $("starterEggLine").textContent = `${species.family} · ${species.element} · línea hasta Mega`;
  $("starterEggModal").classList.add("open");
  $("starterEggModal").setAttribute("aria-hidden", "false");
}

function initializeStarterEgg() {
  if (!state.isNewGame || state.starterEggInitialized || !sprites.length || !window.dsoIssueStarterEgg) return;
  const egg = window.dsoIssueStarterEgg(starterEggCandidates());
  if (!egg) return;
  state.starterEggInitialized = true;
  openStarterEgg(egg);
}

function initializeBetaEggGift() {
  if (state.isNewGame || state.betaEggGiftInitialized || !sprites.length || !window.dsoGrantBetaEggGift) return;
  const result = window.dsoGrantBetaEggGift(starterEggCandidates());
  state.betaEggGiftInitialized = true;
  state.betaEggGiftGranted = Boolean(result?.granted || window.DSO_BETA_EGG_GIFT_GRANTED);
}

function initializePlayerEgg() {
  if (state.isNewGame) initializeStarterEgg();
  else initializeBetaEggGift();
  notifyBetaEggGift();
}

function notifyBetaEggGift() {
  if (!(state.betaEggGiftGranted || window.DSO_BETA_EGG_GIFT_GRANTED) || state.betaEggGiftNotified) return;
  state.betaEggGiftNotified = true;
  showToastMessage("Regalo beta recibido · revisa tu inventario o almacén.");
}

window.addEventListener("dso-beta-egg-gift-received", () => {
  state.betaEggGiftGranted = true;
  notifyBetaEggGift();
});

function isRosterAvailable(sprite) {
  if (!hasCombatClips(sprite)) return false;
  if (!IS_BETA_MODE) return true;
  const species = digimonRecord(sprite);
  return Boolean(species && window.dsoIsSpeciesOwned?.(species.id));
}

function initCatalog(catalog) {
  sprites = Object.entries(catalog)
    .map(([id, data]) => ({ id, ...data }))
    .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
  spriteById = new Map(sprites.map((sprite) => [sprite.id, sprite]));
  if (!sprites.length) {
    $("partnerOrigin").textContent = "No se encontraron hojas compatibles";
    return;
  }
  if (IS_BETA_MODE) {
    document.querySelectorAll("[data-owner-only]").forEach((element) => { element.hidden = true; });
    $("environmentBadge").lastChild.textContent = " BETA TEST";
    $("spritePickerLabel").textContent = "BUSCAR ENTRE TUS DIGIMON REGISTRADOS";
    $("spriteSearch").placeholder = "Nombre o elemento…";
  }
  $("spriteSearch").previousElementSibling.textContent = `BUSCAR ENTRE ${sprites.filter(hasCombatClips).length.toLocaleString("es-UY")} DIGIMON CON ATAQUE`;

  const select = $("partnerSelector");
  let storedId = "";
  try { storedId = localStorage.getItem("dso-partner-sprite") || ""; } catch (_) {}
  state.partnerId = state.isNewGame ? "" : isRosterAvailable(spriteById.get(storedId))
    ? storedId
    : findDefaultSprite("digimon_world_dawn", 1);
  if (!state.partnerId && !state.isNewGame) state.partnerId = sprites[0].id;
  initializePlayerEgg();
  const search = $("spriteSearch");
  const fillSelector = () => {
    const query = search.value.trim().toLowerCase();
    const battleRoster = sprites.filter(isRosterAvailable);
    const matches = query ? battleRoster.filter((sprite) => (
      sprite.id.toLowerCase().includes(query)
      || gameLabel(sprite.id).toLowerCase().includes(query)
      || String(sprite.sourceIndex).includes(query)
      || digimonDisplayName(sprite).toLowerCase().includes(query)
      || (digimonRecord(sprite)?.element || "").toLowerCase().includes(query)
      || sprite.sourceBank.toLowerCase().includes(query)
    )) : battleRoster;
    const groups = new Map();
    for (const sprite of matches) {
      const bankLabel = sprite.sourceBank === "battle" ? "Combate" : `Campo · ${sprite.sourceBank}`;
      const groupName = `${gameLabel(sprite.id)} · ${bankLabel}`;
      if (!groups.has(groupName)) groups.set(groupName, []);
      groups.get(groupName).push(sprite);
    }
    select.replaceChildren();
    if (!matches.length) {
      const option = document.createElement("option");
      option.textContent = "Sin resultados";
      option.disabled = true;
      select.append(option);
      return;
    }
    for (const [groupName, groupSprites] of groups) {
      const group = document.createElement("optgroup");
      group.label = `${groupName} · ${groupSprites.length}`;
      for (const sprite of groupSprites) {
        const option = document.createElement("option");
        option.value = sprite.id;
        const species = digimonRecord(sprite);
        option.textContent = species ? `${species.name} · ${species.element}`
          : `#${String(sprite.sourceIndex).padStart(3, "0")} · ${sprite.sourceBank}`;
        group.append(option);
      }
      select.append(group);
    }
    select.value = matches.some((sprite) => sprite.id === state.partnerId) ? state.partnerId : matches[0].id;
  };
  fillSelector();
  select.disabled = false;
  if (state.partnerId) setPartner(state.partnerId);
  search.addEventListener("input", fillSelector);
  select.addEventListener("change", () => setPartner(select.value));
  window.addEventListener("dso-species-hatched", (event) => {
    fillSelector();
    if (!event.detail?.starterEgg || !state.isNewGame) return;
    const species = event.detail.species;
    const sprite = species && sprites.find((item) => hasCombatClips(item)
      && item.id.startsWith("digimon_world_dawn_battle_") && item.sourceIndex === species.sourceIndex)
      || species && sprites.find((item) => hasCombatClips(item) && item.sourceIndex === species.sourceIndex);
    if (!sprite) return;
    state.isNewGame = false;
    setPartner(sprite.id);
    updateRegionUI(); updateProgressUI(); saveProgress(false);
    showToastMessage(`${species.name} · tu compañero empezó su aventura.`);
  });
  updateRegionUI();
  drawWorld(performance.now());
}

document.addEventListener("sprite-catalog-ready", (event) => initCatalog(event.detail));
window.addEventListener("dso-systems-ready", initializePlayerEgg);

function spriteData(id) {
  return window.spriteCatalog?.[id];
}

function semanticAnimation(id, kind) {
  const data = spriteData(id);
  return window.spriteAnimationName?.(data, kind) || Object.keys(data?.animations || {})[0] || "idle";
}

function setPartner(id) {
  const sprite = sprites.find((item) => item.id === id);
  if (!isRosterAvailable(sprite)) return;
  const nextSpecies = digimonRecord(sprite);
  const nextSpeciesId = nextSpecies?.id || "";
  const currentSpeciesId = digimonRecord(spriteById.get(state.partnerId))?.id || "";
  if (currentSpeciesId && currentSpeciesId !== nextSpeciesId) saveEvolutionProfile(currentSpeciesId);
  state.partnerId = id;
  if (nextSpeciesId) activateEvolutionProfile(nextSpeciesId);
  try { localStorage.setItem("dso-partner-sprite", id); } catch (_) {}
  const label = spriteLabel(sprite);
  $("partnerName").textContent = digimonDisplayName(sprite);
  $("partnerBattleName").textContent = $("partnerName").textContent;
  $("partnerOrigin").textContent = label;
  const species = digimonRecord(sprite);
  state.partnerWeakElement = species?.weakElement || regions[state.regionIndex].partnerWeakElement;
  state.partnerResistElement = species?.resistElement || regions[state.regionIndex].partnerResistElement;
  state.partnerAttackElement = species?.element || ELEMENTS[Math.abs(Number(sprite.sourceIndex) || 0) % ELEMENTS.length];
  if (!species) state.skillElement = state.partnerAttackElement;
  const baseStats = species?.stats || { atk: 42, def: 38, spd: 46 };
  const gear = window.dsoGetEquipmentBonuses?.() || {};
  state.partnerStats = {
    atk: partnerStatAt(baseStats, gear, "atk", state.evolutionTraining.atk),
    def: partnerStatAt(baseStats, gear, "def", state.evolutionTraining.def),
    spi: partnerStatAt(baseStats, gear, "spi", state.evolutionTraining.spi),
    spd: partnerStatAt(baseStats, gear, "spd", state.evolutionTraining.spd),
  };
  state.skillMoveIndex = 0;
  if (species) {
  }
  $("atkStat").textContent = state.partnerStats.atk;
  $("defStat").textContent = state.partnerStats.def;
  $("spdStat").textContent = state.partnerStats.spd;
  updateSkillPresentation();
  window.activateSprite?.($("partnerPreview"), id, semanticAnimation(id, "idle"));
  window.activateSprite?.($("battlePartnerSprite"), id, semanticAnimation(id, "idle"));
  resetPartnerTrail();
  updateProgressUI();
  saveProgress(false);
}

window.addEventListener("dso-equipment-updated", () => setPartner(state.partnerId));

function saveEvolutionProfile(speciesId = digimonRecord(spriteById.get(state.partnerId))?.id) {
  if (!speciesId) return;
  state.digimonProgress[speciesId] = {
    level: state.partnerLevel,
    bond: state.bond,
    familyExp: { ...state.evolutionFamilyExp },
    speciesExp: Number(state.evolutionSpeciesExp[speciesId]) || 0,
    training: { ...state.evolutionTraining },
    trainingPoints: state.evolutionTrainingPoints,
  };
}

function activateEvolutionProfile(speciesId) {
  let profile = state.digimonProgress[speciesId];
  if (!profile) {
    profile = Object.keys(state.digimonProgress).length ? {
      level: 1, bond: 0, familyExp: {}, speciesExp: 0,
      training: { atk: 0, def: 0, spi: 0, spd: 0 }, trainingPoints: 0,
    } : {
      level: state.partnerLevel, bond: state.bond, familyExp: { ...state.evolutionFamilyExp },
      speciesExp: Number(state.evolutionSpeciesExp[speciesId]) || 0,
      training: { ...state.evolutionTraining },
      trainingPoints: Math.max(state.evolutionTrainingPoints, state.partnerLevel - 1
        - Object.values(state.evolutionTraining).reduce((sum, value) => sum + (Number(value) || 0), 0)),
    };
    state.digimonProgress[speciesId] = profile;
  }
  state.partnerLevel = Math.max(1, Number(profile.level) || 1);
  state.bond = Math.max(0, Math.min(100, Number(profile.bond) || 0));
  state.evolutionFamilyExp = profile.familyExp && typeof profile.familyExp === "object" ? { ...profile.familyExp } : {};
  state.evolutionSpeciesExp = { ...state.evolutionSpeciesExp, [speciesId]: Math.max(0, Number(profile.speciesExp) || 0) };
  state.evolutionTraining = Object.fromEntries(["atk", "def", "spi", "spd"].map((key) => [key, Math.max(0, Math.min(200, Number(profile.training?.[key]) || 0))]));
  state.evolutionTrainingPoints = Math.max(0, Math.min(999, Number(profile.trainingPoints) || 0));
}

function chooseRegionEnemy() {
  // Kept as a compatibility hook: the active enemy now comes from a visible
  // world entity, never from an independent random roll.
  const entity = state.worldDigimon.find((item) => item.uid === state.activeWorldDigimonUid);
  if (entity) state.enemyId = entity.spriteId;
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem("dso-prototype-v2"));
    const old = JSON.parse(localStorage.getItem("dso-prototype"));
    const data = saved || old;
    state.isNewGame = !data || Object.keys(data).length === 0;
    if (data) {
      state.player.name = data.name || "Akira";
      state.player.lookId = data.lookId || "dwds-hero-male";
      if (ATTRIBUTES.includes(data.partnerAttribute)) state.partnerAttribute = data.partnerAttribute;
      if (ELEMENTS.includes(data.skillElement)) state.skillElement = data.skillElement;
      state.objective = data.objective || 0;
      state.player.level = Math.max(1, Number(data.level) || 1);
      state.player.xp = Math.max(0, Number(data.xp) || 0);
      state.partnerLevel = Math.max(1, Number(data.partnerLevel) || 1);
      state.bond = Math.max(0, Math.min(100, Number(data.bond) || 0));
      state.evolutionFamilyExp = data.evolutionFamilyExp && typeof data.evolutionFamilyExp === "object" ? data.evolutionFamilyExp : {};
      state.evolutionSpeciesExp = data.evolutionSpeciesExp && typeof data.evolutionSpeciesExp === "object" ? data.evolutionSpeciesExp : {};
      state.evolutionTraining = Object.fromEntries(["atk", "def", "spi", "spd"].map((key) => [key, Math.max(0, Math.min(200, Number(data.evolutionTraining?.[key]) || 0))]));
      state.evolutionTrainingPoints = Math.max(0, Math.min(999, Number(data.evolutionTrainingPoints) || 0));
      state.evolutionHistory = Array.isArray(data.evolutionHistory) ? data.evolutionHistory.slice(-100) : [];
      state.digimonProgress = data.digimonProgress && typeof data.digimonProgress === "object" ? data.digimonProgress : {};
      const savedPartnerHp = Number(data.partnerHp);
      state.partnerHp = Math.max(0, Math.min(100, Number.isFinite(savedPartnerHp) ? savedPartnerHp : 100));
      state.regionIndex = Math.min(regions.length - 1, Math.max(0, data.regionIndex || 0));
      if (Array.isArray(data.defeated)) state.defeated = Array.from({length: regions.length}, (_, index) => Boolean(data.defeated[index]));
      if (Array.isArray(data.worldDigimon)) state.worldDigimon = data.worldDigimon.map((item) => ({
        ...item, respawnAt: 0, interactionUntil: 0,
        behavior: ["walking", "curioso", "tímido", "social"].includes(item.behavior) ? "idle" : item.behavior,
      }));
      if (Array.isArray(data.storyClues)) state.storyClues = Array.from({length: regions.length}, (_, index) => Boolean(data.storyClues[index]));
      if (Array.isArray(data.fieldFavors)) state.fieldFavors = Array.from({length: regions.length}, (_, index) => {
        const favor = data.fieldFavors[index];
        return favor && ["active", "complete"].includes(favor.status) && Number.isInteger(favor.regionIndex)
          ? { status: favor.status, regionIndex: index, uid: String(favor.uid || ""), requester: String(favor.requester || "Digimon") }
          : null;
      });
      state.storyStage = Math.max(0, Math.min(5, Number(data.storyStage) || 0));
      state.campaignChapter = Math.max(0, Math.min(regions.length, Number(data.campaignChapter ?? (state.storyStage >= 5 ? 1 : 0)) || 0));
      state.campaignBosses = Array.from({length: regions.length}, (_, index) => Boolean(data.campaignBosses?.[index] ?? (index === 0 && state.storyStage >= 4)));
      state.masaruBriefingSeen = Boolean(data.masaruBriefingSeen);
      state.masaruReports = Array.from({length: regions.length}, (_, index) => Boolean(data.masaruReports?.[index]));
      state.objective = state.campaignBosses.filter(Boolean).length;
      state.endingChoice = ["recalibrate", "seal"].includes(data.endingChoice) ? data.endingChoice : "";
      state.endingSeen = Boolean(data.endingSeen);
      if (saved) {
        if (Number.isFinite(data.x)) state.player.x = data.x;
        if (Number.isFinite(data.y)) state.player.y = data.y;
      }
    }
  } catch (_) {}
  // Every session enters through the shared station; regionIndex remembers the
  // last train destination so the tamer can board back to it quickly.
  state.inHub = true;
  state.player.x = HUB_SPAWN.x;
  state.player.y = HUB_SPAWN.y;
  state.player.x = Math.max(TILE, Math.min(MAP_WIDTH - TILE, state.player.x));
  state.player.y = Math.max(TILE * 4, Math.min(MAP_HEIGHT - TILE, state.player.y));
  applyPlayer();
  $("partnerAttribute").textContent = state.partnerAttribute;
  $("skillElement").value = state.skillElement;
  updateSkillPresentation();
  renderTrainRoutes();
  updateRegionUI();
  updateProgressUI();
  resetPartnerTrail();
}

function applyPlayer() {
  $("playerName").value = state.player.name;
  const avatar = $("avatarPreview");
  if (!avatar.querySelector(".profile-look-canvas")) avatar.textContent = state.player.name.charAt(0).toUpperCase();
}

function resetPartnerTrail() {
  const facing = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[state.player.direction] || [0, 1];
  const desired = {
    x: state.player.x - facing[0] * 46 + facing[1] * 10,
    y: state.player.y - facing[1] * 46 - facing[0] * 10,
  };
  if (state.inHub && !hubWalkable(desired.x, desired.y)) {
    const alternatives = [[-46,0],[46,0],[0,-46],[0,46],[-34,-34],[34,-34],[-34,34],[34,34]]
      .map(([dx,dy]) => ({ x: state.player.x + dx, y: state.player.y + dy }))
      .filter((point) => hubWalkable(point.x, point.y));
    const nearby = alternatives.sort((a,b) => Math.hypot(a.x-state.player.x,a.y-state.player.y) - Math.hypot(b.x-state.player.x,b.y-state.player.y))[0];
    if (nearby) { desired.x = nearby.x; desired.y = nearby.y; }
  }
  partnerWorld.x = desired.x;
  partnerWorld.y = desired.y;
  partnerWorld.direction = state.player.direction;
  partnerWorld.moving = false;
  const steps = 10;
  partnerTrail = Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    return { x: partnerWorld.x + (state.player.x - partnerWorld.x) * t, y: partnerWorld.y + (state.player.y - partnerWorld.y) * t };
  });
}

function appendPartnerTrail() {
  const latest = partnerTrail.at(-1);
  if (!latest || Math.hypot(state.player.x - latest.x, state.player.y - latest.y) >= 7) {
    partnerTrail.push({ x: state.player.x, y: state.player.y });
    if (partnerTrail.length > 180) partnerTrail.splice(0, partnerTrail.length - 180);
  }
}

function partnerTrailTarget(lag = 58) {
  let remaining = lag;
  for (let index = partnerTrail.length - 1; index > 0; index -= 1) {
    const newer = partnerTrail[index], older = partnerTrail[index - 1];
    const length = Math.hypot(newer.x - older.x, newer.y - older.y);
    if (length >= remaining && length > 0) {
      const t = remaining / length;
      return { x: newer.x + (older.x - newer.x) * t, y: newer.y + (older.y - newer.y) * t };
    }
    remaining -= length;
  }
  return partnerTrail[0] || { x: state.player.x, y: state.player.y };
}

function updatePartnerFollow(dt) {
  if (state.inCombat || state.dialogueOpen) { partnerWorld.moving = false; return; }
  if (state.player.moving) appendPartnerTrail();
  const target = partnerTrailTarget();
  const dx = target.x - partnerWorld.x, dy = target.y - partnerWorld.y;
  const distance = Math.hypot(dx, dy);
  // Trail points arrive in small batches. Hysteresis prevents walk/idle from
  // flipping every time the follower catches one point, which restarted the
  // walk animation on its first frame and made the sprite look broken.
  if (partnerWorld.moving ? distance <= 4 : distance >= 8) partnerWorld.moving = !partnerWorld.moving;
  if (!partnerWorld.moving) return;
  if (distance <= 0.01) { partnerWorld.moving = false; return; }
  const step = Math.min(distance, 150 * dt);
  const vx = dx / distance * step, vy = dy / distance * step;
  let nextX = partnerWorld.x, nextY = partnerWorld.y;
  if (state.inHub) {
    const hubStep = hubBridgeMovement(partnerWorld.x, partnerWorld.y, vx, vy);
    if (hubStep && !blocked(hubStep.x, hubStep.y)) { nextX = hubStep.x; nextY = hubStep.y; }
  } else if (!blocked(partnerWorld.x + vx, partnerWorld.y + vy)) { nextX += vx; nextY += vy; }
  else if (!blocked(partnerWorld.x + vx, partnerWorld.y)) nextX += vx;
  else if (!blocked(partnerWorld.x, partnerWorld.y + vy)) nextY += vy;
  const moved = Math.hypot(nextX - partnerWorld.x, nextY - partnerWorld.y) > .01;
  if (moved) {
    partnerWorld.x = nextX; partnerWorld.y = nextY;
    if (Math.abs(dx) > Math.abs(dy)) partnerWorld.direction = dx < 0 ? "left" : "right";
    else partnerWorld.direction = dy < 0 ? "up" : "down";
  } else {
    partnerWorld.moving = false;
  }
}

function saveProgress(showToast = true) {
  saveEvolutionProfile();
  try { localStorage.setItem("dso-prototype-v2", JSON.stringify({
    name: state.player.name,
    lookId: state.player.lookId,
    partnerAttribute: state.partnerAttribute,
    skillElement: state.skillElement,
    objective: state.objective,
    level: state.player.level,
    xp: state.player.xp,
    partnerLevel: state.partnerLevel,
    bond: state.bond,
    evolutionFamilyExp: state.evolutionFamilyExp,
    evolutionSpeciesExp: state.evolutionSpeciesExp,
    evolutionTraining: state.evolutionTraining,
    evolutionTrainingPoints: state.evolutionTrainingPoints,
    evolutionHistory: state.evolutionHistory,
    digimonProgress: state.digimonProgress,
    partnerHp: state.partnerHp,
    regionIndex: state.regionIndex,
    defeated: state.defeated,
    x: state.player.x,
    y: state.player.y,
    worldDigimon: state.worldDigimon,
    storyClues: state.storyClues,
    fieldFavors: state.fieldFavors,
    storyStage: state.storyStage,
    campaignChapter: state.campaignChapter,
    campaignBosses: state.campaignBosses,
    masaruBriefingSeen: state.masaruBriefingSeen,
    masaruReports: state.masaruReports,
    endingChoice: state.endingChoice,
    endingSeen: state.endingSeen,
  })); } catch (_) {
    if (showToast) showToastMessage("No se pudo guardar en este navegador");
    return;
  }
  window.dsoAccount?.scheduleSave();
  if (showToast) showToastMessage("Progreso guardado");
}
window.dsoSaveProgress = () => saveProgress(false);

window.dsoUseItem = (itemId) => {
  if (itemId === "medpatch") {
    if (state.inCombat || state.partnerHp >= 100) return false;
    state.partnerHp = Math.min(100, state.partnerHp + 30);
    updateProgressUI(); saveProgress(false); showToastMessage("Parche aplicado · +30 HP"); return true;
  }
  if (itemId === "nano-cell") {
    if (!state.inCombat || state.combatBusy || state.energy >= 3) return false;
    state.energy = Math.min(3, state.energy + 1);
    updateCombatUI(); enemyTurn("Celda nano usada · +1 carga de datos."); return true;
  }
  if (itemId === "field-serum") {
    if (state.inCombat || state.partnerHp >= 100) return false;
    state.partnerHp = Math.min(100, state.partnerHp + 60);
    updateProgressUI(); saveProgress(false); showToastMessage("Suero de campo · +60 HP"); return true;
  }
  if (itemId === "bond-prism") {
    if (state.inCombat || state.bond >= 100) return false;
    state.bond = Math.min(100, state.bond + 15);
    updateProgressUI(); saveProgress(false); showToastMessage("Prisma de vínculo · +15 de vínculo"); return true;
  }
  if (itemId === "data-scanner") {
    if (state.inCombat || state.inHub) return false;
    const wild = nearestWorldDigimon(450);
    const species = wild && digimonRecord(spriteById.get(wild.spriteId));
    if (!species || window.dsoIsSpeciesOwned?.(species.id) || window.dsoHasSpeciesEgg?.(species.id)) return false;
    const result = window.dsoAwardDigimonScan?.(species);
    if (!result) return false;
    showToastMessage(`Escáner usado · ${result}`); return true;
  }
  if (itemId === "tracking-beacon") {
    if (state.inCombat || state.inHub) return false;
    const wild = nearestWorldDigimon(900);
    if (!wild) return false;
    state.mapWaypoint = { x: wild.x, y: wild.y };
    showToastMessage(`Baliza fijada · ${digimonDisplayName(spriteById.get(wild.spriteId))} marcado en el minimapa.`);
    return true;
  }
  if (itemId === "data-bomb") {
    if (!state.inCombat || state.combatBusy) return false;
    useDataBomb(); return true;
  }
  if (itemId === "data-stabilizer") {
    if (state.inCombat || state.inHub || state.regionIndex !== 0 || state.storyStage !== 2) return false;
    state.storyStage = 3;
    const boss = state.worldDigimon.find((item) => item.uid === "r0-4-breach-guardian");
    if (boss) { boss.isBoss = true; boss.respawnAt = 0; boss.behavior = "alert"; }
    ensureWorldDigimon(); updateMissionUI(); saveProgress(false);
    showToastMessage("Estabilizador activado · el guardián respondió a la señal."); return true;
  }
  return false;
};

async function useDataBomb() {
  state.combatBusy = true;
  setCombatActions(true);
  $("turnLabel").textContent = "OBJETO · BOMBA DE DATOS";
  $("combatLog").textContent = "El Tamer lanza una bomba de datos cargada con electricidad.";
  window.dsoSfx?.attackWindup("Eléctrico");
  animateOnce($("battlePartnerSprite"), "action");
  playCombatAnimation(state.partnerId, $("battlePartnerSprite"), "attack", 430);
  const matchup = calculateDamage(35, state.partnerAttribute, state.enemyAttribute,
    "Eléctrico", state.enemyWeakElement, state.enemyResistElement);
  const effect = launchAttackEffect(combatSprite("ally"), $("enemyVisual"), "Eléctrico", false, false, 35, matchup.combined);
  await Promise.all([effect, new Promise((resolve) => setTimeout(resolve, 240))]);
  if (!state.inCombat) return;
  window.dsoSfx?.attack("Eléctrico");
  animateOnce($("enemyVisual"), "damaged");
  playCombatAnimation(state.enemyId, $("enemyVisual"), "hurt", 400);
  const damage = matchup.damage;
  state.enemyHp = Math.max(0, state.enemyHp - damage);
  updateCombatUI();
  popDamage("enemy", damage);
  showCombatBadge($("enemyVisual"), matchup.combined, { element: "Eléctrico" });
  $("combatLog").textContent = `Bomba de datos · ${damage} de daño eléctrico${matchup.elemental > 1 ? " · debilidad explotada" : ""}.`;
  if (state.enemyHp <= 0) {
    $("turnLabel").textContent = "VICTORIA";
    await playDataAbsorption(); closeCombat(true, true);
  } else setTimeout(() => enemyTurn("El rival responde al ataque del objeto."), 400);
}

function updateProgressUI() {
  $("objectiveCount").textContent = Math.min(regions.length, state.objective);
  // The 7-rift counter is campaign-wide; during the first chapter the card shows only that chapter's goal.
  const campaignRow = $("objectiveCount").closest(".objective");
  if (campaignRow) campaignRow.hidden = state.storyStage < 5;
  $("tamerLevel").textContent = state.player.level;
  $("partnerLevel").textContent = `LV. ${state.partnerLevel}`;
  const xpNeeded = state.player.level * 50;
  $("expBar").style.width = `${Math.min(100, state.player.xp / xpNeeded * 100)}%`;
  $("hpBar").style.width = `${state.partnerHp}%`;
  $("partnerHpText").textContent = `${state.partnerHp} / 100`;
  window.dispatchEvent(new CustomEvent("dso-progress-updated", { detail: window.dsoProgressSnapshot() }));
}

window.dsoProgressSnapshot = () => ({
  objective: state.objective,
  level: state.player.level,
  partnerLevel: state.partnerLevel,
  bond: state.bond,
  partnerSpeciesId: digimonRecord(sprites.find((item) => item.id === state.partnerId))?.id || "",
  partnerStats: { ...(state.partnerStats || {}) },
  evolutionTrainingPoints: state.evolutionTrainingPoints,
  evolutionFamilyExp: { ...state.evolutionFamilyExp },
  evolutionSpeciesExp: { ...state.evolutionSpeciesExp },
  defeated: [...state.defeated],
  storyClues: [...state.storyClues],
  fieldFavors: state.fieldFavors.map((favor) => favor ? { ...favor } : null),
  storyStage: state.storyStage,
  campaignChapter: state.campaignChapter,
  campaignBosses: [...state.campaignBosses],
  masaruBriefingSeen: state.masaruBriefingSeen,
  masaruReports: [...state.masaruReports],
  endingChoice: state.endingChoice,
  endingSeen: state.endingSeen,
  partner: $("partnerName")?.textContent || "Digimon compañero",
  tamer: state.player.name,
});
window.dsoCampaignEvidenceId = (index) => CAMPAIGN_EVIDENCE_IDS[index] || "";
window.dsoChooseEnding = (choice) => {
  if (state.campaignChapter < regions.length || !["recalibrate", "seal"].includes(choice)) return false;
  state.endingChoice = choice;
  state.endingSeen = false;
  saveProgress(false);
  window.dispatchEvent(new Event("dso-progress-updated"));
  return true;
};
window.dsoMarkEndingSeen = () => { state.endingSeen = true; saveProgress(false); };

const EVOLUTION_DATA = window.DSO_EVOLUTION_DATA || { standardRoutes: [], armorRoutes: [], stageById: {} };
const EVOLUTION_STAT_LABELS = { atk: "ATQ", def: "DEF", spi: "ESP", spd: "VEL" };
// Fórmula única de stat del compañero: base × entrenamiento % + equipo. La usa el combate y la vista del gimnasio.
function partnerStatAt(baseStats, gear, key, trainingPercent) {
  return Math.round((baseStats[key] || 0) * (1 + (Number(trainingPercent) || 0) / 100)) + (gear[key] || 0);
}
const EVOLUTION_FAMILY_LABELS = { DRAGON: "Dragón", BEAST: "Bestia", AQUAN: "Acuática", BIRD: "Ave", INSECTPLANT: "Insecto/Planta", MACHINE: "Máquina", DARK: "Oscuridad", HOLY: "Sagrada" };
const EVOLUTION_CONDITION_LABELS = {
  LEVEL: "Nivel", "ATK STAT": "ATQ", "DEF STAT": "DEF", "SPIRIT STAT": "ESP", "SPEED STAT": "VEL",
  "APTITUDE STAT": "Aptitud", "FRIENDSHIP % STAT": "Vínculo", "SPECIES EXP": "EXP de especie",
  "BEFRIENDED DIGIMON ID": "Compañero registrado", "DIGIMON ID IN PARTY": "Digimon en el roster",
};
// Caps EXP requirements at the target stage's limit (database/digimon_evolutions.json → expCapByStage).
// Only EXP conditions are capped; the ROM value stays in the data file as reference.
function capEvolutionCondition(condition, cap) {
  if (!cap || !String(condition?.type || "").endsWith(" EXP") || Number(condition.value) <= cap) return condition;
  return { ...condition, value: cap };
}
function evolutionRequirement(condition, currentSpecies) {
  const value = Number(condition.value) || 0;
  if (condition.type === "LEVEL") return { label: `Nivel ${value}`, current: state.partnerLevel, target: value, met: state.partnerLevel >= value };
  if (["ATK STAT", "DEF STAT", "SPIRIT STAT", "SPEED STAT"].includes(condition.type)) {
    const stat = { "ATK STAT": "atk", "DEF STAT": "def", "SPIRIT STAT": "spi", "SPEED STAT": "spd" }[condition.type];
    const current = state.partnerStats?.[stat] || 0;
    return { label: `${EVOLUTION_CONDITION_LABELS[condition.type]} ${value}`, current, target: value, met: current >= value };
  }
  if (condition.type === "APTITUDE STAT") {
    const current = currentSpecies?.aptitude || 0;
    return { label: `Aptitud ${value}`, current, target: value, met: current >= value };
  }
  if (condition.type === "FRIENDSHIP % STAT") return { label: `Vínculo ${value}%`, current: state.bond, target: value, met: state.bond >= value };
  if (condition.type.endsWith(" EXP") && condition.type !== "SPECIES EXP") {
    const family = condition.type.replace(/ EXP$/, "");
    const current = Number(state.evolutionFamilyExp[family]) || 0;
    return { label: `EXP ${EVOLUTION_FAMILY_LABELS[family] || family} ${value}`, current, target: value, met: current >= value };
  }
  if (condition.type === "SPECIES EXP") {
    const current = Number(state.evolutionSpeciesExp[currentSpecies?.id]) || 0;
    return { label: `EXP de especie ${value}`, current, target: value, met: current >= value };
  }
  if (["BEFRIENDED DIGIMON ID", "DIGIMON ID IN PARTY"].includes(condition.type)) {
    const requiredId = `dwds-${String(value).padStart(3, "0")}`;
    const required = [...(window.digimonCatalog?.values?.() || [])].find((entry) => entry.id === requiredId);
    const met = Boolean(required && window.dsoIsSpeciesOwned?.(requiredId));
    return { label: `${EVOLUTION_CONDITION_LABELS[condition.type]}: ${required?.name || `#${value}`}`, current: met ? 1 : 0, target: 1, met };
  }
  if (condition.type === "HAS ITEM ID") {
    const itemId = `rom-evolution-item-${value}`;
    const current = window.dsoGetItemAmount?.(itemId) || 0;
    return { label: `Objeto de evolución ${value}`, current, target: 1, met: current > 0, itemId };
  }
  return { label: `${condition.type} ${value} · requisito no disponible`, current: 0, target: value, met: false, unsupported: true };
}
window.dsoEvolutionSnapshot = () => {
  const species = digimonRecord(sprites.find((item) => item.id === state.partnerId));
  const speciesId = species?.id || (species?.sourceId ? `dwds-${String(species.sourceId).padStart(3, "0")}` : "");
  const routes = [...(EVOLUTION_DATA.standardRoutes || []), ...(EVOLUTION_DATA.armorRoutes || [])]
    .filter((route) => route.from === speciesId || Number(String(route.from).split("-").at(-1)) === Number(species?.sourceId));
  const options = routes.map((route) => {
    const target = [...(window.digimonCatalog?.values?.() || [])].find((item) => item.id === route.to);
    const sprite = target && sprites.find((item) => hasCombatClips(item) && item.sourceIndex === target.sourceIndex);
    const expCap = EVOLUTION_DATA.expCapByStage?.[route.toStage];
    const reqs = (route.conditions || []).map((condition) => evolutionRequirement(capEvolutionCondition(condition, expCap), species));
    if (route.itemId) {
      const item = EVOLUTION_DATA.armorItems.find((entry) => entry.itemId === route.itemId);
      const itemId = item?.id || `armor-egg-${route.itemId}`;
      const amount = window.dsoGetItemAmount?.(itemId) || 0;
      reqs.unshift({ label: `${item?.name || "Digiegg de armadura"} ×1`, current: amount, target: 1, met: amount > 0, itemId });
    }
    return {
      routeId: route.id, type: route.itemId ? "armor" : "standard", name: target?.name || route.to,
      speciesId: route.to, spriteId: sprite?.id, fromStage: route.fromStage, toStage: route.toStage,
      reqs, ready: reqs.every((requirement) => requirement.met) && Boolean(sprite),
    };
  });
  return {
    current: species?.name || "Compañero", stage: EVOLUTION_DATA.stageById?.[species?.sourceId]
      || EVOLUTION_DATA.stageById?.[String(species?.sourceId)] || "—", options,
    catalogReady: (EVOLUTION_DATA.standardRoutes?.length || 0) > 0,
    trainingPoints: state.evolutionTrainingPoints, stats: { ...state.partnerStats }, training: { ...state.evolutionTraining },
    gymBase: { ...(species?.stats || { atk: 42, def: 38, spd: 46 }) }, gymGear: { ...(window.dsoGetEquipmentBonuses?.() || {}) },
    gymNext: Object.fromEntries(Object.keys(EVOLUTION_STAT_LABELS).map((key) => [key, partnerStatAt(species?.stats || { atk: 42, def: 38, spd: 46 }, window.dsoGetEquipmentBonuses?.() || {}, key, Math.min(200, (state.evolutionTraining[key] || 0) + 1))])),
    familyExp: { ...state.evolutionFamilyExp }, speciesExp: Number(state.evolutionSpeciesExp[species?.id]) || 0,
  };
};
window.dsoAllocateEvolutionStat = (stat, amount = 1) => {
  if (!(stat in EVOLUTION_STAT_LABELS)) return false;
  const spend = Math.max(0, Math.min(Math.floor(Number(amount) || 1), state.evolutionTrainingPoints, 200 - state.evolutionTraining[stat]));
  if (spend < 1) return false;
  state.evolutionTraining[stat] += spend;
  state.evolutionTrainingPoints -= spend;
  setPartner(state.partnerId); updateProgressUI(); saveProgress(false);
  window.dispatchEvent(new Event("dso-progress-updated"));
  return true;
};
window.dsoEvolvePartner = (routeId) => {
  const option = window.dsoEvolutionSnapshot().options.find((item) => item.routeId === routeId);
  if (!option?.ready) return false;
  const sprite = sprites.find((item) => item.id === option.spriteId);
  const itemCost = option.reqs.find((requirement) => requirement.itemId)?.itemId;
  if (!sprite || (itemCost && !window.dsoConsumeMaterials?.({ [itemCost]: 1 }))) return false;
  const oldSpeciesId = window.dsoProgressSnapshot().partnerSpeciesId;
  const oldSpecies = window.dsoEvolutionSnapshot().current;
  saveEvolutionProfile(oldSpeciesId);
  const activeProfile = state.digimonProgress[oldSpeciesId];
  if (activeProfile) state.digimonProgress[option.speciesId] = {
    ...activeProfile, familyExp: { ...activeProfile.familyExp }, training: { ...activeProfile.training }, speciesExp: 0,
  };
  if (!window.dsoGrantEvolutionSpecies?.(option.speciesId)) return false;
  state.evolutionHistory.push({ from: oldSpecies, to: option.name, route: option.type, at: Date.now() });
  state.evolutionHistory = state.evolutionHistory.slice(-100);
  setPartner(sprite.id);
  updateProgressUI(); saveProgress(false);
  window.dispatchEvent(new Event("dso-progress-updated"));
  showToastMessage(`${option.name} · ¡Digievolución completada!`);
  return true;
};

function updateCombatUI() {
  $("enemyHpBar").style.width = `${state.enemyHp / state.enemyMaxHp * 100}%`;
  $("combatHpBar").style.width = `${state.partnerHp}%`;
  $("enemyHpText").textContent = `${state.enemyHp} / ${state.enemyMaxHp} HP`;
  $("combatHpText").textContent = `${state.partnerHp} / 100 HP`;
  $("energyBar").style.width = `${state.energy / 3 * 100}%`;
  $("energyValue").textContent = `${String(state.energy).padStart(2, "0")} / 03`;
  if (state.inCombat && !state.combatBusy) setCombatActions(false);
}

function showToastMessage(text) {
  clearTimeout(saveToastTimer);
  const toast = $("toast");
  toast.textContent = text;
  toast.classList.add("visible");
  saveToastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
}

function seeded(value) {
  let t = Math.imul(value ^ 0x4f1bbcdc, 0x45d9f3b);
  t = Math.imul(t ^ (t >>> 16), 0x45d9f3b);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}

function createDecoration() {
  deco = [];
  if (state.inHub || regions[state.regionIndex]?.sceneArt) return;
  const seedOffset = state.regionIndex * 7919;
  const portal = regions[state.regionIndex].portal;
  for (let i = 0; i < 220; i += 1) {
    const x = 3 + seeded(i * 41 + seedOffset) * (MAP_COLS - 6);
    const y = 3 + seeded(i * 73 + seedOffset + 7) * (MAP_ROWS - 6);
    if (Math.hypot(x - 40, y - 23) < 8 || Math.hypot(x - portal.x, y - portal.y) < 5
      || Math.hypot(x - portal.arrivalX, y - portal.arrivalY) < 4.5
      || Math.hypot(x - 32, y - 16) < 4.5 || Math.hypot(x - 47, y - 18) < 4.5) continue;
    const roll = seeded(i * 29 + seedOffset);
    const type = regions[state.regionIndex].kind === "ruins" ? (roll > .72 ? "rock" : "ruin")
      : regions[state.regionIndex].kind === "corrupt" ? (roll > .75 ? "crystal" : roll > .32 ? "spore" : "tree")
      : regions[state.regionIndex].kind === "harbor" ? (roll > .68 ? "rock" : roll > .3 ? "dock" : "beacon")
          : regions[state.regionIndex].kind === "city" ? (roll > .78 ? "beacon" : roll > .42 ? "ruin" : "tree")
          : roll > .56 ? "tree" : roll > .32 ? "rock" : "flower";
    const detailedType = seeded(i * 67 + seedOffset + 13) < .09 ? "grass" : type;
    deco.push({ x: x * TILE + 16, y: y * TILE + 16, scale: .7 + seeded(i * 19 + seedOffset) * .65, type: detailedType });
  }
}

function pointSegmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function onPath(x, y) {
  const zone = regions[state.regionIndex].kind;
  const segments = zone === "ruins"
    ? [[40, 7, 40, 45], [17, 25, 63, 25], [27, 12, 40, 25], [53, 25, 64, 39]]
    : zone === "corrupt"
      ? [[40, 8, 42, 19], [42, 19, 31, 28], [31, 28, 38, 38], [38, 38, 53, 44], [42, 19, 55, 14]]
      : zone === "city"
        ? [[40, 7, 40, 45], [17, 25, 63, 25], [25, 12, 40, 25], [40, 25, 56, 40]]
      : zone === "harbor"
        ? [[40, 7, 40, 46], [26, 16, 54, 16], [22, 32, 40, 32], [40, 39, 58, 39]]
        : [[40, 8, 40, 22], [40, 22, 50, 30], [40, 22, 30, 27], [40, 22, 28, 15], [40, 22, 49, 17]];
  const radius = zone === "ruins" || zone === "harbor" || zone === "city" ? 1.9 : 1.45;
  return segments.some(([ax, ay, bx, by]) => pointSegmentDistance(x / TILE, y / TILE, ax, ay, bx, by) < radius);
}

function isClearing(x, y) {
  return Math.hypot(x / TILE - 40, y / TILE - 22) < 7.8;
}

function hubLocalPoint(x, y, map = HUB_TOWN) {
  return { x: (x - map.x) / HUB_SCALE, y: (y - map.y) / HUB_SCALE };
}

function hubWalkable(x, y) {
  if (state.interiorIndex >= 0) {
    const room = hubLocalPoint(x, y, HUB_INTERIOR_MAP);
    const mask = HUB_INTERIOR_WALK_MASK_PIXELS[state.interiorIndex];
    if (mask) {
      return [[0,0],[-3,1],[3,1],[0,4]].every(([dx,dy]) => {
        const px = Math.floor(room.x + dx), py = Math.floor(room.y + dy);
        if (px < 0 || py < 0 || px >= mask.width || py >= mask.height) return false;
        return mask.data[(py * mask.width + px) * 4] > 127;
      });
    }
    return room.x > 72 && room.x < 710 && room.y > 68 && room.y < 340;
  }
  if (!HUB_WALK_MASK_PIXELS) return false;
  const town = hubLocalPoint(x, y, HUB_TOWN);
  const footprint = [[0,0],[-3,1],[3,1],[0,4]];
  return footprint.every(([dx,dy]) => {
    const px = Math.floor(town.x + dx), py = Math.floor(town.y + dy);
    if (px < 0 || py < 0 || px >= HUB_WALK_MASK_WIDTH || py >= HUB_WALK_MASK_HEIGHT) return false;
    return HUB_WALK_MASK_PIXELS[(py * HUB_WALK_MASK_WIDTH + px) * 4] > 0;
  });
}

function hubWalkPathClear(x, y, dx, dy) {
  const distance = Math.hypot(dx, dy);
  const samples = Math.max(1, Math.ceil(distance / 1.25));
  for (let index = 1; index <= samples; index += 1) {
    const fraction = index / samples;
    if (!hubWalkable(x + dx * fraction, y + dy * fraction)) return false;
  }
  return true;
}

function hubBridgeMovement(x, y, dx, dy) {
  const distance = Math.hypot(dx, dy);
  if (!distance) return null;
  const angle = Math.atan2(dy, dx);
  const offsets = [0];
  for (let degrees = 7.5; degrees <= 82.5; degrees += 7.5) offsets.push(degrees * Math.PI / 180, -degrees * Math.PI / 180);
  for (const fraction of [1, .7, .45]) {
    for (const offset of offsets) {
      const vx = Math.cos(angle + offset), vy = Math.sin(angle + offset);
      const nextX = x + vx * distance * fraction, nextY = y + vy * distance * fraction;
      if (!hubWalkPathClear(x, y, vx * distance * fraction, vy * distance * fraction)) continue;
      return {
        x: nextX, y: nextY,
        direction: Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? "left" : "right") : (vy < 0 ? "up" : "down"),
      };
    }
  }
  return null;
}

function drawHubGround(cameraX, cameraY, width, height, now) {
  if (state.interiorIndex >= 0) {
    ctx.fillStyle = "#07131c"; ctx.fillRect(0, 0, width, height);
    const room = HUB_INTERIOR_IMAGES[state.interiorIndex];
    if (room?.complete && room.naturalWidth) ctx.drawImage(room, HUB_INTERIOR_MAP.x - cameraX, HUB_INTERIOR_MAP.y - cameraY, HUB_INTERIOR_MAP.width, HUB_INTERIOR_MAP.height);
    return;
  }
  ctx.fillStyle = "#168cba"; ctx.fillRect(0, 0, width, height);
  const ground = HUB_TOWN_GROUND_IMAGE.complete && HUB_TOWN_GROUND_IMAGE.naturalWidth
    ? HUB_TOWN_GROUND_IMAGE : HUB_TOWN_IMAGE;
  if (ground.complete && ground.naturalWidth) ctx.drawImage(ground, HUB_TOWN.x - cameraX, HUB_TOWN.y - cameraY, HUB_TOWN.width, HUB_TOWN.height);
  else { ctx.fillStyle = "#0d2830"; ctx.fillRect(HUB_TOWN.x - cameraX, HUB_TOWN.y - cameraY, HUB_TOWN.width, HUB_TOWN.height); }
}

function drawHubForeground(cameraX, cameraY) {
  if (!state.inHub || state.interiorIndex >= 0
    || !HUB_TOWN_GROUND_IMAGE.complete || !HUB_TOWN_GROUND_IMAGE.naturalWidth
    || !HUB_TOWN_FOREGROUND_IMAGE.complete || !HUB_TOWN_FOREGROUND_IMAGE.naturalWidth) return;
  ctx.drawImage(HUB_TOWN_FOREGROUND_IMAGE, HUB_TOWN.x - cameraX, HUB_TOWN.y - cameraY, HUB_TOWN.width, HUB_TOWN.height);
}

function drawFieldForeground(cameraX, cameraY) {
  if (state.inHub) return;
  const foreground = FIELD_SCENE_FILES[state.regionIndex]?.foreground;
  if (foreground?.complete && foreground.naturalWidth) ctx.drawImage(foreground, -cameraX, -cameraY, MAP_WIDTH, MAP_HEIGHT);
}

function drawHubCollisionDebug(cameraX, cameraY) {
  if (!showHubCollisionDebug || !state.inHub || state.interiorIndex >= 0) return;
  if (!HUB_WALK_MASK_IMAGE.complete || !HUB_WALK_MASK_IMAGE.naturalWidth) return;
  ctx.save();
  ctx.globalAlpha = .58;
  ctx.drawImage(HUB_WALK_MASK_IMAGE, HUB_TOWN.x - cameraX, HUB_TOWN.y - cameraY, HUB_TOWN.width, HUB_TOWN.height);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(5,12,9,.88)"; ctx.fillRect(12,12,232,28);
  ctx.fillStyle = "#eaf5dc"; ctx.font = "10px monospace"; ctx.textAlign = "left";
  ctx.fillText("BLANCO: RECORRIDO TRANSITABLE",20,30);
  ctx.fillStyle = "#fff277";
  ctx.beginPath(); ctx.arc(state.player.x - cameraX, state.player.y - cameraY, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHubTrain(now, cameraX, cameraY) {
  const x = HUB_TRAIN.x - cameraX, y = HUB_TRAIN.y - cameraY;
  const pulse = .5 + Math.sin(now / 520) * .5;
  ctx.fillStyle = `rgba(94,246,228,${.12 + pulse * .19})`;
  ctx.beginPath(); ctx.ellipse(x, y, 34, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(183,255,240,${.42 + pulse * .38})`; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(x, y, 27 + pulse * 3, 12 + pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "rgba(8,25,34,.78)"; ctx.fillRect(x - 65, y + 27, 130, 14);
  ctx.fillStyle = "#bff8ec"; ctx.font = "bold 8px monospace"; ctx.textAlign = "center";
  ctx.fillText("E · ANDÉN DE RUTAS", x, y + 37);
}

const MASARU_ROUTE = [{ x: 1240, y: 600 }, { x: 1200, y: 600 }, { x: 1120, y: 640 }, { x: 1056, y: 680 }];

function masaruRoutePoseAt(now, chapter) {
  const legDuration = 2300, pauseDuration = 850, segmentDuration = legDuration + pauseDuration;
  const offset = (chapter % MASARU_ROUTE.length) * segmentDuration;
  const time = ((now + offset) % (MASARU_ROUTE.length * segmentDuration) + MASARU_ROUTE.length * segmentDuration)
    % (MASARU_ROUTE.length * segmentDuration);
  const segment = Math.floor(time / segmentDuration);
  const phase = time - segment * segmentDuration;
  const from = MASARU_ROUTE[segment];
  const to = MASARU_ROUTE[(segment + 1) % MASARU_ROUTE.length];
  const moving = phase < legDuration;
  const t = moving ? Math.min(1, phase / legDuration) : 1;
  const eased = t * t * (3 - 2 * t);
  const dx = to.x - from.x, dy = to.y - from.y;
  return {
    x: from.x + dx * eased,
    y: from.y + dy * eased,
    moving,
    direction: moving ? Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down")
      : segment === 2 ? "left" : "down",
    scanning: !moving,
  };
}

function masaruWorldPose(now) {
  if (state.dialogueEntityUid === "hub:Daimon Masaru" && state.masaruActorPosition) {
    return { ...state.masaruActorPosition, moving: false, scanning: false };
  }
  const chapter = masaruCurrentChapter();
  const pose = masaruRoutePoseAt(now, chapter);
  state.masaruActorPosition = { ...pose };
  return pose;
}

function drawHubBuildings(cameraX, cameraY, now) {
  const drawNameplate = (x, y, text, color = "#efe5bf") => {
    const sx = x - cameraX, sy = y - cameraY;
    ctx.font = "bold 8px monospace"; ctx.textAlign = "center";
    const width = Math.min(154, ctx.measureText(text).width + 18);
    ctx.fillStyle = "rgba(7,17,18,.84)"; ctx.fillRect(sx - width / 2, sy - 11, width, 16);
    ctx.fillStyle = color; ctx.fillText(text, sx, sy);
  };
  if (state.interiorIndex >= 0) {
    const inside = state.interiorIndex === 1;
    drawNameplate(HUB_INTERIOR_MAP.x + 382 * HUB_SCALE, HUB_INTERIOR_MAP.y + 82 * HUB_SCALE,
      inside ? "TALLER · ARMAS Y ARMADURAS" : "CASA COMUNAL · SERVICIOS DE TAMER", "#d3f3e6");
    const npc = inside
      ? { name: "KAI · ARMERO", lookId: "npc-fila-b-04", x: 490, y: 150 }
      : { name: "NARA · ENCARGADA", lookId: "npc-fila-a-08", x: 530, y: 155 };
    drawTamer(HUB_INTERIOR_MAP.x + npc.x * HUB_SCALE, HUB_INTERIOR_MAP.y + npc.y * HUB_SCALE,
      npc.name, "#91d6cc", cameraX, cameraY, { lookId: npc.lookId, direction: "down", moving: false });
    return;
  }
  const town = [
    { name: "MIRA · GUÍA", lookId: "npc-fila-a-01", x: 304, y: 368 },
    { name: "NARA · VECINA", lookId: "npc-fila-a-08", x: 256, y: 384 },
    { name: "IRIS · ANALISTA", lookId: "npc-fila-a-03", x: 576, y: 208 },
    { name: "TARO · HERRERO", lookId: "npc-fila-b-04", x: 896, y: 432 },
  ];
  const masaru = masaruWorldPose(now);
  const irisLink = Math.hypot(masaru.x - town[2].x, masaru.y - town[2].y) < 55 && masaru.scanning;
  for (let i = 0; i < town.length; i += 1) {
    const npc = town[i], bob = Math.sin(now / 720 + i * 2) * 3;
    const x = HUB_TOWN.x + npc.x * HUB_SCALE, y = HUB_TOWN.y + (npc.y + bob) * HUB_SCALE;
    const labelOffsetX = i === 0 ? 25 : i === 1 ? -25 : i === 3 ? -18 : 0;
    const direction = i === 2 && irisLink ? (masaru.x >= npc.x ? "right" : "left") : "down";
    drawTamer(x, y, npc.name, "#8fe0d5", cameraX, cameraY,
      { lookId: npc.lookId, direction, moving: false, labelOffsetX });
  }
  const masaruX = HUB_TOWN.x + masaru.x * HUB_SCALE, masaruY = HUB_TOWN.y + masaru.y * HUB_SCALE;
  const facing = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[masaru.direction] || [0, 1];
  const agumonX = masaruX - facing[0] * 28 + facing[1] * 8 - cameraX;
  const agumonY = masaruY - facing[1] * 28 - facing[0] * 8 - cameraY;
  const agumonId = "digimon_world_dawn_battle_0025";
  drawDigimon(agumonId, agumonX, agumonY, 58, now, masaru.moving ? "walk" : "idle", "masaru-agumon");
  ctx.fillStyle = "rgba(7,17,18,.88)";
  ctx.fillRect(agumonX - 23, agumonY - 30, 46, 13);
  ctx.strokeStyle = "rgba(105,224,214,.62)"; ctx.lineWidth = 1;
  ctx.strokeRect(agumonX - 22.5, agumonY - 29.5, 45, 12);
  ctx.fillStyle = "#aaf5e4"; ctx.font = "bold 7px monospace"; ctx.textAlign = "center";
  ctx.fillText("AGUMON", agumonX, agumonY - 21);
  drawTamer(masaruX, masaruY, "DAIMON MASARU · TAMER", "#f0d68e", cameraX, cameraY,
    { lookId: "npc-fila-b-12", direction: masaru.direction, moving: masaru.moving, labelOffsetX: 18 });
  if (masaru.scanning && !state.dialogueOpen) {
    const pulse = .5 + Math.sin(now / 210) * .5;
    ctx.save();
    ctx.strokeStyle = `rgba(103,235,239,${.24 + pulse * .42})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(agumonX, agumonY + 3, 16 + pulse * 4, 6 + pulse * 2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(143,255,232,${.52 + pulse * .4})`;
    ctx.fillRect(agumonX - 1, agumonY - 12 - pulse * 3, 2, 5 + pulse * 3);
    ctx.restore();
  }
  if (irisLink && !state.dialogueOpen) {
    const irisX = HUB_TOWN.x + town[2].x * HUB_SCALE - cameraX;
    const irisY = HUB_TOWN.y + town[2].y * HUB_SCALE - cameraY - 34;
    const signalX = masaruX - cameraX;
    const signalY = masaruY - cameraY - 34;
    const pulse = (now % 900) / 900;
    ctx.save();
    ctx.strokeStyle = "rgba(101,226,221,.42)"; ctx.setLineDash([3, 5]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(irisX, irisY); ctx.lineTo(signalX, signalY); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = "#b4fff0";
    ctx.fillRect(irisX + (signalX - irisX) * pulse - 2, irisY + (signalY - irisY) * pulse - 2, 4, 4);
    ctx.restore();
  }
  drawNameplate(HUB_NAMEPLATE.x, HUB_NAMEPLATE.y, "CENTRO DE TAMERS", "#fff0c2");
}

function drawHubTravelRifts(cameraX, cameraY, now) {
  if (!state.inHub || !HUB_TEMPORAL_RIFT_IMAGE.complete || !HUB_TEMPORAL_RIFT_IMAGE.naturalWidth) return;
  const doors = state.interiorIndex >= 0
    ? [{ interior: state.interiorIndex, name: "PLAZA", x: HUB_INTERIOR_MAP.x + 390 * HUB_SCALE, y: HUB_INTERIOR_MAP.y + 330 * HUB_SCALE, exit: true }]
    : HUB_HOUSES;
  for (const house of doors) {
    const x = house.x - cameraX;
    const y = house.y - cameraY;
    const nearby = distanceTo(house.x, house.y) < 126;
    const pulse = .5 + Math.sin(now / 420 + house.interior * 1.7) * .5;
    const hue = house.interior === 1 ? "hue-rotate(118deg) saturate(1.25)" : "none";
    ctx.save();
    ctx.globalAlpha = .28 + pulse * .16;
    ctx.fillStyle = house.interior === 1 ? "#ffbf6b" : "#69f5e2";
    ctx.beginPath(); ctx.ellipse(x, y - 1, 25 + pulse * 3, 7 + pulse, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.filter = hue;
    ctx.drawImage(HUB_TEMPORAL_RIFT_IMAGE, x - 25, y - 60, 50, 60);
    ctx.filter = "none";
    const rune = house.interior === 1 ? "255,190,101" : "105,245,226";
    for (let i = 0; i < 4; i += 1) {
      const phase = (now / (760 + i * 90) + i * .25 + house.interior * .3) % 1;
      const side = i % 2 ? 1 : -1;
      const sx = x + side * (18 + Math.sin(now / 500 + i) * 4);
      const sy = y - 9 - phase * 47;
      ctx.fillStyle = `rgba(${rune},${.35 + (1 - phase) * .5})`;
      ctx.fillRect(Math.round(sx), Math.round(sy), i % 2 ? 2 : 3, i % 2 ? 3 : 2);
    }
    const rawLabel = house.exit ? (nearby ? "E · VOLVER A LA PLAZA" : "TP · PLAZA CENTRAL")
      : nearby ? `E · TP ${house.interior === 1 ? "TALLER" : "ARCHIVO"}`
        : house.interior === 1 ? "TP · TALLER DE EQUIPO" : "TP · ARCHIVO DE TAMERS";
    const label = window.dsoT?.(rawLabel) || rawLabel;
    ctx.font = "bold 7px monospace"; ctx.textAlign = "center";
    const labelWidth = Math.min(170, ctx.measureText(label).width + 12);
    ctx.fillStyle = "rgba(7,17,18,.9)"; ctx.fillRect(x - labelWidth / 2, y - 73, labelWidth, 13);
    ctx.fillStyle = nearby ? "#f5f4c6" : house.interior === 1 ? "#ffd69a" : "#a7fff1";
    ctx.fillText(label, x, y - 64);
    ctx.restore();
  }
}

function hubAreaName() {
  if (state.interiorIndex === 0) return "Casa comunal de Tamers";
  if (state.interiorIndex === 1) return "Taller de equipo";
  if (distanceTo(HUB_TRAIN.x, HUB_TRAIN.y) < 210) return "Andén de rutas";
  if (distanceTo(HUB_NAMEPLATE.x, HUB_NAMEPLATE.y) < 250) return "Centro de Tamers";
  return "Muelle central";
}

function updateHubLocationUI() {
  const label = hubAreaName();
  $("zoneLabel").textContent = label;
  $("zoneName").textContent = label;
  $("worldStatus").textContent = state.interiorIndex >= 0 ? "ZONA SEGURA · SIN COMBATE" : "NEXO CENTRAL · TAMERS CONECTADOS";
  const button = $("trainBoardButton"); if (button) button.hidden = !state.inHub || state.interiorIndex >= 0;
}

function meadowRiverY(x) {
  return 36 * TILE + Math.sin(x / 185) * 17 + Math.sin(x / 73) * 6;
}

function drawMeadowRiver(cameraX, cameraY, now) {
  const start = Math.max(0, cameraX - TILE), end = Math.min(MAP_WIDTH, cameraX + canvas.clientWidth / worldZoom + TILE);
  const drawBank = (offset, color, width) => {
    ctx.beginPath();
    for (let x = start; x <= end; x += 12) {
      const y = meadowRiverY(x) + offset - cameraY;
      if (x === start) ctx.moveTo(x - cameraX, y); else ctx.lineTo(x - cameraX, y);
    }
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.stroke();
  };
  drawBank(0, "#203c37", 56);
  drawBank(0, "#287b7a", 42);
  drawBank(-21, "rgba(182,215,132,.45)", 3);
  drawBank(21, "rgba(182,215,132,.36)", 3);
  drawBank(-7, "rgba(123,235,222,.35)", 2);
  const wave = Math.floor(now / 240) % 42;
  for (let x = start - 42 + wave; x < end; x += 84) {
    const y = meadowRiverY(x) - cameraY;
    ctx.fillStyle = "rgba(181,247,219,.53)";
    ctx.fillRect(x - cameraX, y - 8, 12, 2);
    ctx.fillRect(x - cameraX + 22, y + 4, 8, 2);
  }
  // Three timber crossings turn the river into a readable route landmark.
  for (const tileX of [22, 40, 61]) {
    const x = tileX * TILE - cameraX, y = meadowRiverY(tileX * TILE) - cameraY;
    ctx.fillStyle = "rgba(9,23,19,.48)"; ctx.fillRect(x - 23, y - 39, 48, 80);
    ctx.fillStyle = "#554a32"; ctx.fillRect(x - 20, y - 38, 40, 76);
    ctx.fillStyle = "#a38a56"; ctx.fillRect(x - 17, y - 36, 34, 72);
    ctx.fillStyle = "rgba(45,54,39,.58)";
    for (let plank = -31; plank <= 31; plank += 9) ctx.fillRect(x - 17, y + plank, 34, 2);
    ctx.fillStyle = "#65583b"; ctx.fillRect(x - 24, y - 39, 4, 78); ctx.fillRect(x + 20, y - 39, 4, 78);
  }
}

function drawTerrain(cameraX, cameraY, width, height, now) {
  if (state.inHub) { drawHubGround(cameraX, cameraY, width, height, now); return; }
  const palette = regions[state.regionIndex];
  const customMap = FIELD_SCENE_FILES[state.regionIndex]?.ground;
  if (customMap?.complete && customMap.naturalWidth) {
    ctx.fillStyle = palette.dark; ctx.fillRect(0, 0, width, height);
    ctx.drawImage(customMap, -cameraX, -cameraY, MAP_WIDTH, MAP_HEIGHT);
    return;
  }
  const minX = Math.max(0, Math.floor(cameraX / TILE) - 1);
  const minY = Math.max(0, Math.floor(cameraY / TILE) - 1);
  const maxX = Math.min(MAP_COLS, Math.ceil((cameraX + width) / TILE) + 1);
  const maxY = Math.min(MAP_ROWS, Math.ceil((cameraY + height) / TILE) + 1);
  ctx.fillStyle = palette.dark;
  ctx.fillRect(0, 0, width, height);
  for (let y = minY; y < maxY; y += 1) {
    for (let x = minX; x < maxX; x += 1) {
      const wx = x * TILE;
      const wy = y * TILE;
      const path = onPath(wx + TILE / 2, wy + TILE / 2);
      const clearing = isClearing(wx + TILE / 2, wy + TILE / 2);
      const variation = seeded(x * 117 + y * 919 + state.regionIndex * 337);
      const harborWater = palette.kind === "harbor" && (y < 4 || x < 3 || x > MAP_COLS - 4);
      const meadowWater = palette.kind === "meadow" && Math.abs(wy + TILE / 2 - meadowRiverY(wx + TILE / 2)) < 28;
      ctx.fillStyle = (harborWater || meadowWater) ? (meadowWater ? "#287b7a" : "#244b53") : path ? palette.path : variation > .68 ? palette.light : palette.base;
      ctx.fillRect(wx - cameraX, wy - cameraY, TILE, TILE);
      if (!harborWater && !meadowWater) {
        const surface = path ? TERRAIN_PATH_SURFACE[palette.kind] : TERRAIN_GROUND_SURFACE[palette.kind];
        const tiles = TERRAIN_TILES[surface] || [];
        const tile = tiles[Math.floor(seeded(x * 31 + y * 17 + state.regionIndex * 5) * tiles.length)];
        const floor = tile?.complete && tile.naturalWidth ? tile : (path ? null : ZONE_ART[`ground-${palette.kind}-${variation > .5 ? 1 : 2}`]);
        if (floor?.complete && floor.naturalWidth) {
          ctx.save();
          ctx.translate(wx - cameraX + TILE / 2, wy - cameraY + TILE / 2);
          ctx.rotate(Math.floor(variation * 4) * Math.PI / 2);
          if (variation > .5) ctx.scale(-1, 1);
          ctx.drawImage(floor, -TILE / 2, -TILE / 2, TILE, TILE);
          // Armoniza el tile con el color de la región para que no se vea como un mosaico de contraste alto.
          ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = .42; ctx.fillStyle = palette.base;
          ctx.fillRect(-TILE / 2, -TILE / 2, TILE, TILE);
          ctx.restore();
          if (!path && palette.kind === "corrupt") { ctx.fillStyle = "rgba(18,28,36,.36)"; ctx.fillRect(wx - cameraX, wy - cameraY, TILE, TILE); }
        }
      }

      if (harborWater) {
        ctx.fillStyle = "rgba(118,211,205,.22)";
        ctx.fillRect(wx - cameraX + 5 + variation * 14, wy - cameraY + 8, 7, 2);
        ctx.fillRect(wx - cameraX + 18, wy - cameraY + 22 + variation * 5, 9, 1);
      } else if (path) {
        ctx.fillStyle = variation > .54 ? "rgba(238,224,180,.12)" : "rgba(23,33,29,.12)";
        ctx.fillRect(wx - cameraX + 5 + variation * 10, wy - cameraY + 6, 3, 3);
        ctx.fillRect(wx - cameraX + 20, wy - cameraY + 19 + variation * 5, 4, 2);
        if (palette.kind === "ruins" && variation > .65) {
          ctx.fillStyle = "rgba(26,42,44,.32)";
          ctx.fillRect(wx - cameraX + 3, wy - cameraY + 3, 1, 25);
          ctx.fillRect(wx - cameraX + 3, wy - cameraY + 27, 25, 1);
        }
      } else if (!clearing) {
        ctx.fillStyle = variation > .5 ? "rgba(177,219,109,.22)" : "rgba(12,34,27,.19)";
        ctx.fillRect(wx - cameraX + 6 + variation * 12, wy - cameraY + 8 + (variation * 7), 2, 5);
        ctx.fillRect(wx - cameraX + 23, wy - cameraY + 22, 3, 2);
      } else {
        ctx.fillStyle = "rgba(205,224,175,.10)";
        ctx.fillRect(wx - cameraX + 7, wy - cameraY + 7, 2, 2);
      }
    }
  }

  const wave = Math.floor(now / 280) % TILE;
  if (palette.kind === "meadow") {
    drawMeadowRiver(cameraX, cameraY, now);
  } else if (palette.kind === "corrupt") {
    for (const [px, py, rx, ry] of [[18, 16, 4.5, 2.7], [63, 19, 5.2, 3.3], [23, 43, 4, 2.8], [67, 40, 3.5, 2.2]]) {
      const sx = px * TILE - cameraX, sy = py * TILE - cameraY;
      ctx.fillStyle = "rgba(13,31,32,.74)"; ctx.beginPath(); ctx.ellipse(sx, sy, rx * TILE, ry * TILE, -.12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(129,198,118,.34)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx, sy, rx * TILE, ry * TILE, -.12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(177,226,115,.28)";
      for (let n = 0; n < 4; n += 1) ctx.fillRect(sx - 45 + ((wave * 2 + n * 47) % 90), sy - 2 + n % 2 * 8, 8, 2);
    }
  } else if (palette.kind === "harbor") {
    ctx.fillStyle = "rgba(90,184,190,.28)";
    for (let x = -TILE + wave; x < MAP_WIDTH; x += TILE * 2) {
      ctx.fillRect(x - cameraX, 2 * TILE - cameraY, TILE, 2);
      ctx.fillRect(x - cameraX + 8, 3 * TILE - cameraY, TILE / 2, 2);
    }
  }

  ctx.strokeStyle = "rgba(204,232,190,.11)";
  ctx.lineWidth = 2;
  ctx.strokeRect(-cameraX + 1, -cameraY + 1, MAP_WIDTH - 2, MAP_HEIGHT - 2);
}

function drawTree(item, cameraX, cameraY) {
  const x = item.x - cameraX;
  const y = item.y - cameraY;
  const scale = item.scale;
  const zone = regions[state.regionIndex];
  const variant = 1 + Math.floor(seeded(Math.round(item.x) * 13 + Math.round(item.y) * 29) * 3);
  const artName = item.type === "tree" ? `tree-${zone.kind}-${variant}` : ({
    flower: "flower-patch", rock: "field-rock", ruin: "broken-ruin", crystal: "signal-crystal",
    beacon: "data-beacon", spore: "spore-cluster", dock: "dock-planks", grass: "grass-tuft",
  })[item.type];
  const art = ZONE_ART[artName];
  if (art?.complete && art.naturalWidth) {
    const dimensions = {
      tree: [52, 59], flower: [31, 27], rock: [36, 27], ruin: [49, 49], crystal: [34, 51],
      beacon: [34, 51], spore: [38, 34], dock: [52, 39], grass: [26, 22],
    }[item.type] || [42, 42];
    ctx.drawImage(art, x - dimensions[0] * scale / 2, y - dimensions[1] * scale, dimensions[0] * scale, dimensions[1] * scale);
    return;
  }
  if (item.type === "grass") {
    ctx.fillStyle = "rgba(17,31,20,.3)"; ctx.fillRect(x - 5 * scale, y + 4 * scale, 11 * scale, 3 * scale);
    ctx.fillStyle = zone.accent;
    ctx.fillRect(x - 4 * scale, y - 3 * scale, 2 * scale, 8 * scale);
    ctx.fillRect(x, y - 6 * scale, 2 * scale, 11 * scale);
    ctx.fillRect(x + 3 * scale, y - 4 * scale, 2 * scale, 9 * scale);
    return;
  }
  if (item.type === "flower") {
    const colors = ["#e7cc75", "#e9a2a2", "#a7d9ca", "#d4b2e6"];
    const color = colors[Math.floor(seeded(Math.round(item.x) * 7 + Math.round(item.y) * 19) * colors.length)];
    ctx.fillStyle = "rgba(17,31,20,.3)"; ctx.fillRect(x - 4 * scale, y + 4 * scale, 9 * scale, 3 * scale);
    ctx.fillStyle = "#88b576"; ctx.fillRect(x - scale, y - 2 * scale, 2 * scale, 7 * scale);
    ctx.fillStyle = color;
    for (const [dx, dy] of [[0,-4],[-3,-1],[3,-1],[-2,2],[2,2]]) ctx.fillRect(x + dx * scale, y + dy * scale, 3 * scale, 3 * scale);
    ctx.fillStyle = "#f7edaa"; ctx.fillRect(x - scale, y - scale, 2 * scale, 2 * scale);
    return;
  }
  if (item.type === "ruin") {
    ctx.fillStyle = "rgba(9,16,20,.38)";
    ctx.fillRect(x - 18 * scale, y + 8 * scale, 37 * scale, 9 * scale);
    ctx.fillStyle = zone.dark;
    ctx.fillRect(x - 15 * scale, y - 10 * scale, 30 * scale, 20 * scale);
    ctx.fillStyle = zone.stone;
    ctx.fillRect(x - 13 * scale, y - 14 * scale, 26 * scale, 19 * scale);
    ctx.fillRect(x - 18 * scale, y - 17 * scale, 36 * scale, 5 * scale);
    ctx.fillStyle = "rgba(209,232,211,.24)";
    ctx.fillRect(x - 10 * scale, y - 11 * scale, 8 * scale, 3 * scale);
    ctx.fillRect(x + 5 * scale, y - 1 * scale, 2 * scale, 6 * scale);
    return;
  }
  if (item.type === "crystal" || item.type === "beacon") {
    ctx.fillStyle = "rgba(5,17,17,.4)";
    ctx.beginPath(); ctx.ellipse(x, y + 13 * scale, 16 * scale, 6 * scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = item.type === "beacon" ? "#927b4d" : "#315c51";
    ctx.fillRect(x - 5 * scale, y + 2 * scale, 10 * scale, 12 * scale);
    ctx.beginPath(); ctx.moveTo(x, y - 24 * scale); ctx.lineTo(x + 10 * scale, y - 6 * scale); ctx.lineTo(x + 4 * scale, y + 6 * scale); ctx.lineTo(x - 5 * scale, y + 6 * scale); ctx.lineTo(x - 10 * scale, y - 7 * scale); ctx.closePath();
    ctx.fillStyle = item.type === "beacon" ? "#e7c16f" : zone.accent; ctx.fill();
    ctx.strokeStyle = "rgba(232,255,211,.72)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "rgba(231,255,205,.28)"; ctx.fillRect(x - 2 * scale, y - 16 * scale, 3 * scale, 17 * scale);
    return;
  }
  if (item.type === "spore") {
    ctx.fillStyle = "rgba(9,19,15,.4)";
    ctx.beginPath(); ctx.ellipse(x, y + 12 * scale, 13 * scale, 5 * scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c3b78b"; ctx.fillRect(x - 3 * scale, y - 1 * scale, 6 * scale, 13 * scale);
    ctx.fillStyle = "#a58b6a"; ctx.beginPath(); ctx.ellipse(x, y - 2 * scale, 13 * scale, 8 * scale, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = zone.accent; ctx.beginPath(); ctx.ellipse(x, y - 4 * scale, 10 * scale, 5 * scale, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(238,244,176,.85)"; ctx.fillRect(x - 5 * scale, y - 7 * scale, 2 * scale, 2 * scale); ctx.fillRect(x + 3 * scale, y - 6 * scale, 2 * scale, 2 * scale);
    return;
  }
  if (item.type === "dock") {
    ctx.fillStyle = "rgba(8,19,19,.38)"; ctx.fillRect(x - 17 * scale, y + 7 * scale, 35 * scale, 7 * scale);
    ctx.fillStyle = "#53675e"; ctx.fillRect(x - 15 * scale, y - 9 * scale, 30 * scale, 20 * scale);
    ctx.fillStyle = zone.path; ctx.fillRect(x - 17 * scale, y - 12 * scale, 34 * scale, 5 * scale);
    ctx.fillStyle = "rgba(40,54,47,.56)"; for (let plank = -10; plank <= 10; plank += 7) ctx.fillRect(x + plank * scale, y - 11 * scale, 1 * scale, 18 * scale);
    ctx.fillStyle = "#687769"; ctx.fillRect(x - 19 * scale, y - 16 * scale, 3 * scale, 25 * scale); ctx.fillRect(x + 16 * scale, y - 16 * scale, 3 * scale, 25 * scale);
    return;
  }
  if (item.type === "rock") {
    ctx.fillStyle = "rgba(12,28,23,.28)";
    ctx.fillRect(x - 12 * scale, y + 7 * scale, 26 * scale, 7 * scale);
    ctx.fillStyle = zone.stone;
    ctx.fillRect(x - 10 * scale, y - 7 * scale, 21 * scale, 17 * scale);
    ctx.fillStyle = "rgba(233,240,203,.22)";
    ctx.fillRect(x - 7 * scale, y - 6 * scale, 8 * scale, 3 * scale);
    return;
  }
  ctx.fillStyle = "rgba(13,27,22,.32)";
  ctx.fillRect(x - 16 * scale, y + 16 * scale, 33 * scale, 7 * scale);
  ctx.fillStyle = "#574a34";
  ctx.fillRect(x - 4 * scale, y + 2 * scale, 8 * scale, 18 * scale);
  ctx.fillStyle = zone.dark;
  ctx.fillRect(x - 18 * scale, y - 15 * scale, 36 * scale, 29 * scale);
  ctx.fillStyle = zone.light;
  ctx.fillRect(x - 15 * scale, y - 19 * scale, 29 * scale, 24 * scale);
  ctx.fillStyle = "rgba(178,224,113,.34)";
  ctx.fillRect(x - 9 * scale, y - 15 * scale, 8 * scale, 3 * scale);
  ctx.fillRect(x + 5 * scale, y - 5 * scale, 5 * scale, 3 * scale);
}

function drawBuilding(x, y, label, cameraX, cameraY, accent) {
  x -= cameraX;
  y -= cameraY;
  const zone = regions[state.regionIndex];
  // The landmark art replaces the old procedural block buildings without
  // changing their world anchors, collision lanes, or interaction distances.
  const structure = ZONE_ART[`landmark-${zone.kind}`]?.naturalWidth
    ? ZONE_ART[`landmark-${zone.kind}`]
    : ZONE_ART[`house-${zone.kind}`];
  if (structure?.complete && structure.naturalWidth) {
    ctx.drawImage(structure, x - 56, y - 82, 112, 112);
    ctx.fillStyle = "rgba(8,17,14,.82)"; ctx.fillRect(x - 43, y + 29, 86, 14);
    ctx.fillStyle = "#e4edd0"; ctx.font = "8px monospace"; ctx.textAlign = "center";
    ctx.fillText(label, x, y + 39);
    return;
  }
  if (zone.kind === "ruins") {
    ctx.fillStyle = "rgba(7,18,21,.42)"; ctx.fillRect(x - 48, y + 20, 100, 15);
    ctx.fillStyle = "#26353a"; ctx.fillRect(x - 44, y - 13, 88, 38);
    ctx.fillStyle = zone.stone; ctx.fillRect(x - 40, y - 18, 22, 41); ctx.fillRect(x + 18, y - 18, 22, 41);
    ctx.fillRect(x - 48, y - 24, 38, 10); ctx.fillRect(x + 11, y - 24, 38, 10);
    ctx.fillStyle = "#53676a"; ctx.fillRect(x - 27, y - 7, 54, 8);
    ctx.fillStyle = accent; ctx.fillRect(x - 4, y - 1, 8, 10); ctx.fillRect(x - 1, y - 25, 2, 24);
    ctx.fillStyle = "rgba(8,17,14,.8)"; ctx.fillRect(x - 38, y + 29, 76, 14);
    ctx.fillStyle = "#d6e5c1"; ctx.font = "8px monospace"; ctx.textAlign = "center"; ctx.fillText(label, x, y + 39); return;
  }
  if (zone.kind === "corrupt") {
    ctx.fillStyle = "rgba(7,18,14,.42)"; ctx.beginPath(); ctx.ellipse(x, y + 23, 48, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3b4935"; ctx.fillRect(x - 17, y - 20, 34, 46);
    ctx.fillStyle = "#586445"; ctx.fillRect(x - 30, y - 10, 18, 32); ctx.fillRect(x + 12, y - 13, 18, 35);
    ctx.fillStyle = zone.dark; ctx.fillRect(x - 22, y - 32, 44, 25);
    ctx.fillStyle = zone.light; ctx.fillRect(x - 29, y - 42, 25, 18); ctx.fillRect(x + 3, y - 38, 29, 19);
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(x, y - 24, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(8,17,14,.8)"; ctx.fillRect(x - 39, y + 29, 78, 14);
    ctx.fillStyle = "#d6e5c1"; ctx.font = "8px monospace"; ctx.textAlign = "center"; ctx.fillText(label, x, y + 39); return;
  }
  if (zone.kind === "harbor") {
    ctx.fillStyle = "rgba(7,18,19,.4)"; ctx.fillRect(x - 50, y + 20, 102, 13);
    ctx.fillStyle = "#5c5540"; ctx.fillRect(x - 46, y - 22, 92, 42);
    ctx.fillStyle = "#967d53"; ctx.fillRect(x - 43, y - 27, 86, 9);
    ctx.fillStyle = "#37494a"; ctx.fillRect(x - 31, y - 15, 62, 32);
    ctx.fillStyle = accent; ctx.fillRect(x - 7, y - 14, 14, 28);
    ctx.fillStyle = "#d6c58b"; ctx.fillRect(x - 54, y - 31, 4, 47); ctx.fillRect(x + 50, y - 31, 4, 47);
    ctx.fillStyle = "rgba(8,17,14,.8)"; ctx.fillRect(x - 39, y + 29, 78, 14);
    ctx.fillStyle = "#d6e5c1"; ctx.font = "8px monospace"; ctx.textAlign = "center"; ctx.fillText(label, x, y + 39); return;
  }
  ctx.fillStyle = "rgba(9,21,17,.36)";
  ctx.fillRect(x - 46, y + 29, 100, 12);
  ctx.fillStyle = "#293c37";
  ctx.fillRect(x - 42, y - 28, 84, 60);
  ctx.fillStyle = "#8a9980";
  ctx.fillRect(x - 36, y - 25, 72, 49);
  ctx.fillStyle = "#c2c7a1";
  ctx.fillRect(x - 46, y - 37, 92, 16);
  ctx.fillStyle = "#566f61";
  ctx.fillRect(x - 40, y - 19, 80, 5);
  ctx.fillStyle = "#39524b";
  ctx.fillRect(x - 8, y - 2, 16, 26);
  ctx.fillStyle = accent;
  ctx.fillRect(x - 27, y - 12, 12, 11);
  ctx.fillRect(x + 15, y - 12, 12, 11);
  ctx.fillStyle = "rgba(8,17,14,.78)";
  ctx.fillRect(x - 36, y + 31, 72, 14);
  ctx.fillStyle = "#d6e5c1";
  ctx.font = "8px monospace";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + 41);
}

function drawPortal(portal, cameraX, cameraY, now, conditions = worldConditions()) {
  const x = portal.x * TILE - cameraX;
  const y = portal.y * TILE - cameraY;
  const rgb = portal.rgb;
  const pulse = .5 + .5 * Math.sin(now / (conditions.weather === "storm" ? 180 : 360));
  const breathe = .5 + .5 * Math.sin(now / 1150 + .8);
  const stormSurge = conditions.weather === "storm" ? .18 : 0;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const halo = ctx.createRadialGradient(x, y - 25, 4, x, y - 25, 64 + breathe * 8);
  halo.addColorStop(0, `rgba(${rgb},${.2 + pulse * .1 + stormSurge})`);
  halo.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = halo; ctx.beginPath(); ctx.ellipse(x, y - 24, 54 + breathe * 6, 61 + breathe * 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = `rgba(${rgb},${.12 + pulse * .08})`;
  ctx.beginPath(); ctx.ellipse(x, y + 6, 29 + breathe * 4, 9 + pulse * 2, 0, 0, Math.PI * 2); ctx.fill();
  for (let ring = 0; ring < 2; ring += 1) {
    ctx.strokeStyle = `rgba(${ring ? "231,244,205" : rgb},${.32 + pulse * .15})`;
    ctx.lineWidth = ring ? 1 : 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 5, 27 + ring * 6 + Math.sin(now / 430 + ring) * 2, 7 + ring * 2,
      0, now / (ring ? -760 : 760) + ring, now / (ring ? -760 : 760) + ring + Math.PI * 1.55);
    ctx.stroke();
  }
  if (HUB_TEMPORAL_RIFT_IMAGE.complete && HUB_TEMPORAL_RIFT_IMAGE.naturalWidth) {
    ctx.globalAlpha = .88 + pulse * .12;
    ctx.drawImage(HUB_TEMPORAL_RIFT_IMAGE, x - 34, y - 66, 68, 72);
    ctx.globalAlpha = 1;
  } else {
    ctx.strokeStyle = `rgba(${rgb},.92)`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y - 29, 19, 31, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (let spark = 0; spark < 8; spark += 1) {
    const phase = (now / (530 + spark * 31) + spark * .137) % 1;
    const sx = x + Math.sin(now / (430 + spark * 19) + spark * 2.1) * (20 + (spark % 3) * 5);
    const sy = y - 3 - phase * (67 + (spark % 4) * 8);
    const size = 1 + ((spark + Math.floor(now / 300)) % 3 === 0 ? 1 : 0);
    ctx.fillStyle = spark % 3 === 0 ? "rgba(231,249,182,.9)" : `rgba(${rgb},.82)`;
    ctx.fillRect(sx, sy, size, size);
  }
  ctx.restore();
  ctx.fillStyle = "#e7f3dd";
  ctx.font = "8px monospace";
  ctx.textAlign = "center";
  ctx.fillText(`${window.dsoT?.("TP DIGITAL") || "TP DIGITAL"} · ${String(state.regionIndex + 1).padStart(2, "0")}`, x, y + 22);
  ctx.fillText(window.dsoT?.("ATRAVESAR") || "ATRAVESAR", x, y + 34);
}

function drawWeatherEffects(width, height, now, conditions) {
  const nightStrength = Math.max(0, Math.min(.4, conditions.night * .39));
  if (nightStrength > .01) {
    ctx.fillStyle = `rgba(8,16,43,${nightStrength})`;
    ctx.fillRect(0, 0, width, height);
  }
  const dawnGlow = Math.max(0, 1 - Math.abs(conditions.hour + conditions.minute / 60 - 6.5) / 1.4);
  const duskGlow = Math.max(0, 1 - Math.abs(conditions.hour + conditions.minute / 60 - 18.5) / 1.6);
  const twilight = Math.max(dawnGlow, duskGlow);
  if (twilight > .02) {
    const glow = ctx.createLinearGradient(0, 0, 0, height);
    glow.addColorStop(0, `rgba(237,151,96,${twilight * .11})`);
    glow.addColorStop(.5, `rgba(235,133,105,${twilight * .035})`);
    glow.addColorStop(1, "rgba(237,151,96,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
  }
  if (conditions.weather === "mist") {
    for (let bank = 0; bank < 5; bank += 1) {
      const y = (bank * 173 + now * (.009 + bank * .001)) % (height + 110) - 55;
      const x = Math.sin(now / 2600 + bank * 2) * 65;
      const fog = ctx.createLinearGradient(x, y, x + width * .72, y + 44);
      fog.addColorStop(0, "rgba(206,222,209,0)"); fog.addColorStop(.45, "rgba(206,222,209,.075)"); fog.addColorStop(1, "rgba(206,222,209,0)");
      ctx.fillStyle = fog; ctx.fillRect(0, y - 20, width, 62);
    }
  } else if (conditions.weather === "rain" || conditions.weather === "storm") {
    const storm = conditions.weather === "storm";
    ctx.strokeStyle = storm ? "rgba(191,222,229,.32)" : "rgba(190,222,217,.23)";
    ctx.lineWidth = 1;
    for (let drop = 0; drop < (storm ? 105 : 72); drop += 1) {
      const x = (drop * 79 + now * (storm ? .22 : .13)) % (width + 36) - 18;
      const y = (drop * 137 + now * (storm ? .34 : .23)) % (height + 28) - 14;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (storm ? 4 : 2), y + (storm ? 11 : 8)); ctx.stroke();
    }
    if (storm && Math.sin(now / 3900) > .994) {
      ctx.fillStyle = "rgba(211,229,247,.12)"; ctx.fillRect(0, 0, width, height);
    }
  } else if (conditions.weather === "wind") {
    for (let leaf = 0; leaf < 24; leaf += 1) {
      const x = (leaf * 103 + now * .12) % (width + 28) - 14;
      const y = (leaf * 71 + now * .025 + Math.sin(now / 500 + leaf) * 12) % (height + 20) - 10;
      ctx.fillStyle = leaf % 2 ? "rgba(238,188,130,.54)" : "rgba(193,220,167,.62)";
      ctx.save(); ctx.translate(x, y); ctx.rotate(now / 500 + leaf); ctx.fillRect(-2, -1, 5, 2); ctx.restore();
    }
  } else if (conditions.weather === "spores") {
    for (let mote = 0; mote < 32; mote += 1) {
      const x = (mote * 89 + Math.sin(now / 1100 + mote) * 13) % width;
      const y = (mote * 127 - now * (.008 + (mote % 4) * .002)) % height;
      ctx.fillStyle = `rgba(195,233,121,${.25 + ((mote % 4) * .12)})`;
      ctx.fillRect(x, y < 0 ? y + height : y, 2, 2);
    }
  } else if (nightStrength > .12) {
    for (let mote = 0; mote < 22; mote += 1) {
      const x = (mote * 137 + Math.sin(now / 800 + mote * 3) * 18) % width;
      const y = (mote * 83 + Math.cos(now / 1100 + mote) * 14) % height;
      const alpha = .2 + (.5 + .5 * Math.sin(now / 250 + mote)) * .6;
      ctx.fillStyle = `rgba(223,245,149,${alpha})`; ctx.fillRect(x, y, 2, 2);
    }
  }
}

function spriteFrame(sprite, animationName, elapsed, kind) {
  let image = spriteImages.get(sprite.id);
  if (!image) {
    const entry = spriteData(sprite.id);
    if (!entry) return null;
    image = new Image();
    image.src = `./assets/${entry.src}`;
    spriteImages.set(sprite.id, image);
    return null;
  }
  if (!image.complete || !image.naturalWidth) return null;
  const entry = spriteData(sprite.id);
  if (!image || !entry) return null;
  const frame = window.spriteFrameAt?.(entry, animationName, elapsed, { kind });
  if (!frame) return null;
  const columns = entry.columns || Math.max(1, Math.floor(image.naturalWidth / entry.frameWidth));
  return {
    image,
    sx: (frame.cellIndex % columns) * entry.frameWidth,
    sy: Math.floor(frame.cellIndex / columns) * entry.frameHeight,
    sw: entry.frameWidth,
    sh: entry.frameHeight,
  };
}

function drawDigimon(id, x, y, size, now, kind = "idle", actor = "partner") {
  const data = spriteData(id);
  const sprite = spriteById.get(id) || (data ? { id, ...data } : null);
  if (!sprite) return false;
  const animation = semanticAnimation(id, kind);
  let clock = actorClocks.get(actor);
  if (!clock || clock.id !== id || clock.animation !== animation || clock.kind !== kind) {
    clock = { id, animation, kind, startedAt: now };
    actorClocks.set(actor, clock);
  }
  const frame = spriteFrame(sprite, animation, now - clock.startedAt, kind);
  if (!frame) return false;
  const proceduralWalk = kind === "walk" && animation === semanticAnimation(id, "idle");
  const bob = proceduralWalk ? Math.sin((now - clock.startedAt) * Math.PI * 2 / 540) * 2 : 0;
  const scale = size / Math.max(frame.sw, frame.sh) * (proceduralWalk ? 1 + Math.sin((now - clock.startedAt) * Math.PI * 2 / 540) * .018 : 1);
  const width = frame.sw * scale;
  const height = frame.sh * scale;
  const left = x - width / 2;
  const top = y - height / 2 + bob;
  ctx.drawImage(frame.image, frame.sx, frame.sy, frame.sw, frame.sh, left, top, width, height);
  if (showSpriteDebug) {
    ctx.strokeStyle = "#ff5c78";
    ctx.lineWidth = 1;
    ctx.strokeRect(left + .5, top + .5, width - 1, height - 1);
    ctx.strokeStyle = "#ffe36b";
    ctx.beginPath();
    ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y);
    ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5);
    ctx.stroke();
  }
  return true;
}

function drawFallbackDigimon(role, x, y, size) {
  const src = role === "enemy"
    ? "./assets/sheets_rebuilt/showcase/enemy_idle.png"
    : "./assets/sheets_rebuilt/showcase/partner_idle.png";
  let image = fallbackImages.get(role);
  if (!image) {
    image = new Image();
    image.src = src;
    fallbackImages.set(role, image);
    return false;
  }
  if (!image.complete || !image.naturalWidth) return false;
  const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
  return true;
}

function updateCamera(viewWidth, viewHeight, dt) {
  const axis = (position, current, viewSize, mapSize) => {
    const margin = viewSize * .34;
    let target = current;
    if (position < current + margin) target = position - margin;
    else if (position > current + viewSize - margin) target = position - viewSize + margin;
    target = Math.max(0, Math.min(Math.max(0, mapSize - viewSize), target));
    const next = current + (target - current) * (1 - Math.exp(-8 * dt));
    return Math.round(Math.abs(target - next) < .08 ? target : next);
  };
  if (!camera.follow) {
    camera.x = Math.max(0, Math.min(Math.max(0, MAP_WIDTH - viewWidth), camera.x));
    camera.y = Math.max(0, Math.min(Math.max(0, MAP_HEIGHT - viewHeight), camera.y));
    return { x: camera.x, y: camera.y };
  }
  if (!camera.initialized) {
    camera.x = Math.max(0, Math.min(MAP_WIDTH - viewWidth, state.player.x - viewWidth / 2));
    camera.y = Math.max(0, Math.min(MAP_HEIGHT - viewHeight, state.player.y - viewHeight / 2));
    camera.initialized = true;
  } else {
    camera.x = axis(state.player.x, camera.x, viewWidth, MAP_WIDTH);
    camera.y = axis(state.player.y, camera.y, viewHeight, MAP_HEIGHT);
  }
  return { x: camera.x, y: camera.y };
}

function drawTamerNameplate(name, x, y, identity = {}, isOwner = false) {
  const labelX = Math.round(x + (Number(identity.labelOffsetX) || 0));
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "600 9px monospace";
  const label = String(name || "TAMER").toUpperCase();
  const width = Math.max(48, Math.min(174, Math.ceil(ctx.measureText(label).width + 14)));
  const top = Math.round(y - 68);
  ctx.fillStyle = isOwner ? "rgba(42,34,17,.94)" : "rgba(9,17,14,.92)";
  ctx.fillRect(labelX - width / 2, top, width, 17);
  ctx.strokeStyle = isOwner ? "rgba(238,201,105,.76)" : "rgba(201,220,191,.36)";
  ctx.lineWidth = 1;
  ctx.strokeRect(labelX - width / 2 + .5, top + .5, width - 1, 16);
  ctx.fillStyle = isOwner ? "#fff0bb" : "#edf1df";
  ctx.fillText(label, labelX, top + 12, width - 10);
  if (isOwner) {
    ctx.font = "bold 8px monospace";
    ctx.fillStyle = "#ffe28b";
    ctx.fillText("✦ OWNER · FUNDADOR ✦", labelX, top - 5, 174);
  }
  ctx.restore();
}

function drawTamer(x, y, name, tint = "#d6b56e", cameraX = 0, cameraY = 0, identity = {}) {
  x -= cameraX;
  y -= cameraY;
  const isOwner = Boolean(identity.isOwner);
  const look = window.dsoTamerLooks?.[identity.lookId || state.player.lookId] || {};
  if (isOwner) {
    const pulse = .5 + Math.sin(performance.now() / 260) * .18;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = "#ffd86b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 2, 25, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffe68a";
    for (let i = 0; i < 4; i++) {
      const a = performance.now() / 420 + i * Math.PI / 2;
    ctx.fillRect(Math.round(x + Math.cos(a) * 23) - 1, Math.round(y - 12 + Math.sin(a) * 20) - 1, 3, 3);
    }
    ctx.restore();
  }
  const walk = look.walkImage;
  if (walk?.complete && walk.naturalWidth) {
    const cell = look.frameWidth || 34, cellHeight = look.frameHeight || 34;
    const columns = Math.max(1, Math.floor(walk.naturalWidth / cell));
    const rows = Math.max(1, Math.floor(walk.naturalHeight / cellHeight));
    const directionRow = { down: 0, up: 1, left: 2, right: 3 }[identity.direction || state.player.direction] ?? 0;
    const row = Math.min(directionRow, rows - 1);
    const drawHeight = 46, drawWidth = drawHeight * cell / cellHeight;
    ctx.imageSmoothingEnabled = false;
    const idle = look.idleImage;
    if (!identity.moving && idle?.complete && idle.naturalWidth >= cell && idle.naturalHeight >= cellHeight) {
      ctx.drawImage(idle, 0, 0, cell, cellHeight, x - drawWidth / 2, y - drawHeight, drawWidth, drawHeight);
    } else {
      const frame = identity.moving ? Math.floor(performance.now() / 170) % Math.min(3, columns) : Math.min(1, columns - 1);
      ctx.drawImage(walk, frame * cell, row * cellHeight, cell, cellHeight, x - drawWidth / 2, y - drawHeight, drawWidth, drawHeight);
    }
    drawTamerNameplate(name, x, y, identity, isOwner);
    return;
  }
  ctx.save();
  ctx.translate(0, -14);
  const clock = performance.now();
  const moving = Boolean(identity.moving);
  const step = moving ? Math.sin(clock / 110) * 3 : Math.sin(clock / 480) * .45;
  const coat = look.coat || tint;
  ctx.fillStyle = "rgba(8,18,15,.42)";
  ctx.fillRect(x - 13, y + 14, 26, 5);
  const capeSwing = moving ? Math.sin(clock / 110) * 2 : 0;
  ctx.fillStyle = look.trim || "#d5c782";
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 10); ctx.lineTo(x - 13 - capeSwing, y + 4);
  ctx.lineTo(x - 7, y + 8); ctx.lineTo(x, y + 3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = look.pants || "#28382e";
  ctx.fillRect(x - 8, y + 2 + step, 6, 11);
  ctx.fillRect(x + 2, y + 2 - step, 6, 11);
  ctx.fillStyle = look.boots || "#d8c9a0";
  ctx.fillRect(x - 9, y + 12 + step, 8, 3);
  ctx.fillRect(x + 1, y + 12 - step, 8, 3);
  ctx.fillStyle = coat;
  ctx.fillRect(x - 10, y - 12, 20, 17);
  ctx.fillRect(x - 13, y - 10 + step, 4, 12);
  ctx.fillRect(x + 9, y - 10 - step, 4, 12);
  ctx.fillStyle = look.trim || "#e6d69e";
  ctx.fillRect(x - 2, y - 11, 4, 15);
  ctx.fillRect(x - 8, y + 1, 16, 2);
  ctx.fillStyle = look.accent || "#70c5b2";
  ctx.fillRect(x + 6, y - 5, 3, 5);
  ctx.fillStyle = look.skin || "#d8bc88";
  ctx.fillRect(x - 7, y - 26, 14, 14);
  ctx.fillStyle = look.hair || "#443b2e";
  if (look.hairStyle === 1) {
    ctx.fillRect(x - 8, y - 28, 16, 5); ctx.fillRect(x - 8, y - 23, 4, 9);
    ctx.fillRect(x + 4, y - 25, 4, 8); ctx.fillRect(x - 12, y - 18, 5, 3);
  } else if (look.hairStyle === 2) {
    ctx.fillRect(x - 8, y - 28, 16, 6); ctx.fillRect(x - 7, y - 23, 5, 5);
    ctx.fillRect(x + 3, y - 23, 5, 6); ctx.fillRect(x + 8, y - 22, 4, 5);
  } else if (look.hairStyle === 3) {
    ctx.fillRect(x - 8, y - 28, 16, 5); ctx.fillRect(x - 7, y - 24, 4, 8);
    ctx.fillRect(x + 3, y - 24, 5, 8); ctx.fillRect(x + 7, y - 27, 5, 6);
  } else {
    ctx.fillRect(x - 8, y - 28, 16, 6); ctx.fillRect(x - 7, y - 23, 4, 6);
    ctx.fillRect(x + 3, y - 23, 5, 4);
  }
  if (look.faceImage?.complete && look.faceImage.naturalWidth) {
    const previousSmoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(look.faceImage, x - 7, y - 27, 14, 16);
    ctx.imageSmoothingEnabled = previousSmoothing;
  } else {
    ctx.fillStyle = "#f3f0d9"; ctx.fillRect(x - 3, y - 20, 2, 2);
  }
  if (look.accessory === "goggles") {
    ctx.fillStyle = "#e8d785"; ctx.fillRect(x - 8, y - 23, 16, 3);
    ctx.fillStyle = "#5b8492"; ctx.fillRect(x - 6, y - 22, 4, 2); ctx.fillRect(x + 2, y - 22, 4, 2);
  } else if (look.accessory === "band") {
    ctx.fillStyle = look.trim || "#d5c782"; ctx.fillRect(x - 8, y - 23, 16, 2);
  }
  ctx.restore();
  drawTamerNameplate(name, x, y, identity, isOwner);
}

function drawMinimap() {
  const map = $("miniMapCanvas"), hint = $("mapHint");
  if (!map) return;
  const rect = map.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (map.width !== Math.round(rect.width * dpr) || map.height !== Math.round(rect.height * dpr)) {
    map.width = Math.round(rect.width * dpr); map.height = Math.round(rect.height * dpr);
  }
  const mapCtx = map.getContext("2d");
  mapCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  mapCtx.imageSmoothingEnabled = false;
  const width = rect.width, height = rect.height;
  const sx = width / MAP_WIDTH, sy = height / MAP_HEIGHT;
  const palette = state.inHub ? HUB_PALETTE : regions[state.regionIndex];
  mapCtx.clearRect(0, 0, width, height);
  mapCtx.fillStyle = palette.dark;
  mapCtx.fillRect(0, 0, width, height);
  if (state.inHub && state.interiorIndex >= 0) {
    const image = HUB_INTERIOR_IMAGES[state.interiorIndex];
    if (image?.complete && image.naturalWidth) mapCtx.drawImage(image, HUB_INTERIOR_MAP.x * sx, HUB_INTERIOR_MAP.y * sy, HUB_INTERIOR_MAP.width * sx, HUB_INTERIOR_MAP.height * sy);
  } else if (state.inHub) {
    if (HUB_TOWN_IMAGE.complete && HUB_TOWN_IMAGE.naturalWidth) mapCtx.drawImage(HUB_TOWN_IMAGE, HUB_TOWN.x * sx, HUB_TOWN.y * sy, HUB_TOWN.width * sx, HUB_TOWN.height * sy);
  } else if (!state.inHub) {
    const customMap = FIELD_SCENE_FILES[state.regionIndex]?.ground;
    if (customMap?.complete && customMap.naturalWidth) mapCtx.drawImage(customMap, 0, 0, width, height);
    else for (let y = 0; y < MAP_ROWS; y += 1) for (let x = 0; x < MAP_COLS; x += 1) {
      const wx = x * TILE + TILE / 2, wy = y * TILE + TILE / 2;
      const variation = seeded(x * 117 + y * 919 + state.regionIndex * 337);
      const water = (palette.kind === "harbor" && (y < 4 || x < 3 || x > MAP_COLS - 4))
        || (palette.kind === "meadow" && Math.abs(wy - meadowRiverY(wx)) < 28);
      mapCtx.fillStyle = water ? (palette.kind === "meadow" ? "#287b7a" : "#28616a") : onPath(wx, wy) ? palette.path : variation > .68 ? palette.light : palette.base;
      mapCtx.fillRect(x * TILE * sx, y * TILE * sy, Math.ceil(TILE * sx), Math.ceil(TILE * sy));
    }
  }
  const dot = (x, y, color, radius = 2) => {
    mapCtx.fillStyle = "#07100b"; mapCtx.beginPath(); mapCtx.arc(x * sx, y * sy, radius + 1, 0, Math.PI * 2); mapCtx.fill();
    mapCtx.fillStyle = color; mapCtx.beginPath(); mapCtx.arc(x * sx, y * sy, radius, 0, Math.PI * 2); mapCtx.fill();
  };
  if (state.inHub && state.interiorIndex >= 0) {
    dot(HUB_INTERIOR_MAP.x + 385 * HUB_SCALE, HUB_INTERIOR_MAP.y + 330 * HUB_SCALE, "#89fff0", 3.5);
  } else if (state.inHub) {
    dot(HUB_TRAIN.x, HUB_TRAIN.y, "#89fff0", 3.5);
    for (const house of HUB_HOUSES) dot(house.x, house.y, "#f2d789", 2.5);
  } else {
    const portal = regions[state.regionIndex].portal;
    dot(portal.x * TILE, portal.y * TILE, `#${[...portal.rgb.split(",")].map((c) => Number(c).toString(16).padStart(2, "0")).join("")}`, 3);
    dot(32 * TILE, 16 * TILE, "#a4c58b", 2.5);
    dot(47 * TILE, 18 * TILE, "#d4bb75", 2.5);
    for (const wild of state.worldDigimon) {
      if (wild.regionIndex !== state.regionIndex || performance.now() < (wild.respawnAt || 0)) continue;
      dot(wild.x, wild.y, wild.personality === "territorial" ? "#ff876e" : "#efc66e", 1.6);
    }
  }
  for (const other of window.dsoOtherTamers || []) {
    if (Number(other.region_index) === presenceRegionIndex()) dot(Number(other.drawX ?? other.x), Number(other.drawY ?? other.y), "#73d7eb", 2);
  }
  if (state.mapWaypoint) {
    const px = state.player.x, py = state.player.y, wx = state.mapWaypoint.x, wy = state.mapWaypoint.y;
    mapCtx.strokeStyle = "#f1e5a2b8"; mapCtx.lineWidth = 1; mapCtx.setLineDash([3, 2]);
    mapCtx.beginPath(); mapCtx.moveTo(px * sx, py * sy); mapCtx.lineTo(wx * sx, wy * sy); mapCtx.stroke(); mapCtx.setLineDash([]);
    dot(wx, wy, "#fff1a6", 2.4);
  }
  dot(state.player.x, state.player.y, "#d5e56e", 3.2);
  if (hint) hint.textContent = state.mapWaypoint
    ? `DESTINO · ${Math.round(Math.hypot(state.mapWaypoint.x - state.player.x, state.mapWaypoint.y - state.player.y) / TILE)} TILES`
    : "PULSA PARA MARCAR";
}

function drawWorld(now, dt = 1 / 60) {
  if (!canvas || !ctx) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
  }
  ctx.setTransform(dpr * worldZoom, 0, 0, dpr * worldZoom, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const width = rect.width / worldZoom;
  const height = rect.height / worldZoom;
  const conditions = worldConditions();
  updateAtmosphereHud(conditions);
  const { x: cameraX, y: cameraY } = updateCamera(width, height, dt);
  drawTerrain(cameraX, cameraY, width, height, now);

  const palette = state.inHub ? HUB_PALETTE : regions[state.regionIndex];
  if (state.inHub) {
    if (state.interiorIndex < 0) drawHubTrain(now, cameraX, cameraY);
    drawHubBuildings(cameraX, cameraY, now);
  } else {
    const landmarks = [
      ["REFUGIO", "ARCHIVO"], ["NÚCLEO ROTO", "OBELISCO"],
      ["RAÍZ MADRE", "NIDO DIGITAL"], ["TORRE DE CARGA", "MUELLE 02"],
      ["PLAZA ESPEJO", "ESTACIÓN HUMANA"], ["ÁRBOL MADRE", "LABORATORIO"],
      ["PUENTE VIEJO", "SANTUARIO"],
    ][state.regionIndex].map((label) => window.dsoT?.(label) || label);
    if (!palette.sceneArt) {
      drawBuilding(32 * TILE, 16 * TILE, landmarks[0], cameraX, cameraY, palette.accent);
      drawBuilding(47 * TILE, 18 * TILE, landmarks[1], cameraX, cameraY, palette.sky);
    }
    drawPortal(regions[state.regionIndex].portal, cameraX, cameraY, now, conditions);
    if (!palette.sceneArt) for (const item of deco) drawTree(item, cameraX, cameraY);
  }

  for (const wild of state.inHub ? [] : state.worldDigimon) {
    if (wild.regionIndex !== state.regionIndex || now < (wild.respawnAt || 0)) continue;
    const sx = wild.x - cameraX;
    const sy = wild.y - cameraY;
    if (sx < -60 || sy < -60 || sx > width + 60 || sy > height + 60) continue;
    const moving = wild.behavior === "walking" || wild.behavior === "curioso" || wild.behavior === "tímido" || wild.behavior === "social";
    const shown = drawDigimon(wild.spriteId, sx, sy - 4, 56, now, moving ? "walk" : "idle", `wild-${wild.uid}`);
    if (!shown) drawFallbackDigimon("enemy", sx, sy - 4, 56);
    ctx.textAlign = "center";
    ctx.font = "8px monospace";
    ctx.fillStyle = "rgba(6,16,13,.72)";
    ctx.fillRect(sx - 47, sy - 37, 94, 13);
    ctx.fillStyle = wild.behavior === "alert" ? "#ffb17e" : "#edf3dc";
    const personality = window.dsoT?.(({ "curioso": "Curioso", "tímido": "Tímido", "errante": "Errante", "sociable": "Sociable", "territorial": "Territorial" })[wild.personality] || wild.personality) || wild.personality;
    ctx.fillText(wild.isBoss ? `${wild.storyBossName || STORY_BOSSES[wild.regionIndex] || "GUARDIÁN"} · JEFE` : `${digimonDisplayName(spriteById.get(wild.spriteId))} · ${personality.toUpperCase()}`,
      sx, sy - 27, 92);
    if (wild.speechUntil > now && wild.speechText) {
      ctx.font = "8px monospace";
      const bubbleWidth = Math.min(150, Math.max(72, ctx.measureText(wild.speechText).width + 16));
      ctx.fillStyle = "#e8e5cfee";
      ctx.fillRect(sx - bubbleWidth / 2, sy - 61, bubbleWidth, 17);
      ctx.fillStyle = "#25342b";
      ctx.fillText(window.dsoT?.(wild.speechText) || wild.speechText, sx, sy - 49, bubbleWidth - 8);
    }
    if (distanceTo(wild.x, wild.y) < 100) {
      ctx.fillStyle = wild.behavior === "alert" ? "#ffb17e" : "#f5de83";
      ctx.font = "bold 11px monospace";
      ctx.fillText(wild.behavior === "alert" ? "!" : wild.behavior === "sleeping" ? "Zz" : wild.personality === "sociable" ? "♥" : "…", sx, sy - 43);
    }
  }

  const partnerX = partnerWorld.x - cameraX;
  const partnerY = partnerWorld.y - cameraY;
  if (!drawDigimon(state.partnerId, partnerX, partnerY, 48, now, partnerWorld.moving ? "walk" : "idle", "partner")) {
    drawFallbackDigimon("partner", partnerX, partnerY, 48);
  }
  drawTamer(state.player.x, state.player.y, window.dsoAccount?.identity?.username || state.player.name, window.dsoTamerLooks?.[state.player.lookId]?.coat || "#e3bc76", cameraX, cameraY,
    { isOwner: Boolean(window.dsoAccount?.identity?.isOwner), lookId: state.player.lookId, direction: state.player.direction, moving: state.player.moving });
  for (const other of window.dsoOtherTamers || []) {
    if (Number(other.region_index) !== presenceRegionIndex()) continue;
    const travel = Math.max(1, Math.min(520, performance.now() - (other.moveStartedAt || performance.now()))) / 380;
    const eased = Math.min(1, travel * travel * (3 - 2 * travel));
    other.drawX = Number(other.moveFromX ?? other.x) + (Number(other.x) - Number(other.moveFromX ?? other.x)) * eased;
    other.drawY = Number(other.moveFromY ?? other.y) + (Number(other.y) - Number(other.moveFromY ?? other.y)) * eased;
    if (Math.abs(other.drawX - state.player.x) > 900 || Math.abs(other.drawY - state.player.y) > 700) continue;
    drawTamer(other.drawX, other.drawY, other.username, "#79c7dc", cameraX, cameraY,
      { isOwner: other.isOwner, lookId: other.look_id, direction: other.direction, moving: Boolean(other.moving) });
    const partnerId = String(other.partner_sprite_id || "");
    if (spriteById.has(partnerId)) {
      const facing = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[other.direction] || [0, 1];
      const px = other.drawX - facing[0] * 46 + facing[1] * 10;
      const py = other.drawY - facing[1] * 46 - facing[0] * 10;
      drawDigimon(partnerId, px - cameraX, py - cameraY, 45, now, other.moving ? "walk" : "idle", `remote-partner-${other.username}`);
    }
  }
  drawHubForeground(cameraX, cameraY);
  drawFieldForeground(cameraX, cameraY);
  drawHubTravelRifts(cameraX, cameraY, now);
  drawHubCollisionDebug(cameraX, cameraY);
  drawWeatherEffects(width, height, now, conditions);
  if (now - lastMinimapDraw > 100) { drawMinimap(); lastMinimapDraw = now; }

  if (showSpriteDebug) {
    ctx.fillStyle = "rgba(5,12,9,.88)";
    ctx.fillRect(12, height - 58, 420, 46);
    ctx.fillStyle = "#dbe9d8";
    ctx.font = "10px monospace";
    ctx.textAlign = "left";
    const partnerClock = actorClocks.get("partner");
    const wildClock = [...actorClocks.entries()].find(([key]) => key.startsWith("wild-"))?.[1];
    ctx.fillText(`CAM ${camera.x},${camera.y} · TAMER ${Math.round(state.player.x)},${Math.round(state.player.y)}`, 20, height - 40);
    ctx.fillText(`PARTNER ${partnerClock?.animation || "—"} ${state.player.moving ? "WALK" : "IDLE"} @${window.spritePlaybackRate?.(state.player.moving ? "walk" : "idle") || 1}× · WILD ${wildClock?.animation || "—"}`, 20, height - 23);
  }
}

function updateRegionUI() {
  const region = regions[state.regionIndex];
  state.enemyAttribute = region.enemyAttribute;
  state.enemyWeakElement = region.weakElement;
  state.enemyResistElement = region.resistElement;
  state.enemyAttackElement = region.enemyAttackElement;
  state.partnerWeakElement = region.partnerWeakElement;
  state.partnerResistElement = region.partnerResistElement;
  $("regionIndex").textContent = state.inHub ? "HQ" : String(state.regionIndex + 1).padStart(2, "0");
  document.documentElement.style.setProperty("--arena-accent", state.inHub ? HUB_PALETTE.accent : region.accent);
  document.documentElement.style.setProperty("--battle-scene", `url("./assets/battle-stages/${BATTLE_STAGES[state.regionIndex]}")`);
  const chapterNames = ["Una señal en la ciudad", "El centro de datos", "Servicios fuera de tiempo", "La señal bajo el mar", "La ciudad reflejada", "El llamado de las raíces", "El puente sobre la grieta"];
  if (state.inHub) {
    updateHubLocationUI();
    $("missionTitle").textContent = state.interiorIndex === 1 ? "Taller de armas y armaduras" : state.interiorIndex === 0 ? "Casa comunal de Tamers" : "Nexo Central";
    $("missionText").textContent = state.interiorIndex >= 0
      ? "Habla con quien atiende el lugar. Pulsa E cerca de la salida para volver al muelle."
      : "Recorre los muelles conectados. Habla con Iris, la analista, para conocer la primera investigación.";
  } else {
    $("zoneLabel").textContent = region.name;
    $("zoneName").textContent = region.name;
    $("worldStatus").textContent = state.campaignBosses[state.regionIndex] ? "BRECHA ESTABILIZADA" : "SEÑAL SALVAJE ACTIVA";
    $("missionTitle").textContent = chapterNames[state.regionIndex];
    $("missionText").textContent = state.storyClues[state.regionIndex]
      ? `Pista registrada. Busca y derrota a ${STORY_BOSSES[state.regionIndex]} para estabilizar esta brecha.`
      : "Habla con un Digimon de la zona y pregúntale por el mundo humano para registrar una pista.";
    $("trainBoardButton").hidden = true;
  }
  updateMissionUI();
  createDecoration();
  if (sprites.length) ensureWorldDigimon();
  if (!state.inCombat) window.dsoMusic?.setScene(state.inHub ? "hub" : "explore");
}

function updateMissionUI() {
  updateMasaruCaseUI();
  if (state.storyStage < 5) {
    const quest = [
      ["La señal bajo el muelle", "Habla con Iris en el Nexo Central para iniciar la investigación."],
      ["La señal bajo el muelle", `Reúne residuos de señal en Pradera de Datos. ${Math.min(3, window.dsoGetItemAmount?.("signal-residue") || 0)} / 3.`],
      ["El Guardián de la Brecha", "Vuelve a Pradera de Datos y usa el Estabilizador desde el inventario."],
      ["El Guardián de la Brecha", "Encuentra al guardián que reveló la señal y véncelo."],
      ["Informe de campo", "Regresa al Nexo Central y habla con Iris sobre el Guardián."],
    ][state.storyStage];
    $("missionTitle").textContent = quest[0];
    $("missionText").textContent = quest[1];
    updateFieldLoop();
    updateFieldFavorUI();
    return;
  }
  const chapter = state.campaignChapter;
  if (chapter >= regions.length) {
    $("missionTitle").textContent = "El puente entre mundos";
    $("missionText").textContent = state.endingChoice ? "La investigación terminó. Habla con Iris para revisar el desenlace." : "Las siete brechas están estabilizadas. Vuelve al Nexo Central y habla con Iris para decidir el destino del puente.";
  } else if (state.inHub) {
    $("missionTitle").textContent = `Episodio ${String(chapter + 1).padStart(2,"0")} · ${regions[chapter].name}`;
    $("missionText").textContent = state.campaignBosses[chapter] ? "Informe listo. Habla con Iris en el Nexo Central para cerrar el episodio y abrir la siguiente ruta." : "Toma el tren a la zona del expediente. Habla con los Digimon y pregunta por el mundo humano.";
  } else if (state.regionIndex !== chapter) {
    $("missionTitle").textContent = `Episodio ${String(chapter + 1).padStart(2,"0")} · ${regions[chapter].name}`;
    $("missionText").textContent = state.regionIndex < chapter ? "Este sector ya fue investigado. Vuelve al tren y viaja a la zona del episodio actual." : "Esta ruta sigue cerrada. Termina el episodio anterior y entrega el informe a Iris.";
  } else if (state.campaignBosses[chapter]) {
    $("missionTitle").textContent = `${STORY_BOSSES[chapter]} · informe`;
    $("missionText").textContent = "El guardián cayó y la brecha está estable. Regresa al Nexo Central y entrega los datos a Iris.";
  } else if (state.storyClues[chapter]) {
    $("missionTitle").textContent = `${STORY_BOSSES[chapter]} · jefe`;
    $("missionText").textContent = `La pista reveló al guardián. Encuentra y derrota a ${STORY_BOSSES[chapter]}.`;
  } else {
    $("missionTitle").textContent = `Episodio ${String(chapter + 1).padStart(2,"0")} · ${regions[chapter].name}`;
    $("missionText").textContent = "Habla con un Digimon y pregúntale por el mundo humano para descubrir qué alimenta la brecha.";
  }
  updateFieldLoop();
  updateFieldFavorUI();
}

function updateMasaruCaseUI() {
  const card = $("masaruCase"), title = $("masaruCaseTitle"), text = $("masaruCaseText");
  if (!card || !title || !text) return;
  const chapter = masaruCurrentChapter();
  const count = Math.min(2, window.dsoGetItemAmount?.("data-shard") || 0);
  card.hidden = false;
  if (!state.masaruBriefingSeen) {
    title.textContent = "Daimon Masaru · DATS";
    text.textContent = "Habla con Masaru. DATS lo envió a rastrear una señal que cruzó las redes humanas.";
  } else if (state.campaignChapter >= regions.length && !state.masaruReports[regions.length - 1]) {
    title.textContent = "Último registro pendiente · Paso del Torrente";
    text.textContent = `Entrega 2 Fragmentos de datos a Masaru para cerrar el expediente: ${count} / 2.`;
  } else if (state.campaignChapter >= regions.length) {
    title.textContent = "Expediente completo";
    text.textContent = "Los siete informes están listos. Habla con Masaru para enviar la conclusión de DATS.";
  } else if (state.masaruReports[chapter]) {
    title.textContent = `Informe enviado · ${regions[chapter].name}`;
    text.textContent = "DATS recibió el análisis. Masaru y Agumon seguirán el siguiente rastro junto a Iris.";
  } else {
    title.textContent = `Análisis de campo · ${regions[chapter].name}`;
    text.textContent = `Reúne 2 Fragmentos de datos y entrégaselos a Masaru cuando quieras: ${count} / 2.`;
  }
}


function updateFieldLoop() {
  const currentChapter = Math.min(state.campaignChapter, regions.length - 1);
  let phase = 0;
  if (!state.inHub && state.partnerHp <= 0) {
    phase = 0;
  } else if (state.storyStage < 5) {
    phase = state.inHub ? (state.storyStage === 4 ? 3 : 0) : state.storyStage === 3 ? 2 : state.storyStage === 4 ? 3 : 1;
  } else if (state.campaignChapter >= regions.length) {
    phase = 3;
  } else if (state.campaignBosses[currentChapter]) {
    phase = 3;
  } else if (state.inHub || state.regionIndex !== currentChapter) {
    phase = 0;
  } else {
    phase = state.storyClues[currentChapter] ? 2 : 1;
  }
  const names = ["PREPARAR", "RASTREAR", "COMBATIR", "INFORMAR"];
  const phaseLabel = $("fieldLoopPhase");
  const actionLabel = $("fieldLoopAction");
  const steps = $("fieldLoopSteps");
  if (!phaseLabel || !actionLabel || !steps) return;
  phaseLabel.textContent = state.endingChoice ? "CAMPAÑA CERRADA" : names[phase];
  if (state.endingChoice) {
    actionLabel.textContent = "El desenlace quedó registrado. Puedes seguir explorando y fortaleciendo el vínculo con tu compañero.";
  } else if (!state.inHub && state.partnerHp <= 0) {
    actionLabel.textContent = "Tu compañero está agotado. Usa un objeto de recuperación o vuelve al Nexo por el portal.";
  } else if (phase === 0 && state.storyStage === 0) {
    actionLabel.textContent = "Acércate a Iris en el Nexo Central y acepta la investigación.";
  } else if (phase === 0) {
    actionLabel.textContent = state.campaignBosses[currentChapter]
      ? "Regresa al Nexo Central y lleva la evidencia a Iris."
      : `Prepara a tu compañero y toma el tren hacia ${regions[currentChapter].name}.`;
  } else if (phase === 1 && state.storyStage === 1) {
    const residue = Math.min(3, window.dsoGetItemAmount?.("signal-residue") || 0);
    actionLabel.textContent = `En Pradera de Datos, gana combates y reúne residuos de señal: ${residue} / 3.`;
  } else if (phase === 1) {
    actionLabel.textContent = `Explora ${regions[currentChapter].name}; habla con los Digimon y pregunta por el mundo humano.`;
  } else if (phase === 2 && state.storyStage === 3) {
    actionLabel.textContent = "Activa el Estabilizador en la Pradera y derrota al Guardián de la Brecha.";
  } else if (phase === 2) {
    actionLabel.textContent = `Encuentra a ${STORY_BOSSES[currentChapter]} y aprovecha sus debilidades elementales.`;
  } else if (state.campaignChapter >= regions.length) {
    actionLabel.textContent = "Habla con Iris en el Nexo para decidir el destino del puente entre mundos.";
  } else if (state.inHub) {
    actionLabel.textContent = "Habla con Iris, entrega la evidencia y reclama la recompensa del episodio.";
  } else {
    actionLabel.textContent = "El guardián cayó: vuelve al Nexo Central y entrega la evidencia a Iris.";
  }
  [...steps.querySelectorAll("[data-loop-step]")].forEach((step, index) => {
    step.classList.toggle("is-current", index === phase && !state.endingChoice);
    step.classList.toggle("is-complete", index < phase || Boolean(state.endingChoice));
    if (index === phase && !state.endingChoice) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  });
}

function updateFieldFavorUI() {
  const panel = $("socialQuest");
  const title = $("socialQuestTitle");
  const text = $("socialQuestText");
  if (!panel || !title || !text) return;
  const favor = state.fieldFavors.find((entry) => entry?.status === "active");
  if (!favor) { panel.hidden = true; return; }
  const count = Math.min(2, window.dsoGetItemAmount?.("data-shard") || 0);
  title.textContent = `${favor.requester} · ${regions[favor.regionIndex].name}`;
  const template = count >= 2
    ? "Tienes {count} / 2 Fragmentos de datos. Vuelve a hablar con {requester} para ayudarle."
    : "Reúne Fragmentos de datos en combates: {count} / 2. Luego vuelve con {requester} en {zone}.";
  text.textContent = (window.dsoT?.(template) || template)
    .replaceAll("{count}", String(count)).replaceAll("{requester}", favor.requester)
    .replaceAll("{zone}", regions[favor.regionIndex].name);
  panel.hidden = false;
}

function storyBossActive(index) {
  if (index === 0) return state.storyStage === 3 && !state.campaignBosses[0];
  return state.storyStage >= 5 && state.campaignChapter === index && Boolean(state.storyClues[index]) && !state.campaignBosses[index];
}

function ensureWorldDigimon() {
  if (state.inHub) return;
  const regionIndex = state.regionIndex;
  const regionElements = [
    ["Fuego", "Planta", "Tierra", "Luz", "Oscuridad"],
    ["Acero", "Eléctrico", "Tierra", "Agua", "Nulo"],
    ["Planta", "Oscuridad", "Luz", "Viento", "Tierra"],
    ["Agua", "Hielo", "Viento", "Acero", "Eléctrico"],
    ["Luz", "Oscuridad", "Eléctrico", "Acero", "Viento"],
    ["Planta", "Fuego", "Tierra", "Agua", "Luz", "Viento"],
    ["Agua", "Hielo", "Eléctrico", "Planta", "Acero", "Viento"],
  ][regionIndex];
  let group = state.worldDigimon.filter((item) => item.regionIndex === regionIndex);
  group = group.filter((item) => sprites.some((sprite) => sprite.id === item.spriteId));
  if (group.length >= 7) {
    if (group[4]) {
      group[4].uid = regionIndex === 0 ? "r0-4-breach-guardian" : `r${regionIndex}-story-boss`;
      group[4].isBoss = storyBossActive(regionIndex);
      group[4].storyBossName = STORY_BOSSES[regionIndex];
      if (group[4].isBoss) { group[4].personality = "territorial"; group[4].behavior = "alert"; group[4].respawnAt = 0; }
      else if (state.campaignBosses[regionIndex]) group[4].personality = "errante";
    }
    state.worldDigimon = state.worldDigimon.filter((item) => item.regionIndex !== regionIndex).concat(group);
    return;
  }
  const pool = sprites.filter((sprite) => hasCombatClips(sprite)
    && sprite.id.startsWith("digimon_world_dawn_battle_")
    && regionElements.includes(digimonRecord(sprite)?.element)
    && sprite.id !== state.partnerId);
  const used = new Set(group.map((item) => item.spriteId));
  const candidates = pool.filter((item) => !used.has(item.id));
  const picks = candidates.length ? candidates : pool;
  const personalities = ["curioso", "tímido", "errante", "sociable", "territorial", "errante", "curioso"];
  const anchors = regions[regionIndex].digimonSpawns || [[35,27],[44,26],[48,33],[34,35],[54,28],[57,36],[41,39]];
  while (group.length < 7 && picks.length) {
    const i = group.length;
    const sprite = picks[(i * 7 + regionIndex * 13) % picks.length];
    const [tx, ty] = anchors[i];
    const uid = regionIndex === 0 && i === 4 ? "r0-4-breach-guardian" : `r${regionIndex}-${i}-${sprite.sourceIndex}`;
    group.push({ uid, regionIndex, spriteId: sprite.id, speciesId: digimonRecord(sprite)?.id || null,
      x: tx * TILE, y: ty * TILE, homeX: tx * TILE, homeY: ty * TILE, targetX: tx * TILE, targetY: ty * TILE,
      direction: "down", personality: personalities[i], isBoss: i === 4 && storyBossActive(regionIndex), storyBossName: i === 4 ? STORY_BOSSES[regionIndex] : "", behavior: "idle", wait: 1 + i * .3,
      interactionUntil: 0, respawnAt: 0 });
  }
  if (group[4]) {
    group[4].uid = regionIndex === 0 ? "r0-4-breach-guardian" : `r${regionIndex}-story-boss`;
    group[4].isBoss = storyBossActive(regionIndex);
    group[4].storyBossName = STORY_BOSSES[regionIndex];
    if (group[4].isBoss) { group[4].personality = "territorial"; group[4].behavior = "alert"; group[4].respawnAt = 0; }
    else if (state.campaignBosses[regionIndex]) group[4].personality = "errante";
  }
  state.worldDigimon = state.worldDigimon.filter((item) => item.regionIndex !== regionIndex).concat(group);
  if (!state.activeWorldDigimonUid && group[0]) state.enemyId = group[0].spriteId;
}

function blocked(x, y) {
  if (x < TILE || y < TILE * 4 || x > MAP_WIDTH - TILE || y > MAP_HEIGHT - TILE) return true;
  if (state.inHub) return !hubWalkable(x, y);
  const sceneMask = FIELD_WALK_MASK_PIXELS[state.regionIndex];
  if (sceneMask) {
    const px = Math.floor(x / MAP_WIDTH * sceneMask.width), py = Math.floor(y / MAP_HEIGHT * sceneMask.height);
    if (px < 0 || py < 0 || px >= sceneMask.width || py >= sceneMask.height) return true;
    return sceneMask.data[(py * sceneMask.width + px) * 4] <= 127;
  }
  if (regions[state.regionIndex].kind === "harbor"
    && (x < TILE * 4 || x > MAP_WIDTH - TILE * 4 || y < TILE * 4)) return true;
  const near = (px, py, radius) => Math.hypot(x - px, y - py) < radius;
  if (near(32 * TILE, 16 * TILE, 65) || near(47 * TILE, 18 * TILE, 60)) return true;
  for (const item of deco) {
    if (["tree", "rock", "ruin", "crystal", "beacon", "dock"].includes(item.type)
      && Math.hypot(x - item.x, y - item.y) < 19 * item.scale) return true;
  }
  return false;
}

function distanceTo(x, y) {
  return Math.hypot(state.player.x - x, state.player.y - y);
}

function nearestWorldDigimon(maxDistance = Infinity) {
  return state.worldDigimon.filter((item) => item.regionIndex === state.regionIndex && !item.respawnAt)
    .map((item) => ({ item, distance: distanceTo(item.x, item.y) }))
    .filter((entry) => entry.distance <= maxDistance)
    .sort((a, b) => a.distance - b.distance)[0]?.item || null;
}

function showDialogueLine() {
  const line = state.dialogueLines[state.dialogueLineIndex];
  if (!line) { showDialogueChoices(); return; }
  $("dialogueText").textContent = line;
  $("dialogueFooterHint").textContent = "ENTER / E PARA CONTINUAR";
  $("dialogueChoices").replaceChildren();
  $("dialogueContinue").hidden = false;
  $("dialogueContinue").textContent = state.dialogueLineIndex < state.dialogueLines.length - 1 ? "SIGUIENTE ↵" : "RESPONDER ↵";
}

function showDialogueChoices() {
  if (String(state.dialogueEntityUid || "").startsWith("hub:")) {
    if (state.dialogueEntityUid === "hub:Iris") showIrisChoices();
    else if (state.dialogueEntityUid === "hub:Daimon Masaru") showMasaruChoices();
    else closeDialogue();
    return;
  }
  const wild = state.worldDigimon.find((item) => item.uid === state.dialogueEntityUid);
  if (!wild) return closeDialogue();
  $("dialogueText").textContent = "¿Qué quieres preguntarle?";
  $("dialogueFooterHint").textContent = "ELIGE UNA PREGUNTA";
  $("dialogueContinue").hidden = true;
  const choices = [
    ["name", "¿Quién eres?"],
    ["human", "¿Qué está pasando en el mundo humano?"],
    ["friends", "¿Qué hacen los otros Digimon?"],
    ["memory", "¿Qué recuerdas de antes de la grieta?"],
    ["bond", "Quedémonos un rato juntos"],
    ...(["sociable", "curioso"].includes(wild.personality)
      ? [[wild.scanInvited ? "scanstatus" : "recruit", wild.scanInvited ? "Ya compartiste tus datos" : "¿Quieres unirte a mi equipo?"]] : []),
    ["battle", "Proponer combate"],
    ["bye", "Despedirse"],
  ];
  const favor = state.fieldFavors[wild.regionIndex];
  if (["sociable", "curioso"].includes(wild.personality) && (wild.trust || 0) >= 1
    && (!favor || (favor.status === "active" && favor.uid === wild.uid))) {
    const count = Math.min(2, window.dsoGetItemAmount?.("data-shard") || 0);
    const labelTemplate = !favor ? "Ayudar con un recuerdo"
      : count >= 2 ? "Entregar Fragmentos · {count} / 2" : "Encargo de memoria · {count} / 2";
    choices.splice(5, 0, ["favor", (window.dsoT?.(labelTemplate) || labelTemplate).replaceAll("{count}", String(count))]);
  }
  $("dialogueChoices").replaceChildren(...choices.map(([topic, label]) => {
    const button = document.createElement("button");
    button.type = "button"; button.className = topic === "battle" ? "dialogue-choice battle-choice" : "dialogue-choice";
    button.textContent = label; button.addEventListener("click", () => chooseDialogueTopic(topic, wild));
    return button;
  }));
}

function showIrisChoices() {
  const residue = window.dsoGetItemAmount?.("signal-residue") || 0;
  const choices = state.storyStage === 0 ? [["start", "Ayudarte con la señal"]]
    : state.storyStage === 1 ? [["check", `${residue >= 3 ? "Entregar residuos" : "Revisar residuos"} · ${Math.min(3, residue)} / 3`]]
      : state.storyStage === 2 ? [["status", "Preguntar por el estabilizador"]]
        : state.storyStage === 3 ? [["status", "Preguntar por la señal de la Pradera"]]
          : state.storyStage === 4 ? [["report", "Informar que el Guardián fue derrotado"]]
          : state.campaignChapter < regions.length
            ? state.campaignBosses[state.campaignChapter] ? [["reportChapter", `Entregar evidencia · ${window.dsoGetItemAmount?.(CAMPAIGN_EVIDENCE_IDS[state.campaignChapter]) || 0} / 1`]] : [["chapter", `Revisar expediente · Episodio ${String(state.campaignChapter + 1).padStart(2,"0")}`]]
            : [["finale", state.endingChoice ? "Revisar el desenlace" : "Decidir el destino del puente"]];
  $("dialogueText").textContent = state.storyStage === 1
    ? `Iris necesita 3 residuos de señal. Tienes ${Math.min(3, residue)} / 3.`
    : "¿Qué necesitas?";
  $("dialogueFooterHint").textContent = "INVESTIGACIÓN · PLAZA DE TAMERS";
  $("dialogueContinue").hidden = true;
  $("dialogueChoices").replaceChildren(...choices.map(([action, label]) => {
    const button = document.createElement("button"); button.type = "button"; button.className = "dialogue-choice";
    button.textContent = label; button.addEventListener("click", () => chooseIrisAction(action)); return button;
  }));
}

const MASARU_REPORT_LINES = [
  ["El patrón de los residuos coincide con una solicitud de ayuda, no con una intrusión.", "DATS confirma que la señal nació en una red humana. El Guardián intentaba mantener abierto el canal."],
  ["El registro de Kernel conserva una orden que llegó desde un centro de datos apagado.", "Agumon encontró la misma firma en la señal que DATS detectó antes de enviarnos."],
  ["El reloj del Bosque Corrupto repitió el instante en que comenzó el contacto.", "La señal llevaba horas intentando volver a su origen; no estaba atacando la red."],
  ["La corriente del Puerto de Comandos transportó una respuesta humana por el cable submarino.", "DATS nunca había registrado una comunicación desde el Mundo Digital. Ya sabemos que ambos lados se estaban contestando."],
  ["La Ciudad Espejo copió calles humanas para que pudiéramos reconocer el mensaje.", "La copia salió mal porque el Nexo interpretó la llamada de auxilio como una amenaza."],
  ["La raíz enlaza el laboratorio del Proyecto Faro con el pulso que recibimos en DATS.", "Faro envió la señal para pedir ayuda cuando su red empezó a fallar. Agumon y yo ya tenemos el origen."],
  ["El Nexo Primario preparó el cierre total para proteger los dos mundos.", "El expediente está completo. Voy a informar a DATS y dejar la decisión del puente en tus manos y las de Iris."],
];

function masaruCurrentChapter() {
  return Math.min(regions.length - 1, Math.max(0, state.storyStage < 5 ? 0 : state.campaignChapter));
}

function masaruClueReady(chapter) {
  return chapter === 0 ? state.storyStage >= 3 : Boolean(state.storyClues[chapter]);
}

function masaruStoryLines() {
  const chapter = masaruCurrentChapter();
  if (!state.masaruBriefingSeen) return [
    "Soy Daimon Masaru, miembro de DATS. Nos enviaron al Nexo porque una señal del Mundo Digital atravesó redes humanas antes de que empezaran a fallar.",
    "Mi misión es averiguar quién la envió y si es una llamada de auxilio o una amenaza. Agumon viene conmigo; Iris coordina la investigación desde aquí.",
    "Voy a levantar un expediente para DATS. Cuando encontremos una pista clara, tráeme dos Fragmentos de datos y comparo su firma con nuestros registros.",
  ];
  if (state.campaignChapter >= regions.length && !state.masaruReports[regions.length - 1]) return [
    "Iris tomó la decisión sobre el puente, pero el informe final de DATS todavía está incompleto.",
    "Agumon y yo necesitamos dos Fragmentos de datos del Paso del Torrente para registrar cómo respondió el Nexo.",
  ];
  if (state.campaignChapter >= regions.length) return [
    "El expediente de DATS está completo. La señal empezó como una llamada humana y el Mundo Digital trató de responder.",
    state.endingChoice === "seal"
      ? "Informaré a DATS de que el puente quedó sellado. Agumon y yo nos aseguraremos de que la señal no vuelva a poner a nadie en peligro."
      : state.endingChoice === "recalibrate"
        ? "DATS sabe que el puente quedó recalibrado. Agumon y yo vamos a vigilar el canal para que los dos mundos puedan hablar sin otra brecha."
        : "Cuando Iris registre el desenlace, enviaré la conclusión a DATS. La respuesta final sobre el puente todavía te corresponde a ti." ,
  ];
  if (state.masaruReports[chapter]) return [
    `Ya envié a DATS el informe de ${regions[chapter].name}.`,
    chapter < regions.length - 1
      ? "Agumon y yo seguiremos el siguiente rastro. Cuando Iris abra el próximo expediente, volveremos a comparar sus datos."
      : "El origen está localizado. Solo falta cerrar el expediente junto a Iris.",
  ];
  if (state.storyStage < 5) {
    if (state.storyStage === 0) return ["Estoy esperando que Iris confirme el primer rastro. La señal llegó por una red humana, pero su origen está del otro lado.", "Agumon y yo vinimos a investigar y a proteger a quien esté intentando responder."];
    if (state.storyStage === 1) return ["Iris está reuniendo residuos de la señal para calibrar el estabilizador.", "DATS pidió que identifiquemos el origen antes de tratarla como una amenaza. Cuando aparezca la pista, tráeme dos Fragmentos de datos para el análisis."];
    if (state.storyStage < 4) return ["El patrón de los residuos coincide con el pulso que detectó DATS.", "Activa el estabilizador y encuentra al Guardián. Agumon y yo vamos a registrar cómo reacciona la señal."];
    return ["El Guardián protegía el borde de la brecha; no la abrió.", "Trae dos Fragmentos de datos cuando Iris confirme la pista. Quiero comparar el núcleo con el registro de DATS antes de informar a la base."];
  }
  if (state.campaignBosses[chapter]) return [
    `${STORY_BOSSES[chapter]} cayó. Agumon y yo vimos la señal replegarse hacia el Nexo.`,
    "Entrega la evidencia a Iris y vuelve con dos Fragmentos de datos. DATS necesita ambas lecturas para reconstruir el origen.",
  ];
  if (masaruClueReady(chapter)) return [
    `La pista de ${regions[chapter].name} ya está localizada. Estoy esperando dos Fragmentos de datos para analizar su firma.`,
    "Entrégamelos cuando quieras; Agumon y yo compararemos el registro mientras tú sigues el rastro del Guardián.",
  ];
  return [
    `DATS recibió un eco de ${regions[chapter].name}, pero todavía no puedo identificar la fuente.`,
    "Habla con los Digimon de la zona para encontrar la pista. Agumon y yo seguiremos vigilando el pulso desde el Nexo.",
  ];
}

function showMasaruChoices() {
  const chapter = masaruCurrentChapter();
  const count = Math.min(2, window.dsoGetItemAmount?.("data-shard") || 0);
  const choices = [];
  if (state.campaignChapter >= regions.length && state.masaruReports[regions.length - 1]) {
    choices.push(["review", "Revisar el expediente DATS"]);
  } else if (state.masaruReports[chapter]) {
    choices.push(["review", `Revisar informe · ${regions[chapter].name}`]);
  } else {
    choices.push(["report", `Entregar Fragmentos al DATS · ${count} / 2`, count >= 2]);
  }
  choices.push(["leave", "Seguir investigando"]);
  $("dialogueText").textContent = `DATS · ${regions[chapter].name} · Fragmentos de datos: ${count} / 2. Puedes entregarlos en cuanto reúnas ambos.`;
  $("dialogueMood").textContent = "DATS · INVESTIGACIÓN DE CAMPO";
  $("dialogueFooterHint").textContent = "INFORME PERSONAL DE MASARU";
  $("dialogueContinue").hidden = true;
  $("dialogueChoices").replaceChildren(...choices.map(([action, label, enabled = true]) => {
    const button = document.createElement("button");
    button.type = "button"; button.className = "dialogue-choice"; button.textContent = label;
    button.disabled = !enabled;
    button.addEventListener("click", () => chooseMasaruAction(action));
    return button;
  }));
}

function chooseMasaruAction(action) {
  if (action === "leave") return closeDialogue();
  if (action === "report") {
    const chapter = masaruCurrentChapter();
    const itemCount = window.dsoGetItemAmount?.("data-shard") || 0;
    if (itemCount < 2 || !window.dsoConsumeMaterials?.({ "data-shard": 2 })) {
      state.dialogueLines = [`Nos faltan Fragmentos de datos para el análisis. Tienes ${Math.min(2, itemCount)} de 2; los Digimon salvajes dejan algunos al derrotarlos.`];
    } else {
      state.masaruReports[chapter] = true;
      state.bond = Math.min(100, state.bond + 2);
      window.dsoGrantCurrency?.(10 + chapter * 2);
      window.dsoGrantMaterial?.("nano-cell", 1);
      const analysis = masaruClueReady(chapter) || state.campaignBosses[chapter]
        ? MASARU_REPORT_LINES[chapter]
        : ["Los Fragmentos confirman que el pulso también dejó rastro en esta zona.", "Todavía falta una pista para identificar su origen; guardé esta lectura como referencia inicial para DATS."];
      state.dialogueLines = [...analysis, "Informe enviado a DATS · +vínculo · +DigiPlatinos · Celda nano recibida."];
      saveProgress(false);
      window.dispatchEvent(new Event("dso-progress-updated"));
    }
    state.dialogueLineIndex = 0; showDialogueLine(); updateMasaruCaseUI();
    return;
  }
  state.dialogueLines = masaruStoryLines();
  state.dialogueLineIndex = 0;
  showDialogueLine();
}

function chooseIrisAction(action) {
  const lines = {
    start: ["Soy Iris, analista de señales del Nexo.", "Una transmisión bajo los muelles está alterando los datos de la Pradera. Trae tres residuos de señal; necesito calibrar un estabilizador antes de que la brecha se abra más."],
    check: [`Registro actualizado: ${Math.min(3, window.dsoGetItemAmount?.("signal-residue") || 0)} de 3 residuos.`, "Los combates en Pradera de Datos dejan expuestos pequeños restos de esa transmisión."],
    calibrate: ["Los residuos encajan. Ya calibré el estabilizador; actívalo en Pradera de Datos desde el inventario.", "La descarga debería atraer al Digimon que está anclando la brecha. No lo confundas con una señal común."],
    status: ["La señal está activa. El guardián la está manteniendo abierta.", "Activa el estabilizador en la Pradera para obligarlo a mostrarse."],
    report: [...STORY_BOSS_LINES[0], "Archivo el primer informe. El siguiente rastro apunta al centro de datos humano."],
    chapter: [STORY_BRIEFINGS[state.campaignChapter] || "La investigación está completa. Queda decidir el destino del puente.", "Habla con los Digimon de esta zona y pregunta por el mundo humano. La pista hará aparecer al guardián de la brecha."],
    reportChapter: [...(STORY_BOSS_LINES[state.campaignChapter] || []), "El informe queda archivado y la siguiente ruta ya está abierta."],
    finale: ["Proyecto Faro no intentó invadir el Mundo Digital: fue una llamada de emergencia enviada por humanos cuando sus redes empezaron a fallar.", "El Nexo Primario interpretó la llamada como una amenaza y preparó un cierre total. Ahora puedes recalibrar el puente para mantener el contacto o sellarlo para proteger ambos mundos."],
  };
  if (action === "start" && state.storyStage === 0) state.storyStage = 1;
  if (action === "check" && state.storyStage === 1 && (window.dsoGetItemAmount?.("signal-residue") || 0) >= 3) {
    if (!window.dsoConsumeMaterials?.({ "signal-residue": 3 })) {
      state.dialogueLines = ["Todavía faltan residuos. Vuelve cuando tengas los tres." ]; state.dialogueLineIndex = 0; showDialogueLine(); return;
    }
    state.storyStage = 2;
    window.dsoGrantMaterial?.("data-stabilizer", 1);
    window.dsoGrantMaterial?.("nano-cell", 1);
  }
  if (action === "report" && state.storyStage === 4) {
    if (!(window.dsoGetItemAmount?.(CAMPAIGN_EVIDENCE_IDS[0]) > 0)
      || !window.dsoConsumeMaterials?.({ [CAMPAIGN_EVIDENCE_IDS[0]]: 1 })) {
      state.dialogueLines = ["El núcleo del Guardián no aparece en tu inventario. Vuelve a la Pradera y revisa sus datos antes de entregar el informe."];
      state.dialogueLineIndex = 0; showDialogueLine(); return;
    }
    state.storyStage = 5;
    state.campaignBosses[0] = true;
    state.campaignChapter = 1;
    renderTrainRoutes();
    window.dsoGrantMaterial?.("kernel-chip", 2);
    window.dsoGrantMaterial?.("data-shard", 5);
    window.dsoGrantCurrency?.(15);
  }
  if (action === "reportChapter" && state.campaignBosses[state.campaignChapter]) {
    const evidenceId = CAMPAIGN_EVIDENCE_IDS[state.campaignChapter];
    if (!(window.dsoGetItemAmount?.(evidenceId) > 0) || !window.dsoConsumeMaterials?.({ [evidenceId]: 1 })) {
      state.dialogueLines = ["El informe necesita la evidencia del guardián. Revisa el apartado Misión de tu inventario."];
      state.dialogueLineIndex = 0; showDialogueLine(); return;
    }
    window.dsoGrantMaterial?.("data-shard", 4);
    window.dsoGrantMaterial?.("kernel-chip", 1);
    const chapterReward = 15 + state.campaignChapter * 3;
    window.dsoGrantCurrency?.(chapterReward);
    state.campaignChapter = Math.min(regions.length, state.campaignChapter + 1);
    renderTrainRoutes();
    updateRegionUI();
  }
  if (action === "finale" && state.campaignChapter >= regions.length) window.dispatchEvent(new Event("dso-ending-unlocked"));
  const script = lines[action] || lines.status;
  state.dialogueLines = script; state.dialogueLineIndex = 0;
  $("dialogueMood").textContent = "NEXO CENTRAL · INVESTIGACIÓN";
  showDialogueLine(); updateMissionUI(); saveProgress(false);
}

function chooseDialogueTopic(topic, wild) {
  if (topic === "bye") return closeDialogue();
  if (topic === "battle") { closeDialogue(); openCombat(wild); return; }
  const name = digimonDisplayName(spriteById.get(wild.spriteId));
  if (topic === "favor") {
    const regionIndex = wild.regionIndex;
    const favor = state.fieldFavors[regionIndex];
    if (!favor) {
      state.fieldFavors[regionIndex] = { status: "active", regionIndex, uid: wild.uid, requester: name };
      state.dialogueLines = [FIELD_FAVOR_REQUESTS[regionIndex], "Los combates salvajes dejan Fragmentos de datos. Cuando tengas dos, vuelve a hablar conmigo aquí."];
      const toast = window.dsoT?.("Encargo de {name} añadido · 2 Fragmentos de datos.") || "Encargo de {name} añadido · 2 Fragmentos de datos.";
      showToastMessage(toast.replaceAll("{name}", name));
    } else if (favor.status === "active" && favor.uid === wild.uid) {
      const count = Math.min(2, window.dsoGetItemAmount?.("data-shard") || 0);
      if (count >= 2 && window.dsoConsumeMaterials?.({ "data-shard": 2 })) {
        state.fieldFavors[regionIndex] = { ...favor, status: "complete" };
        wild.trust = (wild.trust || 0) + 2;
        state.bond = Math.min(100, state.bond + 8);
        state.player.xp += 15;
        while (state.player.xp >= state.player.level * 50) {
          state.player.xp -= state.player.level * 50;
          state.player.level += 1;
        }
        window.dsoGrantCurrency?.(12);
        state.dialogueLines = ["Gracias. Ahora recuerdo lo que intentábamos decirles.", FIELD_FAVOR_MEMORIES[regionIndex]];
        showToastMessage(window.dsoT?.("Recuerdo recuperado · +8 vínculo · +15 EXP · +12 DigiPlatinos.") || "Recuerdo recuperado · +8 vínculo · +15 EXP · +12 DigiPlatinos.");
      } else {
        const status = window.dsoT?.("{name}: «Todavía necesito dos Fragmentos de datos. Tienes {count} / 2.»") || "{name}: «Todavía necesito dos Fragmentos de datos. Tienes {count} / 2.»";
        state.dialogueLines = [status.replaceAll("{name}", name).replaceAll("{count}", String(count)), "Gana combates en esta zona y vuelve a conversar conmigo."];
      }
    } else {
      const archived = window.dsoT?.("{name}: «Este recuerdo ya quedó archivado. Gracias por escuchar a los Digimon de la zona.»") || "{name}: «Este recuerdo ya quedó archivado. Gracias por escuchar a los Digimon de la zona.»";
      state.dialogueLines = [archived.replaceAll("{name}", name)];
    }
    state.dialogueLineIndex = 0;
    updateFieldFavorUI();
    updateProgressUI();
    saveProgress(false);
    showDialogueLine();
    return;
  }
  const regionLines = [
    [`Un celular humano empezó a recibir avisos de una ciudad que no aparece en ningún mapa.`, `Después, las pantallas de los ómnibus repitieron esta pradera. El ruido viene de la red de telecomunicaciones.`, `La señal cruza de este lado al mundo humano. Si no cerramos las brechas, ambos mundos van a mezclarse.`],
    [`Un centro de datos del mundo humano está respondiendo a consultas que nadie envió.`, `Cada respuesta trae coordenadas de estas ruinas. Los técnicos creen que es una falla; nosotros sentimos que alguien busca una salida.`, `Hay que seguir los fragmentos de Kernel antes de que el error alcance servicios esenciales.`],
    [`Los sensores de energía humana registran pulsos con ritmo de corazón.`, `La corrupción se está colando por sistemas conectados: alarmas, redes eléctricas y señales de tránsito.`, `No es una invasión todavía. Es una puerta que se abre desde los dos lados.`],
    [`Un cable submarino empezó a transmitir datos aunque estaba desconectado.`, `El pulso se extiende por la costa y apunta a una terminal humana. Hay una Jogress antigua intentando contenerlo.`, `Si la señal llega a la red global, el mundo real verá lo que vive aquí… y también quedará expuesto.`],
    [`Las ventanas muestran calles de una ciudad humana que no está conectada a esta red.`, `Algunos Digimon reconocen sus casas del otro lado, pero los recuerdos aparecen mezclados con datos de este mundo.`, `La brecha ya no solo cruza mensajes: está copiando lugares enteros. Encontremos su origen antes de que alcance a quienes viven allí.`],
    [`Los sensores de una reserva natural del mundo humano registraron pulsos bajo las raíces.`, `La señal aparece también aquí, en los senderos del bosque. Los Digimon creen que la brecha está copiando un ecosistema entero.`, `Sigamos el camino hasta el laboratorio abandonado y averigüemos qué empezó a transmitir.`],
    [`Una estación meteorológica costera perdió contacto después de detectar una corriente de datos bajo el agua.`, `Este puente cruza una grieta que corta la ruta. El Digimon que lo construyó dejó marcas para mostrar dónde pisar.`, `Crucemos la pasarela y encontremos el origen antes de que la señal alcance la red humana.`],
  ][state.regionIndex];
  const friend = state.worldDigimon.find((other) => other !== wild && other.regionIndex === state.regionIndex
    && !other.respawnAt && Math.hypot(other.x - wild.x, other.y - wild.y) < 145);
  const scripts = {
    name: [`${name} inclina la cabeza. «Soy ${name}. No todos los humanos se detienen a escuchar.»`, wild.personality === "sociable" ? `«Me gusta conversar. Cuando el grupo se asusta, intento mantenerlo unido.»` : `«Cada Digimon siente la grieta de una manera distinta. La mía me hace ${wild.personality === "tímido" ? "mantener distancia" : "seguir las señales"}.»`],
    human: regionLines,
    friends: friend ? [`${name} mira a ${digimonDisplayName(spriteById.get(friend.spriteId))}. «Nos encontramos siguiendo el mismo pulso.»`, `«Si nos movemos juntos, podemos avisarnos cuando cambie la señal. La grieta afecta a todos, no solo a los humanos.»`]
      : [`${name} baja la voz. «Los otros están dispersos, pero algunos se acercan cuando sienten que alguien los escucha.»`, `«Fíjate en quienes se reúnen cerca. Están intercambiando fragmentos de memoria para entender qué pasó.»`],
    memory: [`${name} cierra los ojos. «Antes de la grieta, seguía una ruta que olía a lluvia y cables calientes.»`, `«No recuerdo todo, pero alguien del mundo humano intentó responder a nuestra señal. Por eso todavía tengo esperanza.»`],
    bond: [`${name} se acomoda a tu lado, atento al bosque.`, `«A veces alcanza con quedarse y escuchar. Voy a recordar que no me dejaste solo.»`],
    recruit: (wild.trust || 0) >= 2 ? [`${name} sonríe. «Sí. Quiero conocer el mundo que estás intentando proteger.»`, `«Te confiaré mis datos. Completa mi escaneo en un combate y podré renacer en tu laboratorio.»`] : [`${name} duda. «Todavía no te conozco lo suficiente.»`, `«Habla conmigo otra vez y ayúdame a entender qué buscas.»`],
    scanstatus: [`${name} ya compartió la mitad de sus datos contigo.`, `«Un combate amistoso terminará el escaneo. Después podrás incubar mi Digiegg en el laboratorio.»`],
  };
  if (topic === "recruit" && !wild.scanInvited && (wild.trust || 0) >= 2) {
    const species = digimonRecord(spriteById.get(wild.spriteId));
    const message = species ? window.dsoAwardDigimonScan?.(species) : "";
    wild.scanInvited = true;
    if (message) showToastMessage(message);
  }
  if (topic === "human" && !state.storyClues[state.regionIndex]
    && (state.regionIndex === 0 || (state.storyStage >= 5 && state.campaignChapter === state.regionIndex))) {
    state.storyClues[state.regionIndex] = true;
    if (state.regionIndex > 0) ensureWorldDigimon();
    updateMissionUI();
    $("missionText").textContent = state.regionIndex === 0 ? "Pista humana registrada. Usa el estabilizador para revelar al guardián." : `Pista humana registrada. Busca a ${STORY_BOSSES[state.regionIndex]}.`;
    $("dialogueFooterHint").textContent = "PISTA AGREGADA A LA CRÓNICA";
    saveProgress(false);
    window.dispatchEvent(new Event("dso-progress-updated"));
  }
  if (!Array.isArray(wild.talkedTopics)) wild.talkedTopics = [];
  if (!wild.talkedTopics.includes(topic)) {
    wild.talkedTopics.push(topic);
    wild.trust = (wild.trust || 0) + 1;
    state.bond = Math.min(100, state.bond + (topic === "bond" ? 5 : 2));
    saveProgress(false);
    updateProgressUI();
  }
  state.dialogueLines = scripts[topic] || [];
  state.dialogueLineIndex = 0;
  showDialogueLine();
}

function openWildDialogue(wild) {
  if (!wild) return;
  state.dialogueEntityUid = wild.uid;
  state.dialogueOpen = true;
  $("dialogueName").textContent = digimonDisplayName(spriteById.get(wild.spriteId));
  $("dialogueMood").textContent = `${wild.personality.toUpperCase()} · VÍNCULO ${wild.trust || 0}`;
  const portrait = $("dialoguePortrait");
  const facePortrait = $("dialogueFacePortrait");
  facePortrait.hidden = true;
  portrait.hidden = false;
  portrait.classList.remove("dialogue-static-art");
  portrait.dataset.sprite = wild.spriteId;
  const spriteFrameWidth = spriteById.get(wild.spriteId)?.frameWidth || 40;
  portrait.dataset.spriteScale = String(Math.min(3.8, Math.max(1.45, 92 / spriteFrameWidth)));
  window.activateSprite?.(portrait, wild.spriteId, semanticAnimation(wild.spriteId, "idle"));
  const intro = wild.personality === "tímido" ? `«No te acerques de golpe… ¿querías hablar, ${state.player.name}?»`
    : wild.personality === "territorial" ? `«Te vi seguir la señal. Dime qué buscas, ${state.player.name}.»`
      : wild.personality === "sociable" ? `«${state.player.name}! Justo estaba contando historias. ¿Te quedas un rato?»`
        : wild.personality === "curioso" ? `«¡Un humano! ¿Tu mundo también tiene lunas, lluvia y caminos? Quiero saberlo todo.»`
          : `«Hola, ${state.player.name}. Esa grieta también está haciendo ruido en tu mundo, ¿verdad?»`;
  state.dialogueLines = [intro]; state.dialogueLineIndex = 0;
  showDialogueLine();
  $("dialogueModal").classList.add("open");
  $("dialogueModal").setAttribute("aria-hidden", "false");
}

function openHubDialogue(name, lookId, lines) {
  state.dialogueEntityUid = `hub:${name}`;
  state.dialogueOpen = true;
  state.dialogueLines = lines;
  state.dialogueLineIndex = 0;
  $("dialogueName").textContent = name;
  $("dialogueMood").textContent = name === "Daimon Masaru" ? "DATS · INVESTIGACIÓN DE CAMPO"
    : state.interiorIndex >= 0 ? "NEXO CENTRAL · SERVICIO" : "NEXO CENTRAL · PLAZA";
  const portrait = $("dialoguePortrait");
  portrait._spriteToken = (portrait._spriteToken || 0) + 1;
  portrait.dataset.sprite = lookId;
  const tamerLook = window.dsoTamerLooks?.[lookId];
  const facePortrait = $("dialogueFacePortrait");
  if (tamerLook?.portrait) {
    portrait.hidden = true;
    portrait.classList.remove("dialogue-static-art");
    facePortrait.src = tamerLook.portrait;
    facePortrait.hidden = false;
  } else if (tamerLook?.idle) {
    facePortrait.hidden = true;
    portrait.hidden = false;
    const frameWidth = tamerLook.frameWidth || 34, frameHeight = tamerLook.frameHeight || 34;
    const scale = Math.min(4.2, 112 / frameHeight);
    portrait.style.width = `${Math.round(frameWidth * scale)}px`;
    portrait.style.height = `${Math.round(frameHeight * scale)}px`;
    portrait.style.backgroundImage = `url("${tamerLook.idle}")`;
    portrait.style.backgroundSize = `${Math.round(frameWidth * scale)}px ${Math.round(frameHeight * scale)}px`;
    portrait.style.backgroundPosition = "center";
    portrait.style.backgroundRepeat = "no-repeat";
    portrait.classList.add("dialogue-static-art");
  } else {
    const spriteFrameWidth = spriteById.get(lookId)?.frameWidth || 34;
    portrait.dataset.spriteScale = String(Math.min(3.8, Math.max(1.45, 92 / spriteFrameWidth)));
    window.activateSprite?.(portrait, lookId, semanticAnimation(lookId, "idle"));
  }
  showDialogueLine();
  $("dialogueModal").classList.add("open");
  $("dialogueModal").setAttribute("aria-hidden", "false");
}

function advanceDialogue() {
  if (!state.dialogueOpen) return;
  if (state.dialogueLineIndex < state.dialogueLines.length - 1) {
    state.dialogueLineIndex += 1; showDialogueLine();
  } else if (state.dialogueEntityUid === "hub:Iris" || state.dialogueEntityUid === "hub:Daimon Masaru") showDialogueChoices();
  else if (String(state.dialogueEntityUid || "").startsWith("hub:")) closeDialogue();
  else showDialogueChoices();
}

function closeDialogue() {
  state.dialogueOpen = false; state.dialogueEntityUid = null; state.dialogueLines = [];
  $("dialogueModal").classList.remove("open");
  $("dialogueModal").setAttribute("aria-hidden", "true");
}

function moveWorldDigimon(dt, now) {
  const { hour } = worldConditions();
  const quietHours = hour >= 22 || hour < 5;
  for (const wild of state.worldDigimon) {
    if (wild.regionIndex !== state.regionIndex) continue;
    if (wild.isBoss) { wild.behavior = "alert"; wild.targetX = wild.x; wild.targetY = wild.y; continue; }
    if (wild.respawnAt && now >= wild.respawnAt) { wild.respawnAt = 0; wild.behavior = "idle"; wild.wait = 2; }
    if (wild.respawnAt) continue;
    if (wild.behavior === "alert" && wild.interactionUntil <= now) wild.behavior = "idle";
    if (["curioso", "tímido", "social"].includes(wild.behavior)) {
      wild.behavior = "idle";
      wild.targetX = wild.x; wild.targetY = wild.y;
    }
    const playerDistance = distanceTo(wild.x, wild.y);
    let desiredX = wild.targetX;
    let desiredY = wild.targetY;
    if (wild.personality === "sociable" && quietHours) {
      desiredX = wild.homeX; desiredY = wild.homeY;
      wild.behavior = Math.hypot(wild.x - wild.homeX, wild.y - wild.homeY) > 16 ? "walking" : "sleeping";
    } else if (wild.personality === "curioso" && playerDistance < 150 && playerDistance > 62 && !state.inCombat) {
      desiredX = state.player.x; desiredY = state.player.y; wild.behavior = "curioso";
    } else if (wild.personality === "tímido" && playerDistance < 125 && !state.inCombat) {
      const angle = Math.atan2(wild.y - state.player.y, wild.x - state.player.x);
      desiredX = wild.x + Math.cos(angle) * 100; desiredY = wild.y + Math.sin(angle) * 100; wild.behavior = "tímido";
    } else if (wild.interactionUntil > now) {
      wild.behavior = "alert";
    } else {
      const friend = state.worldDigimon.find((other) => other !== wild && other.regionIndex === state.regionIndex
        && !other.respawnAt && Math.hypot(other.x - wild.x, other.y - wild.y) < 115);
      if (friend && (wild.personality === "sociable" || friend.personality === "sociable")) {
        const dist = Math.hypot(friend.x - wild.x, friend.y - wild.y);
        if (dist > 48) { desiredX = friend.x; desiredY = friend.y; wild.behavior = "social"; }
        else {
          wild.behavior = "idle"; wild.wait = Math.max(wild.wait, .5);
          wild.targetX = wild.x; wild.targetY = wild.y;
          if (now >= (wild.socialCooldown || 0)) {
            const chatter = state.campaignBosses[wild.regionIndex] ? FIELD_RESOLVED_CHATTER[wild.regionIndex]
              : state.storyClues[wild.regionIndex] ? FIELD_CLUE_CHATTER[wild.regionIndex]
                : FIELD_AMBIENT_CHATTER[wild.regionIndex];
            wild.speechText = chatter[Math.floor(seeded(wild.uid.length * 31 + Math.floor(now / 7000) + state.regionIndex) * chatter.length)];
            wild.speechUntil = now + 3200;
            wild.socialCooldown = now + 8500;
          }
        }
      }
    }
    const dx = desiredX - wild.x, dy = desiredY - wild.y;
    const dist = Math.hypot(dx, dy);
    const activelyMoving = dist > 5 && (!['idle','alert'].includes(wild.behavior) || dist > 20);
    if (activelyMoving) {
      const step = Math.min(dist, 34 * dt);
      const nx = wild.x + dx / dist * step, ny = wild.y + dy / dist * step;
      if (!blocked(nx, ny) && !state.worldDigimon.some((other) => other !== wild && other.regionIndex === state.regionIndex
        && !other.respawnAt && Math.hypot(other.x - nx, other.y - ny) < 24)) {
        wild.x = nx; wild.y = ny;
      } else if (wild.behavior === "walking") wild.wait = 0;
      if (Math.abs(dx) > Math.abs(dy)) wild.direction = dx < 0 ? "left" : "right";
      else wild.direction = dy < 0 ? "up" : "down";
      if (wild.behavior === "idle") wild.behavior = "walking";
    } else if (wild.behavior === "walking" || wild.behavior === "social") wild.behavior = "idle";
    wild.wait -= dt;
    if (wild.wait <= 0 && !["curioso", "tímido", "social", "alert"].includes(wild.behavior)) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 45 + Math.random() * 120;
      let tx = Math.max(TILE * 2, Math.min(MAP_WIDTH - TILE * 2, wild.homeX + Math.cos(angle) * radius));
      let ty = Math.max(TILE * 5, Math.min(MAP_HEIGHT - TILE * 2, wild.homeY + Math.sin(angle) * radius));
      if (blocked(tx, ty)) { tx = wild.homeX; ty = wild.homeY; }
      wild.targetX = tx; wild.targetY = ty;
      wild.behavior = "walking"; wild.wait = 2 + Math.random() * 3;
    }
  }
}

function crossPortal(now) {
  if (state.inHub || state.inCombat || state.dialogueOpen || now < state.portalTravelLockedUntil) return false;
  const portal = regions[state.regionIndex].portal;
  if (distanceTo(portal.x * TILE, portal.y * TILE) > 29) return false;
  state.portalTravelLockedUntil = now + 1400;
  pressed.clear();
  state.inHub = true;
  state.interiorIndex = -1;
  state.partnerHp = 100;
  updateProgressUI();
  state.mapWaypoint = null;
  state.player.moving = false;
  state.player.x = HUB_SPAWN.x; state.player.y = HUB_SPAWN.y;
  updateRegionUI();
  camera.follow = true;
  camera.initialized = false;
  resetPartnerTrail();
  showToastMessage("Volviste al Nexo Central · compañero recuperado en zona segura.");
  saveProgress(false);
  return true;
}

function enterHubInterior(index) {
  if (!state.inHub || state.interiorIndex >= 0 || !HUB_INTERIOR_IMAGES[index]) return;
  state.exteriorPosition = { x: state.player.x, y: state.player.y };
  state.interiorIndex = index;
  state.player.x = HUB_INTERIOR_MAP.x + 390 * HUB_SCALE;
  state.player.y = HUB_INTERIOR_MAP.y + 286 * HUB_SCALE;
  state.player.direction = "up";
  state.mapWaypoint = null; pressed.clear();
  camera.follow = true; camera.initialized = false;
  resetPartnerTrail(); updateRegionUI(); saveProgress(false);
  showToastMessage(index === 1 ? "Entraste al taller de equipo." : "Entraste a la casa comunal de Tamers.");
}

function leaveHubInterior() {
  if (state.interiorIndex < 0) return;
  state.interiorIndex = -1;
  if (state.exteriorPosition) { state.player.x = state.exteriorPosition.x; state.player.y = state.exteriorPosition.y; }
  state.exteriorPosition = null;
  state.mapWaypoint = null; pressed.clear();
  camera.follow = true; camera.initialized = false;
  resetPartnerTrail(); updateRegionUI(); saveProgress(false);
}

function openTrainRoutes() {
  if (!state.inHub || state.interiorIndex >= 0) return;
  const modal = $("trainModal");
  modal.classList.add("open"); modal.setAttribute("aria-hidden", "false");
}

function presenceRegionIndex() {
  return state.inHub ? (state.interiorIndex >= 0 ? HUB_INTERIOR_PRESENCE_START + state.interiorIndex : HUB_PRESENCE_REGION) : state.regionIndex;
}

function renderTrainRoutes() {
  const container = $("trainRoutes"); container.replaceChildren();
  for (let index = 0; index < regions.length; index += 1) {
    const button = document.createElement("button"); button.type = "button"; button.className = "train-route";
    const unlocked = state.storyStage < 5 ? index === 0 : index <= state.campaignChapter;
    button.disabled = !unlocked;
    const number = document.createElement("small"); number.textContent = `SECTOR ${String(index + 1).padStart(2, "0")}`;
    const title = document.createElement("strong"); title.textContent = regions[index].name;
    const detail = document.createElement("span"); detail.textContent = unlocked ? `${regions[index].enemyAttribute} · ${index === state.campaignChapter && index < regions.length ? "EPISODIO ACTUAL" : "RUTA ABIERTA"}` : "COMPLETA EL EPISODIO ANTERIOR";
    button.append(number, title, detail); button.addEventListener("click", () => boardTrain(index)); container.append(button);
  }
}

// On phones the zone chat starts collapsed so it does not cover the map.
const chatState = { channel: null, after: 0, busy: false, collapsed: window.matchMedia?.("(max-width: 720px)").matches === true };
function renderChatMessages(messages, replace = false) {
  const container = $("chatMessages");
  if (replace) { container.replaceChildren(); chatState.after = 0; }
  for (const message of messages || []) {
    const row = document.createElement("p"); row.className = `chat-line${message.isOwner ? " owner" : ""}`;
    const name = document.createElement("b"); name.textContent = message.username || "Tamer";
    const body = document.createElement("span"); body.textContent = message.message || "";
    row.append(name, body); container.append(row);
    chatState.after = Math.max(chatState.after, Number(message.id) || 0);
  }
  while (container.children.length > 55) container.firstElementChild.remove();
  container.scrollTop = container.scrollHeight;
  if (!container.children.length) { const empty = document.createElement("p"); empty.className = "chat-placeholder"; empty.textContent = "Aún no hay mensajes en esta zona."; container.append(empty); }
}
function showChatUnavailable() {
  const container = $("chatMessages");
  if (!container.children.length || container.querySelector(".chat-placeholder")) {
    const unavailable = document.createElement("p");
    unavailable.className = "chat-placeholder";
    unavailable.textContent = "El chat está fuera de línea. Se volverá a conectar automáticamente.";
    container.replaceChildren(unavailable);
  }
  $("chatInput").disabled = true;
  $("chatStatus").textContent = "CHAT SIN CONEXIÓN · REINTENTANDO";
}
async function pollWorldChat() {
  if (!window.dsoAccount?.getChat || chatState.busy) return;
  const channel = state.inHub ? HUB_PRESENCE_REGION : state.regionIndex;
  if (chatState.channel !== channel) { chatState.channel = channel; chatState.after = 0; $("chatChannel").textContent = state.inHub ? "NEXO CENTRAL" : regions[channel].name.toUpperCase(); }
  chatState.busy = true;
  try {
    const result = await window.dsoAccount.getChat(channel, chatState.after);
    if (result?.messages) renderChatMessages(result.messages, chatState.after === 0);
    $("chatStatus").textContent = window.dsoAccount.identity ? "MISMA ZONA · EN VIVO" : "INICIA SESIÓN PARA ESCRIBIR";
    $("chatInput").disabled = !window.dsoAccount.identity;
  } catch (_) { showChatUnavailable(); }
  finally { chatState.busy = false; }
}

renderTrainRoutes();
$("trainBoardButton")?.addEventListener("click", openTrainRoutes);
$("trainClose")?.addEventListener("click", closeTrainRoutes);
$("trainModal")?.addEventListener("click", (event) => { if (event.target === $("trainModal")) closeTrainRoutes(); });
$("shopClose")?.addEventListener("click", () => { $("shopModal").classList.remove("open"); $("shopModal").setAttribute("aria-hidden", "true"); });
$("chatCollapse")?.addEventListener("click", () => { chatState.collapsed = !chatState.collapsed; $("worldChat").classList.toggle("collapsed", chatState.collapsed); $("chatCollapse").textContent = chatState.collapsed ? "+" : "−"; });
$("worldChat")?.classList.toggle("collapsed", chatState.collapsed);
if ($("chatCollapse") && chatState.collapsed) $("chatCollapse").textContent = "+";
$("chatForm")?.addEventListener("submit", async (event) => {
  event.preventDefault(); const input = $("chatInput"), message = input.value.trim();
  if (!message || !window.dsoAccount?.identity || !window.dsoAccount?.sendChat) return;
  input.disabled = true;
  try { const result = await window.dsoAccount.sendChat(state.inHub ? HUB_PRESENCE_REGION : state.regionIndex, message); if (result?.message) renderChatMessages([result.message]); input.value = ""; $("chatStatus").textContent = "MENSAJE ENVIADO"; }
  catch (error) { $("chatStatus").textContent = error.message || "NO SE PUDO ENVIAR"; }
  finally { input.disabled = !window.dsoAccount?.identity; }
});
window.setInterval(pollWorldChat, 1800);
pollWorldChat();

function closeTrainRoutes() {
  const modal = $("trainModal");
  modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true");
}

function boardTrain(destination) {
  if (!state.inHub || !Number.isInteger(destination) || !regions[destination]) return;
  if (state.storyStage < 5 ? destination !== 0 : destination > state.campaignChapter) {
    showToastMessage("Esta ruta todavía está cerrada. Completa el episodio actual y entrega el informe a Iris."); return;
  }
  closeTrainRoutes();
  state.partnerHp = 100;
  updateProgressUI();
  state.inHub = false; state.interiorIndex = -1; state.regionIndex = destination;
  state.mapWaypoint = null; pressed.clear();
  const arrival = regions[destination].portal;
  state.player.x = arrival.arrivalX * TILE;
  state.player.y = arrival.arrivalY * TILE;
  state.player.direction = "down";
  updateRegionUI();
  camera.follow = true; camera.initialized = false;
  resetPartnerTrail(); showToastMessage(`Llegaste en tren a ${regions[destination].name}. Tu compañero partió recuperado.`);
  saveProgress(false);
}

function interact() {
  if (state.dialogueOpen) { advanceDialogue(); return; }
  if (state.inCombat) return;
  if (state.inHub) {
    if (state.interiorIndex >= 0) {
      const exit = { x: HUB_INTERIOR_MAP.x + 390 * HUB_SCALE, y: HUB_INTERIOR_MAP.y + 330 * HUB_SCALE };
      if (distanceTo(exit.x, exit.y) < 100) { leaveHubInterior(); return; }
      if (state.interiorIndex === 1 && distanceTo(HUB_INTERIOR_MAP.x + 490 * HUB_SCALE, HUB_INTERIOR_MAP.y + 150 * HUB_SCALE) < 120) {
        window.dsoOpenShop?.(); return;
      }
      openHubDialogue(state.interiorIndex === 1 ? "Kai · Armero" : "Nara · Encargada",
        state.interiorIndex === 1 ? "npc-fila-b-04" : "npc-fila-a-08",
        state.interiorIndex === 1
          ? ["Las rutas salvajes dejan fragmentos que sirven para calibrar equipo.", "Mira las ofertas y equipa cada pieza desde el inventario. El taller no cobra por equipar."]
          : ["El archivo central es un punto de descanso para los Tamers.", "El edificio reúne los servicios centrales; el tren te lleva a las zonas donde aparecen Digimon salvajes."]);
      return;
    }
    const house = HUB_HOUSES.map((item) => ({ item, distance: distanceTo(item.x, item.y) }))
      .filter((entry) => entry.distance < 50).sort((a, b) => a.distance - b.distance)[0]?.item;
    if (house) { enterHubInterior(house.interior); return; }
    const npc = [
      { name: "Mira", lookId: "npc-fila-a-01", x: HUB_TOWN.x + 632 * HUB_SCALE, y: HUB_TOWN.y + 704 * HUB_SCALE, text: "Este muelle mantiene unido el centro de operaciones con las rutas de exploración." },
      { name: "Nara", lookId: "npc-fila-a-08", x: HUB_TOWN.x + 600 * HUB_SCALE, y: HUB_TOWN.y + 780 * HUB_SCALE, text: "El archivo guarda los registros de los Tamers y sus compañeros." },
      { name: "Iris", lookId: "npc-fila-a-03", x: HUB_TOWN.x + 1200 * HUB_SCALE, y: HUB_TOWN.y + 300 * HUB_SCALE, text: "Estoy siguiendo una transmisión anómala bajo los muelles." },
      { name: "Daimon Masaru", lookId: "npc-fila-b-12", x: HUB_TOWN.x + (state.masaruActorPosition?.x ?? 1240) * HUB_SCALE, y: HUB_TOWN.y + (state.masaruActorPosition?.y ?? 600) * HUB_SCALE },
      { name: "Taro", lookId: "npc-fila-b-04", x: HUB_TOWN.x + 1828 * HUB_SCALE, y: HUB_TOWN.y + 812 * HUB_SCALE, text: "El taller calibra equipo con fragmentos de datos que traen los Tamers." },
    ].map((item) => ({ ...item, distance: distanceTo(item.x, item.y) }))
      .filter((item) => item.distance < 95).sort((a, b) => a.distance - b.distance)[0];
    if (npc) {
      if (npc.name === "Iris") {
        openHubDialogue("Iris", npc.lookId, state.storyStage === 0
          ? ["La señal de Pradera de Datos está afectando conexiones del mundo humano.", "¿Me ayudas a localizar su origen?"]
          : state.storyStage === 1 ? ["Sigo la transmisión que viene de Pradera de Datos.", `Trae tres residuos para calibrar el estabilizador. Tienes ${Math.min(3, window.dsoGetItemAmount?.("signal-residue") || 0)}.`]
            : state.storyStage === 2 ? ["Los tres residuos ya calibraron el estabilizador.", "Actívalo en la Pradera para revelar al guardián que mantiene abierta la brecha."]
              : state.storyStage < 5 ? ["La brecha sigue activa en Pradera de Datos.", "Cuando derrotes al Guardián, vuelve aquí y entrégame su núcleo."]
                : state.campaignChapter >= regions.length ? ["Los siete informes están completos. El Nexo Primario espera nuestra respuesta.", "Revisa las opciones de investigación para decidir si mantenemos el puente o lo sellamos."]
                  : state.campaignBosses[state.campaignChapter] ? ["Recibí la señal del guardián.", `El episodio ${String(state.campaignChapter + 1).padStart(2,"0")} espera tu informe para abrir la próxima ruta.`]
                    : ["Las pistas de cada zona apuntan al Proyecto Faro.", STORY_BRIEFINGS[state.campaignChapter]]);
      } else if (npc.name === "Daimon Masaru") {
        const lines = masaruStoryLines();
        state.masaruBriefingSeen = true;
        openHubDialogue(npc.name, npc.lookId, lines);
        updateMasaruCaseUI(); saveProgress(false);
      } else openHubDialogue(npc.name, npc.lookId, [npc.text, "Los muelles conectan a pie el centro, el taller y el andén."]);
      return;
    }
    if (distanceTo(HUB_TRAIN.x, HUB_TRAIN.y) < 150) { openTrainRoutes(); return; }
    showToastMessage("Recorre el muelle: pulsa E en una entrada, habla con el personal o acércate al andén.");
    return;
  }
  const wild = nearestWorldDigimon(108);
  if (wild) {
    openWildDialogue(wild);
    return;
  }
  showToastMessage("No hay nada que interactuar cerca.");
}

function update(now) {
  const dt = Math.min(.05, Math.max(0, (now - lastTick) / 1000));
  lastTick = now;
  state.player.moving = false;
  if (!state.inCombat && !state.inHub) moveWorldDigimon(dt, now);
  if (!state.inCombat && !state.dialogueOpen && pressed.size) {
    let dx = 0;
    let dy = 0;
    if (pressed.has("w") || pressed.has("arrowup")) dy -= 1;
    if (pressed.has("s") || pressed.has("arrowdown")) dy += 1;
    if (pressed.has("a") || pressed.has("arrowleft")) dx -= 1;
    if (pressed.has("d") || pressed.has("arrowright")) dx += 1;
    const magnitude = Math.hypot(dx, dy) || 1;
    dx = dx / magnitude * 96 * dt;
    dy = dy / magnitude * 96 * dt;
    const oldX = state.player.x;
    const oldY = state.player.y;
    if (state.inHub) {
      const step = hubBridgeMovement(state.player.x, state.player.y, dx, dy);
      if (step && !blocked(step.x, step.y)) {
        state.player.x = step.x; state.player.y = step.y; state.player.direction = step.direction;
      }
    } else {
      if (Math.abs(dx) > Math.abs(dy) && dx) state.player.direction = dx < 0 ? "left" : "right";
      else if (dy) state.player.direction = dy < 0 ? "up" : "down";
      if (!blocked(state.player.x + dx, state.player.y)) state.player.x += dx;
      if (!blocked(state.player.x, state.player.y + dy)) state.player.y += dy;
    }
    state.player.moving = Math.hypot(state.player.x - oldX, state.player.y - oldY) > .01;
    const nearby = nearestWorldDigimon(44);
    if (nearby?.personality === "territorial") openCombat(nearby);
  }
  updatePartnerFollow(dt);
  crossPortal(now);
  if (!state.inCombat && !state.dialogueOpen) window.dsoAccount?.publishPresence({
    x: state.player.x, y: state.player.y, regionIndex: state.inHub
      ? (state.interiorIndex >= 0 ? HUB_INTERIOR_PRESENCE_START + state.interiorIndex : HUB_PRESENCE_REGION) : state.regionIndex,
    lookId: state.player.lookId, direction: state.player.direction, partnerSpriteId: state.partnerId,
  });
  if (state.inHub) updateHubLocationUI();
  if (now - lastAutoSave > 3000) {
    saveProgress(false);
    lastAutoSave = now;
  }
  drawWorld(now, dt);
  requestAnimationFrame(update);
}

function animateOnce(element, className) {
  element._animationCleanupTimers ||= {};
  clearTimeout(element._animationCleanupTimers[className]);
  const onAnimationEnd = (event) => {
    if (event.target !== element) return;
    element.classList.remove(className);
    element.removeEventListener("animationend", onAnimationEnd);
    clearTimeout(element._animationCleanupTimers[className]);
  };
  element.removeEventListener("animationend", onAnimationEnd);
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  element.addEventListener("animationend", onAnimationEnd);
  element._animationCleanupTimers[className] = setTimeout(() => {
    element.classList.remove(className);
    element.removeEventListener("animationend", onAnimationEnd);
  }, 1200);
}

function combatPoint(arena, target, heightRatio = .38) {
  if (!arena || !target) return null;
  const targetRect = target.getBoundingClientRect();
  return {
    x: targetRect.left + targetRect.width / 2,
    y: targetRect.top + targetRect.height * heightRatio,
  };
}

function combatSprite(side) {
  return side === "ally" ? $("battlePartnerSprite") || document.querySelector(".battle-avatar") : $("enemyVisual");
}

// Short screen shake on critical hits; skipped when the player asks for reduced motion.
function shakeBattlefield() {
  const arena = document.querySelector(".battlefield");
  if (!arena || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  arena.classList.remove("arena-shake");
  void arena.offsetWidth;
  arena.classList.add("arena-shake");
  setTimeout(() => arena.classList.remove("arena-shake"), 320);
}
function popDamage(target, amount) {
  const arena = document.querySelector(".battlefield");
  const targetElement = combatSprite(target);
  const point = combatPoint(arena, targetElement, .34);
  if (!arena || !point) return;
  const number = document.createElement("span");
  number.className = `damage-number${target === "ally" ? " ally-hit" : ""}`;
  number.textContent = `−${amount}`;
  number.style.left = `${point.x}px`;
  number.style.top = `${point.y}px`;
  number.style.transform = "translate(-50%, -50%)";
  document.body.append(number);
  setTimeout(() => number.remove(), 900);
}

const ATTACK_VFX = {
  Físico: "physical-slash.png", Fuego: "fire.png", Agua: "water.png", Planta: "plant.png",
  Hielo: "ice.png", Viento: "wind.png", "Eléctrico": "electric.png", Tierra: "earth.png",
  Acero: "steel.png", Luz: "light.png", Oscuridad: "dark.png", Nulo: "null.png",
};
const BATTLE_VFX_PATH = "./assets/battle-vfx/";
const ELEMENT_ICONS = {
  Físico: "physical.png", Fuego: "fire.png", Agua: "water.png", Planta: "plant.png",
  Hielo: "ice.png", Viento: "wind.png", "Eléctrico": "electric.png", Tierra: "earth.png",
  Acero: "steel.png", Luz: "light.png", Oscuridad: "dark.png", Nulo: "null.png",
};
const BATTLE_ICON_PATH = "./assets/battle-vfx/icons/";

function formatMultiplier(value) {
  return Number(value.toFixed(2)).toLocaleString("es-UY", { maximumFractionDigits: 2 });
}

function showCombatBadge(target, multiplier, { element = "Nulo", critical = false, guarded = false } = {}) {
  const arena = document.querySelector(".battlefield");
  if (!arena || !target || !Number.isFinite(multiplier)) return;
  if (!critical && !guarded && Math.abs(multiplier - 1) < .005) return;
  const targetPoint = combatPoint(arena, target, .2);
  if (!targetPoint) return;
  const badge = document.createElement("div");
  badge.className = `combat-result-badge${critical ? " critical" : ""}${guarded ? " guarded" : multiplier < 1 ? " resisted" : " boosted"}`;
  badge.style.left = `${targetPoint.x}px`;
  badge.style.top = `${Math.max(38, targetPoint.y)}px`;
  badge.style.setProperty("--badge-color", guarded ? "#c8ee9e" : critical ? "#ffdc83" : ELEMENT_COLORS[element] || (multiplier < 1 ? "#9bdcf0" : "#b8e987"));
  const icon = document.createElement("img");
  icon.src = `${BATTLE_ICON_PATH}${guarded ? "guard.png" : critical ? "critical.png" : ELEMENT_ICONS[element] || ELEMENT_ICONS.Nulo}`;
  icon.alt = "";
  icon.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.className = "combat-result-label";
  label.textContent = critical ? "CRÍTICO" : guarded ? "DEFENSA" : multiplier > 1 ? "VENTAJA" : "RESISTIDO";
  const value = document.createElement("strong");
  value.className = "combat-result-value";
  value.textContent = `×${formatMultiplier(multiplier)}`;
  const text = document.createElement("span");
  text.className = "combat-result-copy";
  text.append(label, value);
  badge.append(icon, text);
  document.body.append(badge);
  setTimeout(() => badge.remove(), 1050);
}

function launchAttackEffect(source, target, element = "Físico", critical = false, guarded = false, power = 20, matchup = 1) {
  return new Promise((resolve) => {
    const arena = document.querySelector(".battlefield");
    if (!arena || !source || !target) { resolve(0); return; }
    const startPoint = combatPoint(arena, source, .38);
    const endPoint = combatPoint(arena, target, .38);
    if (!startPoint || !endPoint) { resolve(0); return; }
    const sourceRect = source.getBoundingClientRect();
    const travelX = endPoint.x - startPoint.x;
    const startX = startPoint.x + Math.sign(travelX) * Math.min(20, sourceRect.width * .24);
    const startY = startPoint.y;
    const endX = endPoint.x;
    const endY = endPoint.y;
    const color = guarded ? "#dceba7" : ELEMENT_COLORS[element] || "#dce9c5";
    const hitLevel = guarded ? "guarded" : critical ? "critical" : matchup >= 1.5 || power >= 31 ? "heavy" : matchup <= .5 ? "glancing" : "normal";
    const physical = element === "Físico";
    const projectileFile = physical && power >= 31 ? "physical-pierce.png" : ATTACK_VFX[element] || ATTACK_VFX.Nulo;
    const impactFile = guarded ? "impact-ring.png"
      : physical ? critical ? "physical-heavy.png" : hitLevel === "heavy" ? "physical-impact.png" : "physical-slash.png"
        : projectileFile;
    const direction = Math.atan2(endY - startY, endX - startX) * (180 / Math.PI);
    const emitter = document.createElement("span");
    emitter.className = "attack-launch";
    emitter.style.setProperty("--attack-color", color);
    emitter.style.left = `${startX}px`;
    emitter.style.top = `${startY}px`;
    document.body.append(emitter);
    setTimeout(() => emitter.remove(), 260);

    const projectile = document.createElement("span");
    projectile.className = `attack-projectile sprite-vfx ${element === "Físico" ? "physical" : "elemental"} ${hitLevel}`;
    projectile.style.setProperty("--attack-color", color);
    projectile.style.left = `${startX}px`;
    projectile.style.top = `${startY}px`;
    const projectileImage = document.createElement("img");
    projectileImage.src = `${BATTLE_VFX_PATH}${projectileFile}`;
    projectileImage.alt = "";
    projectileImage.setAttribute("aria-hidden", "true");
    projectile.append(projectileImage);
    document.body.append(projectile);
    const travelDistance = Math.hypot(endX - startX, endY - startY);
    const duration = element === "Físico"
      ? Math.max(400, Math.min(680, 360 + travelDistance * .34))
      : Math.max(560, Math.min(900, 500 + travelDistance * .48));
    const startScale = hitLevel === "heavy" || hitLevel === "critical" ? .72 : .55;
    const endScale = hitLevel === "critical" ? 1.5 : hitLevel === "heavy" ? 1.28 : hitLevel === "glancing" ? .72 : 1;
    let settled = false;
    const settle = (hit) => {
      if (settled) return;
      settled = true;
      projectile.remove();
      if (!hit) { resolve(0); return; }
      const impact = document.createElement("span");
      impact.className = `attack-impact sprite-vfx ${hitLevel}`;
      impact.style.setProperty("--attack-color", color);
      impact.style.left = `${endX}px`;
      impact.style.top = `${endY}px`;
      const impactImage = document.createElement("img");
      impactImage.className = "attack-impact-sprite";
      impactImage.src = `${BATTLE_VFX_PATH}${impactFile}`;
      impactImage.alt = "";
      impactImage.setAttribute("aria-hidden", "true");
      impact.append(impactImage);
      if (hitLevel === "heavy" || hitLevel === "critical") {
        const ring = document.createElement("img");
        ring.className = "attack-impact-ring";
        ring.src = `${BATTLE_VFX_PATH}impact-ring.png`;
        ring.alt = "";
        ring.setAttribute("aria-hidden", "true");
        impact.append(ring);
      }
      document.body.append(impact);
      setTimeout(() => impact.remove(), hitLevel === "critical" ? 800 : 650);
      resolve(duration);
    };
    const animation = projectile.animate([
      { transform: `translate(-50%,-50%) scale(${startScale}) rotate(${direction}deg)`, opacity: 0, offset: 0 },
      { transform: `translate(-50%,-50%) scale(${endScale}) rotate(${direction}deg)`, opacity: 1, offset: .22 },
      { transform: `translate(calc(-50% + ${endX - startX}px),calc(-50% + ${endY - startY}px)) scale(${endScale}) rotate(${direction}deg)`, opacity: 1, offset: .82 },
      { transform: `translate(calc(-50% + ${endX - startX}px),calc(-50% + ${endY - startY}px)) scale(.35) rotate(${direction}deg)`, opacity: 0, offset: 1 },
    ], { duration, easing: "linear", fill: "forwards" });
    animation.onfinish = () => settle(true);
    animation.oncancel = () => settle(false);
  });
}

function playCombatAnimation(id, element, semantic, duration = 600) {
  const animation = semanticAnimation(id, semantic);
  const data = spriteData(id)?.animations?.[animation];
  clearTimeout(element.animationTimer);
  const playback = (element._combatPlayback || 0) + 1;
  element._combatPlayback = playback;
  window.activateSprite?.(element, id, animation, { once: true, restart: true, kind: semantic });
  const finishAt = Math.max(duration, window.spriteAnimationDuration?.(spriteData(id), animation, semantic) || 0,
    (data?.durations || []).reduce((sum, value) => sum + value, 0));
  element.animationTimer = setTimeout(() => {
    if (element._combatPlayback !== playback || !state.inCombat) return;
    window.activateSprite?.(element, id, semanticAnimation(id, "idle"));
  }, finishAt);
  return finishAt;
}

function clearCombatPlayback() {
  for (const element of [$("battlePartnerSprite"), $("enemyVisual")]) {
    clearTimeout(element.animationTimer);
    element._combatPlayback = (element._combatPlayback || 0) + 1;
  }
}

function setCombatActions(disabled) {
  document.querySelectorAll(".combat-actions button").forEach((button) => { button.disabled = disabled; });
  const partnerSprite = sprites.find((item) => item.id === state.partnerId);
  const partnerMoves = techniquesFor(partnerSprite, digimonRecord(partnerSprite), state.partnerAttackElement);
  const selectedMove = partnerMoves[state.skillMoveIndex] || partnerMoves[0];
  $("skillButton").disabled = disabled || !selectedMove || state.energy < techniqueCost(selectedMove, state.skillMoveIndex);
  document.querySelectorAll("[data-technique]").forEach((button) => {
    const index = Number(button.dataset.technique);
    const partnerSprite = sprites.find((item) => item.id === state.partnerId);
    const move = techniquesFor(partnerSprite, digimonRecord(partnerSprite), state.partnerAttackElement)[index];
    button.disabled = disabled || !move || state.energy < techniqueCost(move, index);
  });
  $("skillElement").disabled = disabled;
}

function openCombat(worldEntity = nearestWorldDigimon()) {
  if (state.inCombat) return;
  if (!worldEntity) return;
  if (state.partnerHp <= 0) {
    showToastMessage("Tu compañero está agotado. Usa un parche o vuelve al portal del Nexo.");
    return;
  }
  clearCombatPlayback();
  state.inCombat = true;
  state.enemyIsBoss = Boolean(worldEntity.isBoss);
  state.bossEnraged = false;
  partnerWorld.moving = false;
  state.activeWorldDigimonUid = worldEntity.uid;
  state.enemyId = worldEntity.spriteId;
  worldEntity.behavior = "alert";
  worldEntity.interactionUntil = performance.now() + 6000;
  state.enemyMaxHp = 120 + state.regionIndex * 15;
  state.enemyHp = state.enemyMaxHp;
  state.energy = 2;
  state.guarding = false;
  state.combatBusy = false;
  const enemy = sprites.find((item) => item.id === state.enemyId);
  const enemyLabel = worldEntity.isBoss ? (worldEntity.storyBossName || STORY_BOSSES[state.regionIndex] || "Guardián de la Brecha") : enemy ? digimonDisplayName(enemy) : "Digimon salvaje";
  const enemySpecies = digimonRecord(enemy);
  state.enemyAttackName = "Ataque digital";
  state.enemyAttackElement = regions[state.regionIndex].enemyAttackElement;
  state.enemyAttackPower = enemyTechniquePower(null, 0, null);
  state.enemyMoveIndex = 0;
  const enemyTechniques = techniquesFor(enemy, enemySpecies);
  const firstEnemyMove = enemyTechniques[0];
  state.enemyAttackName = firstEnemyMove?.name || "Ataque digital";
  state.enemyAttackElement = firstEnemyMove?.element || regions[state.regionIndex].enemyAttackElement;
  state.enemyAttackPower = enemyTechniquePower(firstEnemyMove, 0, enemySpecies);
  $("enemyTechniqueList").replaceChildren(...enemyTechniques.map((move) => {
    const chip = document.createElement("span");
    chip.className = "enemy-technique-chip";
    chip.textContent = `${move.name} · ${move.element}`;
    chip.title = `${move.name} · ${move.element}`;
    return chip;
  }));
  if (enemySpecies) {
    state.enemyWeakElement = enemySpecies.weakElement;
    state.enemyResistElement = enemySpecies.resistElement;
    const openingMove = enemyTechniques[0];
    state.enemyAttackName = openingMove?.name || "Ataque elemental";
    state.enemyAttackElement = openingMove?.element || enemySpecies.element;
    state.enemyAttackPower = enemyTechniquePower(openingMove, 0, enemySpecies);
    state.enemyMoveIndex = 0;
    state.enemyMaxHp = Math.max(70, Math.round(enemySpecies.stats.hp * (worldEntity.isBoss ? 2.35 : 1.15)));
    state.enemyHp = state.enemyMaxHp;
    if (worldEntity.isBoss) state.enemyAttackPower = Math.round(state.enemyAttackPower * 1.25);
  }
  $("enemyBattleName").textContent = enemyLabel;
  $("enemyTypeLabel").textContent = `${state.enemyIsBoss ? "GUARDIÁN" : "SEÑAL"} · ${(enemySpecies?.element || firstEnemyMove?.element || state.enemyAttribute).toUpperCase()}`;
  $("partnerTypeLabel").textContent = `COMPAÑERO · ${(digimonRecord(sprites.find((item) => item.id === state.partnerId))?.element || state.partnerAttackElement || state.partnerAttribute).toUpperCase()}`;
  $("weaknessLabel").textContent = `DÉBIL A ${state.enemyWeakElement.toUpperCase()} · RESISTE ${state.enemyResistElement.toUpperCase()}`;
  $("enemyMoveReadout").textContent = `Técnica: ${state.enemyAttackName} · ${state.enemyAttackElement} · P ${state.enemyAttackPower || 18}`;
  $("partnerAffinityLabel").textContent = `DÉBIL A ${state.partnerWeakElement.toUpperCase()} · RESISTE ${state.partnerResistElement.toUpperCase()}`;
  const elementMatch = elementalMultiplier(state.skillElement, state.enemyWeakElement, state.enemyResistElement);
  $("attributeReadout").textContent = elementMatch > 1
    ? `${state.skillElement.toUpperCase()} · VENTAJA ×${elementMatch}`
    : elementMatch < 1 ? `${state.skillElement.toUpperCase()} · RESISTIDO ×${elementMatch}`
      : `${state.skillElement.toUpperCase()} · DAÑO NORMAL`;
  updateCombatUI();
  updateProgressUI();
  $("turnLabel").textContent = "TU TURNO";
  $("combatLog").textContent = `${enemyLabel} apareció en la zona.`;
  if (enemy) window.activateSprite?.($("enemyVisual"), enemy.id, semanticAnimation(enemy.id, "idle"));
  if (state.partnerId) window.activateSprite?.($("battlePartnerSprite"), state.partnerId, semanticAnimation(state.partnerId, "idle"));
  window.dsoMusic?.setScene(state.enemyIsBoss ? "boss" : "battle");
  combatModal.classList.add("open");
  combatModal.setAttribute("aria-hidden", "false");
  setCombatActions(false);
}

async function playDataAbsorption() {
  const battlefield = document.querySelector(".battlefield");
  const enemy = $("enemyVisual"), partner = $("battlePartnerSprite")?.closest(".battle-avatar");
  if (!battlefield || !enemy || !partner) return;
  const layer = document.createElement("div");
  layer.className = "data-absorb-layer";
  layer.setAttribute("aria-hidden", "true");
  const palette = ["#a8f7df", "#7ae1d1", "#c2ed8a", "#8dc8ff", "#e5f39f"];
  for (let i = 0; i < 28; i += 1) {
    const bit = document.createElement("i");
    bit.className = "data-absorb-bit";
    bit.style.setProperty("--sx", `${24 + Math.random() * 14}%`);
    bit.style.setProperty("--sy", `${38 + Math.random() * 22}%`);
    bit.style.setProperty("--tx", `${69 + Math.random() * 11}%`);
    bit.style.setProperty("--ty", `${38 + Math.random() * 23}%`);
    bit.style.setProperty("--bit-color", palette[i % palette.length]);
    bit.style.setProperty("--delay", `${Math.floor(Math.random() * 300)}ms`);
    layer.append(bit);
  }
  battlefield.append(layer);
  enemy.classList.add("data-dissolving");
  partner.classList.add("data-receiving");
  $("turnLabel").textContent = "ABSORBIENDO DATOS";
  $("combatLog").textContent = `Los datos de ${$("enemyBattleName").textContent} viajan hacia ${$("partnerName").textContent}.`;
  await new Promise((resolve) => setTimeout(resolve, 1500));
  layer.remove();
  enemy.classList.remove("data-dissolving");
  partner.classList.remove("data-receiving");
}

function closeCombat(victory, force = false) {
  if (!state.inCombat || (state.combatBusy && !force)) return;
  for (const projectile of document.querySelectorAll(".attack-projectile")) {
    projectile.getAnimations().forEach((animation) => animation.cancel());
    projectile.remove();
  }
  document.querySelectorAll(".attack-launch,.attack-impact").forEach((effect) => effect.remove());
  const worldEntity = state.worldDigimon.find((item) => item.uid === state.activeWorldDigimonUid);
  const defeatedBoss = Boolean(worldEntity?.isBoss);
  combatModal.classList.remove("open");
  combatModal.setAttribute("aria-hidden", "true");
  state.inCombat = false;
  state.enemyIsBoss = false;
  window.dsoMusic?.setScene("explore");
  state.combatBusy = false;
  if (worldEntity) {
    if (victory) {
      worldEntity.respawnAt = performance.now() + 15000;
      worldEntity.behavior = "idle";
      if (defeatedBoss) { worldEntity.isBoss = false; worldEntity.personality = "errante"; }
    } else {
      worldEntity.interactionUntil = performance.now() + 5000;
      worldEntity.behavior = "alert";
    }
  }
  state.activeWorldDigimonUid = null;
  if (victory) {
    if (defeatedBoss) {
      state.campaignBosses[state.regionIndex] = true;
      if (state.regionIndex === 0) state.storyStage = 4;
      state.defeated[state.regionIndex] = true;
      state.objective = Math.min(regions.length, state.objective + 1);
      window.dsoGrantMaterial?.(CAMPAIGN_EVIDENCE_IDS[state.regionIndex], 1);
    }
    state.bond = Math.min(100, state.bond + 12);
    state.player.xp += 35;
    state.partnerLevel = Math.max(state.partnerLevel, state.partnerLevel + 1);
    while (state.player.xp >= state.player.level * 50) {
      state.player.xp -= state.player.level * 50;
      state.player.level += 1;
    }
    updateProgressUI();
    $("missionTitle").textContent = defeatedBoss ? `${STORY_BOSSES[state.regionIndex]} · derrotado` : "Encuentro concluido";
    $("missionText").textContent = defeatedBoss
      ? state.regionIndex === 0 ? "El núcleo de la brecha está a salvo. Vuelve al Nexo Central y cuenta a Iris lo que encontraste." : "El guardián cayó. Vuelve al Nexo Central y entrega el informe a Iris para avanzar."
      : "El Digimon se retiró. Sigue explorando: solo el guardián de la brecha puede cerrar este episodio.";
    $("worldStatus").textContent = defeatedBoss ? "BRECHA ESTABILIZADA" : "SEÑAL ACTIVA";
    const wildSpecies = digimonRecord(sprites.find((item) => item.id === state.enemyId));
    const partnerSpecies = digimonRecord(sprites.find((item) => item.id === state.partnerId));
    if (wildSpecies?.family) state.evolutionFamilyExp[wildSpecies.family] = (Number(state.evolutionFamilyExp[wildSpecies.family]) || 0) + 50;
    if (partnerSpecies?.id) state.evolutionSpeciesExp[partnerSpecies.id] = (Number(state.evolutionSpeciesExp[partnerSpecies.id]) || 0) + 50;
    state.evolutionTrainingPoints = Math.min(999, state.evolutionTrainingPoints + 2);
    const scanMessage = wildSpecies ? window.dsoAwardDigimonScan?.(wildSpecies) : "";
    window.dsoGrantMaterial?.("data-shard", 2);
    if (!defeatedBoss && state.regionIndex === 0) window.dsoGrantMaterial?.("signal-residue", 1);
    if (state.regionIndex >= 1) window.dsoGrantMaterial?.("kernel-chip", 1);
    const platinumReward = defeatedBoss ? 20 + state.regionIndex * 5 : 3;
    window.dsoGrantCurrency?.(platinumReward);
    showToastMessage(`${scanMessage ? `${scanMessage} · ` : ""}${defeatedBoss ? "Guardián derrotado · evidencia recuperada" : "+2 Fragmentos de datos"} · +${platinumReward} DigiPlatinos · +35 EXP`);
    ensureWorldDigimon();
    updateMissionUI();
    saveProgress(false);
    window.dispatchEvent(new Event("dso-progress-updated"));
  } else {
    updateProgressUI();
    updateMissionUI();
    saveProgress(false);
    showToastMessage(state.partnerHp <= 0
      ? "Compañero agotado · vuelve al Nexo por el portal o usa un objeto de recuperación."
      : "Retirada del combate · el daño recibido permanece hasta recuperarte.");
  }
}

async function enemyTurn(text) {
  const enrageStarted = state.enemyIsBoss && state.enemyHp <= state.enemyMaxHp * .5 && !state.bossEnraged;
  if (enrageStarted) state.bossEnraged = true;
  const enemySpecies = digimonRecord(sprites.find((item) => item.id === state.enemyId));
  const enemyMoves = techniquesFor(sprites.find((item) => item.id === state.enemyId), enemySpecies);
  if (enemyMoves.length) {
    const moveIndex = (state.enemyMoveIndex || 0) % enemyMoves.length;
    const move = enemyMoves[moveIndex];
    state.enemyMoveIndex = (moveIndex + 1) % enemyMoves.length;
    state.enemyAttackName = move.name;
    state.enemyAttackElement = move.element || enemySpecies.element;
    state.enemyAttackPower = Math.round(enemyTechniquePower(move, moveIndex, enemySpecies) * (state.bossEnraged ? 1.4 : 1));
    $("enemyMoveReadout").textContent = `Técnica: ${move.name} · ${state.enemyAttackElement} · P ${state.enemyAttackPower}`;
  }
  state.combatBusy = true;
  setCombatActions(true);
  $("turnLabel").textContent = state.bossEnraged ? "GUARDIÁN · SOBRECARGA" : "TURNO ENEMIGO";
  $("combatLog").textContent = `${text}${enrageStarted ? " El núcleo entra en sobrecarga: sus ataques aumentan." : ""}`;
  window.dsoSfx?.attackWindup(state.enemyAttackElement || "Físico");
  animateOnce($("enemyVisual"), "action");
  const attackDuration = playCombatAnimation(state.enemyId, $("enemyVisual"), "attack", 450);
  const effectMatchup = calculateDamage(state.enemyAttackPower || 20, state.enemyAttribute, state.partnerAttribute,
    state.enemyAttackElement, state.partnerWeakElement, state.partnerResistElement);
  const enemyEffect = launchAttackEffect($("enemyVisual"), combatSprite("ally"),
    state.enemyAttackElement || "Físico", false, state.guarding, state.enemyAttackPower || 20, effectMatchup.combined);
  await Promise.all([enemyEffect, new Promise((resolve) => setTimeout(resolve, Math.round(attackDuration * .52)))]);
  if (!state.inCombat) return;
  const partnerDefense = state.partnerStats?.def || 38;
  const defenseScale = 100 / (100 + partnerDefense * .15);
  const baseDamage = ((state.enemyAttackPower || 10 + Math.round((enemySpecies?.stats.atk || 40) * .1))
      + Math.min(6, state.regionIndex * 2)) * defenseScale;
    const attackMatchup = calculateDamage(baseDamage, state.enemyAttribute, state.partnerAttribute,
      state.enemyAttackElement, state.partnerWeakElement, state.partnerResistElement);
    const guarded = state.guarding;
    const damage = guarded ? Math.max(1, Math.round(attackMatchup.damage * .5)) : attackMatchup.damage;
    if (guarded) window.dsoSfx?.play("guard");
    else window.dsoSfx?.attack(state.enemyAttackElement || "Físico");
    let partnerHurtDuration = 0;
    if (!guarded) {
      animateOnce(document.querySelector(".battle-avatar"), "damaged");
      partnerHurtDuration = playCombatAnimation(state.partnerId, $("battlePartnerSprite"), "hurt", 350);
    }
    state.partnerHp = Math.max(0, state.partnerHp - damage);
    updateCombatUI();
    $("hpBar").style.width = `${state.partnerHp}%`;
    $("partnerHpText").textContent = `${state.partnerHp} / 100`;
    popDamage("ally", damage);
    const totalMultiplier = attackMatchup.combined * (guarded ? .5 : 1);
    showCombatBadge(combatSprite("ally"), totalMultiplier, { element: state.enemyAttackElement, guarded });
    if (state.partnerHp <= 0) {
      $("combatLog").textContent = `${$("partnerName").textContent} perdió el combate.`;
      setTimeout(() => closeCombat(false, true), 700);
      return;
    }
    state.guarding = false;
    const modifier = attackMatchup.attribute > 1 ? " · ventaja de atributo" : attackMatchup.attribute < 1 ? " · desventaja de atributo" : "";
    const elementEffect = attackMatchup.elemental > 1 ? ` · debilidad a ${state.enemyAttackElement}` : attackMatchup.elemental < 1 ? ` · resistencia a ${state.enemyAttackElement}` : "";
    const multiplierText = totalMultiplier !== 1 ? ` · ×${formatMultiplier(totalMultiplier)}` : "";
    $("combatLog").textContent = `${$("enemyBattleName").textContent} usa ${state.enemyAttackName || state.enemyAttackElement}: ${damage} de daño${multiplierText}${modifier}${elementEffect}${guarded ? " · defensa redujo el golpe" : ""}.${enrageStarted ? " El núcleo entra en sobrecarga y fortalece sus técnicas." : ""}`;
    $("turnLabel").textContent = "TU TURNO";
  setTimeout(() => {
    if (!state.inCombat) return;
    state.combatBusy = false;
    setCombatActions(false);
  }, Math.max(120, partnerHurtDuration));
}

async function playerAttack(skill, techniqueIndex = state.skillMoveIndex) {
  if (!state.inCombat || state.combatBusy) return;
  const partnerSprite = sprites.find((item) => item.id === state.partnerId);
  const partnerSpecies = digimonRecord(partnerSprite);
  const chosenMove = skill ? techniquesFor(partnerSprite, partnerSpecies, state.partnerAttackElement)[techniqueIndex] : null;
  const moveElement = chosenMove?.element || null;
  if (skill && !chosenMove) {
    $("combatLog").textContent = "No hay una técnica seleccionada. Elegí una del arsenal.";
    return;
  }
  const cost = skill ? techniqueCost(chosenMove, techniqueIndex) : 0;
  if (skill && state.energy < cost) {
    $("combatLog").textContent = `Falta carga: ${chosenMove.name} necesita ${cost} punto${cost === 1 ? "" : "s"}. Ataca o defiende para recuperarla.`;
    return;
  }
  window.dsoSfx?.attackWindup(skill ? moveElement : "Físico");
  state.combatBusy = true;
  setCombatActions(true);
  state.energy = skill ? state.energy - cost : Math.min(3, state.energy + 1);
  const criticalChance = Math.min(.32, .06 + Math.min(.1, state.partnerLevel * .004) + Math.min(.1, (state.partnerStats?.spd || 40) * .0004));
  const critical = Math.random() < criticalChance;
  const attackPower = state.partnerStats?.atk || 40;
  const moveName = chosenMove?.name || "Ataque básico";
  if (chosenMove) {
    state.skillMoveIndex = techniqueIndex;
    state.skillElement = moveElement;
    $("skillActionName").textContent = moveName;
    const selector = $("skillElement");
    if (selector.classList.contains("fallback-visible")) selector.value = moveElement;
    else selector.value = String(techniqueIndex);
    const costLabel = $("skillButton").querySelector("small");
    if (costLabel) costLabel.textContent = `CARGA ${cost}`;
  }
  const basePower = skill
    ? techniquePower(chosenMove, techniqueIndex)
    : 10 + Math.round(attackPower * .1);
  const matchup = calculateDamage(basePower, state.partnerAttribute, state.enemyAttribute,
    moveElement, state.enemyWeakElement, state.enemyResistElement, critical);
  const damage = matchup.damage;
  animateOnce(document.querySelector(".battle-avatar"), skill ? "skill" : "action");
  const partnerAttackDuration = playCombatAnimation(state.partnerId, $("battlePartnerSprite"), "attack", 500);
  const effect = launchAttackEffect(combatSprite("ally"), $("enemyVisual"),
    skill ? moveElement : "Físico", critical, false, basePower, matchup.combined);
  await Promise.all([effect, new Promise((resolve) => setTimeout(resolve, Math.round(partnerAttackDuration * .52)))]);
  if (!state.inCombat) return;
  window.dsoSfx?.attack(skill ? moveElement : "Físico", critical);
  if (critical) shakeBattlefield();
  animateOnce($("enemyVisual"), "damaged");
  const enemyHurtDuration = playCombatAnimation(state.enemyId, $("enemyVisual"), "hurt", 400);
  state.enemyHp = Math.max(0, state.enemyHp - damage);
  updateCombatUI();
  popDamage("enemy", damage);
  showCombatBadge($("enemyVisual"), matchup.combined, { element: skill ? moveElement : "Físico", critical });
  const effects = [];
    if (matchup.attribute > 1) effects.push("ventaja de atributo");
    if (matchup.attribute < 1) effects.push("desventaja de atributo");
    if (skill && matchup.elemental > 1) effects.push(`debilidad a ${moveElement}`);
    if (skill && matchup.elemental < 1) effects.push(`resistencia a ${moveElement}`);
    if (critical) effects.push("crítico");
    const multiplierText = matchup.combined !== 1 ? ` · ×${formatMultiplier(matchup.combined)}` : "";
    $("combatLog").textContent = `${$("partnerName").textContent} ${skill ? `usa ${moveName}` : "ataca"}: ${damage} de daño${multiplierText}${effects.length ? ` · ${effects.join(" · ")}` : ""}.`;
    if (state.enemyHp <= 0) {
      $("turnLabel").textContent = "VICTORIA";
      setTimeout(async () => {
        await playDataAbsorption();
        closeCombat(true, true);
      }, Math.max(500, enemyHurtDuration));
    } else {
      setTimeout(() => enemyTurn(`${$("enemyBattleName").textContent} contraataca.`), Math.max(280, enemyHurtDuration));
    }
}

function performGuard() {
  if (!state.inCombat || state.combatBusy) return;
  state.guarding = true;
  state.energy = Math.min(3, state.energy + 1);
  animateOnce(document.querySelector(".battle-avatar"), "guard");
  updateCombatUI();
  enemyTurn(`${$("partnerName").textContent} toma posición defensiva.`);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  const editingText = event.target instanceof HTMLElement && event.target.matches("input, textarea, select, [contenteditable='true']");
  if (state.dialogueOpen && !editingText) {
    if (key === "escape") { event.preventDefault(); closeDialogue(); }
    else if (key === "enter" || key === "e") { event.preventDefault(); advanceDialogue(); }
    return;
  }
  if (state.inCombat && !event.repeat && ["1", "2", "3", "4"].includes(key)) {
    event.preventDefault();
    if (key === "1") playerAttack(false);
    if (key === "2") playerAttack(true);
    if (key === "3") performGuard();
    if (key === "4") closeCombat(false);
    return;
  }
  if (document.querySelector(".system-modal.open") && key !== "escape") return;
  if (editingText) return;
  if (!state.inCombat && !editingText && ["+", "=", "add"].includes(key)) { event.preventDefault(); setWorldZoom(worldZoom + .25); return; }
  if (!state.inCombat && !editingText && ["-", "_", "subtract"].includes(key)) { event.preventDefault(); setWorldZoom(worldZoom - .25); return; }
  if (!state.inCombat && !editingText && key === "0") { setWorldZoom(1); return; }
  if (key === "f2") {
    event.preventDefault();
    if (IS_BETA_MODE) return;
    showSpriteDebug = !showSpriteDebug;
    showToastMessage(showSpriteDebug ? "Diagnóstico activo: caja roja, ancla amarilla y coordenadas de cámara." : "Diagnóstico oculto.");
    return;
  }
  if (key === "f3") {
    event.preventDefault();
    showHubCollisionDebug = !showHubCollisionDebug;
    showToastMessage(showHubCollisionDebug ? "Máscara del Nexo: blanco = recorrido permitido." : "Máscara del Nexo oculta.");
    return;
  }
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    event.preventDefault();
    pressed.add(key);
  }
  if (key === "e" && !event.repeat) interact();
  if (key === "escape" && state.inCombat) closeCombat(false);
});
window.addEventListener("keyup", (event) => pressed.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => pressed.clear());
document.querySelectorAll("[data-move]").forEach((button) => {
  const key = button.dataset.move;
  button.addEventListener("pointerdown", (event) => { event.preventDefault(); button.setPointerCapture(event.pointerId); pressed.add(key); });
  const release = () => pressed.delete(key);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});
document.querySelector("[data-interact]").addEventListener("pointerdown", (event) => { event.preventDefault(); interact(); });
$("zoomOut").addEventListener("click", () => setWorldZoom(worldZoom - .25));
$("zoomIn").addEventListener("click", () => setWorldZoom(worldZoom + .25));
$("zoomReset").addEventListener("click", () => setWorldZoom(1));
$("cameraFollow").addEventListener("click", () => {
  camera.follow = true;
  $("cameraFollow").setAttribute("aria-pressed", "true");
  camera.initialized = false;
  drawWorld(performance.now());
});
$("miniMap").addEventListener("click", (event) => {
  const rect = $("miniMapCanvas").getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
  const target = { x: x * MAP_WIDTH, y: y * MAP_HEIGHT };
  if (state.mapWaypoint && Math.hypot(state.mapWaypoint.x - target.x, state.mapWaypoint.y - target.y) < TILE * 1.4) state.mapWaypoint = null;
  else state.mapWaypoint = target;
  drawMinimap();
});
$("world").addEventListener("wheel", (event) => {
  if (state.inCombat) return;
  event.preventDefault();
  if (event.ctrlKey || event.metaKey) {
    setWorldZoom(worldZoom + (event.deltaY < 0 ? .25 : -.25));
    return;
  }
  camera.follow = false;
  $("cameraFollow").setAttribute("aria-pressed", "false");
  camera.x += (event.deltaX || 0) / worldZoom;
  camera.y += event.deltaY / worldZoom;
  drawWorld(performance.now());
}, { passive: false });

$("playerName").addEventListener("input", (event) => {
  state.player.name = event.target.value.trim() || "Akira";
  applyPlayer();
});
$("skillElement").addEventListener("change", (event) => {
  if (Number.isInteger(Number(event.target.value))) state.skillMoveIndex = Number(event.target.value);
  else if (ELEMENTS.includes(event.target.value)) {
    state.partnerAttackElement = event.target.value;
    state.skillElement = event.target.value;
    state.skillMoveIndex = 0;
  }
  updateSkillPresentation(); saveProgress(false);
});
$("saveButton").addEventListener("click", () => saveProgress(true));
$("resetLocalButton").addEventListener("click", () => {
  for (const key of ["dso-prototype-v2", "dso-prototype", "dso-partner-sprite", "dso-inventory-v1"]) {
    try { localStorage.removeItem(key); } catch (_) {}
  }
  window.location.reload();
});
$("attackButton").addEventListener("click", () => playerAttack(false));
$("skillButton").addEventListener("click", () => playerAttack(true));
$("guardButton").addEventListener("click", performGuard);
$("runButton").addEventListener("click", () => closeCombat(false));
$("dialogueClose").addEventListener("click", closeDialogue);
$("dialogueContinue").addEventListener("click", advanceDialogue);
$("dialogueModal").addEventListener("click", (event) => { if (event.target === $("dialogueModal")) closeDialogue(); });

loadProgress();
createDecoration();
resizeObserver = new ResizeObserver(() => drawWorld(performance.now()));
resizeObserver.observe($("world"));
requestAnimationFrame(update);
if (window.spriteCatalog) initCatalog(window.spriteCatalog);
window.dsoGameReady = true;
