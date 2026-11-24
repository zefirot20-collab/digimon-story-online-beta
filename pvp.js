const crypto = require("crypto");
const catalog = require("./database/digimon_catalog.json");

const speciesById = new Map((catalog.species || [])
  .filter((species) => species.game?.some((game) => ["digimon_world_dawn", "digimon_world_dusk"].includes(game)))
  .map((species) => [species.id, species]));
const rooms = new Map();
const failedJoins = new Map();
const ATTRIBUTES = ["Vaccine", "Virus", "Data", "Free"];
const ADVANTAGE = { Vaccine: "Virus", Virus: "Data", Data: "Vaccine" };
const ROOM_TTL = 30 * 60_000;

function token(bytes = 24) { return crypto.randomBytes(bytes).toString("hex"); }
function roomCode() { return token(3).toUpperCase(); }
function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}
async function readJson(req) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 8192) throw Object.assign(new Error("Request too large"), { status: 413 });
  }
  try { return body ? JSON.parse(body) : {}; }
  catch (_) { throw Object.assign(new Error("Invalid JSON"), { status: 400 }); }
}
function getSpecies(speciesId) {
  const species = speciesById.get(speciesId);
  if (!species || !species.stats || !Array.isArray(species.attacks) || !species.attacks.length) {
    throw Object.assign(new Error("Digimon no disponible en el catálogo PvP"), { status: 400 });
  }
  return species;
}
function makePlayer(speciesId, attribute, user) {
  getSpecies(speciesId);
  if (!ATTRIBUTES.includes(attribute)) throw Object.assign(new Error("Atributo inválido"), { status: 400 });
  return { token: token(), speciesId, attribute, username: user?.username || "Tamer", isOwner: Boolean(user?.isOwner), hp: 100, energy: 2, action: null, lastSeen: Date.now() };
}
function playerPublic(player, side) {
  const species = getSpecies(player.speciesId);
  return {
    side, name: player.username, username: player.username, isOwner: player.isOwner, speciesId: species.id, speciesName: species.name,
    element: species.element, attribute: player.attribute, hp: player.hp, maxHp: 100, energy: player.energy,
    ready: Boolean(player.action), attacks: species.attacks.map((move) => ({ name: move.name, element: move.element, role: move.role })),
  };
}
function roomState(room, side) {
  return {
    roomCode: room.code, status: room.status, turn: room.turn, mySide: side,
    players: [room.a, room.b].filter(Boolean).map((player, index) => playerPublic(player, index === 0 ? "a" : "b")),
    log: room.log.slice(-8), lastActions: room.lastActions || null, winner: room.winner || null,
  };
}
function currentPlayer(room, authToken) {
  if (room.a?.token === authToken) return { player: room.a, side: "a", opponent: room.b };
  if (room.b?.token === authToken) return { player: room.b, side: "b", opponent: room.a };
  return null;
}
function matchup(attribute, defenderAttribute) {
  if (attribute === "Free" || defenderAttribute === "Free") return 1;
  if (ADVANTAGE[attribute] === defenderAttribute) return 2;
  if (ADVANTAGE[defenderAttribute] === attribute) return .5;
  return 1;
}
function cost(move, index) {
  if (move.role === "signature") return 2;
  return index <= 1 ? 1 : index === 2 ? 2 : 3;
}
function resolve(room) {
  const left = room.a, right = room.b;
  const actionA = left.action, actionB = right.action;
  room.lastActions = { a: actionA.type, b: actionB.type };
  left.action = null; right.action = null;
  const outcome = [];
  const damageFor = (attacker, defender, action) => {
    if (action.type === "guard") return { damage: 0, name: "Defensa", raw: 0 };
    const species = getSpecies(attacker.speciesId);
    const defenderSpecies = getSpecies(defender.speciesId);
    let base = 10 + Math.round((species.stats.atk || 40) * .1);
    let element = "";
    let attackName = "Ataque básico";
    if (action.type === "skill") {
      const move = species.attacks[action.moveIndex];
      base = 17 + Math.round((species.stats.atk || 40) * .12) + action.moveIndex * 2 + (move.role === "signature" ? 6 : 0);
      element = move.element || species.element;
      attackName = move.name;
    }
    let multiplier = matchup(attacker.attribute, defender.attribute);
    if (element === defenderSpecies.weakElement) multiplier *= 1.5;
    if (element && element === defenderSpecies.resistElement) multiplier *= .5;
    const raw = Math.max(1, Math.round(base * multiplier));
    return { damage: raw, name: attackName, raw };
  };
  const resultA = damageFor(left, right, actionA);
  const resultB = damageFor(right, left, actionB);
  let damageA = actionB.type === "guard" ? 0 : resultB.raw;
  let damageB = actionA.type === "guard" ? 0 : resultA.raw;
  if (actionA.type === "guard") damageA = Math.round(damageA * .45);
  if (actionB.type === "guard") damageB = Math.round(damageB * .45);
  left.hp = Math.max(0, left.hp - damageA);
  right.hp = Math.max(0, right.hp - damageB);
  for (const [player, action] of [[left, actionA], [right, actionB]]) {
    if (action.type === "skill") player.energy -= action.cost;
    else player.energy = Math.min(3, player.energy + 1);
  }
  const nameA = getSpecies(left.speciesId).name, nameB = getSpecies(right.speciesId).name;
  outcome.push(`${nameA} ${actionA.type === "guard" ? "se cubre" : `usa ${resultA.name} y causa ${damageB} de daño`}.`);
  outcome.push(`${nameB} ${actionB.type === "guard" ? "se cubre" : `usa ${resultB.name} y causa ${damageA} de daño`}.`);
  room.log.push(`Turno ${room.turn}: ${outcome.join(" ")}`);
  if (left.hp <= 0 && right.hp <= 0) { room.status = "finished"; room.winner = "draw"; room.log.push("El duelo terminó en empate."); }
  else if (left.hp <= 0) { room.status = "finished"; room.winner = "b"; room.log.push("Tamer B ganó el duelo."); }
  else if (right.hp <= 0) { room.status = "finished"; room.winner = "a"; room.log.push("Tamer A ganó el duelo."); }
  else room.turn += 1;
  room.lastActivity = Date.now();
}

