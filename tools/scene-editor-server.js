"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const port = Number(process.env.SCENE_EDITOR_PORT) || 4173;
const allowedAssetRoots = ["assets/world-maps", "assets/battle-stages", "assets/map-objects"];
const mime = { ".html": "text/html; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".json": "application/json; charset=utf-8" };
const customMapObjectNames = { "bridge-planks.png": "Tablas de puente", "route-sign.png": "Señal de ruta", "signal-crystal.png": "Cristal de señal", "supply-crate.png": "Caja de suministros", "trail-stone.png": "Hito de piedra" };
const scenes = [
  { id: "nexo", name: "Nexo Central · muelles y pasarelas", width: 768, height: 384, base: "/assets/world-maps/nexo-central-ground.png", front: "/assets/world-maps/nexo-central-foreground.png", mask: "/assets/world-maps/nexo-central-walkmask.png", type: "hub", files: { ground: "nexo-central-ground.png", foreground: "nexo-central-foreground.png", walkmask: "nexo-central-walkmask.png" } },
  { id: "casa", name: "Nexo · casa comunal", width: 768, height: 384, base: "/assets/world-maps/interior-casa.png", type: "interior", files: { ground: "interior-casa.png", foreground: "interior-casa-foreground.png", walkmask: "interior-casa-walkmask.png" } },
  { id: "taller", name: "Nexo · taller", width: 768, height: 384, base: "/assets/world-maps/interior-taller.png", type: "interior", files: { ground: "interior-taller.png", foreground: "interior-taller-foreground.png", walkmask: "interior-taller-walkmask.png" } },
  { id: "pradera", name: "Pradera de Datos", width: 2560, height: 1792, type: "field", kind: "meadow", files: { ground: "field-pradera-ground.png", foreground: "field-pradera-foreground.png", walkmask: "field-pradera-walkmask.png" }, palette: { base: "#314d36", light: "#416544", dark: "#263e2e", path: "#847753" } },
  { id: "ruinas", name: "Ruinas de Kernel", width: 2560, height: 1792, type: "field", kind: "ruins", files: { ground: "field-ruinas-ground.png", foreground: "field-ruinas-foreground.png", walkmask: "field-ruinas-walkmask.png" }, palette: { base: "#344252", light: "#465c68", dark: "#263340", path: "#8a836a" } },
  { id: "bosque", name: "Bosque Corrupto", width: 2560, height: 1792, type: "field", kind: "corrupt", files: { ground: "field-bosque-ground.png", foreground: "field-bosque-foreground.png", walkmask: "field-bosque-walkmask.png" }, palette: { base: "#283d37", light: "#3c5944", dark: "#1c302d", path: "#6f6848" } },
  { id: "puerto", name: "Puerto de Comandos", width: 2560, height: 1792, type: "field", kind: "harbor", files: { ground: "field-puerto-ground.png", foreground: "field-puerto-foreground.png", walkmask: "field-puerto-walkmask.png" }, palette: { base: "#304649", light: "#45676a", dark: "#24383c", path: "#8c7f5c" } },
  { id: "ciudad", name: "Ciudad Espejo", width: 2560, height: 1792, type: "field", kind: "city", files: { ground: "field-ciudad-ground.png", foreground: "field-ciudad-foreground.png", walkmask: "field-ciudad-walkmask.png" }, palette: { base: "#35434b", light: "#526574", dark: "#202f3a", path: "#827d76" } },
  { id: "bosque-raices", name: "Bosque de Raíces", width: 2560, height: 1792, type: "field", kind: "meadow", base: "/assets/world-maps/field-bosque-raices-ground.png", front: "/assets/world-maps/field-bosque-raices-foreground.png", mask: "/assets/world-maps/field-bosque-raices-walkmask.png", files: { ground: "field-bosque-raices-ground.png", foreground: "field-bosque-raices-foreground.png", walkmask: "field-bosque-raices-walkmask.png" }, markers: [{ type: "spawn", name: "Llegada del tren", x: 640, y: 1280 }, { type: "portal", name: "Salida", x: 2080, y: 384 }], palette: { base: "#315e3d", light: "#5a8b50", dark: "#193528", path: "#c6c694" } },
  { id: "paso-torrente", name: "Paso del Torrente", width: 2560, height: 1792, type: "field", kind: "harbor", base: "/assets/world-maps/field-paso-torrente-ground.png", front: "/assets/world-maps/field-paso-torrente-foreground.png", mask: "/assets/world-maps/field-paso-torrente-walkmask.png", files: { ground: "field-paso-torrente-ground.png", foreground: "field-paso-torrente-foreground.png", walkmask: "field-paso-torrente-walkmask.png" }, markers: [{ type: "spawn", name: "Llegada del tren", x: 1024, y: 1344 }, { type: "bridge", name: "Pasarela de madera", x: 900, y: 920 }, { type: "portal", name: "Salida", x: 1920, y: 640 }], palette: { base: "#35636a", light: "#5ab2a0", dark: "#163b4b", path: "#c6c694" } },
];

function send(res, status, type, body) {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(body);
}

function listPngFiles(directory, relative = "") {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const childRelative = path.join(relative, entry.name);
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return listPngFiles(absolute, childRelative);
    return entry.isFile() && entry.name.toLowerCase().endsWith(".png") ? [childRelative] : [];
  });
}

