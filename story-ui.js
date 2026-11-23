(() => {
  const shell = document.createElement("section");
  shell.className = "system-modal story-modal";
  shell.id = "storyModal";
  shell.setAttribute("aria-hidden", "true");
  shell.innerHTML = `<div class="system-panel story-panel"><header class="system-header"><div><span id="storyPanelTitle" class="eyebrow">CRÓNICA DE AKIRA / PROGRESIÓN</span><h2>Una señal desde el otro lado</h2></div><button class="close-system" data-close-story aria-label="Cerrar">×</button></header><div class="story-cover"><div class="cover-copy"><span class="eyebrow">DIGITAL WORLD · CAMPAÑA PRINCIPAL</span><h3>Una anomalía cruzó a la red humana.</h3><p>Alertas de celulares, mapas de transporte y sensores urbanos empiezan a mostrar lugares que no existen. Quien lleva el Digivice y su compañero siguen esas señales desde la Pradera de Datos para impedir que la brecha conecte ambos mundos.</p><div class="cover-partner"><img src="./assets/sheets_rebuilt/showcase/partner_idle.png" alt="Compañero Digimon"><span><small>COMPAÑERO</small><b id="storyPartnerName">Digimon compañero</b></span></div></div><div class="cover-art"><div class="cover-orbit"></div><div class="cover-tamer"><span id="storyAvatar">A</span><small id="storyTamerName">TAMER · AKIRA</small><div class="cover-creature" id="storyPartnerSprite" data-sprite="digimon_world_dawn_battle_0001" data-animation="wait00"></div></div><div class="cover-caption">PRADERA DE DATOS <i>·</i> SECTOR 01</div></div></div><div class="story-columns"><section class="story-arc"><div class="story-section-title"><span>CAMPAÑA PRINCIPAL</span><small>4 EPISODIOS</small></div><div id="storyChapters" class="story-chapters"></div></section><section class="evolution-arc"><div class="story-section-title"><span>DOMINIO EVOLUTIVO</span><small>RUTA DE VÍNCULO</small></div><div class="evo-summary"><span class="evo-glyph">◇</span><div><b id="evoCurrent">Compañero · especie por identificar</b><small id="evoBond">Vínculo 0 / 100</small></div></div><div id="evolutionSteps" class="evolution-steps"></div><div class="jogress-preview"><b>JOGRESS COOPERATIVA</b><p>Desbloquea en el capítulo 3: dos Digimon compatibles, 60 de vínculo cada uno y Núcleo Jogress. Se conserva la propiedad de ambos; la forma fusionada es temporal en grupo.</p></div><p class="evo-disclaimer">Reglas y costes propuestos para este juego; especie, etapas y parejas deben vincularse a un registro validado antes de activar evoluciones.</p></section></div></div>`;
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
    ["01", "La ciudad que no existe", "Las notificaciones de teléfonos y los mapas de transporte señalan la Pradera de Datos.", "Red móvil humana"],
    ["02", "El centro de datos vacío", "Un servidor humano responde con registros de las Ruinas de Kernel, aunque nadie lo está usando.", "Infraestructura digital"],
    ["03", "Semáforos fuera de tiempo", "Sensores urbanos y alarmas repiten el pulso de la corrupción del bosque.", "Servicios conectados"],
    ["04", "La señal bajo el mar", "Un cable submarino conecta la terminal humana con una antigua defensa Jogress.", "Red global"],
  ];
  function render() {
    const s = window.dsoProgressSnapshot?.() || { objective: 0, level: 1, partnerLevel: 1, bond: 0, defeated: [], partner: "Digimon compañero", tamer: "Akira" };
    $("storyPartnerName").textContent = s.partner; $("storyTamerName").textContent = `TAMER · ${s.tamer.toUpperCase()}`; $("storyAvatar").textContent = s.tamer.slice(0, 1).toUpperCase(); $("storyPanelTitle").textContent = `CRÓNICA DE ${s.tamer.toUpperCase()} / PROGRESIÓN`; $("evoBond").textContent = `Vínculo ${s.bond} / 100 · compañero nivel ${s.partnerLevel}`;
    $("storyChapters").innerHTML = chapters.map((c, i) => {
      const complete = Boolean(s.defeated[i]), current = !complete && s.defeated.slice(0, i).every(Boolean), clue = Boolean(s.storyClues?.[i]);
      const status = complete ? "COMPLETADO" : clue ? "PISTA REGISTRADA" : current ? "EN CURSO" : "BLOQUEADO";
      return `<article class="chapter-row ${complete ? "complete" : current ? "current" : "locked"}"><span class="chapter-index">${complete ? "✓" : c[0]}</span><div><div class="chapter-name">${c[1]}<small>${status}</small></div><p>${c[2]}</p><small class="chapter-location">${c[3]} · ${clue ? "PISTA DEL MUNDO HUMANO REGISTRADA" : complete ? "SEÑAL ESTABILIZADA" : "HABLA CON LOS DIGIMON DE LA ZONA"}</small></div></article>`;
    }).join("");
    let bag = { items: [] }; try { bag = JSON.parse(localStorage.getItem("dso-inventory-v1")) || bag; } catch (_) {}
    const amount = (id) => bag.items?.find((x) => x.id === id)?.qty || 0;
    const evo = [
      { name: "Etapa Campeón", reqs: [["Digimon nivel 5", s.partnerLevel >= 5], ["Vínculo 50", s.bond >= 50], ["Tamer nivel 3", s.level >= 3], ["Capítulo 02: Ruinas de Kernel", Boolean(s.defeated[1])], [`5 Fragmentos de datos · ${amount("data-shard")}/5`, amount("data-shard") >= 5]] },
      { name: "Etapa Definitiva", reqs: [["Digimon nivel 20", s.partnerLevel >= 20], ["Vínculo 70", s.bond >= 70], ["Tamer nivel 10", s.level >= 10], ["Capítulo 03: Bosque Corrupto", Boolean(s.defeated[2])], [`10 Fragmentos + 3 Chips Kernel · ${amount("data-shard")}/10 · ${amount("kernel-chip")}/3`, amount("data-shard") >= 10 && amount("kernel-chip") >= 3]] },
      { name: "Etapa Mega", reqs: [["Digimon nivel 40", s.partnerLevel >= 40], ["Vínculo 90", s.bond >= 90], ["Tamer nivel 20", s.level >= 20], ["Capítulo 04: Puerto de Comandos", Boolean(s.defeated[3])], ["Núcleo Mega · recompensa de misión", false]] },
    ];
    $("evolutionSteps").innerHTML = evo.map((step, index) => `<article class="evo-step"><div class="evo-step-heading"><span>${String(index + 1).padStart(2, "0")}</span><b>${step.name}</b><small>${step.reqs.every((r) => r[1]) ? "LISTO PARA INVESTIGAR" : "REQUISITOS"}</small></div><ul>${step.reqs.map(([label, ok]) => `<li class="${ok ? "met" : "pending"}"><i>${ok ? "✓" : "·"}</i>${label}</li>`).join("")}</ul></article>`).join("");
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
