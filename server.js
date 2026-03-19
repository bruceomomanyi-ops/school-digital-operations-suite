const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 8080);
const MAX_BODY_BYTES = 1024 * 1024;

const ROOT_DIR = __dirname;
const DATA_FILE = path.join(ROOT_DIR, "data", "resources.json");
const STATE_FILE = path.join(ROOT_DIR, "data", "runtime-state.json");

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};

function readJsonFile(filePath, fallback) {
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath, payload) {
  fs.writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function ensureArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalize(value) {
  return String(value || "").toLowerCase().trim();
}

function daysUntil(inputDate) {
  const date = new Date(inputDate);
  if (Number.isNaN(date.getTime())) return null;
  const now = new Date();
  const dayMs = 1000 * 60 * 60 * 24;
  return Math.ceil((date.getTime() - now.getTime()) / dayMs);
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function sendText(res, statusCode, message) {
  res.writeHead(statusCode, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(message);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];

    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (!chunks.length) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new Error("Invalid JSON payload"));
      }
    });

    req.on("error", () => reject(new Error("Unable to read request body")));
  });
}

const dataset = readJsonFile(DATA_FILE, null);
if (
  !dataset ||
  !Array.isArray(dataset.students) ||
  !Array.isArray(dataset.assets) ||
  !Array.isArray(dataset.financeQueue) ||
  !Array.isArray(dataset.apiCatalog) ||
  !Array.isArray(dataset.ssoProviders)
) {
  throw new Error("data/resources.json is missing required arrays.");
}

function createDefaultState() {
  return {
    tickets: [],
    syncLogs: [],
    financeQueue: clone(dataset.financeQueue),
  };
}

function loadRuntimeState() {
  const stored = readJsonFile(STATE_FILE, null);
  if (!stored) {
    const defaults = createDefaultState();
    writeJsonFile(STATE_FILE, defaults);
    return defaults;
  }

  return {
    tickets: ensureArray(stored.tickets),
    syncLogs: ensureArray(stored.syncLogs),
    financeQueue: ensureArray(stored.financeQueue).length
      ? ensureArray(stored.financeQueue)
      : clone(dataset.financeQueue),
  };
}

let runtimeState = loadRuntimeState();

function persistState() {
  writeJsonFile(STATE_FILE, runtimeState);
}

function computeKpis() {
  const totalStudents = dataset.students.length;
  const openTickets = runtimeState.tickets.filter((ticket) => ticket.status !== "Closed").length;
  const assetsDueSoon = dataset.assets.filter((asset) => {
    const days = daysUntil(asset.nextService);
    return typeof days === "number" && days <= 30;
  }).length;
  const totalSyncs = runtimeState.syncLogs.length;
  const successfulSyncs = runtimeState.syncLogs.filter((entry) => entry.result === "Success").length;
  const syncRate = totalSyncs ? Math.round((successfulSyncs / totalSyncs) * 100) : 100;

  return {
    totalStudents,
    openTickets,
    assetsDueSoon,
    syncSuccessRate: syncRate,
  };
}

function filterStudents(search, grade) {
  const normSearch = normalize(search);
  const normGrade = normalize(grade);

  return dataset.students.filter((student) => {
    const gradeMatch = !normGrade || normGrade === "all" || normalize(student.grade) === normGrade;
    if (!gradeMatch) return false;

    if (!normSearch) return true;
    const haystack = normalize(
      [student.studentId, student.name, student.guardian, student.status, student.grade].join(" ")
    );
    return haystack.includes(normSearch);
  });
}

function createSyncLog(invoice, success) {
  return {
    invoiceId: invoice.invoiceId,
    result: success ? "Success" : "Failed",
    message: success
      ? `Pushed ${Number(invoice.amount || 0).toFixed(2)} ${invoice.currency || "USD"} to 365BC`
      : "Temporary sync error, will retry in next batch",
    timestamp: new Date().toISOString(),
  };
}

