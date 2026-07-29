/**
 * WhiskyAnalytics frontend
 * Interactive flavour radar + nearest-neighbour matching
 */

const FLAVOR_LABELS = {
  SULPHURIC: "Sulphuric",
  WOODY: "Woody",
  SMOKY: "Smoky",
  SPICY: "Spicy",
  HERBAL: "Herbal",
  WINEY: "Winey",
  NUTTY: "Nutty",
  MALTY: "Malty",
  CARAMEL: "Caramel",
  FLORAL: "Floral",
  GRASSY: "Grassy",
  ASTRINGENT: "Astringent",
  LEATHER: "Leather",
  FRUITY: "Fruity",
  HONEY: "Honey",
  PEATY: "Peaty",
};

const FLAVOR_ORDER = Object.keys(FLAVOR_LABELS);

let profile = {};
let selected = new Set(FLAVOR_ORDER);
let radarChart = null;
let modalRadar = null;
let allWhiskies = [];
let currentModalWhisky = null;

document.addEventListener("DOMContentLoaded", async () => {
  FLAVOR_ORDER.forEach((f) => (profile[f] = 3));
  buildFlavorControls();
  initRadar();
  await loadWhiskies();
  bindEvents();
});

function bindEvents() {
  document.getElementById("btn-find").addEventListener("click", findNearest);
  document.getElementById("btn-reset").addEventListener("click", resetProfile);
  document.getElementById("search-input").addEventListener("input", (e) => {
    renderWhiskyList(e.target.value.trim());
  });
  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.getElementById("modal").addEventListener("click", (e) => {
    if (e.target.id === "modal") closeModal();
  });
  document.getElementById("btn-load-profile").addEventListener("click", () => {
    if (!currentModalWhisky) return;
    FLAVOR_ORDER.forEach((f) => {
      profile[f] = currentModalWhisky.flavors[f] ?? 3;
      const slider = document.querySelector(`input[data-flavor="${f}"]`);
      if (slider) {
        slider.value = profile[f];
        slider.nextElementSibling.querySelector(".val").textContent = profile[f];
      }
    });
    updateRadar();
    closeModal();
  });
}

function buildFlavorControls() {
  const container = document.getElementById("flavor-controls");
  container.innerHTML = "";
  FLAVOR_ORDER.forEach((f) => {
    const row = document.createElement("div");
    row.className = "flex items-center gap-3";
    row.innerHTML = `
      <label class="flex items-center gap-2 w-28 shrink-0 cursor-pointer">
        <input type="checkbox" data-flavor="${f}" checked
          class="rounded border-stone-300 text-amber-700 focus:ring-amber-500" />
        <span class="text-sm font-medium text-stone-700">${FLAVOR_LABELS[f]}</span>
      </label>
      <input type="range" min="1" max="5" step="1" value="3"
        data-flavor="${f}"
        class="flavor-slider flex-1 h-2 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-amber-700" />
      <span class="w-6 text-center text-sm font-semibold text-amber-800">
        <span class="val">3</span>
      </span>
    `;
    container.appendChild(row);
    const checkbox = row.querySelector('input[type="checkbox"]');
    const slider = row.querySelector('input[type="range"]');
    const valSpan = row.querySelector(".val");
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) selected.add(f);
      else selected.delete(f);
      slider.disabled = !checkbox.checked;
      slider.classList.toggle("opacity-40", !checkbox.checked);
      updateRadar();
    });
    slider.addEventListener("input", () => {
      const v = Number(slider.value);
      profile[f] = v;
      valSpan.textContent = v;
      updateRadar();
    });
  });
}

function resetProfile() {
  FLAVOR_ORDER.forEach((f) => {
    profile[f] = 3;
    selected.add(f);
    const cb = document.querySelector(`input[type="checkbox"][data-flavor="${f}"]`);
    const slider = document.querySelector(`input[type="range"][data-flavor="${f}"]`);
    if (cb) {
      cb.checked = true;
      slider.disabled = false;
      slider.classList.remove("opacity-40");
      slider.value = 3;
      slider.nextElementSibling.querySelector(".val").textContent = "3";
    }
  });
  updateRadar();
}

