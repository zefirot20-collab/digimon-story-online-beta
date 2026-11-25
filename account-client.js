(() => {
  const keys = {
    game: "dso-prototype-v2",
    legacyGame: "dso-prototype",
    partner: "dso-partner-sprite",
    inventory: "dso-inventory-v1",
  };
  let pendingSave = 0;
  let lastSaved = "";
  let identity = null;
  let lastPresence = 0;
  let presenceInFlight = false;
  const PRESENCE_INTERVAL_MS = 1200;

  function replaceLocalSave(save) {
    for (const key of [keys.game, keys.legacyGame, keys.partner, keys.inventory]) localStorage.removeItem(key);
    if (save?.game && typeof save.game === "object") localStorage.setItem(keys.game, JSON.stringify(save.game));
    if (typeof save?.partner === "string" && save.partner) localStorage.setItem(keys.partner, save.partner);
    if (save?.inventory && typeof save.inventory === "object") localStorage.setItem(keys.inventory, JSON.stringify(save.inventory));
  }

  function currentSave() {
    const parse = (value) => { try { return value ? JSON.parse(value) : null; } catch (_) { return null; } };
    return {
      game: parse(localStorage.getItem(keys.game)),
      partner: localStorage.getItem(keys.partner) || "",
      inventory: parse(localStorage.getItem(keys.inventory)),
    };
  }

  function mergeBetaGift(egg) {
    if (!egg?.id || !egg.speciesId) return;
    const save = currentSave();
    const inventory = save.inventory && typeof save.inventory === "object" ? save.inventory : null;
    if (inventory) {
      inventory.items = Array.isArray(inventory.items) ? inventory.items : [];
      inventory.storage = Array.isArray(inventory.storage) ? inventory.storage : [];
      inventory.migrations = Array.isArray(inventory.migrations) ? inventory.migrations : [];
      const hasGift = [...inventory.items, ...inventory.storage].some((item) => item.id === egg.id);
      if (!hasGift) (inventory.items.length < 24 ? inventory.items : inventory.storage).push(egg);
      if (!inventory.migrations.includes("beta-mega-line-egg-gift-v3")) inventory.migrations.push("beta-mega-line-egg-gift-v3");
      try { localStorage.setItem(keys.inventory, JSON.stringify(inventory)); } catch (_) {}
    }
    window.DSO_BETA_EGG_GIFT = egg;
    window.DSO_BETA_EGG_GIFT_GRANTED = true;
    window.dsoReceiveBetaEggGift?.(egg);
  }

  async function request(path, options = {}) {
    const response = await fetch(path, { credentials: "same-origin", cache: "no-store", ...options });
    if (response.status === 401) throw new Error("Sesión vencida. Inicia sesión para usar las funciones en línea.");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Error de cuenta.");
    return data;
  }

  async function load() {
    if (window.DSO_RUNTIME?.betaMode === false) return true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    try {
      const { user } = await request("/api/auth/me", { signal: controller.signal });
      identity = user;
      const name = document.getElementById("accountName");
      if (name) {
        name.textContent = user.isOwner ? `✦ OWNER · ${user.username.toUpperCase()}` : user.username.toUpperCase();
        name.classList.toggle("owner-identity", Boolean(user.isOwner));
        name.title = user.isOwner ? "Fundador de Digimon Story Online" : "Tamer conectado";
      }
      const { save, betaGiftGranted, betaGift } = await request("/api/player/save", { signal: controller.signal });
      replaceLocalSave(save);
      window.DSO_BETA_EGG_GIFT_GRANTED = Boolean(betaGiftGranted);
      if (betaGift) mergeBetaGift(betaGift);
      lastSaved = JSON.stringify(currentSave());
      return true;
    } catch (error) {
      console.error("No se pudo cargar la partida de la cuenta antes del límite de conexión", error);
      return false;
    } finally { clearTimeout(timeout); }
  }

  async function publishPresence(payload) {
    if (!identity || presenceInFlight || window.DSO_RUNTIME?.betaMode === false || Date.now() - lastPresence < PRESENCE_INTERVAL_MS) return;
    lastPresence = Date.now();
    presenceInFlight = true;
    try {
      const result = await request("/api/world/presence", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const previous = new Map((window.dsoOtherTamers || []).map((player) => [player.username, player]));
      const sampleTime = performance.now();
      window.dsoOtherTamers = (result.players || []).map((player) => {
        const old = previous.get(player.username);
        const x = Number(player.x), y = Number(player.y);
        const fromX = old && Number(old.region_index) === Number(player.region_index) ? Number(old.drawX ?? old.x) : x;
        const fromY = old && Number(old.region_index) === Number(player.region_index) ? Number(old.drawY ?? old.y) : y;
        return { ...player, drawX: fromX, drawY: fromY, moveFromX: fromX, moveFromY: fromY,
          moveStartedAt: sampleTime, moving: Math.hypot(x - fromX, y - fromY) > 2 };
      });
    } catch (error) { if (error.message !== "Sesión vencida.") console.warn("No se pudo sincronizar la presencia", error); }
    finally { presenceInFlight = false; }
  }

  async function getChat(regionIndex, after = 0) {
    return request(`/api/world/chat?regionIndex=${encodeURIComponent(regionIndex)}&after=${encodeURIComponent(after)}`);
  }

  async function sendChat(regionIndex, message) {
    return request("/api/world/chat", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ regionIndex, message }),
    });
  }

  async function flush() {
    if (window.DSO_RUNTIME?.betaMode === false) return;
    clearTimeout(pendingSave);
    pendingSave = 0;
    const save = currentSave();
    const serialized = JSON.stringify(save);
    if (serialized === lastSaved) return;
    try {
      const result = await request("/api/player/save", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ save }),
        keepalive: document.visibilityState === "hidden",
      });
      if (result.betaGiftGranted) window.DSO_BETA_EGG_GIFT_GRANTED = true;
      if (result.betaGift) mergeBetaGift(result.betaGift);
      lastSaved = JSON.stringify(currentSave());
    } catch (error) { console.error("No se pudo sincronizar la partida", error); }
  }

  function scheduleSave() {
    if (window.DSO_RUNTIME?.betaMode === false) return;
    clearTimeout(pendingSave);
    pendingSave = setTimeout(flush, 1200);
  }

  window.addEventListener("dso-progress-updated", scheduleSave);
  window.addEventListener("pagehide", flush);
  document.getElementById("accountLogout")?.addEventListener("click", async () => {
    let loggedOut = false;
    try {
      if (identity) { await request("/api/auth/logout", { method: "POST" }); loggedOut = true; }
    } finally {
      if (loggedOut) replaceLocalSave({});
      window.location.replace("/account");
    }
  });
  window.dsoAccount = { load, flush, scheduleSave, publishPresence, getChat, sendChat, get identity() { return identity; } };
})();
