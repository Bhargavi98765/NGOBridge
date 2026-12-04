window.NGOBRIDGE_API_BASE = "/api";

async function apiFetch(path, opts = {}) {
  const url = `${window.NGOBRIDGE_API_BASE}${path}`;

  const isFormData =
    typeof FormData !== "undefined" && opts.body instanceof FormData;

  const token = localStorage.getItem("ngobridge_token") || "";

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(opts.headers || {})
  };

  const response = await fetch(url, {
    method: opts.method || "GET",
    headers,
    credentials: "include",
    body: opts.body
      ? isFormData
        ? opts.body
        : JSON.stringify(opts.body)
      : undefined
  });

  const contentType = response.headers.get("content-type") || "";
  let data = null;

  try {
    if (contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = text ? { message: text } : null;
    }
  } catch (error) {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data;
}

window.apiFetch = apiFetch;

window.apiRequest = async (path, method = "GET", body = null) => {
  return window.apiFetch(path, {
    method,
    body
  });
};