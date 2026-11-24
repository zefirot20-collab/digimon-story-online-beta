(() => {
  const SOURCES = {
    hit: "./assets/sfx/combat-hit.wav",
    critical: "./assets/sfx/combat-critical.wav",
    guard: "./assets/sfx/combat-guard.wav",
  };
  const VOLUMES = { hit: 1.35, critical: 1.5, guard: 1.25 };
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let context = null;
  let master = null;
  let unlocked = false;
  const buffers = new Map();
  const pending = new Map();
  const fallback = new Map();
  const testButton = document.createElement("button");
  testButton.id = "combatSoundTest";
  testButton.className = "combat-sound-test";
  testButton.type = "button";
  testButton.textContent = "SFX…";
  testButton.title = "Cargando los efectos de combate";
  testButton.disabled = true;
  testButton.setAttribute("aria-label", "Probar los sonidos de combate");
  document.querySelector(".combat-header")?.append(testButton);

  try {
    if (AudioContextClass) {
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 1.7;
      master.connect(context.destination);
    }
  }
  catch (error) { console.warn("No se pudo crear el motor de audio de combate", error); }

  function unlock() {
    unlocked = true;
    if (context?.state === "suspended") return context.resume().then(() => true).catch((error) => {
      unlocked = false;
      console.warn("El navegador bloqueó el audio de combate", error);
      return false;
    });
    // Keep a fallback for browsers without Web Audio. This is deliberately silent.
    for (const audio of fallback.values()) {
      const previousVolume = audio.volume;
      audio.volume = 0;
      audio.play().then(() => { audio.pause(); audio.currentTime = 0; audio.volume = previousVolume; })
        .catch((error) => { audio.volume = previousVolume; console.warn("No se pudo habilitar el audio de combate", error); });
    }
    return Promise.resolve(true);
  }

  document.addEventListener("pointerdown", unlock, { once: true, capture: true });
  document.addEventListener("keydown", unlock, { once: true, capture: true });

  const ELEMENT_AUDIO = {
    Fuego: [175, "sawtooth", 1300], Agua: [280, "sine", 700], Planta: [390, "triangle", 1500],
    Hielo: [740, "sine", 2700], Viento: [520, "triangle", 1900], Eléctrico: [980, "square", 3200],
    Tierra: [105, "sawtooth", 520], Acero: [620, "square", 2400], Luz: [1250, "sine", 3600],
    Oscuridad: [82, "sawtooth", 400], Nulo: [440, "triangle", 2100],
  };

  function playTransient(name, element = null) {
    if (!context) return;
    const now = context.currentTime;
    const [elementFrequency, elementWave, noiseFrequency] = ELEMENT_AUDIO[element] || [0, "sine", 2200];
    const frequency = elementFrequency || (name === "critical" ? 190 : name === "guard" ? 230 : 135);
    const endFrequency = element ? Math.max(55, frequency * (element === "Luz" || element === "Hielo" ? .68 : .4))
      : name === "guard" ? 95 : 48;
    const duration = element ? .27 : name === "critical" ? .2 : .15;
    const oscillator = context.createOscillator();
    const body = context.createGain();
    oscillator.type = element ? elementWave : "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    body.gain.setValueAtTime(.0001, now);
    body.gain.exponentialRampToValueAtTime(name === "critical" ? 1.35 : element ? .95 : 1.05, now + .008);
    body.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(body);
    body.connect(master || context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);

    const noiseLength = Math.floor(context.sampleRate * .045);
    const noiseBuffer = context.createBuffer(1, noiseLength, context.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) noiseData[i] = Math.random() * 2 - 1;
    const noise = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const snap = context.createGain();
    noise.buffer = noiseBuffer;
    filter.type = name === "guard" ? "lowpass" : "highpass";
    filter.frequency.value = name === "critical" ? 4000 : element ? noiseFrequency : name === "guard" ? 900 : 2200;
    snap.gain.setValueAtTime(name === "critical" ? .65 : .48, now);
    snap.gain.exponentialRampToValueAtTime(.0001, now + .045);
    noise.connect(filter);
    filter.connect(snap);
    snap.connect(master || context.destination);
    noise.start(now);
    noise.stop(now + .045);
  }

  function playSample(name) {
    const buffer = buffers.get(name);
    if (!context || !buffer) return false;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = VOLUMES[name] || 0.78;
    source.connect(gain);
    gain.connect(master || context.destination);
    source.start();
    return true;
  }

  function setButtonState(text, title) {
    if (!testButton) return;
    testButton.textContent = text;
    testButton.title = title;
    testButton.disabled = text === "SFX…";
  }

  for (const [name, source] of Object.entries(SOURCES)) {
    if (context) {
      const promise = fetch(source, { cache: "force-cache", credentials: "same-origin" })
        .then((response) => {
          if (!response.ok) throw new Error(`${response.status} al cargar ${source}`);
          return response.arrayBuffer();
        })
        .then((data) => context.decodeAudioData(data))
        .then((buffer) => {
          buffers.set(name, buffer);
          if (buffers.size === Object.keys(SOURCES).length) setButtonState("♪ PROBAR SFX", "Prueba golpe, crítico y bloqueo");
          return buffer;
        })
        .catch((error) => {
          setButtonState("SFX ERROR", `No se pudieron cargar los efectos: ${error.message}`);
          console.error(`No se pudo preparar el sonido de combate «${name}»`, error);
          throw error;
        });
      pending.set(name, promise);
    } else {
      const audio = new Audio(source);
      audio.preload = "auto";
      audio.addEventListener("canplaythrough", () => {
        const loaded = [...fallback.values()].filter((item) => item.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA).length;
        if (loaded === Object.keys(SOURCES).length) setButtonState("♪ PROBAR SFX", "Prueba golpe, crítico y bloqueo");
      }, { once: true });
      audio.addEventListener("error", () => {
        setButtonState("SFX ERROR", `No se pudo cargar ${source}`);
        console.error(`No se pudo cargar el sonido de combate «${name}»: ${source}`);
      }, { once: true });
      audio.load();
      fallback.set(name, audio);
    }
  }

  async function play(name, synthesize = true, element = null) {
    if (context) {
      if (context.state === "suspended") {
        try { await context.resume(); }
        catch (error) { console.warn("Audio de combate suspendido", error); return; }
      }
      if (synthesize) playTransient(name, element);
      if (playSample(name)) return;
      if (!pending.has(name)) {
        console.error(`No existe el sonido de combate «${name}»`);
        return;
      }
      pending.get(name).then(() => play(name, false, element)).catch(() => {});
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

  function test() {
    unlock().then((ready) => {
      if (!ready) return;
      play("hit");
      setTimeout(() => play("critical"), 420);
      setTimeout(() => play("guard"), 840);
    });
  }
  testButton?.addEventListener("click", test);
  if (context) setButtonState("SFX…", "Cargando los efectos de combate");
  function attack(element = "Nulo", critical = false) {
    play(critical ? "critical" : "hit", true, element);
  }
  function attackWindup(element = "Nulo") {
    unlock().then((ready) => {
      if (!ready || !context) return;
      const [baseFrequency, wave] = ELEMENT_AUDIO[element] || [320, "triangle"];
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      oscillator.type = wave;
      oscillator.frequency.setValueAtTime(Math.max(70, baseFrequency * .55), now);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(110, baseFrequency * 1.45), now + .42);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(500, now);
      filter.frequency.exponentialRampToValueAtTime(4200, now + .42);
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(.5, now + .13);
      gain.gain.exponentialRampToValueAtTime(.0001, now + .48);
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(master || context.destination);
      oscillator.start(now);
      oscillator.stop(now + .49);
    });
  }
  window.dsoSfx = { play, attack, attackWindup, unlock, test, ready: (name) => buffers.has(name) || fallback.has(name), pending };
})();
