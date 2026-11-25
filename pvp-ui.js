(() => {
  const $ = (id) => document.getElementById(id);
  const modal = $("pvpModal");
  const lobby = $("pvpLobby");
  const roomPanel = $("pvpRoom");
  const speciesSelect = $("pvpSpecies");
  let roomCode = "";
  let roomToken = "";
  let mySide = "";
  let pollTimer = 0;
  let latest = null;
  let lastAnimatedLog = "";

  function speciesList() {
    const owned = new Set(window.dsoGetOwnedSpecies?.() || []);
    const records = [...(window.digimonCatalog?.values?.() || [])];
    return records.filter((species) => owned.has(species.id) && species.attacks?.length && species.game?.some((game) => game === "digimon_world_dawn" || game === "digimon_world_dusk"));
  }

  function refreshSpecies() {
    const current = speciesSelect.value;
    const species = speciesList();
    speciesSelect.replaceChildren(...species.map((entry) => new Option(`${entry.name} · ${entry.element}`, entry.id)));
    if (species.some((entry) => entry.id === current)) speciesSelect.value = current;
    if (!species.length) {
      const option = new Option("Sin Digimon disponible", ""); option.disabled = true; speciesSelect.append(option);
    }
    $("pvpCreate").disabled = !species.length;
    $("pvpJoin").disabled = !species.length;
  }

  function selectedSpecies() { return speciesList().find((item) => item.id === speciesSelect.value); }
  function selectedAttribute() { return document.getElementById("partnerAttribute")?.textContent?.trim() || "Vaccine"; }

  async function request(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...(roomToken ? { "X-PvP-Token": roomToken } : {}), ...(options.headers || {}) },
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "No se pudo conectar con la arena.");
    return body;
  }

  function rememberSession() {
    try { sessionStorage.setItem(`dso-pvp-${roomCode}`, roomToken); sessionStorage.setItem("dso-pvp-last-room", roomCode); } catch (_) {}
  }

  function stopPolling() { clearInterval(pollTimer); pollTimer = 0; }

  function enterRoom(data) {
    roomCode = data.roomCode; roomToken = data.token || roomToken; mySide = data.mySide;
    rememberSession();
    lobby.hidden = true; roomPanel.hidden = false;
    $("pvpRoomCode").textContent = `SALA ${roomCode}`;
    renderState(data);
    stopPolling(); pollTimer = window.setInterval(poll, 1400);
  }

  function findSprite(speciesId) {
    const species = speciesList().find((item) => item.id === speciesId)
      || [...(window.digimonCatalog?.values?.() || [])].find((item) => item.id === speciesId);
    if (!species) return null;
    const found = Object.entries(window.spriteCatalog || {}).find(([id, sprite]) => (
      /digimon_world_(dawn|dusk)_battle_/.test(id) && sprite.sourceBank === "battle" && sprite.sourceIndex === species.sourceIndex
    ));
    return found ? { id: found[0], data: found[1] } : null;
  }

  function setSprite(elementId, speciesId) {
    const found = findSprite(speciesId);
    const element = $(elementId);
    if (found && window.activateSprite) {
      const animation = window.spriteAnimationName?.(found.data, "idle") || Object.keys(found.data.animations || {})[0];
      if (animation) window.activateSprite(element, found.id, animation, { kind: "idle" });
    } else element.style.backgroundImage = "none";
  }

  function animatePvpAction(side, player, kind) {
    if (!player || kind === "guard") return;
    const found = findSprite(player.speciesId);
    const element = $(side === mySide ? "pvpYourSprite" : "pvpRivalSprite");
    if (!found || !element || !window.activateSprite) return;
    const animation = window.spriteAnimationName?.(found.data, "attack");
    if (!animation || !found.data.animations?.[animation]) return;
    window.activateSprite(element, found.id, animation, { once: true, restart: true, kind: "attack" });
    const duration = window.spriteAnimationDuration?.(found.data, animation, "attack") || 700;
    window.setTimeout(() => {
      if (element.isConnected && element.dataset.sprite === found.id) {
        const idle = window.spriteAnimationName?.(found.data, "idle") || animation;
        window.activateSprite(element, found.id, idle, { kind: "idle" });
      }
    }, duration);
  }

  function renderMoves(player, enabled) {
    const target = $("pvpMoves"); target.replaceChildren();
    (player.attacks || []).forEach((move, index) => {
      const cost = move.role === "signature" ? 2 : index <= 1 ? 1 : index === 2 ? 2 : 3;
      const button = document.createElement("button"); button.type = "button"; button.className = "pvp-move";
      button.disabled = !enabled || player.energy < cost;
      const name = document.createElement("strong"); name.textContent = move.name;
      const meta = document.createElement("small"); meta.textContent = `${move.element} · CARGA ${cost}`;
      button.append(name, meta); button.addEventListener("click", () => sendAction({ type: "skill", moveIndex: index }));
      target.append(button);
    });
  }

  function renderState(data) {
    latest = data; mySide = data.mySide || mySide;
    const mine = data.players.find((player) => player.side === mySide);
    const rival = data.players.find((player) => player.side !== mySide);
    $("pvpRoomCode").textContent = `SALA ${roomCode}`;
    $("pvpTurn").textContent = data.status === "waiting" ? "ESPERANDO RIVAL" : data.status === "finished" ? "DUELO FINALIZADO" : `TURNO ${data.turn}`;
    $("pvpRivalName").textContent = rival?.speciesName || "Esperando Tamer…";
    const rivalTamer = $("pvpRivalTamer");
    rivalTamer.textContent = rival ? `${rival.isOwner ? "✦ OWNER · FUNDADOR · " : "TAMER · "}${rival.username}` : "";
    rivalTamer.classList.toggle("owner-identity", Boolean(rival?.isOwner));
    $("pvpRivalElement").textContent = rival ? `${rival.element} · ${rival.attribute}` : "RIVAL";
    $("pvpRivalHp").textContent = rival ? `${rival.hp} / ${rival.maxHp} HP` : "— / 100 HP";
    $("pvpRivalHpBar").style.width = `${rival ? rival.hp / rival.maxHp * 100 : 100}%`;
    $("pvpYourName").textContent = mine?.speciesName || "—";
    const yourTamer = $("pvpYourTamer");
    yourTamer.textContent = mine ? `${mine.isOwner ? "✦ OWNER · FUNDADOR · " : "TAMER · "}${mine.username}` : "";
    yourTamer.classList.toggle("owner-identity", Boolean(mine?.isOwner));
    $("pvpYourElement").textContent = mine ? `${mine.element} · ${mine.attribute}` : "TU DIGIMON";
    $("pvpYourHp").textContent = mine ? `${mine.hp} / ${mine.maxHp} HP` : "100 / 100 HP";
    $("pvpYourHpBar").style.width = `${mine ? mine.hp / mine.maxHp * 100 : 100}%`;
    $("pvpYourEnergy").textContent = mine ? `CARGA ${mine.energy} / 3` : "CARGA 2 / 3";
    if (mine) setSprite("pvpYourSprite", mine.speciesId);
    if (rival) setSprite("pvpRivalSprite", rival.speciesId);
    const resolution = data.log?.at(-1) || "";
    if (data.lastActions && resolution && resolution !== lastAnimatedLog && (data.status === "active" || data.status === "finished")) {
      lastAnimatedLog = resolution;
      animatePvpAction("a", data.players.find((player) => player.side === "a"), data.lastActions.a);
      animatePvpAction("b", data.players.find((player) => player.side === "b"), data.lastActions.b);
      window.dsoSfx?.play(data.lastActions[mySide] === "guard" ? "guard" : "hit");
    }
    $("pvpLog").textContent = (data.log || []).join("\n");
    const canAct = data.status === "active" && !mine?.ready;
    $("pvpBasic").disabled = !canAct;
    $("pvpGuard").disabled = !canAct;
    renderMoves(mine || { attacks: [] }, canAct);
    if (data.status === "waiting") $("pvpRoomStatus").textContent = `Compartí el código ${roomCode} con otro tester.`;
    else if (data.status === "active" && mine?.ready) $("pvpRoomStatus").textContent = "Acción enviada. Esperando al rival…";
    else if (data.status === "active") $("pvpRoomStatus").textContent = "Elige un ataque, técnica o defensa.";
    else if (data.winner === "draw") $("pvpRoomStatus").textContent = "El duelo terminó en empate.";
    else $("pvpRoomStatus").textContent = data.winner === mySide ? "¡Ganaste el duelo!" : "El rival ganó el duelo.";
  }

  async function poll() {
    if (!roomCode || !roomToken) return;
    try {
      const data = await request(`/api/pvp/rooms/${roomCode}`);
      renderState(data);
      if (data.status === "finished") stopPolling();
    } catch (error) { $("pvpRoomStatus").textContent = error.message; stopPolling(); }
  }

  async function sendAction(action) {
    if (!roomCode || !roomToken || !latest) return;
    $("pvpBasic").disabled = true; $("pvpGuard").disabled = true;
    const mine = latest.players.find((player) => player.side === mySide);
    animatePvpAction(mySide, mine, action.type === "guard" ? "guard" : "attack");
    try { renderState(await request(`/api/pvp/rooms/${roomCode}/actions`, { method: "POST", body: JSON.stringify(action) })); }
    catch (error) { $("pvpRoomStatus").textContent = error.message; poll(); }
  }

  async function createRoom() {
    const species = selectedSpecies(); if (!species) return;
    $("pvpMessage").textContent = "Creando sala privada…";
    try { enterRoom(await request("/api/pvp/rooms", { method: "POST", body: JSON.stringify({ speciesId: species.id, attribute: selectedAttribute() }) })); }
    catch (error) { $("pvpMessage").textContent = error.message; }
  }

  async function joinRoom() {
    const species = selectedSpecies(); if (!species) return;
    const code = $("pvpJoinCode").value.trim().toUpperCase();
    if (!/^[A-F0-9]{6}$/.test(code)) { $("pvpMessage").textContent = "El código debe tener seis letras o números hexadecimales."; return; }
    $("pvpMessage").textContent = `Conectando a la sala ${code}…`;
    try { enterRoom(await request(`/api/pvp/rooms/${code}/join`, { method: "POST", body: JSON.stringify({ speciesId: species.id, attribute: selectedAttribute() }) })); }
    catch (error) { $("pvpMessage").textContent = error.message; }
  }

  async function copyInvite() {
    const invite = new URL(window.location.href);
    invite.searchParams.set("duel", roomCode);
    try { await navigator.clipboard.writeText(invite.toString()); $("pvpRoomStatus").textContent = "Invitación copiada. El rival necesita su propio acceso beta."; }
    catch (_) { $("pvpRoomStatus").textContent = `Código de sala: ${roomCode}. Compartilo con otro tester.`; }
  }

  function open() {
    refreshSpecies(); modal.classList.add("open"); modal.setAttribute("aria-hidden", "false");
    let code = new URLSearchParams(window.location.search).get("duel");
    if (!code) { try { code = sessionStorage.getItem("dso-pvp-last-room"); } catch (_) {} }
    if (code) {
      roomCode = code.toUpperCase();
      $("pvpJoinCode").value = roomCode;
      try { roomToken = sessionStorage.getItem(`dso-pvp-${roomCode}`) || ""; } catch (_) {}
    }
    if (roomCode && roomToken) {
      lobby.hidden = true; roomPanel.hidden = false; $("pvpRoomCode").textContent = `SALA ${roomCode}`;
      poll(); stopPolling(); pollTimer = window.setInterval(poll, 1400);
    } else {
      roomPanel.hidden = true; lobby.hidden = false;
      if (!speciesSelect.value) $("pvpMessage").textContent = "Escanea y eclosiona un Digimon para poder entrar al duelo.";
    }
  }

  $("pvpOpen").addEventListener("click", open);
  $("pvpCreate").addEventListener("click", createRoom);
  $("pvpJoin").addEventListener("click", joinRoom);
  $("pvpBasic").addEventListener("click", () => sendAction({ type: "attack" }));
  $("pvpGuard").addEventListener("click", () => sendAction({ type: "guard" }));
  $("pvpCopyInvite").addEventListener("click", copyInvite);
  $("pvpLeave").addEventListener("click", async () => {
    const code = roomCode;
    if (code && roomToken) await request(`/api/pvp/rooms/${code}/leave`, { method: "POST", body: "{}" }).catch(() => {});
    stopPolling(); try { sessionStorage.removeItem(`dso-pvp-${code}`); sessionStorage.removeItem("dso-pvp-last-room"); } catch (_) {}
    roomCode = ""; roomToken = ""; latest = null; roomPanel.hidden = true; lobby.hidden = false;
  });
  $("pvpJoinCode").addEventListener("input", (event) => { event.target.value = event.target.value.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 6); });
  document.querySelectorAll("[data-close-system]").forEach((button) => button.addEventListener("click", () => {
    if (button.closest("#pvpModal")) stopPolling();
  }));
})();
