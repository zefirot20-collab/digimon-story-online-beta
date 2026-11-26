const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { promisify } = require("util");
const { Pool } = require("pg");

const scrypt = promisify(crypto.scrypt);
const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, max: 8, idleTimeoutMillis: 30_000 })
  : null;
const SESSION_TTL_DAYS = 30;
const sessionCache = new Map();
const loginAttempts = new Map();
const chatAttempts = new Map();
const fakeSalt = "dso-invalid-user-salt";
const fakeHash = crypto.scryptSync("invalid-password", fakeSalt, 64).toString("hex");
const BETA_TAMER_RESET_ID = "beta-tamers-progress-reset-2026-11-25";
let betaTamerResetStatus = null;
const BETA_EGG_GIFT_MIGRATION = "beta-mega-line-egg-gift-v3";
let betaEggGiftCandidates;

function hasCombatClips(sprite) {
  const names = Object.keys(sprite?.animations || {});
  const isEffect = (/^digimon_world_(dawn|dusk)_battle_/.test(sprite?.id) && sprite.sourceIndex === 0)
    || (/^digimon_world_ds_battle_/.test(sprite?.id) && sprite.sourceIndex >= 256);
  if (isEffect) return false;
  const tracks = {};
  for (const name of names) {
    const match = name.match(/^CellAnime0?(\d+)$/i);
    if (match) tracks[Number(match[1])] = true;
  }
  const cells = [0, 1, 2].every((index) => tracks[index]) || [1, 2, 3].every((index) => tracks[index]);
  return sprite?.sourceBank === "battle"
    && (cells || (names.some((name) => /atck|attack|atk|skill|shot/i.test(name))
      && names.some((name) => /dmge|hurt|damage|hit/i.test(name))));
}

function getBetaEggGiftCandidates() {
  if (betaEggGiftCandidates) return betaEggGiftCandidates;
  const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, "database", "digimon_catalog.json"), "utf8"));
  const evolution = JSON.parse(fs.readFileSync(path.join(__dirname, "database", "digimon_evolutions.json"), "utf8"));
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "assets", "sprite-manifest.json"), "utf8"));
  const byIndex = new Map((catalog.species || []).map((species) => [species.sourceIndex, species]));
  const playable = new Set(Object.values(manifest.sprites || {})
    .filter((sprite) => hasCombatClips(sprite) && /^digimon_world_(dawn|dusk)_battle_/.test(sprite.id))
    .map((sprite) => byIndex.get(sprite.sourceIndex)?.id).filter(Boolean));
  const stageOrder = evolution.stageOrder || [];
  const routes = new Map();
  for (const route of evolution.standardRoutes || []) {
    if (!playable.has(route.from) || !playable.has(route.to)
      || stageOrder.indexOf(route.toStage) <= stageOrder.indexOf(route.fromStage)) continue;
    if (!routes.has(route.from)) routes.set(route.from, []);
    routes.get(route.from).push(route.to);
  }
  const speciesById = new Map((catalog.species || []).map((species) => [species.id, species]));
  const reachesMega = (id, visited = new Set()) => {
    const species = speciesById.get(id);
    if (!species || !playable.has(id) || visited.has(id)) return false;
    if (evolution.stageById?.[species.sourceId] === "MEGA") return true;
    const next = new Set(visited).add(id);
    return (routes.get(id) || []).some((target) => reachesMega(target, next));
  };
  betaEggGiftCandidates = (catalog.species || []).filter((species) =>
    evolution.stageById?.[species.sourceId] === "IN-TRAINING" && reachesMega(species.id));
  return betaEggGiftCandidates;
}

