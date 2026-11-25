(() => {
  const looks = [
    { id: "dwds-hero-male", game: "Digimon World DS", name: "Héroe", walk: "./assets/characters/dwds-hero-male-walk.png", idle: "./assets/characters/dwds-hero-male-idle.png", portrait: "./assets/characters/dwds-hero-male-idle.png", frameWidth: 34, walkImage: new Image(), idleImage: new Image(), portraitImage: new Image() },
    { id: "dwds-hero-female", game: "Digimon World DS", name: "Heroína", walk: "./assets/characters/dwds-hero-female-walk.png", idle: "./assets/characters/dwds-hero-female-idle.png", portrait: "./assets/characters/dwds-hero-female-idle.png", frameWidth: 34, walkImage: new Image(), idleImage: new Image(), portraitImage: new Image() },
  ];
  for (const [category, count] of [["fila-a", 18], ["fila-b", 16]]) {
    for (let index = 1; index <= count; index += 1) {
      const id = `npc-${category}-${String(index).padStart(2, "0")}`;
      const prefix = `./assets/characters/npc-candidates/${id}`;
      looks.push({ id, game: "NPC · lámina aportada", name: `Candidato ${category === "fila-a" ? "A" : "B"}-${String(index).padStart(2, "0")}`, walk: `${prefix}-walk.png`, idle: `${prefix}-idle.png`, portrait: `${prefix}-portrait.png`, frameWidth: category === "fila-a" && (index === 4 || index === 5) ? 34 : 18, frameHeight: 34, walkImage: new Image(), idleImage: new Image(), portraitImage: new Image() });
    }
  }
  for (const look of looks) { look.walkImage.src = look.walk; look.idleImage.src = look.idle; look.portraitImage.src = look.portrait; }
  window.dsoTamerLooks = Object.fromEntries(looks.map((look) => [look.id, look]));

  const root = document.createElement("section");
  root.className = "system-modal";
  root.id = "characterModal";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = `<div class="system-panel character-panel"><header class="system-header"><div><span class="eyebrow">ARCHIVO DE TAMER / PERSONAJE</span><h2>Elegí tu protagonista</h2></div><button class="close-system" data-close-look aria-label="Cerrar">×</button></header><p class="character-intro">Los dos protagonistas de Digimon World DS y 34 candidatos NPC de las láminas aportadas. Los candidatos conservan sus colores originales; su juego de origen está pendiente de identificar.</p><div class="look-grid">${looks.map((look) => `<button class="look-card" data-look="${look.id}"><canvas width="72" height="88" aria-hidden="true"></canvas><span><small>${look.game.toUpperCase()}</small><b>${look.name}</b></span><i>USAR ESTE TAMER</i></button>`).join("")}</div><footer class="system-footer"><span>El nombre y el progreso se conservan al cambiar de protagonista.</span></footer></div>`;
  document.querySelector(".game-shell").append(root);
  const openButton = document.createElement("button");
  openButton.className = "look-open";
  openButton.textContent = "CAMBIAR PERSONAJE";
  document.querySelector(".tamer-card").append(openButton);
  const avatar = document.getElementById("avatarPreview");

  function drawPreview(canvas, look) {
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#0c1410";
    g.fillRect(0, 0, canvas.width, canvas.height);
    const art = look.portraitImage?.complete && look.portraitImage.naturalWidth ? look.portraitImage : look.idleImage;
    if (art.complete && art.naturalWidth) {
      const sourceWidth = look.portraitImage?.complete && look.portraitImage.naturalWidth ? art.naturalWidth : (look.frameWidth || 34);
      const sourceHeight = look.portraitImage?.complete && look.portraitImage.naturalWidth ? art.naturalHeight : (look.frameHeight || 34);
      const height = Math.min(canvas.height - 18, canvas.width - 10);
      const width = height * sourceWidth / sourceHeight;
      if (art === look.idleImage) g.drawImage(art, 0, 0, sourceWidth, sourceHeight, (canvas.width - width) / 2, 4, width, height);
      else g.drawImage(art, (canvas.width - width) / 2, 4, width, height);
    }
    g.fillStyle = "#edf0dd";
    g.font = "8px monospace";
    g.textAlign = "center";
    g.fillText("WORLD DS", canvas.width / 2, canvas.height - 4);
  }

  function renderLook(id) {
    const look = window.dsoTamerLooks[id] || window.dsoTamerLooks["dwds-hero-male"];
    window.dsoState.player.lookId = look.id;
    avatar.replaceChildren();
    const preview = document.createElement("canvas");
    preview.width = 64;
    preview.height = 64;
    preview.className = "profile-look-canvas";
    drawPreview(preview, look);
    for (const image of [look.idleImage, look.portraitImage]) if (!image.complete) image.addEventListener("load", () => drawPreview(preview, look), { once: true });
    avatar.append(preview);
    const storyAvatar = document.getElementById("storyAvatar");
    if (storyAvatar) {
      storyAvatar.textContent = "";
      storyAvatar.classList.add("has-look");
      storyAvatar.style.backgroundImage = `url("${look.idle}")`;
      const figure = storyAvatar.closest(".cover-tamer");
      figure?.classList.add("has-portrait");
    }
    root.querySelectorAll(".look-card").forEach((card) => card.classList.toggle("selected", card.dataset.look === look.id));
    window.dsoSaveProgress?.();
  }

  for (const look of looks) {
    const canvas = root.querySelector(`[data-look="${look.id}"] canvas`);
    drawPreview(canvas, look);
    for (const image of [look.idleImage, look.portraitImage]) if (!image.complete) image.addEventListener("load", () => drawPreview(canvas, look), { once: true });
  }
  openButton.addEventListener("click", () => { root.classList.add("open"); root.setAttribute("aria-hidden", "false"); });
  root.querySelector("[data-close-look]").addEventListener("click", () => { root.classList.remove("open"); root.setAttribute("aria-hidden", "true"); });
  root.addEventListener("click", (event) => {
    if (event.target === root) { root.classList.remove("open"); root.setAttribute("aria-hidden", "true"); return; }
    const card = event.target.closest("[data-look]");
    if (!card) return;
    renderLook(card.dataset.look);
    root.classList.remove("open");
    root.setAttribute("aria-hidden", "true");
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && root.classList.contains("open")) { root.classList.remove("open"); root.setAttribute("aria-hidden", "true"); }
  });
  renderLook(window.dsoState.player.lookId);
})();