function initRadar() {
  const ctx = document.getElementById("radar-chart").getContext("2d");
  radarChart = new Chart(ctx, {
    type: "radar",
    data: {
      labels: FLAVOR_ORDER.map((f) => FLAVOR_LABELS[f]),
      datasets: [{
        label: "Your profile",
        data: FLAVOR_ORDER.map((f) => profile[f]),
        backgroundColor: "rgba(180, 83, 9, 0.25)",
        borderColor: "rgba(180, 83, 9, 0.9)",
        borderWidth: 2,
        pointBackgroundColor: "rgba(180, 83, 9, 1)",
        pointRadius: 4,
        pointHoverRadius: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          min: 0,
          max: 5,
          ticks: { stepSize: 1, backdropColor: "transparent", font: { size: 10 } },
          pointLabels: { font: { size: 11 } },
          grid: { color: "rgba(120, 113, 108, 0.2)" },
          angleLines: { color: "rgba(120, 113, 108, 0.2)" },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw}` } },
      },
    },
  });
}

function updateRadar() {
  if (!radarChart) return;
  radarChart.data.datasets[0].data = FLAVOR_ORDER.map((f) => profile[f]);
  radarChart.update("none");
}

async function loadWhiskies() {
  try {
    const res = await fetch("/api/whiskies");
    allWhiskies = await res.json();
    document.getElementById("whisky-count").textContent = allWhiskies.length;
    renderWhiskyList();
  } catch (err) {
    console.error(err);
    document.getElementById("whisky-list").innerHTML =
      '<p class="text-red-600 text-sm">Failed to load whiskies. Is the backend running?</p>';
  }
}

function renderWhiskyList(filter = "") {
  const container = document.getElementById("whisky-list");
  const q = filter.toLowerCase();
  const items = q
    ? allWhiskies.filter(
        (w) =>
          w.NAME.toLowerCase().includes(q) ||
          (w.DISTILLERY || "").toLowerCase().includes(q)
      )
    : allWhiskies;
  if (!items.length) {
    container.innerHTML = '<p class="text-stone-500 text-sm">No matches.</p>';
    return;
  }
  container.innerHTML = items
    .map(
      (w) => `
    <button data-id="${w.id}"
      class="w-full text-left px-3 py-2 rounded-lg hover:bg-amber-50 border border-transparent hover:border-amber-200 transition flex justify-between items-center gap-2">
      <div class="min-w-0">
        <div class="font-medium text-sm truncate">${escapeHtml(w.NAME)}</div>
        <div class="text-xs text-stone-500 truncate">${escapeHtml(w.DISTILLERY || "")}</div>
      </div>
      <div class="text-xs text-amber-700 shrink-0">${w.SCORE != null ? "★ " + w.SCORE : ""}</div>
    </button>`
    )
    .join("");
  container.querySelectorAll("button[data-id]").forEach((btn) => {
    btn.addEventListener("click", () => openModal(Number(btn.dataset.id)));
  });
}

async function findNearest() {
  const selectedList = [...selected];
  if (!selectedList.length) {
    alert("Select at least one flavour attribute.");
    return;
  }
  const body = { profile: {}, selected: selectedList, top_k: 5 };
  selectedList.forEach((f) => { body.profile[f] = profile[f]; });
  const btn = document.getElementById("btn-find");
  btn.disabled = true;
  btn.textContent = "Searching…";
  try {
    const res = await fetch("/api/nearest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Request failed");
    }
    const results = await res.json();
    renderNearest(results);
  } catch (err) {
    console.error(err);
    document.getElementById("nearest-results").innerHTML =
      `<p class="text-red-600 text-sm">${escapeHtml(err.message)}</p>`;
  } finally {
    btn.disabled = false;
    btn.textContent = "Find 5 Closest Whiskies";
  }
}

function renderNearest(results) {
  const container = document.getElementById("nearest-results");
  if (!results.length) {
    container.innerHTML = '<p class="text-stone-500 text-sm">No results.</p>';
    return;
  }
  container.innerHTML = results
    .map(
      (w, i) => `
    <div class="flex items-center gap-3 p-3 rounded-lg border border-amber-100 bg-amber-50/50 hover:bg-amber-50 cursor-pointer transition"
         data-id="${w.id}">
      <div class="w-8 h-8 rounded-full bg-amber-700 text-white flex items-center justify-center font-semibold text-sm shrink-0">
        ${i + 1}
      </div>
      <div class="min-w-0 flex-1">
        <div class="font-medium text-sm truncate">${escapeHtml(w.NAME)}</div>
        <div class="text-xs text-stone-500 truncate">${escapeHtml(w.DISTILLERY || "")}
          ${w.distance != null ? ` · distance ${w.distance.toFixed(2)}` : ""}
        </div>
      </div>
      <div class="text-xs text-amber-700 shrink-0">${w.SCORE != null ? "★ " + w.SCORE : ""}</div>
    </div>`
    )
    .join("");
  container.querySelectorAll("[data-id]").forEach((el) => {
    el.addEventListener("click", () => openModal(Number(el.dataset.id)));
  });
}

async function openModal(id) {
  let w = allWhiskies.find((x) => x.id === id);
  if (!w) {
    const res = await fetch(`/api/whiskies/${id}`);
    w = await res.json();
  }
  currentModalWhisky = w;
  document.getElementById("modal-name").textContent = w.NAME;
  document.getElementById("modal-distillery").textContent = w.DISTILLERY || "—";
  document.getElementById("modal-abv").textContent = w.ALCOHOL != null ? w.ALCOHOL + "%" : "—";
  document.getElementById("modal-age").textContent = w.AGE != null ? (w.AGE === 0 ? "NAS" : w.AGE + " yr") : "—";
  document.getElementById("modal-price").textContent = w.PRICE != null ? "£" + w.PRICE : "—";
  document.getElementById("modal-score").textContent = w.SCORE != null ? w.SCORE : "—";
  const whiskyQ = encodeURIComponent(w.NAME + " whisky");
  const distQ = encodeURIComponent((w.DISTILLERY || w.NAME) + " distillery");
  document.getElementById("btn-google-whisky").href = `https://www.google.com/search?q=${whiskyQ}`;
  document.getElementById("btn-google-distillery").href = `https://www.google.com/search?q=${distQ}`;
  const ctx = document.getElementById("modal-radar").getContext("2d");
  if (modalRadar) modalRadar.destroy();
  modalRadar = new Chart(ctx, {
    type: "radar",
    data: {
      labels: FLAVOR_ORDER.map((f) => FLAVOR_LABELS[f]),
      datasets: [{
        label: w.NAME,
        data: FLAVOR_ORDER.map((f) => w.flavors[f] ?? 0),
        backgroundColor: "rgba(5, 150, 105, 0.2)",
        borderColor: "rgba(5, 150, 105, 0.9)",
        borderWidth: 2,
        pointBackgroundColor: "rgba(5, 150, 105, 1)",
        pointRadius: 3,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          min: 0,
          max: 5,
          ticks: { stepSize: 1, backdropColor: "transparent", font: { size: 9 } },
          pointLabels: { font: { size: 10 } },
        },
      },
      plugins: { legend: { display: false } },
    },
  });
  const modal = document.getElementById("modal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeModal() {
  const modal = document.getElementById("modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  if (modalRadar) {
    modalRadar.destroy();
    modalRadar = null;
  }
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
