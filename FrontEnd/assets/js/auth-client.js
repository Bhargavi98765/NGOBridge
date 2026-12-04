// FrontEnd/assets/js/auth-client.js

function setSession({ token, role, userId, name, verificationStatus }) {
  if (!token || token === "undefined") {
    console.error("Invalid token. Not saving to localStorage");
    return;
  }

  const safeRole = role || "";
  const safeUserId = userId || "";
  const safeName = name || "";
  const safeVerificationStatus = verificationStatus || "pending";

  localStorage.setItem("ngobridge_token", token);
  localStorage.setItem("ngobridge_role", safeRole);
  localStorage.setItem("ngobridge_userId", safeUserId);
  localStorage.setItem("ngobridge_name", safeName);

  localStorage.setItem(
    "ngobridge_user",
    JSON.stringify({
      id: safeUserId,
      role: safeRole,
      name: safeName,
      verificationStatus: safeVerificationStatus
    })
  );
}

function clearSession() {
  localStorage.removeItem("ngobridge_token");
  localStorage.removeItem("ngobridge_role");
  localStorage.removeItem("ngobridge_userId");
  localStorage.removeItem("ngobridge_name");
  localStorage.removeItem("ngobridge_user");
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
  } catch (err) {
    return {};
  }
}

async function loginUser(role, email, password) {
  const res = await window.apiFetch("/auth/login", {
    method: "POST",
    body: { role, email, password }
  });

  const payload = res?.data || {};
  const token = payload.token || res.token || res.accessToken || "";

  if (!token) {
    throw new Error("No token received from backend");
  }

  setSession({
    token,
    role: payload.role || role,
    userId: payload.userId || payload.id || "",
    name: payload.name || "",
    verificationStatus: payload.verificationStatus || "pending"
  });

  return res;
}

async function registerUser(role, name, email, password) {
  return window.apiFetch("/auth/register", {
    method: "POST",
    body: { role, name, email, password }
  });
}

async function fetchMe() {
  return window.apiFetch("/auth/me", {
    method: "GET"
  });
}

async function logoutUser() {
  const token = getToken();

  try {
    if (token) {
      await window.apiFetch("/auth/logout", {
        method: "POST"
      });
    }
  } finally {
    clearSession();
  }
}

async function refreshSession() {
  try {
    const token = getToken();
    if (!token) return;

    const res = await fetchMe();

    if (!res?.success || !res?.data) return;

    const { id, role, name, verificationStatus } = res.data;

    setSession({
      token,
      role,
      userId: id,
      name,
      verificationStatus
    });
  } catch (err) {
    console.error("refreshSession error:", err);
  }
}

window.AuthClient = {
  setSession,
  clearSession,
  getToken,
  getRole,
  getUser,
  loginUser,
  registerUser,
  fetchMe,
  logoutUser,
  refreshSession
};