const state = {
  students: [],
  assets: [],
  financeQueue: [],
  apiCatalog: [],
  ssoProviders: [],
  studentSearch: "",
  gradeFilter: "all",
  tickets: [],
  syncLogs: [],
  kpis: {
    totalStudents: 0,
    openTickets: 0,
    assetsDueSoon: 0,
    syncSuccessRate: 100,
  },
};

const refs = {
  connectionStatus: document.getElementById("connectionStatus"),
  kpiStudents: document.getElementById("kpiStudents"),
  kpiTickets: document.getElementById("kpiTickets"),
  kpiAssetsDue: document.getElementById("kpiAssetsDue"),
  kpiSyncRate: document.getElementById("kpiSyncRate"),
  studentSearch: document.getElementById("studentSearch"),
  gradeFilter: document.getElementById("gradeFilter"),
  studentList: document.getElementById("studentList"),
  assetList: document.getElementById("assetList"),
  ticketForm: document.getElementById("ticketForm"),
  requesterInput: document.getElementById("requesterInput"),
  locationInput: document.getElementById("locationInput"),
  issueInput: document.getElementById("issueInput"),
  prioritySelect: document.getElementById("prioritySelect"),
  ticketList: document.getElementById("ticketList"),
  syncQueueInfo: document.getElementById("syncQueueInfo"),
  runSyncBtn: document.getElementById("runSyncBtn"),
  syncLogList: document.getElementById("syncLogList"),
  trafficInput: document.getElementById("trafficInput"),
  trafficValue: document.getElementById("trafficValue"),
  cacheToggle: document.getElementById("cacheToggle"),
  simulatePerfBtn: document.getElementById("simulatePerfBtn"),
  perfResult: document.getElementById("perfResult"),
  apiList: document.getElementById("apiList"),
  ssoList: document.getElementById("ssoList"),
};

function normalize(str) {
  return String(str || "").toLowerCase().trim();
}