function grantBetaEggGift(save) {
  if (!save || typeof save !== "object" || Array.isArray(save)) return { changed: false, granted: false, egg: null };
  const inventory = save.inventory && typeof save.inventory === "object" && !Array.isArray(save.inventory)
    ? save.inventory : (save.inventory = {});
  inventory.items = Array.isArray(inventory.items) ? inventory.items : [];
  inventory.storage = Array.isArray(inventory.storage) ? inventory.storage : [];
  inventory.ownedSpecies = Array.isArray(inventory.ownedSpecies) ? inventory.ownedSpecies : [];
  inventory.migrations = Array.isArray(inventory.migrations) ? inventory.migrations : [];
  const allItems = [...inventory.items, ...inventory.storage];
  const knownGift = allItems.find((item) => ["beta-gift-digiegg", "beta-gift-digiegg-v2", "beta-gift-digiegg-v3"].includes(item.id));
  if (inventory.migrations.includes(BETA_EGG_GIFT_MIGRATION)) return { changed: false, granted: false, egg: knownGift || null };
  if (knownGift) {
    inventory.migrations.push(BETA_EGG_GIFT_MIGRATION);
    return { changed: true, granted: false, egg: knownGift };
  }
  let candidates;
  try {
    candidates = getBetaEggGiftCandidates();
  } catch (error) {
    console.error("No se pudo preparar el regalo beta:", error.message);
    return { changed: false, granted: false, egg: null };
  }
  const unowned = candidates.filter((species) =>
    !inventory.ownedSpecies.includes(species.id)
      && !allItems.some((item) => item.category === "digiegg" && item.speciesId === species.id));
  const eligible = unowned.length ? unowned : candidates;
  if (!eligible.length) return { changed: false, granted: false, egg: null };
  const species = eligible[crypto.randomInt(eligible.length)];
  const element = String(species.element || "Luz").toLowerCase();
  const iconElement = ["agua", "acero", "fuego", "hielo", "luz", "oscuridad", "planta", "tierra"].includes(element) ? element : "luz";
  const egg = {
    id: "beta-gift-digiegg-v3", name: `Regalo beta · ${species.name}`, speciesId: species.id,
    speciesName: species.name, sourceIndex: species.sourceIndex, element: species.element,
    category: "digiegg", icon: "🥚", iconSrc: `assets/digieggs/egg-${iconElement}.png`,
    rarity: "raro", qty: 1,
    desc: `Regalo para testers: Digiegg de ${species.name}, con ruta estándar jugable hasta Mega.`,
    action: "ECLOSIONAR", starterEgg: false,
  };
  (inventory.items.length < 24 ? inventory.items : inventory.storage).push(egg);
  inventory.migrations.push(BETA_EGG_GIFT_MIGRATION);
  return { changed: true, granted: true, egg };
}

function send(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function cookie(req, name) {
  return (req.headers.cookie || "").split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1) || "";
}

function tokenHash(token) { return crypto.createHash("sha256").update(token).digest("hex"); }

