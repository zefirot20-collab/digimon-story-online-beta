const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const zlib = require("zlib");
const pvp = require("./pvp");
const accounts = require("./accounts");

const root = __dirname;
const gzipCache = new Map();
const appVersion = require("./package.json").version;
const betaMode = process.env.BETA_MODE !== "false";
const betaAccessCode = process.env.BETA_ACCESS_CODE || "";
const failedAttempts = new Map();
// Drop IPs whose failed beta-code attempts are all older than the 5-minute window,
// so the map cannot grow without bound from one-off visitors.
setInterval(() => {
  const cutoff = Date.now() - 5 * 60_000;
  for (const [ip, times] of failedAttempts) {
    const recent = times.filter((time) => time > cutoff);
    if (recent.length) failedAttempts.set(ip, recent);
    else failedAttempts.delete(ip);
  }
}, 60_000).unref();
let databaseReady = false;
const publicFiles = new Set([
  "/index.html", "/styles.css", "/theme-violet.css", "/battle-vfx.css", "/game.js", "/i18n.js", "/sprite-animator.js", "/music-manager.js", "/music-sfx.js",
  "/systems-ui.js", "/story-ui.js", "/character-ui.js",
  "/pvp-ui.js",
  "/account.js", "/account-client.js",
  "/database/digimon_catalog.json", "/database/digimon_evolutions.json", "/runtime-config.js",
]);
const mimeTypes = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav",
};

function publicPath(pathname) {
  if (pathname === "/") return "/index.html";
  if (publicFiles.has(pathname) || pathname.startsWith("/assets/")) return pathname;
  return null;
}

function accessCookieValue() {
  return crypto.createHmac("sha256", betaAccessCode).update("dso-beta-cookie-v1").digest("base64url");
}

function hasBetaCookie(req) {
  if (!betaMode) return true;
  if (!betaAccessCode) return false;
  const cookie = req.headers.cookie || "";
  const token = cookie.split(";").map((item) => item.trim()).find((item) => item.startsWith("dso_beta="))?.slice("dso_beta=".length) || "";
  const providedHash = crypto.createHash("sha256").update(token).digest();
  const expectedHash = crypto.createHash("sha256").update(accessCookieValue()).digest();
  return crypto.timingSafeEqual(providedHash, expectedHash);
}

function gatePage({ invalid = false, missingCode = false, next = "/" } = {}) {
  const message = missingCode ? "El acceso beta todavía no está configurado." : invalid ? "Código incorrecto. Revisá el dato y volvé a intentar." : "La prueba está limitada a personas invitadas.";
  const safeNext = String(next).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acceso beta · Digimon Story</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#101815;color:#edf0df;font:15px system-ui"><main style="width:min(420px,calc(100% - 32px));padding:28px;border:1px solid #53634a;background:#18221e"><p style="color:#c6d995;font:11px monospace;letter-spacing:1px">DIGIMON STORY · BETA PRIVADA</p><h1 style="font-size:24px">Acceso de tester</h1><p>${message}</p>${missingCode ? "" : `<form method="post" action="/beta-access"><input type="hidden" name="next" value="${safeNext}"><label for="access_code">Código de invitación</label><input id="access_code" name="access_code" type="password" required autocomplete="current-password" style="display:block;box-sizing:border-box;width:100%;height:44px;margin:8px 0 14px;padding:0 10px;background:#101815;color:#edf0df;border:1px solid #52634b"><button style="height:42px;padding:0 14px;background:#34432c;color:#edf0df;border:1px solid #97ad6c;cursor:pointer">ENTRAR A LA BETA</button></form>`}</main></body></html>`;
}

async function acceptBetaCode(req, res, headers) {
  if (!betaAccessCode) { res.writeHead(503, headers).end(gatePage({ missingCode: true })); return; }
  const ip = req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const attempts = (failedAttempts.get(ip) || []).filter((time) => now - time < 5 * 60_000);
  if (attempts.length >= 8) { res.writeHead(429, { ...headers, "Cache-Control": "no-store" }).end("Demasiados intentos. Esperá unos minutos."); return; }
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 2048) { res.writeHead(413, headers).end("Request too large"); return; }
  }
  const contentType = String(req.headers["content-type"] || "");
  const supplied = contentType.includes("application/x-www-form-urlencoded")
    ? new URLSearchParams(body).get("access_code") || "" : "";
  const next = contentType.includes("application/x-www-form-urlencoded")
    ? new URLSearchParams(body).get("next") || "/" : "/";
  const suppliedHash = crypto.createHash("sha256").update(supplied).digest();
  const expectedHash = crypto.createHash("sha256").update(betaAccessCode).digest();
  if (!crypto.timingSafeEqual(suppliedHash, expectedHash)) {
    attempts.push(now); failedAttempts.set(ip, attempts);
    res.writeHead(303, { ...headers, Location: `/beta-login?invalid=1&next=${encodeURIComponent(next)}`, "Cache-Control": "no-store" }).end();
    return;
  }
  failedAttempts.delete(ip);
  const secure = req.headers["x-forwarded-proto"] === "https" || process.env.NODE_ENV === "production";
  const cookie = `dso_beta=${accessCookieValue()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400${secure ? "; Secure" : ""}`;
  let location = "/";
  try { const parsed = new URL(next, "http://localhost"); if (parsed.origin === "http://localhost") location = `${parsed.pathname}${parsed.search}${parsed.hash}`; } catch (_) {}
  res.writeHead(303, { ...headers, Location: location, "Set-Cookie": cookie, "Cache-Control": "no-store" }).end();
}

