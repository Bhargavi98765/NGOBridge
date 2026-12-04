// FrontEnd/assets/js/auth-pages.js
// Attach to login/register forms and connect to backend.

function detectRoleFromPath() {
  const p = (window.location.pathname || "").replace(/\\/g, "/");
  const m = p.match(/\/(volunteer|donor|ngo|admin)\//);
  return m ? m[1] : ""; // "" if not in role folder
}

function showMsg(el, type, text) {
  if (!el) return;
  el.className = `auth-msg show ${type}`;
  el.textContent = text;
}

function hideMsg(el) {
  if (!el) return;
  el.className = "auth-msg";
  el.textContent = "";
}

document.addEventListener("DOMContentLoaded", () => {
  const role = detectRoleFromPath();

  // Optional: show role label if element exists
  const roleTag = document.getElementById("roleTag");
  if (roleTag) roleTag.textContent = role ? role.toUpperCase() : "USER";

  // LOGIN FORM (expects #loginForm with #email #password)
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    const msg = document.getElementById("msg");

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideMsg(msg);

      const email = (document.getElementById("email")?.value || "").trim();
      const password = (document.getElementById("password")?.value || "").trim();

      if (!role) return showMsg(msg, "error", "Role not detected (folder missing).");
      if (!email || !password) return showMsg(msg, "error", "Email and password required.");

      try {
        await window.AuthClient.loginUser(role, email, password);
        showMsg(msg, "success", "Login successful. Redirecting...");

        // redirect to dashboard within same role folder
        setTimeout(() => {
          window.location.href = "./dashboard.html";
        }, 500);
      } catch (err) {
        showMsg(msg, "error", err.message || "Login failed");
      }
    });
  }

  // REGISTER FORM (expects #registerForm with #name #email #password)
  const registerForm = document.getElementById("registerForm");
  if (registerForm) {
    const msg = document.getElementById("msg");

    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideMsg(msg);

      const name = (document.getElementById("name")?.value || "").trim();
      const email = (document.getElementById("email")?.value || "").trim();
      const password = (document.getElementById("password")?.value || "").trim();

      if (!role) return showMsg(msg, "error", "Role not detected (folder missing).");
      if (!name || !email || !password) return showMsg(msg, "error", "Name, email and password required.");

      try {
        await window.AuthClient.registerUser(registerForm);
        showMsg(msg, "success", "Registered! Redirecting to login...");

        // after register, send to login page in same folder
        setTimeout(() => {
          window.location.href = "./login.html";
        }, 700);
      } catch (err) {
        showMsg(msg, "error", err.message || "Registration failed");
      }
    });
  }
});
