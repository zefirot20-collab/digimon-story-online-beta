(() => {
  const form = document.getElementById("accountForm");
  const status = document.getElementById("accountStatus");
  const loginTab = document.getElementById("loginTab");
  const registerTab = document.getElementById("registerTab");
  const submit = document.getElementById("submitAccount");
  const password = document.getElementById("password");
  let mode = "login";

  function setMode(next) {
    mode = next;
    const registering = mode === "register";
    loginTab.setAttribute("aria-selected", String(!registering));
    registerTab.setAttribute("aria-selected", String(registering));
    submit.textContent = registering ? "CREAR CUENTA Y ENTRAR" : "ENTRAR AL MUNDO";
    password.autocomplete = registering ? "new-password" : "current-password";
    status.textContent = "";
  }

  loginTab.addEventListener("click", () => setMode("login"));
  registerTab.addEventListener("click", () => setMode("register"));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    submit.disabled = true;
    status.textContent = mode === "register" ? "Creando cuenta…" : "Validando acceso…";
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: form.elements.username.value, password: password.value, ownerCode: form.elements.ownerCode.value }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo iniciar sesión.");
      status.textContent = `Bienvenido, ${result.user.username}.`;
      window.location.replace("/");
    } catch (error) {
      status.textContent = error.message || "No se pudo conectar con el servidor.";
    } finally {
      submit.disabled = false;
    }
  });
})();