async function requestJson(path, options = {}) {
  const init = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  };

  const response = await fetch(path, init);
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message = payload && payload.error ? payload.error : `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload;
}

function formatCurrency(amount, currency = "USD") {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(Number(amount || 0));
}

function formatDate(input) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(input));
  } catch {
    return "";
  }
}

function daysUntil(inputDate) {
  const date = new Date(inputDate);
  if (Number.isNaN(date.getTime())) return null;
  const now = new Date();
  const msInDay = 1000 * 60 * 60 * 24;
  return Math.ceil((date.getTime() - now.getTime()) / msInDay);
}

function setConnectionStatus() {
  if (navigator.onLine) {
    refs.connectionStatus.textContent = "Online";
    refs.connectionStatus.style.color = "#0e7c6b";
    return;
  }

  refs.connectionStatus.textContent = "Offline mode";
  refs.connectionStatus.style.color = "#8a2f1e";
}

function getOpenTickets() {
  return state.tickets.filter((ticket) => ticket.status !== "Closed");
}

function getAssetsDueSoon() {
  return state.assets.filter((asset) => {
    const days = daysUntil(asset.nextService);
    return typeof days === "number" && days <= 30;
  });
}

function renderKpis() {
  const fallbackSyncCount = state.syncLogs.length;
  const fallbackSuccessCount = state.syncLogs.filter((entry) => entry.result === "Success").length;
  const fallbackSyncRate = fallbackSyncCount
    ? Math.round((fallbackSuccessCount / fallbackSyncCount) * 100)
    : 100;

  const students = state.kpis.totalStudents || state.students.length;
  const openTickets = state.kpis.openTickets ?? getOpenTickets().length;
  const assetsDue = state.kpis.assetsDueSoon ?? getAssetsDueSoon().length;
  const syncRate = state.kpis.syncSuccessRate ?? fallbackSyncRate;

  refs.kpiStudents.textContent = String(students);
  refs.kpiTickets.textContent = String(openTickets);
  refs.kpiAssetsDue.textContent = String(assetsDue);
  refs.kpiSyncRate.textContent = `${syncRate}%`;
}

function studentMatches(student) {
  const gradeMatch = state.gradeFilter === "all" || student.grade === state.gradeFilter;
  if (!gradeMatch) return false;

  if (!state.studentSearch) return true;

  const haystack = normalize(
    [student.studentId, student.name, student.guardian, student.status, student.grade].join(" ")
  );
  return haystack.includes(state.studentSearch);
}

function renderStudents() {
  refs.studentList.textContent = "";
  const filtered = state.students.filter(studentMatches);

  if (!filtered.length) {
    const empty = document.createElement("li");
    empty.className = "card-item";
    empty.textContent = "No matching student records.";
    refs.studentList.appendChild(empty);
    return;
  }

  filtered.forEach((student) => {
    const item = document.createElement("li");
    item.className = "card-item";

    const title = document.createElement("p");
    title.className = "title";
    title.textContent = `${student.name} (${student.studentId})`;

    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = `${student.grade} | Guardian: ${student.guardian} | Status: ${student.status}`;

    const fee = document.createElement("p");
    fee.className = "meta";
    fee.textContent = `Outstanding fees: ${formatCurrency(student.balanceDue, "USD")}`;

    item.append(title, meta, fee);
    refs.studentList.appendChild(item);
  });
}

function renderAssets() {
  refs.assetList.textContent = "";

  state.assets.forEach((asset) => {
    const dueIn = daysUntil(asset.nextService);
    const item = document.createElement("li");
    item.className = "card-item";

    const title = document.createElement("p");
    title.className = "title";
    title.textContent = `${asset.label} (${asset.type})`;

    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = `${asset.assetId} | ${asset.location}`;

    const service = document.createElement("p");
    service.className = "meta";
    service.textContent =
      dueIn === null
        ? `Next service date unavailable | Status: ${asset.status}`
        : `Next service in ${dueIn} day(s) | Status: ${asset.status}`;

    const badge = document.createElement("span");
    badge.className = `status-badge status-${normalize(asset.status)}`;
    badge.textContent = asset.status;

    item.append(title, meta, service, badge);
    refs.assetList.appendChild(item);
  });
}

function renderTickets() {
  refs.ticketList.textContent = "";

  if (!state.tickets.length) {
    const empty = document.createElement("li");
    empty.className = "card-item";
    empty.textContent = "No incidents yet. Create a ticket for software/hardware support.";
    refs.ticketList.appendChild(empty);
    return;
  }

  state.tickets.forEach((ticket) => {
    const item = document.createElement("li");
    item.className = "card-item";

    const title = document.createElement("p");
    title.className = "title";
    title.textContent = `${ticket.id} | ${ticket.issue}`;

    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = `${ticket.requester} | ${ticket.location} | Priority: ${ticket.priority}`;

    const created = document.createElement("p");
    created.className = "meta";
    created.textContent = `Logged ${formatDate(ticket.createdAt)}`;

    const statusLabel = document.createElement("label");
    statusLabel.className = "meta";
    statusLabel.textContent = "Status";
    statusLabel.setAttribute("for", `status-${ticket.id}`);

    const statusSelect = document.createElement("select");
    statusSelect.id = `status-${ticket.id}`;
    ["Open", "In Progress", "Closed"].forEach((status) => {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      option.selected = ticket.status === status;
      statusSelect.appendChild(option);
    });

    statusSelect.addEventListener("change", async (event) => {
      const selectedStatus = event.target.value;
      try {
        const response = await requestJson(`/api/tickets/${encodeURIComponent(ticket.id)}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: selectedStatus }),
        });
        ticket.status = response.ticket.status;
        if (response.kpis) state.kpis = response.kpis;
        renderKpis();
      } catch {
        event.target.value = ticket.status;
      }
    });

    item.append(title, meta, created, statusLabel, statusSelect);
    refs.ticketList.appendChild(item);
  });
}

function renderSyncQueueInfo() {
  const pending = state.financeQueue.filter((invoice) => invoice.status === "Pending").length;
  refs.syncQueueInfo.textContent = `Queue: ${pending} pending invoice(s)`;
}

function renderSyncLogs() {
  refs.syncLogList.textContent = "";
  const recent = state.syncLogs.slice(0, 12);

  if (!recent.length) {
    const empty = document.createElement("li");
    empty.className = "card-item";
    empty.textContent = "No sync attempts yet.";
    refs.syncLogList.appendChild(empty);
    return;
  }

  recent.forEach((entry) => {
    const item = document.createElement("li");
    item.className = "card-item";

    const title = document.createElement("p");
    title.className = "title";
    title.textContent = `${entry.invoiceId} | ${entry.result}`;

    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = `${entry.message} | ${formatDate(entry.timestamp)}`;

    item.append(title, meta);
    refs.syncLogList.appendChild(item);
  });
}

function renderApiCatalog() {
  refs.apiList.textContent = "";
  state.apiCatalog.forEach((endpoint) => {
    const item = document.createElement("li");
    item.className = "compact-item";
    item.textContent = `${endpoint.method} ${endpoint.path} - ${endpoint.purpose}`;
    refs.apiList.appendChild(item);
  });
}

function renderSsoProviders() {
  refs.ssoList.textContent = "";
  state.ssoProviders.forEach((provider) => {
    const item = document.createElement("li");
    item.className = "compact-item";
    item.textContent = `${provider.name} | ${provider.protocol} | ${provider.status} | Rotation: ${provider.lastKeyRotation}`;
    refs.ssoList.appendChild(item);
  });
}

