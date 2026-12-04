window.addEventListener("load", () => {
  const elGrid = document.getElementById("grid");
  const elEmpty = document.getElementById("empty");
  const elCount = document.getElementById("count");

  if (!elGrid || !elEmpty || !elCount) return;

  const inputSearch = document.querySelector("input");
  const selects = document.querySelectorAll("select");
  const selectCause = selects[0];
  const selectState = selects[1];

  const buttons = document.querySelectorAll("button");
  const btnSearch = buttons[0];
  const btnReset = buttons[1];

  function imageSrc(n) {
    const base = window.NGOBRIDGE_API_BASE.replace("/api", "");
    if (n.imageUrl) return `${base}${n.imageUrl}`;
    if (n.image) return n.image;
    return "../assets/images/ngos/ngo1.jpg";
  }

  function card(n) {
    return `
      <div class="glass" style="padding:14px;margin-bottom:12px">
        <img
          src="${imageSrc(n)}"
          alt="${n.name || "NGO"}"
          style="width:100%;height:150px;object-fit:cover;border-radius:12px"
          onerror="this.onerror=null;this.src='../assets/images/ngos/ngo1.jpg'"
        >
        <h3>${n.name || "NGO"}</h3>
        <p>${n.about || "No description"}</p>
        <small>${n.cause || ""} ${n.city ? "• " + n.city : ""}</small>
      </div>
    `;
  }

  function render(list) {
    elGrid.innerHTML = list.map(card).join("");
    elCount.textContent = `${list.length} NGOs`;
    elEmpty.style.display = list.length ? "none" : "block";
  }

  async function fetchNgos() {
    try {
      const res = await window.apiFetch("/ngos");
      const list = res.data || [];

      const q = (inputSearch?.value || "").toLowerCase().trim();
      const c = selectCause?.value || "";
      const s = selectState?.value || "";

      return list.filter((n) => {
        const matchesSearch =
          !q ||
          n.name?.toLowerCase().includes(q) ||
          n.city?.toLowerCase().includes(q) ||
          n.cause?.toLowerCase().includes(q) ||
          n.about?.toLowerCase().includes(q);

        return (
          (!c || n.cause === c) &&
          (!s || n.state === s) &&
          matchesSearch
        );
      });
    } catch (err) {
      console.error("Fetch NGOs error:", err);
      return [];
    }
  }

  btnSearch?.addEventListener("click", async () => {
    const list = await fetchNgos();
    render(list);
  });

  btnReset?.addEventListener("click", async () => {
    if (inputSearch) inputSearch.value = "";
    if (selectCause) selectCause.value = "";
    if (selectState) selectState.value = "";
    const list = await fetchNgos();
    render(list);
  });

  fetchNgos().then(render);
});