function prune() {
  const cutoff = Date.now() - ROOM_TTL;
  for (const [code, room] of rooms) if (room.lastActivity < cutoff) rooms.delete(code);
}

async function handle(req, res, pathname, user = null) {
  prune();
  try {
    const base = "/api/pvp/rooms";
    if (pathname === base && req.method === "POST") {
      const body = await readJson(req);
      const player = makePlayer(body.speciesId, body.attribute, user);
      let code;
      do { code = roomCode(); } while (rooms.has(code));
      const room = { code, a: player, b: null, status: "waiting", turn: 1, log: ["Sala creada. Esperando al otro Tamer."], winner: null, lastActivity: Date.now() };
      rooms.set(code, room);
      send(res, 201, { ...roomState(room, "a"), token: player.token }); return;
    }
    const match = pathname.match(/^\/api\/pvp\/rooms\/([A-F0-9]{6})(?:\/(join|actions|leave))?$/);
    if (!match) { send(res, 404, { error: "room_not_found" }); return; }
    const [, code, actionPath] = match;
    const room = rooms.get(code);
    if (!room) {
      if (actionPath === "join") {
        const ip = req.socket.remoteAddress || "unknown", now = Date.now();
        const attempts = (failedJoins.get(ip) || []).filter((time) => now - time < 5 * 60_000);
        if (attempts.length >= 8) { send(res, 429, { error: "Demasiados códigos incorrectos. Espera unos minutos." }); return; }
        attempts.push(now); failedJoins.set(ip, attempts);
      }
      send(res, 404, { error: "La sala no existe o expiró." }); return;
    }
    if (actionPath === "join" && req.method === "POST") {
      if (room.status !== "waiting" || room.b) { send(res, 409, { error: "La sala ya está completa." }); return; }
      const body = await readJson(req);
      room.b = makePlayer(body.speciesId, body.attribute, user);
      room.status = "active"; room.lastActivity = Date.now();
      room.log.push("¡Duelo iniciado! Elijan una acción por turno.");
      send(res, 201, { ...roomState(room, "b"), token: room.b.token }); return;
    }
    const auth = currentPlayer(room, req.headers["x-pvp-token"] || "");
    if (!auth) { send(res, 401, { error: "Token de duelo inválido." }); return; }
    auth.player.lastSeen = Date.now();
    if (actionPath === "leave" && req.method === "POST") {
      rooms.delete(code);
      send(res, 200, { status: "closed", roomCode: code }); return;
    }
    if (!actionPath && req.method === "GET") { send(res, 200, roomState(room, auth.side)); return; }
    if (actionPath === "actions" && req.method === "POST") {
      if (room.status !== "active") { send(res, 409, { error: "El duelo no está activo." }); return; }
      if (auth.player.action) { send(res, 409, { error: "Ya enviaste tu acción para este turno." }); return; }
      const body = await readJson(req);
      if (body.type === "guard" || body.type === "attack") auth.player.action = { type: body.type };
      else if (body.type === "skill") {
        const species = getSpecies(auth.player.speciesId);
        const moveIndex = Number(body.moveIndex);
        const move = Number.isInteger(moveIndex) ? species.attacks[moveIndex] : null;
        if (!move) { send(res, 400, { error: "Técnica inválida." }); return; }
        const moveCost = cost(move, moveIndex);
        if (auth.player.energy < moveCost) { send(res, 400, { error: "No hay carga suficiente." }); return; }
        auth.player.action = { type: "skill", moveIndex, cost: moveCost };
      } else { send(res, 400, { error: "Acción no reconocida." }); return; }
      room.lastActivity = Date.now();
      if (room.a.action && room.b.action) resolve(room);
      send(res, 200, roomState(room, auth.side)); return;
    }
    send(res, 405, { error: "Método no permitido." });
  } catch (error) {
    send(res, error.status || 400, { error: error.message || "Error en la sala PvP." });
  }
}

module.exports = { handle };
