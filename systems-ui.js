(() => {
  const $ = (id) => document.getElementById(id);
  const KEY = "dso-inventory-v1";
  const NEWS_KEY = "dso-beta-updates-seen-v1";
  const BUILD_VERSION = document.querySelector('meta[name="dso-version"]')?.content || "";
  const CAPACITY = 24;
  const items = [
    { id: "medpatch", name: "Parche de recuperación", category: "consumable", icon: "✚", iconSrc: "assets/items/medpatch.png", rarity: "común", qty: 3, desc: "Restaura 30 HP al compañero fuera de combate.", action: "USAR" },
    { id: "nano-cell", name: "Celda nano", category: "consumable", icon: "▣", iconSrc: "assets/items/nano-cell.png", rarity: "inusual", qty: 2, desc: "En combate, restaura 1 carga de datos y consume el turno del compañero.", action: "USAR" },
    { id: "data-scanner", name: "Escáner de datos", category: "consumable", icon: "⌕", iconSrc: "assets/items/data-scanner.png", rarity: "inusual", qty: 0, desc: "En el campo, añade 50% de escaneo al Digimon salvaje cercano.", action: "USAR" },
    { id: "data-bomb", name: "Bomba de datos", category: "consumable", icon: "✹", iconSrc: "assets/items/data-bomb.png", rarity: "raro", qty: 0, desc: "En combate, inflige 35 de daño eléctrico y consume el turno.", action: "USAR" },
    { id: "field-serum", name: "Suero de campo", category: "consumable", icon: "⚗", iconSrc: "assets/items/field-serum.png", rarity: "inusual", qty: 0, desc: "Restaura 60 HP al compañero fuera de combate.", action: "USAR" },
    { id: "bond-prism", name: "Prisma de vínculo", category: "consumable", icon: "◆", iconSrc: "assets/items/bond-prism.png", rarity: "raro", qty: 0, desc: "Aumenta 15 puntos el vínculo con tu compañero.", action: "USAR" },
    { id: "tracking-beacon", name: "Baliza rastreadora", category: "consumable", icon: "⌖", iconSrc: "assets/items/tracking-beacon.png", rarity: "común", qty: 0, desc: "Marca al Digimon salvaje más cercano como destino en el minimapa.", action: "USAR" },
    { id: "signal-residue", name: "Residuo de señal", category: "material", icon: "⌁", iconSrc: "assets/items/signal-residue.png", rarity: "inusual", qty: 0, desc: "Rastro de la transmisión anómala de Pradera de Datos. Iris necesita 3.", action: "DETALLES" },
    { id: "data-stabilizer", name: "Estabilizador de señal", category: "quest", icon: "◇", iconSrc: "assets/items/data-stabilizer.png", rarity: "épico", qty: 0, desc: "Actívalo en Pradera de Datos para hacer visible al Guardián de la Brecha.", action: "USAR" },
    { id: "breach-core", name: "Núcleo de la brecha", category: "quest", icon: "✦", iconSrc: "assets/items/breach-core.png", rarity: "legendario", qty: 0, desc: "Núcleo estabilizado del guardián. Prueba que la transmisión tenía un origen físico.", action: "DETALLES" },
    { id: "data-shard", name: "Fragmento de datos", category: "material", icon: "◈", iconSrc: "assets/items/data-shard.png", rarity: "inusual", qty: 12, desc: "Material de investigación para estabilizar señales.", action: "DETALLES" },
    { id: "kernel-chip", name: "Chip de Kernel", category: "material", icon: "▦", iconSrc: "assets/items/kernel-chip.png", rarity: "raro", qty: 4, desc: "Componente recuperado de las Ruinas de Kernel.", action: "DETALLES" },
    ...(window.DSO_EVOLUTION_DATA?.armorItems || []),
    { id: "faro-record", name: "Registro de Proyecto Faro", category: "quest", icon: "▤", iconSrc: "assets/items/faro-record.png", rarity: "raro", qty: 0, desc: "Copia cifrada del primer contacto humano. Entrégala a Iris para avanzar el episodio de las Ruinas de Kernel.", action: "DETALLES" },
    { id: "chronicle-cube", name: "Cronocubo detenido", category: "quest", icon: "◷", iconSrc: "assets/items/chronicle-cube.png", rarity: "raro", qty: 0, desc: "El reloj congelado conserva la hora del primer pulso. Evidencia para el informe del Bosque Corrupto.", action: "DETALLES" },
    { id: "tide-core", name: "Núcleo de la Marea", category: "quest", icon: "◉", iconSrc: "assets/items/tide-core.png", rarity: "épico", qty: 0, desc: "Ancla de datos recuperada del cable submarino. Llévala a Iris desde el Puerto de Comandos.", action: "DETALLES" },
    { id: "mirror-fragment", name: "Esquirla de Ciudad Espejo", category: "quest", icon: "◇", iconSrc: "assets/items/mirror-fragment.png", rarity: "épico", qty: 0, desc: "Fragmento de una calle copiada entre mundos. Evidencia para el informe de Ciudad Espejo.", action: "DETALLES" },
    { id: "root-seed", name: "Semilla de la Red", category: "quest", icon: "❋", iconSrc: "assets/items/root-seed.png", rarity: "épico", qty: 0, desc: "Núcleo vivo que conecta el laboratorio humano con el bosque. Entrégalo a Iris desde el Bosque de Raíces.", action: "DETALLES" },
    { id: "nexus-key", name: "Llave del Nexo Primario", category: "quest", icon: "⚿", iconSrc: "assets/items/nexus-key.png", rarity: "legendario", qty: 0, desc: "Clave de autorización del sistema que une las siete brechas. Es la evidencia final para decidir el destino del puente.", action: "DETALLES" },
    { id: "field-vest", name: "Chaleco de exploración", category: "equipment", icon: "⬡", iconSrc: "assets/items/field-vest.png", rarity: "común", qty: 1, desc: "Chaleco ligero del Archivo. DEF +4.", action: "EQUIPAR", slot: "armor" },
  ];
  let save = { items: items.filter((item) => item.qty > 0), storage: [], scans: {}, ownedSpecies: [], equipment: {}, migrations: [], digiPlatinum: 50 };
  const shopCatalog = [
    { id: "field-vest", name: "Chaleco de exploración", slot: "armor", icon: "⬡", iconSrc: "assets/items/field-vest.png", rarity: "común", cost: null, bonus: { def: 4 }, desc: "Chaleco ligero del Archivo. DEF +4." },
    { id: "kernel-blade", name: "Sable de Kernel", slot: "weapon", icon: "⚔", iconSrc: "assets/items/kernel-blade.png", rarity: "raro", cost: 90, bonus: { atk: 8 }, desc: "Hoja de datos calibrada. ATQ +8." },
    { id: "fiber-vest", name: "Armadura de fibra", slot: "armor", icon: "⬡", iconSrc: "assets/items/fiber-vest.png", rarity: "inusual", cost: 85, bonus: { def: 8 }, desc: "Chaleco reforzado para exploración. DEF +8." },
    { id: "rapid-boots", name: "Botas de impulso", slot: "boots", icon: "»", iconSrc: "assets/items/rapid-boots.png", rarity: "inusual", cost: 70, bonus: { spd: 7 }, desc: "Ajuste de movimiento digital. VEL +7." },
  ];
  const supplyCatalog = [
    { id: "medpatch", cost: 12 }, { id: "nano-cell", cost: 16 }, { id: "data-scanner", cost: 18 },
    { id: "data-bomb", cost: 22 }, { id: "field-serum", cost: 18 }, { id: "bond-prism", cost: 22 },
    { id: "tracking-beacon", cost: 10 },
  ].map(({ id, cost }) => ({ ...items.find((item) => item.id === id), cost }));
  let category = "all", selected = "medpatch", query = "";
  const missionTab = document.createElement("button"); missionTab.className = "inventory-tab"; missionTab.dataset.category = "quest"; missionTab.textContent = "Misión"; document.querySelector(".inventory-tabs").append(missionTab);
  const storageTab = document.createElement("button"); storageTab.className = "inventory-tab"; storageTab.dataset.category = "storage"; storageTab.textContent = "Almacén"; document.querySelector(".inventory-tabs").append(storageTab);
  let loadedInventory = false;
  try {
    const stored = JSON.parse(localStorage.getItem(KEY));
    if (stored && Array.isArray(stored.items)) { save = { items: stored.items, storage: stored.storage || [], scans: stored.scans || {}, ownedSpecies: stored.ownedSpecies || [], equipment: stored.equipment || {}, migrations: Array.isArray(stored.migrations) ? stored.migrations : [], digiPlatinum: Number.isFinite(stored.digiPlatinum) ? Math.max(0, Math.floor(stored.digiPlatinum)) : 50 }; loadedInventory = true; }
  } catch (_) {}
  if (loadedInventory && ![...save.items, ...save.storage].some((item) => item.id === "nano-cell")) {
    const cell = items.find((item) => item.id === "nano-cell");
    (save.items.length < CAPACITY ? save.items : save.storage).push({ ...cell, qty: 1 });
  }
  let newItemMigration = false;
  if (!save.migrations.includes("pixel-items-v1")) {
    for (const id of ["data-scanner", "data-bomb", "field-serum", "bond-prism", "tracking-beacon"]) {
      if ([...save.items, ...save.storage].some((item) => item.id === id)) continue;
      const source = items.find((item) => item.id === id);
      (save.items.length < CAPACITY ? save.items : save.storage).push({ ...source, qty: 1 });
      newItemMigration = true;
    }
    save.migrations.push("pixel-items-v1");
  }
  for (const item of [...save.items, ...save.storage]) {
    const source = items.find((entry) => entry.id === item.id) || shopCatalog.find((entry) => entry.id === item.id);
    if (!source) continue;
    if (source.iconSrc) item.iconSrc = source.iconSrc;
    if (source.category === "equipment" || shopCatalog.some((entry) => entry.id === item.id)) {
      item.desc = source.desc; item.action = "EQUIPAR"; item.slot = source.slot;
    }
  }
  const updateWalletDisplays = () => {
    const balance = Math.max(0, Math.floor(Number(save.digiPlatinum) || 0));
    if ($("currencyBalance")) $("currencyBalance").textContent = balance.toLocaleString("es-UY");
    if ($("shopBalance")) $("shopBalance").textContent = balance.toLocaleString("es-UY");
  };
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); window.dsoAccount?.scheduleSave(); updateWalletDisplays(); } catch (_) {} };
  if (newItemMigration || !loadedInventory) persist();
  if (!save.migrations.includes("digiplatino-wallet-v1")) {
    save.digiPlatinum = Math.max(50, save.digiPlatinum);
    save.migrations.push("digiplatino-wallet-v1");
    persist();
  }
  const campaignEvidenceIds = ["breach-core", "faro-record", "chronicle-cube", "tide-core", "mirror-fragment", "root-seed", "nexus-key"];
  for (let index = 0; index < campaignEvidenceIds.length; index += 1) {
    const progress = window.dsoProgressSnapshot?.();
    if (!progress?.campaignBosses?.[index]) continue;
    const submitted = index === 0 ? progress.storyStage >= 5 : index < (progress.campaignChapter || 0);
    if (submitted || [...save.items, ...save.storage].some((item) => item.id === campaignEvidenceIds[index] && item.qty > 0)) continue;
    const evidence = items.find((item) => item.id === campaignEvidenceIds[index]);
    if (evidence) (save.items.length < CAPACITY ? save.items : save.storage).push({ ...evidence, qty: 1 });
    persist();
  }
  window.dsoGetEquipmentBonuses = () => Object.values(save.equipment || {}).reduce((total, id) => {
    const gear = shopCatalog.find((item) => item.id === id); if (gear) for (const [stat, amount] of Object.entries(gear.bonus)) total[stat] = (total[stat] || 0) + amount;
    return total;
  }, {});
  window.dsoEquipItem = (id) => {
    const gear = shopCatalog.find((item) => item.id === id);
    if (!gear || !save.items.some((item) => item.id === id)) return false;
    save.equipment[gear.slot] = save.equipment[gear.slot] === id ? "" : id;
    persist(); renderInventory(); window.dispatchEvent(new Event("dso-equipment-updated")); return true;
  };
  function renderShop() {
    const balance = window.dsoGetCurrency?.() || 0;
    updateWalletDisplays();
    const offers = $("shopOffers"); offers.replaceChildren();
    const catalog = [
      ...shopCatalog.filter((item) => Number.isFinite(item.cost)).map((item) => ({ ...item, category: "equipment", action: "EQUIPAR" })),
      ...supplyCatalog.map((item) => ({ ...item, category: "consumable", action: "USAR" })),
      ...(window.DSO_EVOLUTION_DATA?.armorItems || []).map((item) => ({ ...item, cost: 45, category: "evolution-item", action: "DETALLES" })),
    ];
    for (const gear of catalog) {
      const card = document.createElement("article"); card.className = "shop-offer";
      const icon = document.createElement("span"); icon.className = "shop-offer-icon";
      if (gear.iconSrc) { const image = document.createElement("img"); image.src = `./${gear.iconSrc}`; image.alt = ""; icon.append(image); }
      else icon.textContent = gear.icon;
      const info = document.createElement("div"); info.className = "shop-offer-info";
      const title = document.createElement("strong"); title.textContent = gear.name;
      const desc = document.createElement("p"); desc.textContent = gear.category === "equipment" ? `${gear.desc} · ${gear.slot.toUpperCase()}` : gear.desc;
      info.append(title, desc);
      const existing = save.items.find((item) => item.id === gear.id);
      const bagFull = !existing && save.items.length >= CAPACITY;
      const ownedGear = Boolean(existing && gear.category === "equipment");
      const button = document.createElement("button"); button.type = "button"; button.textContent = ownedGear ? "YA ADQUIRIDO" : bagFull ? "MOCHILA LLENA" : `COMPRAR · ${gear.cost} ◆`; button.disabled = ownedGear || bagFull || balance < gear.cost;
      button.addEventListener("click", () => {
        const owned = save.items.find((item) => item.id === gear.id);
        if (owned && gear.category === "equipment") { $("shopStatus").textContent = "Ya tienes este equipo. Puedes equiparlo desde el inventario."; return; }
        if (!owned && save.items.length >= CAPACITY) { $("shopStatus").textContent = "Libera un espacio de mochila antes de comprar."; return; }
        if (!window.dsoConsumeCurrency?.(gear.cost)) { $("shopStatus").textContent = "No tienes suficientes DigiPlatinos. Gana más con combates y misiones."; return; }
        if (owned && ["consumable", "evolution-item"].includes(gear.category)) owned.qty += 1;
        else save.items.push({ id: gear.id, name: gear.name, category: gear.category, icon: gear.icon, iconSrc: gear.iconSrc, rarity: gear.rarity, qty: 1, desc: gear.desc, action: gear.action, slot: gear.slot });
        persist(); renderShop(); renderInventory(); $("shopStatus").textContent = `${gear.name} guardado en el inventario.`;
      });
      card.append(icon, info, button); offers.append(card);
    }
  }
  window.dsoOpenShop = () => { renderShop(); modalOpen($("shopModal")); };
  window.dsoGetCurrency = () => Math.max(0, Math.floor(Number(save.digiPlatinum) || 0));
  window.dsoGrantCurrency = (amount) => {
    const value = Math.max(0, Math.floor(Number(amount) || 0));
    if (!value) return 0;
    save.digiPlatinum = window.dsoGetCurrency() + value;
    persist();
    if ($("shopModal")?.classList.contains("open")) renderShop();
    return value;
  };
  window.dsoConsumeCurrency = (amount) => {
    const value = Math.max(0, Math.floor(Number(amount) || 0));
    if (!value || window.dsoGetCurrency() < value) return false;
    save.digiPlatinum = window.dsoGetCurrency() - value;
    persist();
    if ($("shopModal")?.classList.contains("open")) renderShop();
    return true;
  };
  updateWalletDisplays();
  const hasEgg = (speciesId) => [...save.items, ...save.storage].some((item) => item.speciesId === speciesId && item.category === "digiegg");
  window.dsoHasSpeciesEgg = hasEgg;
  window.dsoEnsureStarterSpecies = (speciesId) => {
    if (speciesId && !save.ownedSpecies.includes(speciesId)) { save.ownedSpecies.push(speciesId); persist(); }
  };
  const makeLineEgg = (species, { id, name, starterEgg = false, desc }) => {
    const element = String(species.element || "Luz").toLowerCase();
    const iconElement = ["agua", "acero", "fuego", "hielo", "luz", "oscuridad", "planta", "tierra"].includes(element) ? element : "luz";
    return { id, name: `${name} · ${species.name}`, speciesId: species.id, speciesName: species.name,
      sourceIndex: species.sourceIndex, element: species.element, category: "digiegg", icon: "🥚",
      iconSrc: `assets/digieggs/egg-${iconElement}.png`, rarity: starterEgg ? "legendario" : "raro", qty: 1,
      desc, action: "ECLOSIONAR", starterEgg };
  };
  window.dsoIssueStarterEgg = (candidates) => {
    const migration = "starter-egg-v1";
    const existing = [...save.items, ...save.storage].find((item) => item.id === "starter-digiegg" && item.category === "digiegg");
    if (save.migrations.includes(migration)) return existing || null;
    const eligible = (candidates || []).filter((species) => species?.id && !save.ownedSpecies.includes(species.id));
    if (!eligible.length) return null;
    const species = eligible[Math.floor(Math.random() * eligible.length)];
    const egg = makeLineEgg(species, { id: "starter-digiegg", name: "Digiegg inicial", starterEgg: true,
      desc: `Digiegg inicial aleatorio de ${species.name}. Su línea de evolución estándar llega hasta Mega.` });
    (save.items.length < CAPACITY ? save.items : save.storage).push(egg);
    save.migrations.push(migration);
    persist(); renderInventory();
    return egg;
  };
  window.dsoGrantBetaEggGift = (candidates) => {
    const migration = "beta-mega-line-egg-gift-v3";
    const existing = [...save.items, ...save.storage].find((item) => ["beta-gift-digiegg", "beta-gift-digiegg-v2", "beta-gift-digiegg-v3"].includes(item.id) && item.category === "digiegg");
    if (save.migrations.includes(migration)) return { egg: existing || null, granted: false };
    if (existing) {
      save.migrations.push(migration);
      persist();
      return { egg: existing, granted: false };
    }
    const pool = (candidates || []).filter((species) => species?.id);
    const unowned = pool.filter((species) => !save.ownedSpecies.includes(species.id) && !hasEgg(species.id));
    const eligible = unowned.length ? unowned : pool;
    if (!eligible.length) return { egg: null, granted: false };
    const species = eligible[Math.floor(Math.random() * eligible.length)];
    const egg = makeLineEgg(species, { id: "beta-gift-digiegg-v3", name: "Regalo beta", starterEgg: false,
      desc: `Regalo para testers: Digiegg de ${species.name}, con ruta estándar jugable hasta Mega.` });
    (save.items.length < CAPACITY ? save.items : save.storage).push(egg);
    save.migrations.push(migration);
    persist(); renderInventory();
    return { egg, granted: true };
  };
  window.dsoReceiveBetaEggGift = (egg) => {
    if (!egg?.id || !egg.speciesId || egg.category !== "digiegg") return false;
    let received = false;
    if (![...save.items, ...save.storage].some((item) => item.id === egg.id)) {
      (save.items.length < CAPACITY ? save.items : save.storage).push(egg);
      received = true;
    }
    if (!save.migrations.includes("beta-mega-line-egg-gift-v3")) {
      save.migrations.push("beta-mega-line-egg-gift-v3");
      received = true;
    }
    if (received) {
      persist(); renderInventory();
      window.dispatchEvent(new CustomEvent("dso-beta-egg-gift-received", { detail: { egg } }));
    }
    return received;
  };
  window.dsoIsSpeciesOwned = (speciesId) => save.ownedSpecies.includes(speciesId);
  window.dsoGetOwnedSpecies = () => [...save.ownedSpecies];
  window.dsoGetItemAmount = (id) => [...save.items, ...save.storage].filter((item) => item.id === id).reduce((total, item) => total + (Number(item.qty) || 0), 0);
  window.dsoGrantMaterial = (id, qty = 1) => {
    const item = [...save.items, ...save.storage].find((entry) => entry.id === id);
    if (item) item.qty += qty;
    else {
      const source = items.find((entry) => entry.id === id);
      if (!source) return false;
      (save.items.length < CAPACITY ? save.items : save.storage).push({ ...source, qty });
    }
    persist(); renderInventory(); return true;
  };
  window.dsoConsumeMaterials = (costs) => {
    if (Object.entries(costs).some(([id, qty]) => window.dsoGetItemAmount(id) < qty)) return false;
    for (const [id, qty] of Object.entries(costs)) {
      let remaining = qty;
      for (const list of [save.items, save.storage]) {
        const item = list.find((entry) => entry.id === id);
        if (!item) continue;
        const used = Math.min(item.qty, remaining); item.qty -= used; remaining -= used;
      }
    }
    save.items = save.items.filter((item) => item.qty > 0); save.storage = save.storage.filter((item) => item.qty > 0);
    persist(); renderInventory(); return true;
  };
  window.dsoGrantEvolutionSpecies = (speciesId) => {
    if (!speciesId) return false;
    if (!save.ownedSpecies.includes(speciesId)) save.ownedSpecies.push(speciesId);
    persist(); window.dispatchEvent(new Event("dso-species-hatched")); return true;
  };
  window.dsoAwardDigimonScan = (species) => {
    if (!species?.id || !species?.name) return "";
    if (save.ownedSpecies.includes(species.id)) return `${species.name} ya está en tu equipo.`;
    if (hasEgg(species.id)) return `El Digiegg de ${species.name} ya está listo para eclosionar.`;
    const progress = Math.min(100, (save.scans[species.id] || 0) + 50);
    save.scans[species.id] = progress;
    if (progress === 100 && !hasEgg(species.id)) {
      const eggIconElement = species.element === "Nulo" ? "acero" : species.element.toLowerCase();
      const egg = { id: `egg-${species.id}`, speciesId: species.id, speciesName: species.name, sourceIndex: species.sourceIndex, element: species.element, category: "digiegg", icon: "🥚", iconSrc: `assets/digieggs/egg-${eggIconElement}.png`, rarity: "raro", qty: 1, desc: `Datos completos de ${species.name}. Eclosión garantizada en el laboratorio.`, action: "ECLOSIONAR" };
      (save.items.length < CAPACITY ? save.items : save.storage).push(egg);
      persist();
      return `Escaneo 100% · Digiegg de ${species.name} añadido al ${save.items.includes(egg) ? "inventario" : "almacén"}.`;
    }
    persist();
    return `Escaneo de ${species.name}: ${progress}% · gana más combates contra esta especie.`;
  };
  const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
  const iconMarkup = (item) => item.iconSrc
    ? `<img src="./${escape(item.iconSrc)}" alt=""/>` : escape(item.icon);
  const modalOpen = (modal) => { modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); };
  const modalClose = (modal) => { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); };
  let latestNews = null;
  function renderUpdates(feed) {
    const container = $("updatesFeed");
    const items = Array.isArray(feed.items) ? feed.items : [];
    container.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("p"); empty.className = "updates-empty"; empty.textContent = "Todavía no hay novedades publicadas."; container.append(empty);
    }
    for (const item of items) {
      const article = document.createElement("article"); article.className = "update-card";
      const meta = document.createElement("div"); meta.className = "update-meta";
      const type = document.createElement("span"); type.textContent = String(item.type || "ACTUALIZACIÓN").toUpperCase();
      const date = document.createElement("time"); date.dateTime = item.date || ""; date.textContent = item.date || "";
      meta.append(type, date);
      const title = document.createElement("h3"); title.textContent = item.title || "Novedad";
      const body = document.createElement("p"); body.textContent = item.body || "";
      article.append(meta, title, body); container.append(article);
    }
    latestNews = feed;
    $("updatesVersion").textContent = `Build ${feed.version || "beta"} · Publicada ${feed.publishedAt || ""}`;
    $("newBuildBanner").hidden = !feed.version || feed.version === BUILD_VERSION;
    const newestId = items[0]?.id || feed.version || "";
    $("updateDot").hidden = !newestId || localStorage.getItem(NEWS_KEY) === newestId;
    $("updatesOpen").setAttribute("aria-label", $("updateDot").hidden ? "Abrir novedades beta" : "Abrir novedades beta, hay cambios sin leer");
  }
  async function loadUpdates() {
    try {
      const response = await fetch("/api/beta/updates", { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) throw new Error("updates unavailable");
      renderUpdates(await response.json());
    } catch (_) {
      if (!latestNews) $("updatesFeed").innerHTML = '<p class="updates-empty">No se pudo conectar al canal. Vamos a reintentar automáticamente.</p>';
    }
  }
  function openUpdates() {
    modalOpen($("updatesModal"));
    if (latestNews) {
      const newestId = latestNews.items?.[0]?.id || latestNews.version || "";
      if (newestId) localStorage.setItem(NEWS_KEY, newestId);
      $("updateDot").hidden = true;
      $("updatesOpen").setAttribute("aria-label", "Abrir novedades beta");
    }
    loadUpdates();
  }
  function renderInventory() {
    const source = category === "storage" ? save.storage : category === "quest" ? [...save.items, ...save.storage].filter((item) => item.category === "quest") : save.items;
    const shown = source.filter((item) => (category === "all" || category === "storage" || item.category === category) && `${item.name} ${item.desc}`.toLowerCase().includes(query));
    $("itemGrid").innerHTML = shown.map((item) => `<button class="item-cell ${item.id === selected ? "selected" : ""} rarity-${escape(item.rarity)}" data-item="${escape(item.id)}"><span class="item-icon">${iconMarkup(item)}</span><span class="item-name">${escape(item.name)}</span>${item.qty > 1 ? `<b class="item-qty">${item.qty}</b>` : ""}</button>`).join("") || `<div class="empty-items">No hay objetos en esta categoría.</div>`;
    const current = source.find((item) => item.id === selected);
    const equipped = current && Object.values(save.equipment).includes(current.id);
    $("itemInspector").innerHTML = current ? `<span class="inspector-mark rarity-${escape(current.rarity)}">${iconMarkup(current)}</span><small>${escape(current.rarity.toUpperCase())} · ${escape(current.category.toUpperCase())}</small><h3>${escape(current.name)}</h3><p>${escape(current.desc)}</p><div class="inspector-qty">CANTIDAD <strong>${current.qty}</strong></div>${current.category === "evolution-item" ? `<small class="system-note">Se consume al elegir una ruta de armadura compatible en la Crónica.</small>` : `<button class="primary-system-button" data-item-action="${escape(current.id)}">${category === "storage" ? "RETIRAR DEL ALMACÉN" : current.category === "equipment" ? (equipped ? "QUITAR EQUIPO" : "EQUIPAR") : escape(current.action)}</button>`}` : `<span class="inspector-mark">◇</span><small>SELECCIONA UN OBJETO</small><p>Sus detalles y acciones aparecerán aquí.</p>`;
    $("bagCapacity").textContent = `${save.items.length} / ${CAPACITY} ESPACIOS`;
  }
  function setupRoster() {
    const roster = [$("partnerSelector")?.value || localStorage.getItem("dso-partner-sprite")].filter(Boolean);
    $("jogressA").replaceChildren(new Option("Selecciona del roster…", ""));
    $("jogressB").replaceChildren(new Option("Selecciona del roster…", ""));
    for (const id of roster) for (const select of [$("jogressA"), $("jogressB")]) {
      const opt = document.createElement("option"); opt.value = id;
      opt.textContent = id.replaceAll("_", " ").replace("digimon world ", "").toUpperCase(); select.append(opt);
    }
  }
  $("inventoryOpen").addEventListener("click", () => { renderInventory(); modalOpen($("inventoryModal")); });
  $("currencyOpen")?.addEventListener("click", () => window.dsoOpenShop());
  // Jogress stays hidden until validated recipes exist in the game data (no pair can be fused yet).
  const JOGRESS_ENABLED = false;
  $("jogressOpen").hidden = !JOGRESS_ENABLED;
  $("jogressOpen").addEventListener("click", () => { if (JOGRESS_ENABLED) modalOpen($("jogressModal")); });
  $("updatesOpen").addEventListener("click", openUpdates);
  $("reloadBuildButton").addEventListener("click", () => window.location.reload());
  document.querySelectorAll("[data-close-system]").forEach((b) => b.addEventListener("click", () => modalClose(b.closest(".system-modal"))));
  document.querySelectorAll(".system-modal").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m && m.id !== "starterEggModal") modalClose(m); }));
  document.querySelectorAll(".inventory-tab").forEach((b) => b.addEventListener("click", () => { category = b.dataset.category; document.querySelectorAll(".inventory-tab").forEach((t) => t.classList.toggle("active", t === b)); renderInventory(); }));
  $("itemSearch").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); renderInventory(); });
  $("itemGrid").addEventListener("click", (e) => { const cell = e.target.closest("[data-item]"); if (cell) { selected = cell.dataset.item; renderInventory(); } });
  $("itemInspector").addEventListener("click", (e) => {
    const id = e.target.closest("[data-item-action]")?.dataset.itemAction;
    if (!id) return;
    if (category === "storage") {
      const stored = save.storage.find((i) => i.id === id), bag = save.items.find((i) => i.id === id);
      if (stored && bag) { bag.qty += stored.qty; save.storage = save.storage.filter((i) => i.id !== id); }
      else if (stored && save.items.length < CAPACITY) { save.items.push({ ...stored }); save.storage = save.storage.filter((i) => i.id !== id); }
      else { $("inventoryHint").textContent = "La mochila está llena."; return; }
      persist(); renderInventory(); $("inventoryHint").textContent = "Objeto retirado del almacén."; return;
    }
    const item = save.items.find((i) => i.id === id);
    if (item?.category === "equipment") { window.dsoEquipItem(id); $("inventoryHint").textContent = "Equipo aplicado al compañero."; return; }
    if (item?.category === "digiegg" && item.qty > 0) { hatchEgg(item); return; }
    if (["medpatch", "nano-cell", "data-stabilizer", "data-scanner", "data-bomb", "field-serum", "bond-prism", "tracking-beacon"].includes(item?.id) && item.qty > 0) {
      if (window.dsoUseItem?.(item.id)) { item.qty -= 1; if (!item.qty) save.items = save.items.filter((i) => i.id !== id); persist(); renderInventory(); }
      else $("inventoryHint").textContent = ({
        medpatch: "El parche no se usa durante un combate ni con HP completo.",
        "nano-cell": "La celda solo sirve durante un combate y si falta carga de datos.",
        "data-stabilizer": "El estabilizador solo responde en Pradera de Datos, después de calibrarlo y fuera de combate.",
        "data-scanner": "Acércate a un Digimon salvaje no registrado y usa el escáner fuera de combate.",
        "data-bomb": "La bomba solo se puede usar durante un combate.",
        "field-serum": "El suero no se usa durante un combate ni con HP completo.",
        "bond-prism": "El prisma no se usa durante un combate ni con el vínculo al máximo.",
        "tracking-beacon": "La baliza solo puede rastrear un Digimon cercano fuera de combate.",
      })[item.id];
    } else $("inventoryHint").textContent = "Este objeto aún no tiene una acción de juego asignada.";
  });
  function hatchEgg(item) {
    if (!item?.speciesId || item.qty < 1) return false;
    if (!save.ownedSpecies.includes(item.speciesId)) save.ownedSpecies.push(item.speciesId);
    save.scans[item.speciesId] = 100;
    for (const list of [save.items, save.storage]) {
      const index = list.findIndex((entry) => entry.id === item.id);
      if (index >= 0) list.splice(index, 1);
    }
    persist(); renderInventory();
    const species = [...(window.digimonCatalog?.values?.() || [])].find((entry) => entry.id === item.speciesId);
    window.dispatchEvent(new CustomEvent("dso-species-hatched", { detail: { species: species || item, starterEgg: Boolean(item.starterEgg) } }));
    $("inventoryHint").textContent = `${item.speciesName} eclosionó y se sumó a tu colección.`;
    if (item.starterEgg) {
      $("starterEggModal").classList.remove("open");
      $("starterEggModal").setAttribute("aria-hidden", "true");
    }
    return true;
  }
  $("starterEggHatch").addEventListener("click", () => {
    const egg = [...save.items, ...save.storage].find((item) => item.id === "starter-digiegg");
    if (egg) hatchEgg(egg);
  });
  $("depositMaterials").addEventListener("click", () => {
    if (category === "storage") { $("inventoryHint").textContent = "Almacén compartido de materiales de la partida local."; return; }
    const moved = save.items.filter((item) => item.category === "material");
    if (!moved.length) { $("inventoryHint").textContent = "No hay materiales para ordenar."; return; }
    for (const item of moved) {
      const stored = save.storage.find((x) => x.id === item.id);
      if (stored) stored.qty += item.qty; else save.storage.push({ ...item });
    }
    save.items = save.items.filter((item) => item.category !== "material"); persist(); renderInventory();
    $("inventoryHint").textContent = `Materiales depositados en almacenamiento · ${save.storage.length} tipos guardados.`;
  });
  window.addEventListener("keydown", (e) => {
    if (e.target.matches("input,select,textarea")) return;
    if ($("starterEggModal").classList.contains("open")) { e.preventDefault(); return; }
    if (e.key.toLowerCase() === "i") { e.preventDefault(); modalOpen($("inventoryModal")); renderInventory(); }
    if (JOGRESS_ENABLED && e.key.toLowerCase() === "j") { e.preventDefault(); modalOpen($("jogressModal")); }
    if (e.key === "Escape") { const open = document.querySelector(".system-modal.open"); if (open && open.id !== "starterEggModal") modalClose(open); }
  });
  $("jogressA").addEventListener("change", updateRecipe);
  $("jogressB").addEventListener("change", updateRecipe);
  loadUpdates();
  window.setInterval(loadUpdates, 120000);
  function updateRecipe() {
    const a = $("jogressA").value, b = $("jogressB").value;
    const state = $("recipeState");
    state.querySelector("strong").textContent = a && b && a === b ? "No se puede usar el mismo Digimon" : a && b ? "Sin receta validada para este par" : "Compatibilidad sin verificar";
    state.querySelector("p").textContent = a && b && a !== b ? "Este par aún no tiene una receta oficial registrada en los datos del juego. No se consumirá nada." : "Faltan registros de especie, etapa, atributo y recetas Jogress validadas.";
  }
  setupRoster(); renderInventory();
  document.addEventListener("sprite-catalog-ready", setupRoster);
  window.dispatchEvent(new Event("dso-systems-ready"));
})();
  window.dispatchEvent(new Event("dso-equipment-updated"));
