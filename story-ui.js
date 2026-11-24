(() => {
  const shell = document.createElement("section");
  shell.className = "system-modal story-modal";
  shell.id = "storyModal";
  shell.setAttribute("aria-hidden", "true");
  shell.innerHTML = `<div class="system-panel story-panel"><header class="system-header"><div><span id="storyPanelTitle" class="eyebrow">CRÓNICA DE AKIRA / PROGRESIÓN</span><h2>La señal bajo el muelle</h2></div><button class="close-system" data-close-story aria-label="Cerrar">×</button></header><div class="story-cover"><div class="cover-copy"><span class="eyebrow">DIGITAL WORLD · CAMPAÑA PRINCIPAL</span><h3>Una transmisión está cruzando de mundo.</h3><p>Las redes humanas reciben señales de lugares que no existen. Iris, analista del Nexo Central, sigue el rastro hasta la Pradera de Datos. El Tamer y su compañero deben averiguar quién mantiene abierta la brecha antes de que llegue a servicios esenciales.</p><div class="cover-partner"><img src="./assets/sheets_rebuilt/showcase/partner_idle.png" alt="Compañero Digimon"><span><small>COMPAÑERO</small><b id="storyPartnerName">Digimon compañero</b></span></div></div><div class="cover-art"><div class="cover-orbit"></div><div class="cover-tamer"><span id="storyAvatar">A</span><small id="storyTamerName">TAMER · AKIRA</small><div class="cover-creature" id="storyPartnerSprite" data-sprite="digimon_world_dawn_battle_0001" data-animation="wait00"></div></div><div class="cover-caption">NEXO CENTRAL → PRADERA · SECTOR 01</div></div></div><div class="story-columns"><section class="story-arc"><div class="story-section-title"><span>CAMPAÑA PRINCIPAL</span><small>7 EPISODIOS</small></div><div id="storyChapters" class="story-chapters"></div></section><section class="evolution-arc"><div class="story-section-title"><span>DIGIEVOLUCIÓN</span><small>VÍNCULO + INVESTIGACIÓN</small></div><div class="evo-summary"><span class="evo-glyph">◇</span><div><b id="evoCurrent">Compañero</b><small id="evoBond">Vínculo 0 / 100</small></div></div><div id="evolutionSteps" class="evolution-steps"></div><p class="evo-disclaimer">Habla con Digimon salvajes, estabiliza señales y reúne Fragmentos de datos para abrir una ruta evolutiva.</p></section></div></div>`;
  document.querySelector(".game-shell").append(shell);
  const card = document.querySelector(".mission-card");
  const launch = document.createElement("button"); launch.className = "story-open"; launch.id = "storyOpen"; launch.innerHTML = 'HISTORIA Y EVOLUCIÓN <kbd>H</kbd>'; card.append(launch);
  const close = () => { shell.classList.remove("open"); shell.setAttribute("aria-hidden", "true"); };
  const open = () => { shell.classList.add("open"); shell.setAttribute("aria-hidden", "false"); render(); };
  launch.addEventListener("click", open);
  shell.querySelector("[data-close-story]").addEventListener("click", close);
  shell.addEventListener("click", (e) => { if (e.target === shell) close(); });
  window.addEventListener("keydown", (e) => {
    if (e.target.matches("input,select,textarea")) return;
    if (e.key.toLowerCase() === "h") { e.preventDefault(); open(); }
    if (e.key === "Escape" && shell.classList.contains("open")) close();
  });
  const chapters = [
    ["01", "La señal bajo el muelle", "Iris rastrea una transmisión que aparece tanto en la red humana como en Pradera de Datos.", "Nexo Central · Pradera"],
    ["02", "El archivo sin operadores", "Un servidor humano responde con registros de las Ruinas de Kernel, aunque nadie lo está usando.", "Infraestructura digital"],
    ["03", "Relojes que no existen", "Sensores urbanos y alarmas repiten el pulso de la corrupción del bosque.", "Servicios conectados"],
    ["04", "La señal bajo el mar", "Un cable submarino conecta la terminal humana con una antigua defensa Jogress.", "Red global"],
    ["05", "La ciudad reflejada", "Una ciudad humana aparece copiada en el mundo digital y sus habitantes empiezan a reconocerse en ella.", "Frontera entre mundos"],
    ["06", "El llamado de las raíces", "Una reserva natural responde al pulso y un laboratorio humano vuelve a transmitir.", "Reserva · laboratorio"],
    ["07", "El puente sobre la grieta", "La última ruta sigue una pasarela construida por Digimon para contener la brecha costera.", "Paso Torrente"],
  ];
  function render() {
    const s = window.dsoProgressSnapshot?.() || { objective: 0, level: 1, partnerLevel: 1, bond: 0, defeated: [], partner: "Digimon compañero", tamer: "Akira" };
    $("storyPartnerName").textContent = s.partner; $("storyTamerName").textContent = `TAMER · ${s.tamer.toUpperCase()}`; $("storyAvatar").textContent = s.tamer.slice(0, 1).toUpperCase(); $("storyPanelTitle").textContent = `CRÓNICA DE ${s.tamer.toUpperCase()} / PROGRESIÓN`; $("evoCurrent").textContent = s.partner; $("evoBond").textContent = `Vínculo ${s.bond} / 100 · compañero nivel ${s.partnerLevel}`;
    $("storyChapters").innerHTML = chapters.map((c, i) => {
      const firstChapterComplete = i === 0 && s.storyStage >= 5;
      const complete = i === 0 ? firstChapterComplete : Boolean(s.defeated[i]);
      const current = i === 0 ? !complete : !complete && s.storyStage >= 5 && s.defeated.slice(0, i).every(Boolean);
      const clue = Boolean(s.storyClues?.[i]);
      const questStep = ["HABLA CON IRIS", "REÚNE 3 RESIDUOS DE SEÑAL", "ACTIVA EL ESTABILIZADOR", "DERROTA AL GUARDIÁN", "INFORMA A IRIS", "REGISTRO CERRADO"][Math.max(0, Math.min(5, s.storyStage || 0))];
      const detail = i === 0 ? questStep : clue ? "PISTA DEL MUNDO HUMANO REGISTRADA" : complete ? "SEÑAL ESTABILIZADA" : "HABLA CON LOS DIGIMON DE LA ZONA";
      const status = complete ? "COMPLETADO" : clue && i !== 0 ? "PISTA REGISTRADA" : current ? "EN CURSO" : "BLOQUEADO";
      return `<article class="chapter-row ${complete ? "complete" : current ? "current" : "locked"}"><span class="chapter-index">${complete ? "✓" : c[0]}</span><div><div class="chapter-name">${c[1]}<small>${status}</small></div><p>${c[2]}</p><small class="chapter-location">${c[3]} · ${detail}</small></div></article>`;
    }).join("");
    const evo = window.dsoEvolutionSnapshot?.() || { options: [] };
    $("evolutionSteps").innerHTML = evo.options.length ? evo.options.map((option, index) => `<article class="evo-step"><div class="evo-step-heading"><span>${String(index + 1).padStart(2, "0")}</span><b>${option.name}</b><small>${option.ready ? "LISTO" : "REQUISITOS"}</small></div><ul>${option.reqs.map((req) => `<li class="${req.met ? "met" : "pending"}"><i>${req.met ? "✓" : "·"}</i>${req.label}</li>`).join("")}</ul><button type="button" class="evolution-action" data-evolve="${option.speciesId}" ${option.ready ? "" : "disabled"}>DIGIEVOLUCIONAR A ${option.name.toUpperCase()}</button></article>`).join("") : `<article class="evo-step"><div class="evo-step-heading"><span>◇</span><b>La ruta aún no está descubierta</b></div><p>Tu compañero actual no tiene una ruta Dawn/Dusk configurada en esta campaña. Conversa, explora y conserva a este compañero; nunca se reemplaza sin tu decisión.</p></article>`;
    $("evolutionSteps").querySelectorAll("[data-evolve]").forEach((button) => button.addEventListener("click", () => { if (window.dsoEvolvePartner?.(button.dataset.evolve)) render(); }));
    if (window.activateSprite && window.dsoProgressSnapshot) {
      const id = document.getElementById("partnerSelector")?.value;
      if (id) window.activateSprite($("storyPartnerSprite"), id, window.spriteAnimationName?.(window.spriteCatalog?.[id], "idle") || "wait00");
    }
  }
  document.addEventListener("sprite-catalog-ready", render);
  window.addEventListener("dso-progress-updated", () => { if (shell.classList.contains("open")) render(); });
  $("storyPartnerName").textContent = document.getElementById("partnerName")?.textContent || "Digimon compañero";
  function $(id) { return document.getElementById(id); }
})();