async function runSyncBatch() {
  const response = await requestJson("/api/finance/sync", {
    method: "POST",
    body: JSON.stringify({ batchSize: 3 }),
  });
  if (Array.isArray(response.queue)) state.financeQueue = response.queue;
  if (Array.isArray(response.logs) && response.logs.length) {
    state.syncLogs = [...response.logs, ...state.syncLogs].slice(0, 200);
  }
  if (response.kpis) state.kpis = response.kpis;
  renderSyncQueueInfo();
  renderSyncLogs();
  renderKpis();
}

function simulatePerformance() {
  const users = Number(refs.trafficInput.value || 0);
  const cacheEnabled = refs.cacheToggle.checked;
  const baseLatency = 220 + users * 0.19;
  const jitter = Math.random() * 40 - 20;
  const estimatedLatency = cacheEnabled
    ? Math.round((baseLatency + jitter) * 0.4)
    : Math.round(baseLatency + jitter);

  const throughput = cacheEnabled
    ? Math.round(users / Math.max(estimatedLatency / 280, 1))
    : Math.round(users / Math.max(estimatedLatency / 160, 1));

  const timeoutRisk = cacheEnabled
    ? Math.max(0.5, (users / 3000) * 2).toFixed(1)
    : Math.max(1.2, (users / 2400) * 6).toFixed(1);

  refs.perfResult.textContent = cacheEnabled
    ? `Cache ON: approx ${estimatedLatency} ms avg response, ${throughput} requests/min sustained, timeout risk ${timeoutRisk}%.`
    : `Cache OFF: approx ${estimatedLatency} ms avg response, ${throughput} requests/min sustained, timeout risk ${timeoutRisk}%.`;
}

function bindEvents() {
  refs.studentSearch.addEventListener("input", (event) => {
    state.studentSearch = normalize(event.target.value);
    renderStudents();
  });

  refs.gradeFilter.addEventListener("change", (event) => {
    state.gradeFilter = event.target.value;
    renderStudents();
  });

  refs.ticketForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const requester = refs.requesterInput.value.trim();
    const location = refs.locationInput.value.trim();
    const issue = refs.issueInput.value.trim();
    const priority = refs.prioritySelect.value;

    if (!requester || !location || !issue) return;

    requestJson("/api/tickets", {
      method: "POST",
      body: JSON.stringify({ requester, location, issue, priority }),
    })
      .then((response) => {
        if (response.ticket) state.tickets.unshift(response.ticket);
        state.tickets = state.tickets.slice(0, 100);
        if (response.kpis) state.kpis = response.kpis;
        refs.ticketForm.reset();
        refs.prioritySelect.value = "Medium";
        renderTickets();
        renderKpis();
      })
      .catch(() => {
        // Keep the UI unchanged when ticket creation fails.
      });
  });

  refs.runSyncBtn.addEventListener("click", () => {
    runSyncBatch().catch(() => {
      // Keep the UI unchanged when sync fails.
    });
  });

  refs.trafficInput.addEventListener("input", () => {
    refs.trafficValue.textContent = `${refs.trafficInput.value} users`;
  });

  refs.simulatePerfBtn.addEventListener("click", simulatePerformance);

  window.addEventListener("online", setConnectionStatus);
  window.addEventListener("offline", setConnectionStatus);
}

async function loadBootstrap() {
  const response = await requestJson("/api/bootstrap", { method: "GET" });
  const requiredArrays = [
    "students",
    "assets",
    "financeQueue",
    "apiCatalog",
    "ssoProviders",
    "tickets",
    "syncLogs",
  ];
  const missing = requiredArrays.some((key) => !Array.isArray(response[key]));
  if (missing) throw new Error("Bootstrap payload invalid");
  return response;
}

function initializeData(payload) {
  state.students = payload.students;
  state.assets = payload.assets;
  state.apiCatalog = payload.apiCatalog;
  state.ssoProviders = payload.ssoProviders;
  state.tickets = payload.tickets;
  state.syncLogs = payload.syncLogs;
  state.financeQueue = payload.financeQueue;
  if (payload.kpis) state.kpis = payload.kpis;
}

function renderAll() {
  renderStudents();
  renderAssets();
  renderTickets();
  renderSyncQueueInfo();
  renderSyncLogs();
  renderApiCatalog();
  renderSsoProviders();
  renderKpis();
}

function renderLoadFailure() {
  const message = "Unable to load project dataset. Refresh when online.";
  [refs.studentList, refs.assetList, refs.syncLogList].forEach((list) => {
    if (!list) return;
    const item = document.createElement("li");
    item.className = "card-item";
    item.textContent = message;
    list.textContent = "";
    list.appendChild(item);
  });
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("service-worker.js");
  } catch {
    // Keep core features available even if worker fails.
  }
}

async function init() {
  setConnectionStatus();
  refs.trafficValue.textContent = `${refs.trafficInput.value} users`;
  bindEvents();

  try {
    const payload = await loadBootstrap();
    initializeData(payload);
    renderAll();
  } catch {
    renderLoadFailure();
  }

  await registerServiceWorker();
}

void init();
