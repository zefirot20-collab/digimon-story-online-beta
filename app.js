const state = {
  player: { x: 45, y: 55, name: "Akira" },
  partnerHp: 100,
  enemyHp: 100,
  objective: 0,
  inCombat: false,
  guarding: false,
};

const $ = (id) => document.getElementById(id);
const world = $("world");
const player = $("player");
const combatModal = $("combatModal");

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem("dso-prototype"));
    if (!saved) return;
    state.player.name = saved.name || "Akira";
    state.objective = saved.objective || 0;
    state.player.x = saved.x ?? 45;
    state.player.y = saved.y ?? 55;
  } catch (_) {}
  applyPlayer();
  $("objectiveCount").textContent = state.objective;
}

function applyPlayer() {
  player.style.left = `${state.player.x}%`;
  player.style.top = `${state.player.y}%`;
  $("playerName").value = state.player.name;
  $("nameTag").textContent = state.player.name.toUpper();
  $("nearPlayer").textContent = state.player.name;
  $("avatarPreview").textContent = state.player.name.charAt(0).toUpper();
}

function saveProgress(showToast = true) {
  localStorage.setItem("dso-prototype", JSON.stringify({
    name: state.player.name,
    objective: state.objective,
    x: state.player.x,
    y: state.player.y,
  }));
  if (showToast) showToastMessage("Progreso guardado");
}

let toastTimer;
function showToastMessage(text) {
  clearTimeout(toastTimer);
  const toast = $("toast");
  toast.textContent = text;
  toast.style.opacity = "1";
  toastTimer = setTimeout(() => toast.style.opacity = "0", 2200);
}

function movePlayer(dx, dy) {
  if (state.inCombat) return;
  state.player.x = Math.max(2, Math.min(96, state.player.x + dx));
  state.player.y = Math.max(8, Math.min(88, state.player.y + dy));
  applyPlayer();
  player.classList.add("walking");
  clearTimeout(player.walkTimer);
  player.walkTimer = setTimeout(() => player.classList.remove("walking"), 240);
  checkEncounter();
}

function animateOnce(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  element.addEventListener("animationend", () => element.classList.remove(className), { once: true });
}

function animateSprite(name, duration = 500) {
  const sprite = document.querySelector(".battle-avatar [data-sprite]");
  if (!sprite) return;
  sprite.dataset.animation = name;
  clearTimeout(sprite.animationTimer);
  sprite.animationTimer = setTimeout(() => { sprite.dataset.animation = "idle"; }, duration);
}

function checkEncounter() {
  const distance = Math.hypot(state.player.x - 72, state.player.y - 38);
  $("wildEnemy").classList.toggle("alert", distance < 12);
  if (distance < 8) openCombat();
}

function openCombat() {
  state.inCombat = true;
  state.partnerHp = 100;
  state.enemyHp = 100;
  state.guarding = false;
  $("combatHpBar").style.width = "100%";
  $("enemyHpBar").style.width = "100%";
  $("turnLabel").textContent = "TU TURNO";
  $("combatLog").textContent = "Kabuterimon apareció en el área.";
  combatModal.classList.add("open");
  combatModal.setAttribute("aria-hidden", "false");
  setCombatActions(false);
}

function closeCombat(victory) {
  combatModal.classList.remove("open");
  combatModal.setAttribute("aria-hidden", "true");
  state.inCombat = false;
  if (victory) {
    state.objective = Math.min(3, state.objective + 1);
    $("objectiveCount").textContent = state.objective;
    if (state.objective >= 3) showToastMessage("Misión completada");
    else showToastMessage("Dato estabilizado");
    saveProgress(false);
  }
}

function setCombatActions(disabled) {
  document.querySelectorAll(".combat-actions button").forEach((button) => {
    button.disabled = disabled;
  });
}

function enemyTurn(text) {
  setCombatActions(true);
  $("turnLabel").textContent = "TURNO ENEMIGO";
  $("combatLog").textContent = text;
  setTimeout(() => {
    if (!state.inCombat) return;
    const damage = state.guarding ? 5 : 12;
    if (!state.guarding) {
      animateOnce(document.querySelector(".battle-avatar"), "damaged");
      animateSprite("hurt", 350);
    }
    state.partnerHp = Math.max(0, state.partnerHp - damage);
    $("combatHpBar").style.width = `${state.partnerHp}%`;
    $("hpBar").style.width = `${state.partnerHp}%`;
    if (state.partnerHp <= 0) {
      $("combatLog").textContent = "Raptordramon perdió la batalla.";
      setTimeout(() => closeCombat(false), 700);
      return;
    }
    state.guarding = false;
    $("combatLog").textContent = `Kabuterimon ataca: ${damage} de daño.`;
    $("turnLabel").textContent = "TU TURNO";
    setCombatActions(false);
  }, 650);
}

function playerAttack(skill) {
  if (!state.inCombat) return;
  setCombatActions(true);
  const damage = skill ? 24 : 15;
  animateOnce(document.querySelector(".battle-avatar"), "action");
  animateSprite("attack", 500);
  animateOnce($("wildEnemy"), "hit");
  state.enemyHp = Math.max(0, state.enemyHp - damage);
  $("enemyHpBar").style.width = `${state.enemyHp}%`;
  $("combatLog").textContent = skill
    ? `Raptordramon usa Colmillo Relámpago: ${damage} de daño.`
    : `Raptordramon ataca: ${damage} de daño.`;
  if (state.enemyHp <= 0) {
    $("turnLabel").textContent = "VICTORIA";
    setTimeout(() => closeCombat(true), 650);
  } else {
    setTimeout(() => enemyTurn("Kabuterimon contraataca."), 500);
  }
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLower();
  const moves = { w: [0,-3], arrowup:[0,-3], s:[0,3], arrowdown:[0,3], a:[-3,0], arrowleft:[-3,0], d:[3,0], arrowright:[3,0] };
  if (moves[key]) {
    event.preventDefault();
    movePlayer(...moves[key]);
  }
  if (key === "e" && state.player.x > 64 && state.player.y < 50) openCombat();
});

$("playerName").addEventListener("input", (event) => {
  state.player.name = event.target.value.trim() || "Akira";
  applyPlayer();
});
$("saveButton").addEventListener("click", () => saveProgress(true));
$("attackButton").addEventListener("click", () => playerAttack(false));
$("skillButton").addEventListener("click", () => playerAttack(true));
$("guardButton").addEventListener("click", () => {
  state.guarding = true;
  enemyTurn("Raptordramon adopta posición defensiva.");
});
$("runButton").addEventListener("click", () => closeCombat(false));

loadProgress();