async function handleRequest(req, res) {
  const headers = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };
  let url;
  let pathname;
  try {
    url = new URL(req.url, "http://localhost");
    pathname = decodeURIComponent(url.pathname);
  } catch (_) { res.writeHead(400, headers).end("Bad request"); return; }
  if (pathname.includes("\\") || path.posix.normalize(pathname) !== pathname) {
    res.writeHead(404, headers).end("Not found");
    return;
  }

  if (pathname === "/healthz") {
    const accessConfigured = !betaMode || Boolean(betaAccessCode && databaseReady);
    const hubMaps = ["plaza-de-tamers.png", "nexo-central.png", "nexo-central-ground.png", "nexo-central-foreground.png", "nexo-central-walkmask.png", "interior-casa.png", "interior-taller.png"];
    const hubAssetsReady = hubMaps.every((name) => fs.existsSync(path.join(root, "assets", "world-maps", name)));
    const inventoryIcons = ["medpatch.png", "nano-cell.png", "signal-residue.png", "breach-core.png", "data-shard.png", "kernel-chip.png", "field-vest.png", "kernel-blade.png", "fiber-vest.png", "rapid-boots.png", "data-scanner.png", "data-bomb.png", "field-serum.png", "bond-prism.png", "data-stabilizer.png", "tracking-beacon.png"];
    const inventoryAssetsReady = inventoryIcons.every((name) => fs.existsSync(path.join(root, "assets", "items", name)));
    const status = accessConfigured && hubAssetsReady && inventoryAssetsReady ? 200 : 503;
    res.writeHead(status, { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : JSON.stringify({ status: accessConfigured && hubAssetsReady && inventoryAssetsReady ? "ok" : "degraded", version: appVersion, mode: betaMode ? "beta" : "owner", accessConfigured, database: databaseReady, accounts: databaseReady, multiplayer: true, sharedWorld: databaseReady ? "presence" : false, pvp: "unranked-invite", hubAssetsReady, inventoryAssetsReady, betaTamerReset: accounts.maintenanceStatus() }));
    return;
  }

  if (pathname === "/beta-access" && req.method === "POST") {
    await acceptBetaCode(req, res, headers);
    return;
  }
  if (pathname === "/beta-login" && (req.method === "GET" || req.method === "HEAD")) {
    const missingCode = !betaAccessCode;
    res.writeHead(missingCode ? 503 : 200, { ...headers, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : gatePage({ invalid: url.searchParams.get("invalid") === "1", missingCode, next: url.searchParams.get("next") || "/" }));
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD" && req.method !== "POST" && req.method !== "PUT") {
    res.writeHead(405, { ...headers, Allow: "GET, HEAD, POST, PUT" }).end("Method not allowed");
    return;
  }
  if (betaMode && !hasBetaCookie(req)) {
    const next = `${url.pathname}${url.search}`.slice(0, 500);
    res.writeHead(303, { ...headers, Location: `/beta-login?next=${encodeURIComponent(next)}`, "Cache-Control": "no-store" }).end();
    return;
  }

  const accountPagePaths = new Set(["/account", "/account.js", "/styles.css", "/theme-violet.css"]);
  const sessionOptionalPaths = new Set(["/api/beta/updates"]);
  if (pathname === "/account" && (req.method === "GET" || req.method === "HEAD")) {
    if (betaMode && await accounts.getSession(req)) {
      res.writeHead(303, { ...headers, Location: "/", "Cache-Control": "no-store" }).end();
      return;
    }
    const accountPage = fs.readFileSync(path.join(root, "account.html"));
    res.writeHead(200, { ...headers, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : accountPage);
    return;
  }

  if (pathname.startsWith("/api/auth/") || pathname === "/api/player/save" || pathname === "/api/world/presence" || pathname === "/api/world/chat") {
    if (pathname !== "/api/auth/register" && pathname !== "/api/auth/login" && req.method !== "GET" && req.method !== "POST" && req.method !== "PUT") {
      res.writeHead(405, { ...headers, "Content-Type": "application/json; charset=utf-8", Allow: "GET, POST, PUT" }).end(JSON.stringify({ error: "Método no permitido." }));
      return;
    }
    await accounts.handle(req, res, pathname);
    return;
  }

  if (betaMode && !accountPagePaths.has(pathname) && !sessionOptionalPaths.has(pathname) && !await accounts.getSession(req)) {
    res.writeHead(303, { ...headers, Location: "/account", "Cache-Control": "no-store" }).end();
    return;
  }

  if (pathname === "/runtime-config.js") {
    res.writeHead(200, { ...headers, "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : `window.DSO_RUNTIME = Object.freeze({ betaMode: ${betaMode} });`);
    return;
  }

  if (pathname === "/api/local-map-version") {
    const remote = req.socket.remoteAddress || "";
    const loopback = remote === "127.0.0.1" || remote === "::1" || remote === "::ffff:127.0.0.1";
    if (process.env.NODE_ENV === "production" || !loopback || req.method !== "GET") {
      res.writeHead(404, headers).end("Not found");
      return;
    }
    const mapRoot = path.join(root, "assets", "world-maps");
    const files = fs.existsSync(mapRoot) ? fs.readdirSync(mapRoot)
      .filter((name) => /^(nexo-central|interior-(casa|taller)|field-(pradera|ruinas|bosque|puerto|ciudad)).*(\.png)$/.test(name))
      .map((name) => {
        const stat = fs.statSync(path.join(mapRoot, name));
        return `${name}:${stat.size}:${stat.mtimeMs}`;
      }).sort() : [];
    const version = crypto.createHash("sha1").update(files.join("\n")).digest("hex");
    res.writeHead(200, { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ version }));
    return;
  }

  if (pathname === "/api/beta/updates") {
    fs.readFile(path.join(root, "beta-updates.json"), "utf8", (error, data) => {
      if (error) { res.writeHead(503, { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }).end(JSON.stringify({ error: "updates_unavailable" })); return; }
      res.writeHead(200, { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(req.method === "HEAD" ? undefined : data);
    });
    return;
  }

  if (pathname.startsWith("/api/pvp/")) {
    if (req.method !== "GET" && req.method !== "POST") {
      res.writeHead(405, { ...headers, "Content-Type": "application/json; charset=utf-8", Allow: "GET, POST" }).end(JSON.stringify({ error: "Método no permitido." }));
      return;
    }
    await pvp.handle(req, res, pathname, betaMode ? await accounts.getSession(req) : null);
    return;
  }

  const allowed = publicPath(pathname);
  if (!allowed) { res.writeHead(404, headers).end("Not found"); return; }
  const filePath = path.resolve(root, `.${allowed}`);
  const relative = path.relative(root, filePath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    res.writeHead(404, headers).end("Not found");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) { res.writeHead(404, headers).end("Not found"); return; }
    const isHtml = path.extname(filePath) === ".html";
    const isCatalog = allowed === "/database/digimon_catalog.json" || allowed === "/database/digimon_evolutions.json";
    const isRefreshableAsset = allowed.startsWith("/assets/world-maps/") || /\.(js|css)$/.test(allowed);
    const contentType = mimeTypes[path.extname(filePath)] || "application/octet-stream";
    const cacheControl = isHtml || isCatalog || isRefreshableAsset ? "no-cache" : "public, max-age=3600";
    const compressible = /^(text\/|application\/(javascript|json)|image\/svg\+xml)/.test(contentType);
    const acceptsGzip = /\bgzip\b/.test(req.headers["accept-encoding"] || "");
    if (compressible && acceptsGzip && data.length > 860) {
      // Texto (JS, JSON, CSS, HTML): se comprime una vez y se reutiliza mientras el archivo no cambie.
      const cached = gzipCache.get(filePath);
      const send = (body) => {
        res.writeHead(200, { ...headers, "Content-Type": contentType, "Cache-Control": cacheControl, "Content-Encoding": "gzip", Vary: "Accept-Encoding", "Content-Length": body.length });
        res.end(req.method === "HEAD" ? undefined : body);
      };
      if (cached && cached.source.equals(data)) { send(cached.gzipped); return; }
      zlib.gzip(data, { level: 6 }, (gzipError, gzipped) => {
        if (gzipError) { res.writeHead(500, headers).end(); return; }
        gzipCache.set(filePath, { source: data, gzipped });
        send(gzipped);
      });
      return;
    }
    res.writeHead(200, { ...headers, "Content-Type": contentType, "Cache-Control": cacheControl, Vary: "Accept-Encoding" });
    res.end(req.method === "HEAD" ? undefined : data);
  });
}

// Un error inesperado en una ruta no debe tumbar el servidor ni dejar la petición colgada.
const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    console.error("Error en la petición", req.method, (req.url || "").split("?")[0], error?.stack || error?.message);
    if (res.headersSent) { res.end(); return; }
    res.writeHead(500, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }).end(JSON.stringify({ error: "server_error" }));
  });
});
process.on("unhandledRejection", (error) => console.error("Promesa rechazada sin manejar:", error?.stack || error));

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
accounts.initialize().then((ready) => {
  databaseReady = ready;
  if (!ready && betaMode) console.error("DATABASE_URL no está configurada; el login beta queda deshabilitado.");
}).catch((error) => console.error("No se pudo preparar la base de cuentas:", error.message)).finally(() => {
  server.listen(port, host, () => console.log(`Digimon Story Online: http://${host}:${port}`));
});
