const cellSize = 3;
const palette = { red: "#ed4e5f", green: "#5cf3a3" };
const publicProgress = "https://raw.githubusercontent.com/gaglianoa/gtavi-fr/main/progress.json";

export function validateProgress(data) {
  if (!Number.isSafeInteger(data.total) || data.total < 1 || !Array.isArray(data.translated)
      || data.translated.some(n => !Number.isSafeInteger(n) || n < 1 || n > data.total)) {
    throw new Error("Données de suivi invalides");
  }
  const completed = new Set(data.translated.map(n => n - 1));
  if (completed.size !== data.translated.length) throw new Error("Cases en double");
  return completed;
}

export function drawGrid(context, total, completed, columns) {
  context.clearRect(0, 0, columns * cellSize, Math.ceil(total / columns) * cellSize);
  for (let index = 0; index < total; index++) {
    context.fillStyle = completed.has(index) ? palette.green : palette.red;
    context.fillRect(index % columns * cellSize, Math.floor(index / columns) * cellSize, 2, 2);
  }
}

async function mount() {
  const byId = id => document.getElementById(id);
  const grid = byId("grid");
  const overlay = byId("markers");
  const button = byId("highlight");
  const status = byId("status");
  const format = new Intl.NumberFormat("fr-FR");
  const urls = location.hostname.endsWith(".chatgpt.site")
    ? [publicProgress, "./progress.json"] : ["./progress.json"];
  let data;
  for (const url of urls) {
    try {
      const response = await fetch(url, { cache: "no-cache" });
      if (response.ok) {
        const candidate = await response.json();
        validateProgress(candidate);
        data = candidate;
        break;
      }
    } catch {
      // Le site hébergé garde une copie du suivi en cas d’indisponibilité de GitHub.
    }
  }
  if (!data) throw new Error("Suivi indisponible");
  const completed = validateProgress(data);
  const percent = new Intl.NumberFormat("fr-FR", {
    style: "percent", minimumFractionDigits: 3, maximumFractionDigits: 3,
  });
  const ratio = Math.floor(completed.size / data.total * 100000) / 100000;
  const description = `${format.format(completed.size)} sur ${format.format(data.total)} répliques doublées`;
  byId("percent").textContent = percent.format(ratio);
  byId("count-summary").textContent = description;
  byId("translated").textContent = format.format(completed.size);
  byId("remaining").textContent = format.format(data.total - completed.size);
  grid.setAttribute("aria-label", description + ". Une case verte par réplique doublée. Les autres cases sont rouges.");
  if (data.updated) {
    const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
    status.textContent = "Dernière mise à jour le " + date.format(new Date(data.updated)) + ".";
  }

  const context = grid.getContext("2d");
  const markers = overlay.getContext("2d");
  const plot = grid.parentElement;
  let columns = 0;

  function drawMarkers() {
    markers.clearRect(0, 0, overlay.width, overlay.height);
    if (button.getAttribute("aria-pressed") !== "true") return;
    markers.strokeStyle = palette.green;
    markers.lineWidth = 1.8;
    const radius = Math.max(12, 7 * overlay.width / plot.clientWidth);
    for (const index of completed) {
      const x = index % columns * cellSize + 1;
      const y = Math.floor(index / columns) * cellSize + 1;
      markers.beginPath();
      markers.arc(x, y, radius, 0, Math.PI * 2);
      markers.stroke();
    }
  }

  function resize() {
    const next = Math.min(500, Math.max(250, Math.round(plot.clientWidth / 2.45)));
    if (columns === next) return;
    columns = next;
    grid.width = overlay.width = columns * cellSize;
    grid.height = overlay.height = Math.ceil(data.total / columns) * cellSize;
    drawGrid(context, data.total, completed, columns);
    drawMarkers();
  }

  button.disabled = !completed.size;
  button.addEventListener("click", () => {
    const highlight = button.getAttribute("aria-pressed") === "false";
    button.setAttribute("aria-pressed", highlight);
    drawMarkers();
    if (highlight) {
      const row = Math.floor(completed.values().next().value / columns);
      const bounds = grid.getBoundingClientRect();
      const y = bounds.top + (row * cellSize / grid.height) * bounds.height;
      if (y < 0 || y > window.innerHeight) {
        window.scrollBy({ top: y - window.innerHeight / 2, behavior: "instant" });
      }
    }
  });
  resize();
  new ResizeObserver(resize).observe(plot);
}

if (typeof document !== "undefined") {
  mount().catch(() => {
    document.getElementById("count-summary").textContent = "Avancement indisponible";
    document.getElementById("status").textContent = "La carte n’a pas pu être chargée. Actualisez la page pour réessayer.";
  });
}