async function handleApi(req, res, pathname, parsedUrl) {
  if (req.method === "GET" && pathname === "/api/health") {
    sendJson(res, 200, { status: "ok", service: "school-ops-webapp" });
    return;
  }

  if (req.method === "GET" && pathname === "/api/bootstrap") {
    sendJson(res, 200, {
      students: dataset.students,
      assets: dataset.assets,
      financeQueue: runtimeState.financeQueue,
      apiCatalog: dataset.apiCatalog,
      ssoProviders: dataset.ssoProviders,
      tickets: runtimeState.tickets,
      syncLogs: runtimeState.syncLogs,
      kpis: computeKpis(),
    });
    return;
  }

  if (req.method === "GET" && pathname === "/api/kpis") {
    sendJson(res, 200, { kpis: computeKpis() });
    return;
  }

  if (req.method === "GET" && pathname === "/api/students") {
    const search = parsedUrl.searchParams.get("search") || "";
    const grade = parsedUrl.searchParams.get("grade") || "all";
    sendJson(res, 200, {
      items: filterStudents(search, grade),
      total: dataset.students.length,
    });
    return;
  }

  if (req.method === "GET" && pathname === "/api/assets") {
    sendJson(res, 200, { items: dataset.assets });
    return;
  }

  if (req.method === "GET" && pathname === "/api/tickets") {
    sendJson(res, 200, { items: runtimeState.tickets });
    return;
  }

  if (req.method === "POST" && pathname === "/api/tickets") {
    try {
      const body = await parseBody(req);
      const requester = String(body.requester || "").trim();
      const location = String(body.location || "").trim();
      const issue = String(body.issue || "").trim();
      const priority = String(body.priority || "Medium").trim() || "Medium";

      if (!requester || !location || !issue) {
        sendJson(res, 400, { error: "requester, location, and issue are required." });
        return;
      }

      const ticket = {
        id: `TKT-${Date.now().toString().slice(-8)}-${Math.floor(Math.random() * 900 + 100)}`,
        requester,
        location,
        issue,
        priority,
        status: "Open",
        createdAt: new Date().toISOString(),
      };

      runtimeState.tickets.unshift(ticket);
      runtimeState.tickets = runtimeState.tickets.slice(0, 100);
      persistState();
      sendJson(res, 201, { ticket, kpis: computeKpis() });
      return;
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
  }

  const ticketStatusMatch = pathname.match(/^\/api\/tickets\/([^/]+)\/status$/);
  if (req.method === "PATCH" && ticketStatusMatch) {
    try {
      const body = await parseBody(req);
      const status = String(body.status || "").trim();
      const allowedStatuses = ["Open", "In Progress", "Closed"];
      if (!allowedStatuses.includes(status)) {
        sendJson(res, 400, { error: "status must be Open, In Progress, or Closed." });
        return;
      }

      const ticketId = ticketStatusMatch[1];
      const ticket = runtimeState.tickets.find((item) => item.id === ticketId);
      if (!ticket) {
        sendJson(res, 404, { error: "Ticket not found." });
        return;
      }

      ticket.status = status;
      persistState();
      sendJson(res, 200, { ticket, kpis: computeKpis() });
      return;
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
  }

  if (req.method === "GET" && pathname === "/api/finance/queue") {
    sendJson(res, 200, { items: runtimeState.financeQueue });
    return;
  }

  if (req.method === "GET" && pathname === "/api/finance/logs") {
    sendJson(res, 200, { items: runtimeState.syncLogs });
    return;
  }

  if (req.method === "POST" && pathname === "/api/finance/sync") {
    let batchSize = 3;
    try {
      const body = await parseBody(req);
      const requestedBatch = Number(body.batchSize);
      if (Number.isInteger(requestedBatch) && requestedBatch >= 1) {
        batchSize = Math.min(requestedBatch, 20);
      }
    } catch {
      // Keep default batch size when no valid payload is provided.
    }

    const pending = runtimeState.financeQueue.filter((invoice) => invoice.status === "Pending");
    if (!pending.length) {
      const systemLog = {
        invoiceId: "SYSTEM",
        result: "Success",
        message: "No pending finance invoices.",
        timestamp: new Date().toISOString(),
      };
      runtimeState.syncLogs.unshift(systemLog);
      runtimeState.syncLogs = runtimeState.syncLogs.slice(0, 200);
      persistState();
      sendJson(res, 200, {
        processed: 0,
        logs: [systemLog],
        queue: runtimeState.financeQueue,
        kpis: computeKpis(),
      });
      return;
    }

    const batch = pending.slice(0, batchSize);
    const logs = batch.map((invoice) => {
      const success = Math.random() >= 0.15;
      invoice.status = success ? "Synced" : "Pending";
      return createSyncLog(invoice, success);
    });

    runtimeState.syncLogs = [...logs, ...runtimeState.syncLogs].slice(0, 200);
    persistState();

    sendJson(res, 200, {
      processed: batch.length,
      logs,
      queue: runtimeState.financeQueue,
      kpis: computeKpis(),
    });
    return;
  }

  if (req.method === "GET" && pathname === "/api/catalog") {
    sendJson(res, 200, { items: dataset.apiCatalog });
    return;
  }

  if (req.method === "GET" && pathname === "/api/sso") {
    sendJson(res, 200, { items: dataset.ssoProviders });
    return;
  }

  sendJson(res, 404, { error: "API route not found." });
}

function serveStatic(res, pathname) {
  const requestPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.normalize(path.join(ROOT_DIR, requestPath));

  if (!filePath.startsWith(ROOT_DIR)) {
    sendText(res, 400, "Bad request");
    return;
  }

  fs.stat(filePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      sendText(res, 404, "Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const mimeType = MIME_TYPES[ext] || "application/octet-stream";
    fs.readFile(filePath, (readError, content) => {
      if (readError) {
        sendText(res, 500, "Internal server error");
        return;
      }

      res.writeHead(200, {
        "Content-Type": mimeType,
        "Cache-Control": ext === ".html" ? "no-store" : "public, max-age=86400",
      });
      res.end(content);
    });
  });
}

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
  const pathname = decodeURIComponent(parsedUrl.pathname);

  if (pathname.startsWith("/api/")) {
    handleApi(req, res, pathname, parsedUrl).catch(() => {
      sendJson(res, 500, { error: "Unexpected server error." });
    });
    return;
  }

  serveStatic(res, pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`School Ops web app running at http://${HOST}:${PORT}/`);
});
