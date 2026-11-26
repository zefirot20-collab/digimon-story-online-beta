(() => {
  const shell = document.createElement("section");
  shell.className = "system-modal story-modal";
  shell.id = "storyModal";
  shell.setAttribute("aria-hidden", "true");
  shell.innerHTML = `<div class="system-panel story-panel"><header class="system-header"><div><span id="storyPanelTitle" class="eyebrow">CRÓNICA DE AKIRA / PROGRESIÓN</span><h2>La señal bajo el muelle</h2></div><button class="close-system" data-close-story aria-label="Cerrar">×</button></header><div class="story-cover"><div class="cover-copy"><span class="eyebrow">DIGITAL WORLD · CAMPAÑA PRINCIPAL</span><h3>Una transmisión está cruzando de mundo.</h3><p>Las redes humanas reciben señales de lugares que no existen. Iris, analista del Nexo Central, sigue el rastro hasta la Pradera de Datos. El Tamer y su compañero deben averiguar quién mantiene abierta la brecha antes de que llegue a servicios esenciales.</p><div class="cover-partner"><img src="./assets/sheets_rebuilt/showcase/partner_idle.png" alt="Compañero Digimon"><span><small>COMPAÑERO</small><b id="storyPartnerName">Digimon compañero</b></span></div></div><div class="cover-art"><div class="cover-orbit"></div><div class="cover-tamer"><span id="storyAvatar">A</span><small id="storyTamerName">TAMER · AKIRA</small><div class="cover-creature" id="storyPartnerSprite" data-sprite="digimon_world_dawn_battle_0001" data-animation="wait00"></div></div><div class="cover-caption">NEXO CENTRAL → PRADERA · SECTOR 01</div></div></div><div class="story-columns"><section class="story-arc"><div class="story-section-title"><span>CAMPAÑA PRINCIPAL</span><small>7 EPISODIOS</small></div><div id="storyChapters" class="story-chapters"></div></section><section class="evolution-arc"><div class="story-section-title"><span>DIGIEVOLUCIÓN</span><small>RUTAS DAWN / DUSK</small></div><div id="evoStageLadder" class="evo-stage-ladder" aria-label="Etapas de evolución"></div><div class="evo-summary"><span class="evo-glyph">◇</span><div><b id="evoCurrent">Compañero</b><small id="evoBond">Vínculo 0 / 100</small></div></div><section class="evo-training"><header><b>ENTRENAMIENTO DE ATRIBUTOS</b><span><strong id="evoTrainingPoints">0</strong> puntos disponibles</span></header><p>Cada punto mejora ese atributo un 1% y los ganas al subir de nivel. Luego podrás entrenarlos y reajustarlos en el gimnasio Digimon.</p><div id="evoStatTraining" class="evo-stat-training"></div></section><div id="evolutionSteps" class="evolution-steps"></div><p class="evo-disclaimer">Las rutas y sus requisitos numéricos salen de las tablas de Digimon World: Dawn/Dusk. La EXP de familia y los puntos de entrenamiento son reglas de esta beta para hacerlas progresar.</p></section></div></div>`;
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
    $("storyPartnerName").textContent = s.partner; $("storyTamerName").textContent = `TAMER · ${s.tamer.toUpperCase()}`; $("storyAvatar").textContent = s.tamer.slice(0, 1).toUpperCase(); $("storyPanelTitle").textContent = `CRÓNICA DE ${s.tamer.toUpperCase()} / PROGRESIÓN`; $("evoCurrent").textContent = s.partner;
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
    const stageNames = window.DSO_EVOLUTION_DATA?.stageLabels || { BABY: "Bebé", "IN-TRAINING": "Bebé II", ROOKIE: "Rookie", CHAMPION: "Champion", ULTIMATE: "Perfect", MEGA: "Mega" };
    const stageName = (stage) => stageNames[stage] || stage || "—";
    const stageOrder = window.DSO_EVOLUTION_DATA?.stageOrder || ["BABY", "IN-TRAINING", "ROOKIE", "CHAMPION", "ULTIMATE", "MEGA"];
    const activeStageIndex = stageOrder.indexOf(evo.stage);
    $("evoStageLadder").innerHTML = stageOrder.map((stage, index) => `<span class="${index === activeStageIndex ? "active" : index < activeStageIndex ? "passed" : ""}" ${index === activeStageIndex ? 'aria-current="step"' : ""}>${stageName(stage)}</span>`).join("");
    $("evoTrainingPoints").textContent = evo.trainingPoints || 0;
    $("evoBond").textContent = `${stageName(evo.stage)} · nivel ${s.partnerLevel} · vínculo ${s.bond}%`;
    const canTrain = Number(evo.trainingPoints) > 0;
    $("evoStatTraining").innerHTML = [["atk", "ATQ"], ["def", "DEF"], ["spi", "ESP"], ["spd", "VEL"]].map(([key, label]) => {
      const trainPercent = evo.training?.[key] || 0;
      const maxed = trainPercent >= 200;
      const current = evo.stats?.[key] || 0;
      const next = evo.gymNext?.[key] ?? current;
      const base = evo.gymBase?.[key] || 0;
      const preview = maxed ? "MÁXIMO" : `→ ${next}`;
      return `<div class="evo-stat-row gym-row"><span>${label}</span><b>${current}</b><small>base ${base} · +${trainPercent}%</small><small class="gym-next">${preview}</small><div class="gym-buttons"><button type="button" data-train-stat="${key}" data-train-amount="1" ${canTrain && !maxed ? "" : "disabled"} aria-label="Entrenar ${label} en 1 punto">+1</button><button type="button" data-train-stat="${key}" data-train-amount="5" ${canTrain && !maxed ? "" : "disabled"} aria-label="Entrenar ${label} en 5 puntos">+5</button></div></div>`;
    }).join("");
    const percent = (req) => req.target ? Math.min(100, Math.round((req.current / req.target) * 100)) : req.met ? 100 : 0;
    const noRouteMessage = evo.current === "Calumon"
      ? "Calumon no tiene una ruta estándar de digievolución en Dawn/Dusk; sus funciones especiales se tratarán como un sistema aparte."
      : `No hay una siguiente etapa estándar registrada para ${evo.current || "esta especie"} en Dawn/Dusk. Las rutas Jogress y otras formas especiales se integrarán en su propio sistema.`;
    $("evolutionSteps").innerHTML = evo.options.length ? evo.options.map((option, index) => `<article class="evo-step"><div class="evo-step-heading"><span>${String(index + 1).padStart(2, "0")}</span><b>${option.name}</b><small>${option.type === "armor" ? "DIGIEGG" : `${stageName(option.fromStage)} → ${stageName(option.toStage)}`}</small></div><div class="evo-route-body">${option.spriteId ? `<div class="evo-target-art" data-evo-sprite="${option.spriteId}"></div>` : ""}<ul>${option.reqs.map((req) => `<li class="${req.met ? "met" : "pending"}"><div class="evo-req-text"><span><i>${req.met ? "✓" : "·"}</i>${req.label}</span><b>${req.target > 1 ? `${req.current} / ${req.target} · ${percent(req)}%` : req.met ? "COMPLETO" : "PENDIENTE"}</b></div><span class="evo-req-meter"><i style="width:${percent(req)}%"></i></span></li>`).join("")}</ul></div><button type="button" class="evolution-action" data-evolve="${option.routeId}" ${option.ready ? "" : "disabled"}>${option.type === "armor" ? `USAR DIGIEGG · ${option.name.toUpperCase()}` : `DIGIEVOLUCIONAR A ${option.name.toUpperCase()}`}</button></article>`).join("") : `<article class="evo-step"><div class="evo-step-heading"><span>◇</span><b>${evo.catalogReady ? "Sin rutas registradas" : "Catálogo de evolución no disponible"}</b></div><p>${evo.catalogReady ? noRouteMessage : "No se cargaron los datos de evolución. Recarga la página para volver a intentarlo."}</p></article>`;
    $("evoStatTraining").querySelectorAll("[data-train-stat]").forEach((button) => button.addEventListener("click", () => window.dsoAllocateEvolutionStat?.(button.dataset.trainStat, Number(button.dataset.trainAmount) || 1)));
    $("evolutionSteps").querySelectorAll("[data-evolve]").forEach((button) => button.addEventListener("click", () => { if (window.dsoEvolvePartner?.(button.dataset.evolve)) render(); }));
    if (window.activateSprite && window.dsoProgressSnapshot) {
      const id = document.getElementById("partnerSelector")?.value;
      if (id) window.activateSprite($("storyPartnerSprite"), id, window.spriteAnimationName?.(window.spriteCatalog?.[id], "idle") || "wait00");
      $("evolutionSteps").querySelectorAll("[data-evo-sprite]").forEach((sprite) => window.activateSprite(sprite, sprite.dataset.evoSprite, window.spriteAnimationName?.(window.spriteCatalog?.[sprite.dataset.evoSprite], "idle") || "wait00"));
    }
  }
  document.addEventListener("sprite-catalog-ready", render);
  window.addEventListener("dso-progress-updated", () => { if (shell.classList.contains("open")) render(); });
  $("storyPartnerName").textContent = document.getElementById("partnerName")?.textContent || "Digimon compañero";
  function $(id) { return document.getElementById(id); }
})();
