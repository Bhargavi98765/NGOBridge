document.addEventListener("DOMContentLoaded", async () => {
  const container = document.querySelector(".verification-list");

  if (!container) return;

  try {
    const token = localStorage.getItem("ngobridge_token");

    const res = await fetch("/api/admin/ngos/pending", {
      headers: {
        Authorization: `Bearer ${token || ""}`
      }
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data?.message || "Failed to load pending NGOs");
    }

    if (!data.success || !Array.isArray(data.data) || !data.data.length) {
      container.innerHTML = "<p>No pending NGOs</p>";
      return;
    }

    container.innerHTML = data.data
      .map(
        (ngo) => `
      <div class="ngo-card">
        <h3>${ngo.name || "Unnamed NGO"}</h3>
        <p>${[ngo.city, ngo.state].filter(Boolean).join(", ")}</p>
        <p>${ngo.email || ""}</p>

        <button type="button" onclick="approveNGO('${ngo._id}')">Approve</button>
        <button type="button" onclick="rejectNGO('${ngo._id}')">Reject</button>
      </div>
    `
      )
      .join("");
  } catch (err) {
    console.error("Error loading pending NGOs:", err);
    container.innerHTML = `<p>${err.message || "Failed to load pending NGOs"}</p>`;
  }
});

async function updateNgoStatus(id, status) {
  const token = localStorage.getItem("ngobridge_token");

  const res = await fetch(`/api/admin/verify/${id}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token || ""}`
    },
    body: JSON.stringify({ status })
  });

  const data = await res.json().catch(() => null);

  if (!res.ok || !data?.success) {
    throw new Error(data?.message || `Failed to ${status} NGO`);
  }

  return data;
}

async function approveNGO(id) {
  try {
    await updateNgoStatus(id, "approved");
    location.reload();
  } catch (err) {
    console.error("Approve NGO error:", err);
    alert(err.message || "Failed to approve NGO");
  }
}

async function rejectNGO(id) {
  try {
    await updateNgoStatus(id, "rejected");
    location.reload();
  } catch (err) {
    console.error("Reject NGO error:", err);
    alert(err.message || "Failed to reject NGO");
  }
}