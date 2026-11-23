const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const publicFiles = new Set([
  "/index.html", "/styles.css", "/game.js", "/sprite-animator.js",
  "/systems-ui.js", "/story-ui.js", "/character-ui.js",
  "/database/digimon_catalog.json", "/runtime-config.js",
]);
const mimeTypes = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg",
};

function publicPath(pathname) {
  if (pathname === "/") return "/index.html";
  if (publicFiles.has(pathname) || pathname.startsWith("/assets/")) return pathname;
  return null;
}

const server = http.createServer((req, res) => {
  const headers = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { ...headers, Allow: "GET, HEAD" }).end("Method not allowed");
    return;
  }

  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname); }
  catch (_) { res.writeHead(400, headers).end("Bad request"); return; }
  if (pathname.includes("\\") || path.posix.normalize(pathname) !== pathname) {
    res.writeHead(404, headers).end("Not found");
    return;
  }

  if (pathname === "/healthz") {
    res.writeHead(200, { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : JSON.stringify({ status: "ok", mode: "static-prototype", multiplayer: false }));
    return;
  }

  if (pathname === "/runtime-config.js") {
    const betaMode = process.env.BETA_MODE !== "false";
    res.writeHead(200, { ...headers, "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : `window.DSO_RUNTIME = Object.freeze({ betaMode: ${betaMode} });`);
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
    const isCatalog = allowed === "/database/digimon_catalog.json";
    res.writeHead(200, {
      ...headers,
      "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream",
      "Cache-Control": isHtml || isCatalog ? "no-cache" : "public, max-age=3600",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  });
});

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
server.listen(port, host, () => console.log(`Digimon Story Online: http://${host}:${port}`));
