function setAuth(role, token, user) {
  localStorage.setItem("ngobridge_token", token);
  localStorage.setItem("ngobridge_role", role);
  localStorage.setItem("ngobridge_user", JSON.stringify(user || {}));

  if (user?.id) localStorage.setItem("ngobridge_userId", user.id);
  if (user?.name) localStorage.setItem("ngobridge_name", user.name);
}

function clearAuth() {
  localStorage.removeItem("ngobridge_token");
  localStorage.removeItem("ngobridge_role");
  localStorage.removeItem("ngobridge_user");
  localStorage.removeItem("ngobridge_userId");
  localStorage.removeItem("ngobridge_name");
}

function showMsg(id, type, text) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = `auth-msg show ${type}`;
  el.textContent = text;
}

function getToken() {
  return localStorage.getItem("ngobridge_token") || "";
}

function getRole() {
  return localStorage.getItem("ngobridge_role") || "";
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("ngobridge_user") || "{}");
  } catch (e) {
    return {};
  }
}

async function login(role, email, password) {
  const res = await window.apiFetch("/auth/login", {
    method: "POST",
    body: { role, email, password }
  });

  const data = res?.data || {};

  if (data.token) {
    setAuth(role, data.token, {
      id: data.userId,
      role: data.role || role,
      name: data.name,
      email: data.email,
      verificationStatus: data.verificationStatus || "pending"
    });
  }

  return res;
}

(async function () {
  window.setAuth = setAuth;
  window.clearAuth = clearAuth;
  window.showAuthMsg = showMsg;
  window.login = login;

  window.getAuthToken = getToken;
  window.getAuthRole = getRole;
  window.getAuthUser = getUser;

  window.authHeader = function () {
    const token = getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  window.logout = async function () {
    try {
      const token = getToken();
      if (token) {
        await window.apiFetch("/auth/logout", {
          method: "POST"
        });
      }
    } catch (e) {
      console.warn("Logout request failed:", e);
    } finally {
      clearAuth();
      window.location.href = "/public/index.html";
    }
  };

  window.requireRole = function (role) {
    const token = getToken();
    const currentRole = getRole();

    if (!token || (role && currentRole !== role)) {
      window.location.href =
        "/auth/" + (role ? `${role}-login.html` : "volunteer-login.html");
      return false;
    }

    return true;
  };

  window.apiRequest = async function (path, method = "GET", body = null) {
    return window.apiFetch(path, {
      method,
      body
    });
  };
})();