function mapObjectCatalog() {
  try { return JSON.parse(fs.readFileSync(path.join(root, "assets", "map-objects", "catalog.json"), "utf8")).atlases || []; }
  catch { return []; }
}

async function applyMap(req, res) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 80 * 1024 * 1024) return send(res, 413, mime[".json"], JSON.stringify({ error: "El paquete del mapa supera 80 MB." }));
    chunks.push(chunk);
  }
  let payload;
  try { payload = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { return send(res, 400, mime[".json"], JSON.stringify({ error: "JSON de actualización inválido." })); }
  const scene = scenes.find((item) => item.id === payload.mapId);
  if (!scene || !payload.files || typeof payload.files !== "object") {
    return send(res, 400, mime[".json"], JSON.stringify({ error: "Mapa de destino desconocido." }));
  }
  if (!payload.metadata || payload.metadata.mapId !== scene.id) {
    return send(res, 400, mime[".json"], JSON.stringify({ error: "Falta el manifiesto del mapa seleccionado." }));
  }
  const outputs = {
    ground: path.join(root, "assets", "world-maps", scene.files.ground),
    foreground: path.join(root, "assets", "world-maps", scene.files.foreground),
    walkmask: path.join(root, "assets", "world-maps", scene.files.walkmask),
    preview: path.join(root, "assets", "world-maps", "map-previews", `${scene.id}-preview.png`),
    metadata: path.join(root, "assets", "world-maps", "map-scenes", `${scene.id}.json`),
  };
  const staged = [];
  for (const [key, outputPath] of Object.entries(outputs)) {
    if (key === "metadata") continue;
    const encoded = payload.files[key];
    if (typeof encoded !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) {
      return send(res, 400, mime[".json"], JSON.stringify({ error: `PNG inválido para ${key}.` }));
    }
    const bytes = Buffer.from(encoded, "base64");
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    if (bytes.length < 24 || !bytes.subarray(0, 8).equals(signature)
      || bytes.readUInt32BE(16) !== scene.width || bytes.readUInt32BE(20) !== scene.height) {
      return send(res, 400, mime[".json"], JSON.stringify({ error: `${key} debe ser PNG ${scene.width}×${scene.height}.` }));
    }
    staged.push({ outputPath, bytes });
  }
  staged.push({ outputPath: outputs.metadata, bytes: Buffer.from(`${JSON.stringify(payload.metadata, null, 2)}\n`, "utf8") });
  const written = [];
  for (const { outputPath } of staged) fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  for (const entry of staged) {
    entry.tempPath = `${entry.outputPath}.${process.pid}.tmp`;
    fs.writeFileSync(entry.tempPath, entry.bytes);
  }
  for (const { outputPath, tempPath } of staged) {
    fs.renameSync(tempPath, outputPath);
    written.push(path.relative(root, outputPath).replaceAll(path.sep, "/"));
  }
  return send(res, 200, mime[".json"], JSON.stringify({ ok: true, mapId: scene.id, mapName: scene.name, written }));
}

