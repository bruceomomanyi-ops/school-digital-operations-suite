const DEFAULT_BASE_URL = "http://127.0.0.1:8080";

const refs = {
  statusDot: document.getElementById("statusDot"),
  statusText: document.getElementById("statusText"),
  apiBase: document.getElementById("apiBase"),
  kpiStudents: document.getElementById("kpiStudents"),
  kpiTickets: document.getElementById("kpiTickets"),
  kpiAssets: document.getElementById("kpiAssets"),
  kpiSync: document.getElementById("kpiSync"),
  openAppBtn: document.getElementById("openAppBtn"),
  refreshBtn: document.getElementById("refreshBtn"),
  settingsBtn: document.getElementById("settingsBtn"),
};

async function getBaseUrl() {
  const stored = await chrome.storage.sync.get(["apiBaseUrl"]);
  const value = String(stored.apiBaseUrl || "").trim();
  return value || DEFAULT_BASE_URL;
}

function setStatus(online, text) {
  refs.statusDot.classList.toggle("online", online);
  refs.statusDot.classList.toggle("offline", !online);
  refs.statusText.textContent = text;
}

function setKpiFallback(value) {
  refs.kpiStudents.textContent = value;
  refs.kpiTickets.textContent = value;
  refs.kpiAssets.textContent = value;
  refs.kpiSync.textContent = value;
}

async function loadStatus() {
  const baseUrl = await getBaseUrl();
  refs.apiBase.textContent = `API Base: ${baseUrl}`;
  setKpiFallback("-");

  try {
    const healthResponse = await fetch(`${baseUrl}/api/health`, { cache: "no-store" });
    if (!healthResponse.ok) throw new Error("Service offline");

    const kpiResponse = await fetch(`${baseUrl}/api/kpis`, { cache: "no-store" });
    if (!kpiResponse.ok) throw new Error("KPI unavailable");

    const payload = await kpiResponse.json();
    const kpis = payload.kpis || {};
    setStatus(true, "Server online");
    refs.kpiStudents.textContent = String(kpis.totalStudents ?? "-");
    refs.kpiTickets.textContent = String(kpis.openTickets ?? "-");
    refs.kpiAssets.textContent = String(kpis.assetsDueSoon ?? "-");
    refs.kpiSync.textContent = `${kpis.syncSuccessRate ?? "-"}%`;
  } catch {
    setStatus(false, "Server offline");
    setKpiFallback("n/a");
  }
}

async function openApp() {
  const baseUrl = await getBaseUrl();
  chrome.tabs.create({ url: `${baseUrl}/` });
}

function bindEvents() {
  refs.openAppBtn.addEventListener("click", openApp);
  refs.refreshBtn.addEventListener("click", loadStatus);
  refs.settingsBtn.addEventListener("click", () => chrome.runtime.openOptionsPage());
}

bindEvents();
void loadStatus();
