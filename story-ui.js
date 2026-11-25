(() => {
  const shell = document.createElement("section");
  shell.className = "system-modal story-modal";
  shell.id = "storyModal";
  shell.setAttribute("aria-hidden", "true");
  shell.innerHTML = `<div class="system-panel story-panel"><header class="system-header"><div><span id="storyPanelTitle" class="eyebrow">CRÓNICA DE AKIRA / PROGRESIÓN</span><h2>La señal bajo el muelle</h2></div><button class="close-system" data-close-story aria-label="Cerrar">×</button></header><div class="story-cover"><div class="cover-copy"><span class="eyebrow">DIGITAL WORLD · CAMPAÑA PRINCIPAL</span><h3>Una transmisión está cruzando de mundo.</h3><p>Las redes humanas reciben señales de lugares que no existen. Iris, analista del Nexo Central, sigue el rastro hasta la Pradera de Datos. El Tamer y su compañero deben averiguar quién mantiene abierta la brecha antes de que llegue a servicios esenciales.</p><div class="cover-partner"><img src="./assets/sheets_rebuilt/showcase/partner_idle.png" alt="Compañero Digimon"><span><small>COMPAÑERO</small><b id="storyPartnerName">Digimon compañero</b></span></div></div><div class="cover-art"><div class="cover-orbit"></div><div class="cover-tamer"><span id="storyAvatar">A</span><small id="storyTamerName">TAMER · AKIRA</small><div class="cover-creature" id="storyPartnerSprite" data-sprite="digimon_world_dawn_battle_0001" data-animation="wait00"></div></div><div class="cover-caption">NEXO CENTRAL → PRADERA · SECTOR 01</div></div></div><div class="story-columns"><section class="story-arc"><div class="story-section-title"><span>CAMPAÑA PRINCIPAL</span><small>7 EPISODIOS</small></div><div id="storyChapters" class="story-chapters"></div></section><section class="evolution-arc"><div class="story-section-title"><span>DIGIEVOLUCIÓN</span><small>VÍNCULO + INVESTIGACIÓN</small></div><div class="evo-summary"><span class="evo-glyph">◇</span><div><b id="evoCurrent">Compañero</b><small id="evoBond">Vínculo 0 / 100</small></div></div><div id="evolutionSteps" class="evolution-steps"></div><p class="evo-disclaimer">Habla con Digimon salvajes, estabiliza señales y reúne Fragmentos de datos para abrir una ruta evolutiva.</p></section></div></div>`;
  document.querySelector(".game-shell").append(shell);
  const ending = document.createElement("section");
  ending.className = "system-modal ending-modal";
  ending.id = "storyEnding";
  ending.setAttribute("aria-hidden", "true");
  ending.innerHTML = `<div class="system-panel ending-panel"><header class="system-header"><div><span class="eyebrow">CAMPAÑA PRINCIPAL · DESENLACE</span><h2>El destino del puente</h2></div><button class="close-system" data-ending-close aria-label="Cerrar">×</button></header><div class="ending-content"><p class="ending-reveal">El Nexo Primario ha recibido el registro completo de los siete sectores. Iris espera tu decisión.</p><div class="ending-choices"><button type="button" data-ending-choice="recalibrate"><b>Recalibrar el puente</b><span>Mantener una conexión pequeña y vigilada. Los Tamers y los Digimon podrán comunicarse, con el acuerdo de ambos mundos.</span></button><button type="button" data-ending-choice="seal"><b>Sellar la brecha</b><span>Separar las redes para proteger a quienes viven en ellas. El contacto termina, pero el Mundo Digital queda a salvo.</span></button></div><article class="ending-epilogue" hidden></article><button type="button" class="ending-return" hidden>VOLVER A EXPLORAR</button></div></div>`;
  document.querySelector(".game-shell").append(ending);
  const closeEnding = () => { ending.classList.remove("open"); ending.setAttribute("aria-hidden", "true"); };
  const openEnding = () => {
    ending.classList.add("open"); ending.setAttribute("aria-hidden", "false");
    const choice = window.dsoProgressSnapshot?.().endingChoice || "";
    ending.querySelectorAll("[data-ending-choice]").forEach((button) => { button.hidden = Boolean(choice); });
    ending.querySelector(".ending-epilogue").hidden = !choice;
    ending.querySelector(".ending-return").hidden = !choice;
    if (choice) showEpilogue(choice);
  };
  function showEpilogue(choice) {
    const epilogue = ending.querySelector(".ending-epilogue");
    epilogue.innerHTML = choice === "seal"
      ? `<span class="eyebrow">FINAL · MUNDOS EN CALMA</span><h3>La señal encuentra silencio.</h3><p>Iris cierra el puente y guarda una copia del registro en cada mundo. Los Digimon regresan a sus hogares; en la Tierra, las redes vuelven a funcionar.</p><p>Antes de separarse, tu compañero deja una última marca de datos para que ambos lados recuerden que alguna vez se escucharon.</p><small>IRIS · MIRA · NARA · TARO · ${window.dsoProgressSnapshot?.().tamer || "TU TAMER"} Y SU COMPAÑERO</small>`
      : `<span class="eyebrow">FINAL · UN PUENTE CON REGLAS</span><h3>La respuesta llega a casa.</h3><p>Iris reduce la brecha a un canal de emergencia que solo se abre con permiso de ambos mundos. Proyecto Faro recibe por fin una respuesta: nadie estaba solo.</p><p>Tu compañero queda como primer enlace entre Tamers y Digimon. La exploración continúa, ahora con un puente que ambas comunidades ayudan a cuidar.</p><small>IRIS · MIRA · NARA · TARO · ${window.dsoProgressSnapshot?.().tamer || "TU TAMER"} Y SU COMPAÑERO</small>`;
  }
  ending.querySelectorAll("[data-ending-choice]").forEach((button) => button.addEventListener("click", () => {
    if (!window.dsoChooseEnding?.(button.dataset.endingChoice)) return;
    ending.querySelectorAll("[data-ending-choice]").forEach((item) => { item.hidden = true; });
    showEpilogue(button.dataset.endingChoice);
    ending.querySelector(".ending-epilogue").hidden = false;
    ending.querySelector(".ending-return").hidden = false;
  }));
  ending.querySelector("[data-ending-close]").addEventListener("click", closeEnding);
  ending.querySelector(".ending-return").addEventListener("click", () => { window.dsoMarkEndingSeen?.(); closeEnding(); });
  ending.addEventListener("click", (event) => { if (event.target === ending) closeEnding(); });
  window.addEventListener("dso-ending-unlocked", openEnding);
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
      const complete = i === 0 ? firstChapterComplete : Boolean(s.campaignBosses?.[i] && (s.campaignChapter || 0) > i);
      const current = i === 0 ? !complete : !complete && s.storyStage >= 5 && s.campaignChapter === i;
      const clue = Boolean(s.storyClues?.[i]);
      const questStep = ["HABLA CON IRIS", "REÚNE 3 RESIDUOS DE SEÑAL", "ACTIVA EL ESTABILIZADOR", "DERROTA AL GUARDIÁN", "INFORMA A IRIS", "REGISTRO CERRADO"][Math.max(0, Math.min(5, s.storyStage || 0))];
      const detail = i === 0 ? questStep : complete ? "BRECHA ESTABILIZADA · INFORME ENTREGADO" : current ? s.campaignBosses?.[i] ? "REGRESA AL NEXO Y ENTREGA EL INFORME A IRIS" : clue ? `DERROTA A ${["", "CENTINELA DE KERNEL", "CRONISTA CERO", "LEVIATÁN DE LA MAREA", "REFLEJO HUECO", "RAÍZ DE LA RED", "NEXO PRIMARIO"][i]}` : "HABLA CON LOS DIGIMON Y PREGUNTA POR EL MUNDO HUMANO" : "COMPLETA EL EPISODIO ANTERIOR";
      const status = complete ? "COMPLETADO" : current && s.campaignBosses?.[i] ? "INFORME PENDIENTE" : clue && current ? "JEFE REVELADO" : current ? "EN CURSO" : "BLOQUEADO";
      return `<article class="chapter-row ${complete ? "complete" : current ? "current" : "locked"}"><span class="chapter-index">${complete ? "✓" : c[0]}</span><div><div class="chapter-name">${c[1]}<small>${status}</small></div><p>${c[2]}</p><small class="chapter-location">${c[3]} · ${detail}</small></div></article>`;
    }).join("") + (s.campaignChapter >= 7 ? `<article class="chapter-row ${s.endingChoice ? "complete" : "current"}"><span class="chapter-index">${s.endingChoice ? "✓" : "FIN"}</span><div><div class="chapter-name">El destino del puente<small>${s.endingChoice ? "DESENLACE VISTO" : "DESENLACE DISPONIBLE"}</small></div><p>Iris necesita tu decisión final: mantener el contacto o separar las redes.</p><small class="chapter-location">HABLA CON IRIS EN EL NEXO CENTRAL</small></div></article>` : "");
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