async function publishMap(req, res) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 2048) return send(res, 413, mime[".json"], JSON.stringify({ error: "Solicitud demasiado grande." }));
  }
  let payload;
  try { payload = JSON.parse(body); } catch { return send(res, 400, mime[".json"], JSON.stringify({ error: "Solicitud inválida." })); }
  const scene = scenes.find((item) => item.id === payload.mapId);
  if (!scene) return send(res, 400, mime[".json"], JSON.stringify({ error: "Mapa de destino desconocido." }));
  const branch = spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: root, encoding: "utf8" });
  if (branch.status !== 0 || branch.stdout.trim() !== "main") return send(res, 409, mime[".json"], JSON.stringify({ error: "Publicar requiere que el proyecto esté en la rama main." }));
  const parent = spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" });
  if (parent.status !== 0) return send(res, 500, mime[".json"], JSON.stringify({ error: "No pude leer la versión base de Git." }));
  const treePath = path.join(os.tmpdir(), `dso-scene-index-${process.pid}-${crypto.randomUUID()}`);
  const env = { ...process.env, GIT_INDEX_FILE: treePath };
  const run = (args) => spawnSync("git", args, { cwd: root, env, encoding: "utf8", timeout: 60000, maxBuffer: 2 * 1024 * 1024 });
  const paths = [
    `assets/world-maps/${scene.files.ground}`,
    `assets/world-maps/${scene.files.foreground}`,
    `assets/world-maps/${scene.files.walkmask}`,
    `assets/world-maps/map-previews/${scene.id}-preview.png`,
    `assets/world-maps/map-scenes/${scene.id}.json`,
  ].filter((relative) => fs.existsSync(path.join(root, relative)));
  if (["bosque-raices", "paso-torrente"].includes(scene.id)) {
    paths.push("game.js", "i18n.js", "accounts.js", "database/migrations/003_expand_world_regions.sql");
  }
  try {
    let result = run(["read-tree", parent.stdout.trim()]);
    if (result.status !== 0) throw new Error("No se pudo preparar el cambio aislado del mapa.");
    result = run(["add", "-f", "--", ...paths]);
    if (result.status !== 0) throw new Error("Git no pudo incluir los archivos del mapa.");
    const tree = run(["write-tree"]);
    if (tree.status !== 0) throw new Error("Git no pudo preparar los archivos del mapa.");
    const parentTree = spawnSync("git", ["rev-parse", `${parent.stdout.trim()}^{tree}`], { cwd: root, encoding: "utf8" });
    if (parentTree.status !== 0 || parentTree.stdout.trim() === tree.stdout.trim()) {
      return send(res, 409, mime[".json"], JSON.stringify({ error: "Este mapa coincide con la versión publicada. Pinta el recorrido con Caminar/Bloquear o mueve una pieza y vuelve a pulsar Enviar a testers." }));
    }
    const showHeadFile = (relative) => spawnSync("git", ["show", `${parent.stdout.trim()}:${relative}`], { cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
    const packageResult = showHeadFile("package.json");
    const indexResult = showHeadFile("index.html");
    const updatesResult = showHeadFile("beta-updates.json");
    if ([packageResult, indexResult, updatesResult].some((item) => item.status !== 0)) throw new Error("No pude preparar la nueva versión beta.");
    const packageData = JSON.parse(packageResult.stdout);
    const versionParts = String(packageData.version).match(/^(.*-beta\.)(\d+)$/);
    if (!versionParts) throw new Error("El número de versión beta no tiene el formato esperado.");
    const nextVersion = `${versionParts[1]}${Number(versionParts[2]) + 1}`;
    packageData.version = nextVersion;
    const indexHtml = indexResult.stdout.replace(/0\.1\.0-beta\.\d+/g, nextVersion);
    const updates = JSON.parse(updatesResult.stdout);
    const date = new Date().toISOString().slice(0, 10);
    updates.version = nextVersion;
    updates.publishedAt = date;
    updates.items.unshift({ id: `${nextVersion}-${scene.id}-map`, date, type: "mapa y exploración", title: `Mapa actualizado: ${scene.name}`, body: `Actualizamos el mapa y sus zonas caminables. Recarga el juego para ver los cambios.` });
    const releaseFiles = new Map([
      ["package.json", `${JSON.stringify(packageData, null, 2)}\n`],
      ["index.html", indexHtml],
      ["beta-updates.json", `${JSON.stringify(updates, null, 2)}\n`],
    ]);
    for (const [relative, contents] of releaseFiles) {
      const blob = spawnSync("git", ["hash-object", "-w", "--stdin"], { cwd: root, input: contents, encoding: "utf8" });
      if (blob.status !== 0) throw new Error(`No pude preparar ${relative}.`);
      result = run(["update-index", "--add", "--cacheinfo", `100644,${blob.stdout.trim()},${relative}`]);
      if (result.status !== 0) throw new Error(`No pude versionar ${relative}.`);
    }
    const releaseTree = run(["write-tree"]);
    if (releaseTree.status !== 0) throw new Error("No pude preparar la actualización para testers.");
    const commit = spawnSync("git", ["commit-tree", releaseTree.stdout.trim(), "-p", parent.stdout.trim(), "-m", `Publicar mapa beta ${nextVersion}: ${scene.name}`], { cwd: root, encoding: "utf8", timeout: 60000 });
    if (commit.status !== 0) throw new Error("No se pudo crear la versión del mapa.");
    const pushed = spawnSync("git", ["push", "origin", `${commit.stdout.trim()}:refs/heads/main`], { cwd: root, encoding: "utf8", timeout: 120000, maxBuffer: 2 * 1024 * 1024 });
    if (pushed.status !== 0) throw new Error("GitHub rechazó el envío. Comprueba conexión y que main esté actualizado.");
    for (const [relative, contents] of releaseFiles) fs.writeFileSync(path.join(root, relative), contents, "utf8");
    const moved = spawnSync("git", ["update-ref", "refs/heads/main", commit.stdout.trim(), parent.stdout.trim()], { cwd: root, encoding: "utf8" });
    if (moved.status === 0) spawnSync("git", ["reset", "--quiet", "HEAD", "--", ...paths, ...releaseFiles.keys()], { cwd: root, encoding: "utf8" });
    return send(res, 200, mime[".json"], JSON.stringify({ ok: true, mapId: scene.id, version: nextVersion, commit: commit.stdout.trim(), message: "Mapa enviado; Render desplegará la nueva versión y cambiará los enlaces para evitar mapas cacheados." }));
  } catch (error) {
    return send(res, 500, mime[".json"], JSON.stringify({ error: error.message || "No se pudo publicar el mapa." }));
  } finally { try { fs.rmSync(treePath, { force: true }); } catch (_) {} }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  if (url.pathname === "/api/apply-map" && req.method === "POST") {
    if (!String(req.headers["content-type"] || "").includes("application/json")) return send(res, 415, mime[".json"], JSON.stringify({ error: "Se esperaba application/json." }));
    return applyMap(req, res).catch(() => send(res, 500, mime[".json"], JSON.stringify({ error: "No se pudo aplicar el mapa local." })));
  }
  if (url.pathname === "/api/publish-map" && req.method === "POST") {
    if (!String(req.headers["content-type"] || "").includes("application/json")) return send(res, 415, mime[".json"], JSON.stringify({ error: "Se esperaba application/json." }));
    return publishMap(req, res);
  }
  if (req.method !== "GET") return send(res, 405, "text/plain; charset=utf-8", "GET only");
  if (url.pathname === "/" || url.pathname === "/scene-editor") {
    return fs.readFile(path.join(__dirname, "scene-editor.html"), (error, data) => {
      if (error) return send(res, 500, "text/plain; charset=utf-8", "No se pudo abrir el editor.");
      send(res, 200, mime[".html"], data);
    });
  }
  if (url.pathname === "/api/assets") {
    const objectAtlases = mapObjectCatalog();
    const assets = allowedAssetRoots.flatMap((folder) => {
      const absolute = path.join(root, folder);
      const names = listPngFiles(absolute);
      if (folder === "assets/map-objects") {
        names.push(...fs.readdirSync(absolute).filter((name) => /\.jpe?g$/i.test(name)));
      }
      return names.map((name) => {
        const assetPath = `/${folder}/${name.split(path.sep).map(encodeURIComponent).join("/")}`;
        const atlas = objectAtlases.find((item) => item.path === assetPath);
        const scene = scenes.find((item) => item.base === assetPath);
        return {
          name: atlas?.name || scene?.name || customMapObjectNames[path.basename(name)] || path.parse(name).name.replaceAll("_", " ").replaceAll("-", " "),
          path: assetPath,
          group: atlas ? `Piezas de mapa · ${atlas.game}` : folder === "assets/world-maps" ? "Mapas de referencia" : folder === "assets/battle-stages" ? "Escenarios de batalla" : "Piezas de mapa",
          kind: atlas ? "atlas" : scene ? "scene" : "image",
          cellSize: atlas?.cellSize,
          columns: atlas?.columns,
          rows: atlas?.rows,
          count: atlas?.count,
        };
      });
    });
    return send(res, 200, mime[".json"], JSON.stringify(assets));
  }
  if (url.pathname === "/api/atlas" && req.method === "GET") {
    const atlas = mapObjectCatalog().find((item) => item.path === url.searchParams.get("path"));
    if (!atlas) return send(res, 404, mime[".json"], JSON.stringify({ error: "Atlas no encontrado." }));
    return send(res, 200, mime[".json"], JSON.stringify(atlas));
  }
  if (url.pathname === "/api/scenes") return send(res, 200, mime[".json"], JSON.stringify(scenes));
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
