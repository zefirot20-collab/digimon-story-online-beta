(() => {
  const $ = (id) => document.getElementById(id);
  const KEY = "dso-inventory-v1";
  const CAPACITY = 24;
  const items = [
    { id: "medpatch", name: "Parche de recuperación", category: "consumable", icon: "✚", rarity: "común", qty: 3, desc: "Restaura 30 HP al compañero fuera de combate.", action: "USAR" },
    { id: "data-shard", name: "Fragmento de datos", category: "material", icon: "◈", rarity: "inusual", qty: 12, desc: "Material digital sin procesar. Su uso en evolución requiere una receta validada.", action: "DETALLES" },
    { id: "kernel-chip", name: "Chip de Kernel", category: "material", icon: "▦", rarity: "raro", qty: 4, desc: "Componente recuperado de las Ruinas de Kernel.", action: "DETALLES" },
    { id: "field-vest", name: "Chaleco de exploración", category: "equipment", icon: "⬡", rarity: "común", qty: 1, desc: "Equipo de campo. El sistema de estadísticas y espacios de equipo está pendiente.", action: "VER" },
  ];
  let save = { items, storage: [], scans: {}, ownedSpecies: [] };
  let category = "all", selected = "medpatch", query = "";
  const storageTab = document.createElement("button"); storageTab.className = "inventory-tab"; storageTab.dataset.category = "storage"; storageTab.textContent = "Almacén"; document.querySelector(".inventory-tabs").append(storageTab);
  try {
    const stored = JSON.parse(localStorage.getItem(KEY));
    if (stored && Array.isArray(stored.items)) save = { items: stored.items, storage: stored.storage || [], scans: stored.scans || {}, ownedSpecies: stored.ownedSpecies || [] };
  } catch (_) {}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) {} };
  const hasEgg = (speciesId) => [...save.items, ...save.storage].some((item) => item.speciesId === speciesId && item.category === "digiegg");
  window.dsoEnsureStarterSpecies = (speciesId) => {
    if (speciesId && !save.ownedSpecies.includes(speciesId)) { save.ownedSpecies.push(speciesId); persist(); }
  };
  window.dsoIsSpeciesOwned = (speciesId) => save.ownedSpecies.includes(speciesId);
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
  function renderInventory() {
    const source = category === "storage" ? save.storage : save.items;
    const shown = source.filter((item) => (category === "all" || category === "storage" || item.category === category) && `${item.name} ${item.desc}`.toLowerCase().includes(query));
    $("itemGrid").innerHTML = shown.map((item) => `<button class="item-cell ${item.id === selected ? "selected" : ""} rarity-${escape(item.rarity)}" data-item="${escape(item.id)}"><span class="item-icon">${iconMarkup(item)}</span><span class="item-name">${escape(item.name)}</span>${item.qty > 1 ? `<b class="item-qty">${item.qty}</b>` : ""}</button>`).join("") || `<div class="empty-items">No hay objetos en esta categoría.</div>`;
    const current = source.find((item) => item.id === selected);
    $("itemInspector").innerHTML = current ? `<span class="inspector-mark rarity-${escape(current.rarity)}">${iconMarkup(current)}</span><small>${escape(current.rarity.toUpperCase())} · ${escape(current.category.toUpperCase())}</small><h3>${escape(current.name)}</h3><p>${escape(current.desc)}</p><div class="inspector-qty">CANTIDAD <strong>${current.qty}</strong></div><button class="primary-system-button" data-item-action="${escape(current.id)}">${category === "storage" ? "RETIRAR DEL ALMACÉN" : escape(current.action)}</button>` : `<span class="inspector-mark">◇</span><small>SELECCIONA UN OBJETO</small><p>Sus detalles y acciones aparecerán aquí.</p>`;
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
  $("jogressOpen").addEventListener("click", () => { modalOpen($("jogressModal")); });
  document.querySelectorAll("[data-close-system]").forEach((b) => b.addEventListener("click", () => modalClose(b.closest(".system-modal"))));
  document.querySelectorAll(".system-modal").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) modalClose(m); }));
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
    if (item?.category === "digiegg" && item.qty > 0) {
      if (!save.ownedSpecies.includes(item.speciesId)) save.ownedSpecies.push(item.speciesId);
      save.scans[item.speciesId] = 100;
      save.items = save.items.filter((entry) => entry.id !== id);
      persist(); renderInventory();
      const species = window.digimonCatalog && [...window.digimonCatalog.values()].find((entry) => entry.id === item.speciesId);
      window.dispatchEvent(new CustomEvent("dso-species-hatched", { detail: species || item }));
      $("inventoryHint").textContent = `${item.speciesName} eclosionó y se sumó a tu colección.`;
      return;
    }
    if (item?.id === "medpatch" && item.qty > 0) {
      if (window.dsoUseItem?.("medpatch")) { item.qty -= 1; if (!item.qty) save.items = save.items.filter((i) => i.id !== id); persist(); renderInventory(); }
      else { $("inventoryHint").textContent = "No se puede usar durante un combate o con HP completo."; }
    } else $("inventoryHint").textContent = "Este objeto aún no tiene una acción de juego asignada.";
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
    if (e.key.toLowerCase() === "i") { e.preventDefault(); modalOpen($("inventoryModal")); renderInventory(); }
    if (e.key.toLowerCase() === "j") { e.preventDefault(); modalOpen($("jogressModal")); }
    if (e.key === "Escape") { const open = document.querySelector(".system-modal.open"); if (open) modalClose(open); }
  });
  $("jogressA").addEventListener("change", updateRecipe);
  $("jogressB").addEventListener("change", updateRecipe);
  function updateRecipe() {
    const a = $("jogressA").value, b = $("jogressB").value;
    const state = $("recipeState");
    state.querySelector("strong").textContent = a && b && a === b ? "No se puede usar el mismo Digimon" : a && b ? "Sin receta validada para este par" : "Compatibilidad sin verificar";
    state.querySelector("p").textContent = a && b && a !== b ? "Este par aún no tiene una receta oficial registrada en los datos del juego. No se consumirá nada." : "Faltan registros de especie, etapa, atributo y recetas Jogress validadas.";
  }
  setupRoster(); renderInventory();
  document.addEventListener("sprite-catalog-ready", setupRoster);
})();