function sessionCookie(token, maxAge) {
  const secure = process.env.NODE_ENV === "production";
  return `dso_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

async function readJson(req, limit = 96_000) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > limit) throw Object.assign(new Error("La solicitud es demasiado grande."), { status: 413 });
  }
  try { return body ? JSON.parse(body) : {}; }
  catch (_) { throw Object.assign(new Error("Formato JSON inválido."), { status: 400 }); }
}

async function initialize() {
  if (!pool) return false;
  const migrationDir = path.join(__dirname, "database", "migrations");
  const migrations = fs.readdirSync(migrationDir).filter((name) => name.endsWith(".sql")).sort();
  for (const name of migrations) await pool.query(fs.readFileSync(path.join(migrationDir, name), "utf8"));
  await resetBetaTamerProgressOnce();
  await pool.query("DELETE FROM tamer_sessions WHERE expires_at <= NOW()");
  return true;
}

async function resetBetaTamerProgressOnce() {
  await pool.query(`CREATE TABLE IF NOT EXISTS dso_maintenance_runs (
    operation_id TEXT PRIMARY KEY,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    details JSONB NOT NULL DEFAULT '{}'::jsonb
  )`);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const claim = await client.query(`INSERT INTO dso_maintenance_runs (operation_id)
      VALUES ($1) ON CONFLICT (operation_id) DO NOTHING RETURNING operation_id`, [BETA_TAMER_RESET_ID]);
    if (!claim.rowCount) {
      const previous = await client.query("SELECT completed_at, details FROM dso_maintenance_runs WHERE operation_id = $1", [BETA_TAMER_RESET_ID]);
      await client.query("COMMIT");
      betaTamerResetStatus = { operationId: BETA_TAMER_RESET_ID, ...previous.rows[0]?.details, completedAt: previous.rows[0]?.completed_at, alreadyApplied: true };
      return;
    }
    const tamers = await client.query("UPDATE tamers SET save_data = '{}'::jsonb, updated_at = NOW()");
    const presence = await client.query("DELETE FROM world_presence");
    const sessions = await client.query("DELETE FROM tamer_sessions");
    const details = {
      tamersReset: tamers.rowCount,
      presencesCleared: presence.rowCount,
      sessionsInvalidated: sessions.rowCount,
      accountsAndPasswordsPreserved: true,
      chatHistoryPreserved: true,
    };
    await client.query("UPDATE dso_maintenance_runs SET details = $1 WHERE operation_id = $2", [JSON.stringify(details), BETA_TAMER_RESET_ID]);
    await client.query("COMMIT");
    sessionCache.clear();
    betaTamerResetStatus = { operationId: BETA_TAMER_RESET_ID, ...details, alreadyApplied: false };
    console.info("Beta Tamer progress reset completed", betaTamerResetStatus);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

function maintenanceStatus() { return betaTamerResetStatus; }

function available() { return Boolean(pool); }

async function getSession(req) {
  const raw = cookie(req, "dso_session");
  if (!raw || !pool) return null;
  const hash = tokenHash(raw);
  const cached = sessionCache.get(hash);
  if (cached && cached.until > Date.now()) return cached.user;
  try {
    const result = await pool.query(
      "SELECT t.id, t.username, t.username_key FROM tamer_sessions s JOIN tamers t ON t.id = s.tamer_id WHERE s.token_hash = $1 AND s.expires_at > NOW()",
      [hash],
    );
    const user = result.rows[0] ? publicUser(result.rows[0]) : null;
    if (user) sessionCache.set(hash, { user, until: Date.now() + 15_000 });
    return user;
  } catch (_) { return null; }
}

function publicUser(account) {
  const username = account.username;
  const ownerName = String(process.env.OWNER_TAMER_USERNAME || "lolokpoo12").trim().toLocaleLowerCase("en-US");
  const isOwner = Boolean(ownerName) && String(account.username_key || username).toLocaleLowerCase("en-US") === ownerName;
  return { id: account.id, username, role: isOwner ? "owner" : "tamer", isOwner };
}

function rateLimited(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const key = forwarded || req.socket.remoteAddress || "unknown";
  const cutoff = Date.now() - 15 * 60_000;
  const recent = (loginAttempts.get(key) || []).filter((time) => time > cutoff);
  if (recent.length >= 10) { loginAttempts.set(key, recent); return true; }
  recent.push(Date.now());
  loginAttempts.set(key, recent);
  return false;
}

function clearRateLimit(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  loginAttempts.delete(forwarded || req.socket.remoteAddress || "unknown");
}

async function startSession(res, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const hash = tokenHash(token);
  const seconds = SESSION_TTL_DAYS * 24 * 60 * 60;
  await pool.query(
    "INSERT INTO tamer_sessions (token_hash, tamer_id, expires_at) VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 second'))",
    [hash, userId, seconds],
  );
  res.setHeader("Set-Cookie", sessionCookie(token, seconds));
  return hash;
}

async function handle(req, res, pathname) {
  if (!pool) { send(res, 503, { error: "La base de datos de jugadores todavía no está conectada." }); return; }
  try {
    if (pathname === "/api/auth/register" && req.method === "POST") {
      if (rateLimited(req)) { send(res, 429, { error: "Demasiados intentos. Esperá quince minutos." }); return; }
      const body = await readJson(req, 4096);
      const username = String(body.username || "").trim();
      const usernameKey = username.toLocaleLowerCase("en-US");
      const password = String(body.password || "");
      const ownerName = String(process.env.OWNER_TAMER_USERNAME || "lolokpoo12").trim().toLocaleLowerCase("en-US");
      if (usernameKey === ownerName) {
        const expectedCode = String(process.env.OWNER_REGISTRATION_CODE || "");
        const suppliedCode = String(body.ownerCode || "");
        const expected = Buffer.from(expectedCode);
        const supplied = Buffer.from(suppliedCode);
        if (!expected.length || expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
          send(res, 403, { error: "El nombre OWNER está reservado. Ingresá el código de registro del propietario." }); return;
        }
      }
      if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
        send(res, 400, { error: "El usuario debe tener 3–20 letras, números o guion bajo." }); return;
      }
      if (password.length < 10 || password.length > 128) {
        send(res, 400, { error: "La contraseña debe tener entre 10 y 128 caracteres." }); return;
      }
      const salt = crypto.randomBytes(16).toString("hex");
      const hash = (await scrypt(password, salt, 64)).toString("hex");
      const id = crypto.randomUUID();
      const result = await pool.query(
        "INSERT INTO tamers (id, username, username_key, password_salt, password_hash) VALUES ($1, $2, $3, $4, $5) RETURNING id, username",
        [id, username, usernameKey, salt, hash],
      );
      clearRateLimit(req);
      await startSession(res, id);
      sessionCache.set(tokenHash(cookie({ headers: { cookie: res.getHeader("Set-Cookie") } }, "dso_session")), {
        user: publicUser({ id, username, username_key: usernameKey }), until: Date.now() + 15_000,
      });
      send(res, 201, { user: publicUser(result.rows[0]) }); return;
    }

    if (pathname === "/api/auth/login" && req.method === "POST") {
      if (rateLimited(req)) { send(res, 429, { error: "Demasiados intentos. Esperá quince minutos." }); return; }
      const body = await readJson(req, 4096);
      const usernameKey = String(body.username || "").trim().toLocaleLowerCase("en-US");
      const password = String(body.password || "");
      const result = await pool.query(
        "SELECT id, username, password_salt, password_hash FROM tamers WHERE username_key = $1",
        [usernameKey],
      );
      const account = result.rows[0];
      const salt = account?.password_salt || fakeSalt;
      const expected = Buffer.from(account?.password_hash || fakeHash, "hex");
      const actual = await scrypt(password, salt, 64);
      if (!account || expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
        send(res, 401, { error: "Usuario o contraseña incorrectos." }); return;
      }
      clearRateLimit(req);
      const oldToken = cookie(req, "dso_session");
      if (oldToken) await pool.query("DELETE FROM tamer_sessions WHERE token_hash = $1", [tokenHash(oldToken)]);
      await startSession(res, account.id);
      const sessionHash = tokenHash(cookie({ headers: { cookie: res.getHeader("Set-Cookie") } }, "dso_session"));
      const user = publicUser(account);
      sessionCache.set(sessionHash, { user, until: Date.now() + 15_000 });
      send(res, 200, { user }); return;
    }

    const user = await getSession(req);
    if (pathname === "/api/auth/logout" && req.method === "POST") {
      const raw = cookie(req, "dso_session");
      if (raw) {
        const hash = tokenHash(raw);
        sessionCache.delete(hash);
        await pool.query("DELETE FROM tamer_sessions WHERE token_hash = $1", [hash]);
      }
      send(res, 200, { ok: true }, { "Set-Cookie": sessionCookie("", 0) }); return;
    }
    if (!user) { send(res, 401, { error: "Iniciá sesión para continuar." }); return; }
    if (pathname === "/api/auth/me" && req.method === "GET") {
      send(res, 200, { user }); return;
    }
    if (pathname === "/api/player/save" && req.method === "GET") {
      const result = await pool.query("SELECT save_data, created_at FROM tamers WHERE id = $1", [user.id]);
      const account = result.rows[0];
      const save = account?.save_data || {};
      const betaGift = account ? grantBetaEggGift(save) : { changed: false, granted: false, egg: null };
      if (betaGift.changed) {
        await pool.query("UPDATE tamers SET save_data = $1, updated_at = NOW() WHERE id = $2", [JSON.stringify(save), user.id]);
      }
      send(res, 200, { save, betaGiftGranted: betaGift.granted, betaGift: betaGift.egg }); return;
    }
    if (pathname === "/api/player/save" && req.method === "PUT") {
      const body = await readJson(req);
      if (!body.save || typeof body.save !== "object" || Array.isArray(body.save)) {
        send(res, 400, { error: "El guardado tiene un formato inválido." }); return;
      }
      const betaGift = grantBetaEggGift(body.save);
      await pool.query("UPDATE tamers SET save_data = $1, updated_at = NOW() WHERE id = $2", [JSON.stringify(body.save), user.id]);
      send(res, 200, { ok: true, betaGiftGranted: betaGift.granted, betaGift: betaGift.egg }); return;
    }
    if (pathname === "/api/world/presence" && req.method === "PUT") {
      const body = await readJson(req, 4096);
      const x = Number(body.x), y = Number(body.y), region = Number(body.regionIndex);
      const lookId = String(body.lookId || "").slice(0, 48);
      const partnerSpriteId = /^[a-zA-Z0-9_-]{1,80}$/.test(String(body.partnerSpriteId || "")) ? String(body.partnerSpriteId) : "";
      const direction = ["up", "down", "left", "right"].includes(body.direction) ? body.direction : "down";
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 2560 || y < 0 || y > 1792 || !Number.isInteger(region) || region < 0 || region > 9) {
        send(res, 400, { error: "Posición de mundo inválida." }); return;
      }
      await pool.query(`INSERT INTO world_presence (tamer_id, region_index, x, y, look_id, partner_sprite_id, direction, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) ON CONFLICT (tamer_id) DO UPDATE SET
        region_index = EXCLUDED.region_index, x = EXCLUDED.x, y = EXCLUDED.y, look_id = EXCLUDED.look_id,
        partner_sprite_id = EXCLUDED.partner_sprite_id, direction = EXCLUDED.direction, updated_at = NOW()`, [user.id, region, x, y, lookId, partnerSpriteId, direction]);
      const others = await pool.query(`SELECT t.username, p.region_index, p.x, p.y, p.look_id, p.partner_sprite_id, p.direction,
        (lower(t.username_key) = lower($2)) AS is_owner
        FROM world_presence p JOIN tamers t ON t.id = p.tamer_id
        WHERE p.tamer_id <> $1 AND p.updated_at > NOW() - INTERVAL '20 seconds' AND p.region_index = $3
        ORDER BY p.updated_at DESC LIMIT 40`, [user.id, process.env.OWNER_TAMER_USERNAME || "lolokpoo12", region]);
      send(res, 200, { players: others.rows.map((player) => ({ ...player, isOwner: player.is_owner, is_owner: undefined })) }); return;
    }
    if (pathname === "/api/world/chat" && req.method === "GET") {
      const region = Number(new URL(req.url, "http://localhost").searchParams.get("regionIndex"));
      const after = Number(new URL(req.url, "http://localhost").searchParams.get("after") || 0);
      if (!Number.isInteger(region) || region < 0 || region > 9 || !Number.isSafeInteger(after) || after < 0) {
        send(res, 400, { error: "Canal de chat inválido." }); return;
      }
      const result = after > 0
        ? await pool.query(`SELECT c.id, c.region_index, c.message, c.created_at, t.username,
            (lower(t.username_key) = lower($3)) AS is_owner
          FROM world_chat_messages c JOIN tamers t ON t.id = c.tamer_id
          WHERE c.region_index = $1 AND c.id > $2 ORDER BY c.id ASC LIMIT 80`,
        [region, after, process.env.OWNER_TAMER_USERNAME || "lolokpoo12"])
        : await pool.query(`SELECT * FROM (
            SELECT c.id, c.region_index, c.message, c.created_at, t.username,
              (lower(t.username_key) = lower($2)) AS is_owner
            FROM world_chat_messages c JOIN tamers t ON t.id = c.tamer_id
            WHERE c.region_index = $1 ORDER BY c.id DESC LIMIT 50
          ) recent ORDER BY id ASC`, [region, process.env.OWNER_TAMER_USERNAME || "lolokpoo12"]);
      send(res, 200, { messages: result.rows.map((row) => ({ id: String(row.id), regionIndex: row.region_index,
        username: row.username, message: row.message, createdAt: row.created_at, isOwner: row.is_owner })) }); return;
    }
    if (pathname === "/api/world/chat" && req.method === "POST") {
      const body = await readJson(req, 4096);
      const region = Number(body.regionIndex);
      const message = String(body.message || "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ").replace(/\s+/g, " ").trim();
      if (!Number.isInteger(region) || region < 0 || region > 9 || !message || message.length > 180) {
        send(res, 400, { error: "El mensaje debe tener entre 1 y 180 caracteres." }); return;
      }
      const now = Date.now();
      const recent = (chatAttempts.get(user.id) || []).filter((time) => now - time < 10_000);
      if (recent.length >= 6 || (recent.length && now - recent[recent.length - 1] < 1_200)) {
        chatAttempts.set(user.id, recent); send(res, 429, { error: "Esperá un momento antes de volver a escribir." }); return;
      }
      recent.push(now); chatAttempts.set(user.id, recent);
      const result = await pool.query(`INSERT INTO world_chat_messages (tamer_id, region_index, message)
        VALUES ($1, $2, $3) RETURNING id, region_index, message, created_at`, [user.id, region, message]);
      await pool.query(`DELETE FROM world_chat_messages WHERE id IN (
        SELECT id FROM world_chat_messages WHERE region_index = $1 ORDER BY id DESC OFFSET 500
      )`, [region]);
      const row = result.rows[0];
      send(res, 201, { message: { id: String(row.id), regionIndex: row.region_index, username: user.username,
        message: row.message, createdAt: row.created_at, isOwner: user.isOwner } }); return;
    }
    send(res, 404, { error: "Ruta de cuenta no encontrada." });
  } catch (error) {
    if (error.code === "23505") { send(res, 409, { error: "Ese nombre de Tamer ya está en uso." }); return; }
    send(res, error.status || 500, { error: error.status ? error.message : "No se pudo completar la operación de cuenta." });
  }
}

module.exports = { available, getSession, handle, initialize, maintenanceStatus };
