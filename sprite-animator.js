// One clock and one clip policy for DOM previews, the field and combat.
(() => {
  const RATE = Object.freeze({ idle: 0.76, walk: 0.72, attack: 0.68, hurt: 0.72 });
  const MIN_FRAME_MS = 96;
  const timelines = new WeakMap();
  const imagePromises = new Map();

  function clipName(sprite, kind) {
    const clips = sprite?.animations || {};
    const names = Object.keys(clips);
    if (!names.length) return "idle";
    // Some Digimon World battle banks omit the NANR labels. Their three
    // CellAnime tracks are consistently idle, attack and damage in that order.
    const cellTracks = Object.keys(clips).reduce((tracks, name) => {
      const match = name.match(/^CellAnime0?(\d+)$/i);
      if (match) tracks[Number(match[1])] = name;
      return tracks;
    }, {});
    const zeroBasedTracks = [0, 1, 2].every((index) => cellTracks[index]);
    const oneBasedTracks = [1, 2, 3].every((index) => cellTracks[index]);
    if (zeroBasedTracks || oneBasedTracks) {
      const offset = zeroBasedTracks ? 0 : 1;
      if (kind === "idle" || kind === "walk") return cellTracks[offset];
      if (kind === "attack") return cellTracks[offset + 1];
      if (kind === "hurt") return cellTracks[offset + 2];
    }
    const regex = {
      idle: /wait|idle|stand|rest/i,
      walk: /walk|run|move|step/i,
      attack: /atck|attack|atk|skill|shot/i,
      hurt: /dmge|hurt|damage|hit/i,
    }[kind] || /wait|idle|stand|rest/i;
    const match = names.find((name) => regex.test(name));
    if (match) return match;
    if (kind === "attack" || kind === "hurt") {
      const reserved = kind === "attack" ? /wait|idle|stand|rest|walk|run|move|dmge|hurt|damage/i
        : /wait|idle|stand|rest|walk|run|move|atck|attack|atk|skill|shot/i;
      const active = names.find((name) => !reserved.test(name));
      if (active) return active;
    }
    return names.find((name) => /wait|idle|stand|rest/i.test(name)) || names[0];
  }

  function timeline(sprite, requestedName) {
    if (!sprite || typeof sprite !== "object") return null;
    let byName = timelines.get(sprite);
    if (!byName) { byName = new Map(); timelines.set(sprite, byName); }
    const name = sprite.animations?.[requestedName] ? requestedName
      : sprite.animations?.anim0 ? "anim0" : Object.keys(sprite.animations || {})[0];
    if (!name) return null;
    if (byName.has(name)) return byName.get(name);
    const source = sprite.animations[name];
    if (!Array.isArray(source?.frames) || !source.frames.length) return null;
    const base = source.frames.map((cellIndex, i) => ({
      cellIndex,
      duration: Number.isFinite(source.durations?.[i]) ? Math.max(MIN_FRAME_MS, source.durations[i]) : 150,
    }));
    const frames = source.pingPong && base.length > 2
      ? base.concat(base.slice(1, -1).reverse()) : base;
    const result = { name, frames, total: frames.reduce((sum, frame) => sum + frame.duration, 0), loop: Boolean(source.loop || source.pingPong) };
    byName.set(name, result);
    return result;
  }

  function frameAt(sprite, requestedName, elapsedMs, options = {}) {
    const clip = timeline(sprite, requestedName);
    if (!clip) return null;
    const rate = Math.max(.25, Math.min(1.5, Number(options.rate) || RATE[options.kind] || RATE.idle));
    const once = Boolean(options.once);
    const looping = !once && clip.loop;
    const rawTime = Math.max(0, Number(elapsedMs) || 0) * rate;
    let time = rawTime;
    if (looping && clip.total) time %= clip.total;
    else time = Math.min(time, Math.max(0, clip.total - 1));
    let index = 0;
    while (index < clip.frames.length - 1 && time >= clip.frames[index].duration) {
      time -= clip.frames[index].duration;
      index += 1;
    }
    return { name: clip.name, cellIndex: clip.frames[index].cellIndex, frame: index, finished: !looping && rawTime >= clip.total };
  }

  function loadImage(src) {
    if (!imagePromises.has(src)) {
      imagePromises.set(src, new Promise((resolve, reject) => {
        const image = new Image();
        image.decoding = "async";
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
        image.src = src;
        if (image.complete && image.naturalWidth) resolve(image);
      }));
    }
    return imagePromises.get(src);
  }

  window.spriteAnimationName = clipName;
  window.spriteFrameAt = frameAt;
  window.spritePlaybackRate = (kind) => RATE[kind] || RATE.idle;
  window.spriteAnimationDuration = (sprite, name, kind = "attack") => {
    const clip = timeline(sprite, name);
    return clip ? clip.total / RATE[kind] : 0;
  };

  async function loadSpriteSheets() {
    let manifest;
    try {
      const response = await fetch("./assets/sprite-manifest.json", { cache: "no-cache" });
      if (!response.ok) return;
      manifest = await response.json();
    } catch (error) {
      console.error("No se pudo abrir el catálogo de sprites", error);
      return;
    }

    window.spriteCatalog = manifest.sprites || {};
    try {
      const response = await fetch("./database/digimon_catalog.json", { cache: "no-cache" });
      if (response.ok) {
        const source = await response.json();
        window.digimonCatalog = new Map((source.species || []).map((species) => [species.sourceIndex, species]));
      }
    } catch (error) {
      console.error("No se pudo abrir el catálogo de especies", error);
      window.digimonCatalog = new Map();
    }
    window.activateSprite = async (element, id, animationName, options = {}) => {
      const sprite = window.spriteCatalog[id];
      if (!element?.isConnected || !sprite?.src || !sprite.frameWidth || !sprite.frameHeight) return false;
      const token = (element._spriteToken || 0) + 1;
      element._spriteToken = token;
      const src = `./assets/${sprite.src}`;
      let image;
      try { image = await loadImage(src); }
      catch (error) { console.error(`Falló el sprite ${id}`, error); return false; }
      if (element._spriteToken !== token || !element.isConnected) return false;

      const clipName = sprite.animations?.[animationName] ? animationName : window.spriteAnimationName(sprite, "idle");
      const changed = element.dataset.sprite !== id || element.dataset.animation !== clipName;
      element.dataset.sprite = id;
      element.dataset.animation = clipName;
      element._spriteData = sprite;
      element._spriteImage = image;
      element._animationOnce = Boolean(options.once);
      element._animationRate = Number(options.rate) || window.spritePlaybackRate(options.kind || "idle");
      if (changed || options.restart) element._animationStartedAt = performance.now();

      const scale = Number(element.dataset.spriteScale) || .5;
      element.style.width = `${sprite.frameWidth * scale}px`;
      element.style.height = `${sprite.frameHeight * scale}px`;
      element.style.backgroundColor = "transparent";
      element.style.backgroundImage = `url("${src}")`;
      element.style.backgroundSize = `${image.naturalWidth * scale}px ${image.naturalHeight * scale}px`;
      element.style.backgroundRepeat = "no-repeat";
      element.style.imageRendering = "pixelated";
      element.classList.add("sprite-loaded");
      const fallback = element.parentElement?.querySelector(":scope > .sprite-fallback-art")
        || element.querySelector(".sprite-fallback-art");
      if (fallback) fallback.hidden = true;
      element.setAttribute("aria-hidden", "true");

      let lastCell = -1;
      const draw = (now) => {
        if (element._spriteToken !== token || !element.isConnected) return;
        const current = element._spriteData;
        const currentName = element.dataset.animation || clipName;
        const frame = window.spriteFrameAt(current, currentName, now - element._animationStartedAt, {
          once: element._animationOnce, rate: element._animationRate,
        });
        if (!frame) return;
        if (frame.cellIndex !== lastCell) {
          lastCell = frame.cellIndex;
          const columns = current.columns || Math.max(1, Math.floor(image.naturalWidth / current.frameWidth));
          element.style.backgroundPosition = `-${(frame.cellIndex % columns) * current.frameWidth * scale}px -${Math.floor(frame.cellIndex / columns) * current.frameHeight * scale}px`;
        }
        if (!frame.finished) requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
      return true;
    };

    document.dispatchEvent(new CustomEvent("sprite-catalog-ready", { detail: window.spriteCatalog }));
    for (const element of document.querySelectorAll("[data-sprite]")) {
      const animation = element.dataset.animation || window.spriteAnimationName(window.spriteCatalog[element.dataset.sprite], "idle");
      window.activateSprite(element, element.dataset.sprite, animation, { kind: "idle" });
    }
  }

  loadSpriteSheets();
})();
