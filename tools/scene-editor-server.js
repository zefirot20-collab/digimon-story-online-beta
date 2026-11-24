"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const port = Number(process.env.SCENE_EDITOR_PORT) || 4173;
const allowedAssetRoots = ["assets/world-maps", "assets/battle-stages"];
const mime = { ".html": "text/html; charset=utf-8", ".png": "image/png", ".json": "application/json; charset=utf-8" };

function send(res, status, type, body) {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  if (req.method !== "GET") return send(res, 405, "text/plain; charset=utf-8", "GET only");
  if (url.pathname === "/" || url.pathname === "/scene-editor") {
    return fs.readFile(path.join(__dirname, "scene-editor.html"), (error, data) => {
      if (error) return send(res, 500, "text/plain; charset=utf-8", "No se pudo abrir el editor.");
      send(res, 200, mime[".html"], data);
    });
  }
  if (url.pathname === "/api/assets") {
    const assets = allowedAssetRoots.flatMap((folder) => {
      const absolute = path.join(root, folder);
      return fs.existsSync(absolute) ? fs.readdirSync(absolute).filter((name) => name.toLowerCase().endsWith(".png")).map((name) => ({
        name: path.parse(name).name.replaceAll("_", " ").replaceAll("-", " "),
        path: `/${folder}/${encodeURIComponent(name)}`,
        group: folder.endsWith("world-maps") ? "Mapas" : "Escenarios de combate",
      })) : [];
    });
    return send(res, 200, mime[".json"], JSON.stringify(assets));
  }
  const assetPath = url.pathname.replace(/^\//, "");
  if (!allowedAssetRoots.some((folder) => assetPath.startsWith(`${folder}/`)) || assetPath.includes("..")) {
    return send(res, 404, "text/plain; charset=utf-8", "No encontrado");
  }
  const absolute = path.resolve(root, assetPath);
  if (!absolute.startsWith(`${root}${path.sep}`)) return send(res, 404, "text/plain; charset=utf-8", "No encontrado");
  fs.readFile(absolute, (error, data) => {
    if (error) return send(res, 404, "text/plain; charset=utf-8", "No encontrado");
    send(res, 200, mime[path.extname(absolute).toLowerCase()] || "application/octet-stream", data);
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Editor local de escenarios: http://127.0.0.1:${port}`);
  console.log("Solo escucha en este equipo; los proyectos y exportaciones quedan locales.");
});
