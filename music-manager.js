(() => {
  const SOURCES = {
    hub: "./assets/music/town-square-loop.mp3",
    explore: "./assets/music/exploration-theme.mp3",
    battle: "./assets/music/battle-theme.mp3",
    boss: "./assets/music/boss-theme.mp3",
  };
  const STORAGE_KEY = "dso-music-enabled-v1";
  const button = document.getElementById("musicToggle");
  const players = new Map();
  let scene = "explore";
  let active = null;
  let enabled = false;
  let fadeFrame = 0;
  let fadeToken = 0;

  try { enabled = localStorage.getItem(STORAGE_KEY) === "true"; } catch (_) {}

  function updateButton() {
    if (!button) return;
    button.textContent = enabled ? "♪ ON" : "♪ OFF";
    button.setAttribute("aria-pressed", String(enabled));
    button.dataset.musicEnabled = String(enabled);
    button.title = enabled ? "Desactivar música de fondo" : "Activar música de fondo";
  }

  function playerFor(key) {
    if (players.has(key)) return players.get(key);
    const audio = new Audio(SOURCES[key]);
    audio.loop = true;
    audio.preload = "none";
    audio.volume = 0;
    players.set(key, audio);
    return audio;
  }

  function fadeTo(next) {
    cancelAnimationFrame(fadeFrame);
    const token = ++fadeToken;
    const previous = active;
    active = next;
    const fromPrevious = previous?.volume || 0;
    const fromNext = next.volume || 0;
    const started = performance.now();
    const duration = 850;
    const tick = (now) => {
      if (token !== fadeToken) return;
      const progress = Math.min(1, (now - started) / duration);
      if (previous && previous !== next) previous.volume = fromPrevious * (1 - progress);
      next.volume = fromNext + (0.3 - fromNext) * progress;
      if (progress < 1) fadeFrame = requestAnimationFrame(tick);
      else if (previous && previous !== next) {
        previous.pause();
        previous.volume = 0;
      }
    };
    fadeFrame = requestAnimationFrame(tick);
  }

  async function playScene() {
    if (!enabled) return;
    const next = playerFor(scene);
    try {
      await next.play();
      // play() is asynchronous: the user may have muted or changed scenes while
      // the browser was starting the decoder. Ignore that stale completion.
      if (!enabled || next !== playerFor(scene)) return;
      fadeTo(next);
    } catch (_) {
      if (button) button.title = "Tocá para iniciar la música en este navegador";
    }
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    try { localStorage.setItem(STORAGE_KEY, String(enabled)); } catch (_) {}
    updateButton();
    if (enabled) {
      // Invalidate a pending mute fade so it cannot pause the track after re-enabling.
      cancelAnimationFrame(fadeFrame);
      ++fadeToken;
      playScene();
      return;
    }
    cancelAnimationFrame(fadeFrame);
    const token = ++fadeToken;
    const playing = [...players.values()].filter((audio) => !audio.paused);
    const started = performance.now();
    const volumes = new Map(playing.map((audio) => [audio, audio.volume]));
    const tick = (now) => {
      if (token !== fadeToken || enabled) return;
      const progress = Math.min(1, (now - started) / 400);
      for (const audio of playing) audio.volume = (volumes.get(audio) || 0) * (1 - progress);
      if (progress < 1) fadeFrame = requestAnimationFrame(tick);
      else for (const audio of playing) { audio.pause(); audio.currentTime = 0; audio.volume = 0; }
    };
    fadeFrame = requestAnimationFrame(tick);
  }

  function setScene(nextScene) {
    scene = SOURCES[nextScene] ? nextScene : "explore";
    if (enabled) playScene();
  }

  button?.addEventListener("click", () => setEnabled(!enabled));
  if (enabled) {
    const startAfterGesture = (event) => {
      if (event.target?.closest?.("#musicToggle")) return;
      playScene();
    };
    document.addEventListener("pointerdown", startAfterGesture, { once: true });
    document.addEventListener("keydown", startAfterGesture, { once: true });
  }
  updateButton();
  window.dsoMusic = { setScene, setEnabled, get enabled() { return enabled; } };
})();
