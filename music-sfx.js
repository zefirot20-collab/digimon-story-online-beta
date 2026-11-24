(() => {
  const SOURCES = {
    hit: "./assets/sfx/combat-hit.wav",
    critical: "./assets/sfx/combat-critical.wav",
    guard: "./assets/sfx/combat-guard.wav",
  };
  const VOLUMES = { hit: 0.78, critical: 0.92, guard: 0.78 };
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let context = null;
  let unlocked = false;
  const buffers = new Map();
  const pending = new Map();
  const fallback = new Map();

  try { if (AudioContextClass) context = new AudioContextClass(); }
  catch (error) { console.warn("No se pudo crear el motor de audio de combate", error); }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (context?.state === "suspended") context.resume().catch((error) => {
      unlocked = false;
      console.warn("El navegador bloqueó el audio de combate", error);
    });
    // Keep a fallback for browsers without Web Audio. This is deliberately silent.
    for (const audio of fallback.values()) {
      const previousVolume = audio.volume;
      audio.volume = 0;
      audio.play().then(() => { audio.pause(); audio.currentTime = 0; audio.volume = previousVolume; })
        .catch((error) => { audio.volume = previousVolume; console.warn("No se pudo habilitar el audio de combate", error); });
    }
  }

  document.addEventListener("pointerdown", unlock, { once: true, capture: true });
  document.addEventListener("keydown", unlock, { once: true, capture: true });

  for (const [name, source] of Object.entries(SOURCES)) {
    if (context) {
      const promise = fetch(source, { cache: "force-cache", credentials: "same-origin" })
        .then((response) => {
          if (!response.ok) throw new Error(`${response.status} al cargar ${source}`);
          return response.arrayBuffer();
        })
        .then((data) => context.decodeAudioData(data))
        .then((buffer) => { buffers.set(name, buffer); return buffer; })
        .catch((error) => { console.error(`No se pudo preparar el sonido de combate «${name}»`, error); throw error; });
      pending.set(name, promise);
    } else {
      const audio = new Audio(source);
      audio.preload = "auto";
      audio.addEventListener("error", () => console.error(`No se pudo cargar el sonido de combate «${name}»: ${source}`));
      audio.load();
      fallback.set(name, audio);
    }
  }

  function play(name) {
    const buffer = buffers.get(name);
    if (context && buffer) {
      if (context.state === "suspended") context.resume().catch((error) => console.warn("Audio de combate suspendido", error));
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      gain.gain.value = VOLUMES[name] || 0.78;
      source.connect(gain);
      gain.connect(context.destination);
      source.start();
      return;
    }
    const audio = fallback.get(name);
    if (audio) {
      audio.currentTime = 0;
      audio.volume = VOLUMES[name] || 0.78;
      audio.play().catch((error) => console.warn(`No se pudo reproducir el sonido de combate «${name}»`, error));
      return;
    }
    if (pending.has(name)) pending.get(name).then(() => play(name)).catch(() => {});
  }

  window.dsoSfx = { play, unlock, ready: (name) => buffers.has(name) || fallback.has(name), pending };
})();
