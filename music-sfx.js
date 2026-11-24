(() => {
  const SOURCES = {
    hit: "./assets/sfx/combat-hit.wav",
    critical: "./assets/sfx/combat-critical.wav",
    guard: "./assets/sfx/combat-guard.wav",
  };
  const VOLUMES = { hit: 0.34, critical: 0.43, guard: 0.3 };
  const players = new Map(Object.entries(SOURCES).map(([name, source]) => {
    const audio = new Audio(source);
    audio.preload = "auto";
    audio.load();
    return [name, audio];
  }));

  function play(name) {
    const base = players.get(name);
    if (!base) return;
    const audio = base.paused ? base : base.cloneNode();
    audio.volume = VOLUMES[name] || 0.34;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }

  window.dsoSfx = { play };
})();
