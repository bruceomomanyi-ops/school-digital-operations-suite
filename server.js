const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 8080);
const MAX_BODY_BYTES = 1024 * 1024;

const ROOT_DIR = __dirname;
const FRONTEND_DIST = path.join(ROOT_DIR, "frontend", "dist");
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
    const defaults = {
      students: clone(dataset.students),
      assets: clone(dataset.assets),
      tickets: [],
      syncLogs: [],
      financeQueue: clone(dataset.financeQueue),
    };
    writeJsonFile(STATE_FILE, defaults);
    return defaults;
  }

  return {
    students: ensureArray(stored.students).length ? ensureArray(stored.students) : clone(dataset.students),
    assets: ensureArray(stored.assets).length ? ensureArray(stored.assets) : clone(dataset.assets),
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
  const totalStudents = runtimeState.students.length;
  const openTickets = runtimeState.tickets.filter((ticket) => ticket.status !== "Closed").length;
  const assetsDueSoon = runtimeState.assets.filter((asset) => {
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

  return runtimeState.students.filter((student) => {
    const gradeMatch = !normGrade || normGrade === "all" || normalize(student.grade) === normGrade;
    if (!gradeMatch) return false;

    if (!normSearch) return true;
    const haystack = normalize(
      [student.studentId, student.name, student.guardian, student.status, student.grade].join(" ")
    );
    return haystack.includes(normSearch);
  });
}

function findStudentById(studentId) {
  return runtimeState.students.find((student) => student.studentId === studentId);
}

function findAssetById(assetId) {
  return runtimeState.assets.find((asset) => asset.assetId === assetId);
}

function parseNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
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

function validateStudentPayload(body) {
  const studentId = String(body.studentId || "").trim();
  const name = String(body.name || "").trim();
  const grade = String(body.grade || "").trim();
  const focusArea = String(body.focusArea || "").trim() || "Literacy";
  const guardian = String(body.guardian || "").trim();
  const status = String(body.status || "Active").trim() || "Active";
  const balanceDue = parseNumber(body.balanceDue, 0);

  if (!name || !grade || !guardian) {
    throw new Error("name, grade, and guardian are required fields.");
  }

  return { studentId, name, grade, focusArea, guardian, status, balanceDue };
}

function validateAssetPayload(body) {
  const assetId = String(body.assetId || "").trim();
  const type = String(body.type || "").trim() || "Hardware";
  const label = String(body.label || "").trim();
  const location = String(body.location || "").trim();
  const lastService = String(body.lastService || "").trim();
  const nextService = String(body.nextService || "").trim();
  const status = String(body.status || "Healthy").trim() || "Healthy";

  if (!assetId || !label || !location || !nextService) {
    throw new Error("assetId, label, location, and nextService are required fields.");
  }

  return { assetId, type, label, location, lastService, nextService, status };
}

function validateInvoicePayload(body) {
  const invoiceId = String(body.invoiceId || `INV-${Date.now().toString().slice(-8)}`).trim();
  const studentId = String(body.studentId || "").trim();
  const amount = parseNumber(body.amount, 0);
  const currency = String(body.currency || "USD").trim().toUpperCase();
  const term = String(body.term || "Term 1").trim() || "Term 1";

  if (!studentId || amount <= 0) {
    throw new Error("studentId and a positive amount are required.");
  }

  return { invoiceId, studentId, amount, currency, term, status: "Pending" };
}

async function handleApi(req, res, pathname, parsedUrl) {
  if (req.method === "GET" && pathname === "/api/health") {
    sendJson(res, 200, { status: "ok", service: "school-ops-webapp" });
    return;
  }

  if (req.method === "GET" && pathname === "/api/bootstrap") {
    sendJson(res, 200, {
      students: runtimeState.students,
      assets: runtimeState.assets,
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

  const studentIdMatch = pathname.match(/^\/api\/students\/([^/]+)$/);
  const assetIdMatch = pathname.match(/^\/api\/assets\/([^/]+)$/);
  const ticketIdMatch = pathname.match(/^\/api\/tickets\/([^/]+)$/);
  const ticketStatusMatch = pathname.match(/^\/api\/tickets\/([^/]+)\/status$/);

  if (req.method === "GET" && pathname === "/api/students") {
    const search = parsedUrl.searchParams.get("search") || "";
    const grade = parsedUrl.searchParams.get("grade") || "all";
    sendJson(res, 200, {
      items: filterStudents(search, grade),
      total: runtimeState.students.length,
    });
    return;
  }

  if (studentIdMatch && req.method === "GET") {
    const student = findStudentById(studentIdMatch[1]);
    if (!student) {
      sendJson(res, 404, { error: "Student not found." });
      return;
    }
    sendJson(res, 200, student);
    return;
  }

  if (req.method === "POST" && pathname === "/api/students") {
    try {
      const body = await parseBody(req);
      const student = validateStudentPayload(body);
      student.studentId = student.studentId || `S-${Date.now().toString().slice(-8)}`;
      if (findStudentById(student.studentId)) {
        sendJson(res, 409, { error: "A student with that ID already exists." });
        return;
      }
      runtimeState.students.unshift(student);
      persistState();
      sendJson(res, 201, { student, total: runtimeState.students.length });
      return;
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
  }

  if (studentIdMatch && req.method === "PUT") {
    try {
      const student = findStudentById(studentIdMatch[1]);
      if (!student) {
        sendJson(res, 404, { error: "Student not found." });
        return;
      }
      const body = await parseBody(req);
      const updated = validateStudentPayload(body);
      student.name = updated.name;
      student.grade = updated.grade;
      student.guardian = updated.guardian;
      student.status = updated.status;
      student.balanceDue = updated.balanceDue;
      persistState();
      sendJson(res, 200, { student });
      return;
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
  }

  if (studentIdMatch && req.method === "DELETE") {
    const index = runtimeState.students.findIndex((student) => student.studentId === studentIdMatch[1]);
    if (index === -1) {
      sendJson(res, 404, { error: "Student not found." });
      return;
    }
    const [removed] = runtimeState.students.splice(index, 1);
    persistState();
    sendJson(res, 200, { removed });
    return;
  }

  if (req.method === "GET" && pathname === "/api/assets") {
    sendJson(res, 200, { items: runtimeState.assets });
    return;
  }

  if (assetIdMatch && req.method === "GET") {
    const asset = findAssetById(assetIdMatch[1]);
    if (!asset) {
      sendJson(res, 404, { error: "Asset not found." });
      return;
    }
    sendJson(res, 200, asset);
    return;
  }

  if (req.method === "POST" && pathname === "/api/assets") {
    try {
      const body = await parseBody(req);
      const asset = validateAssetPayload(body);
      if (findAssetById(asset.assetId)) {
        sendJson(res, 409, { error: "An asset with that ID already exists." });
        return;
      }
      runtimeState.assets.unshift(asset);
      persistState();
      sendJson(res, 201, { asset, total: runtimeState.assets.length });
      return;
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
  }

  if (assetIdMatch && req.method === "PUT") {
    try {
      const asset = findAssetById(assetIdMatch[1]);
      if (!asset) {
        sendJson(res, 404, { error: "Asset not found." });
        return;
      }
      const body = await parseBody(req);
      const updated = validateAssetPayload(body);
      asset.type = updated.type;
      asset.label = updated.label;
      asset.location = updated.location;
      asset.lastService = updated.lastService;
      asset.nextService = updated.nextService;
      asset.status = updated.status;
      persistState();
      sendJson(res, 200, { asset });
      return;
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
  }

  if (assetIdMatch && req.method === "DELETE") {
    const index = runtimeState.assets.findIndex((asset) => asset.assetId === assetIdMatch[1]);
    if (index === -1) {
      sendJson(res, 404, { error: "Asset not found." });
      return;
    }
    const [removed] = runtimeState.assets.splice(index, 1);
    persistState();
    sendJson(res, 200, { removed });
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

  if (ticketIdMatch && req.method === "PUT") {
    try {
      const ticket = runtimeState.tickets.find((item) => item.id === ticketIdMatch[1]);
      if (!ticket) {
        sendJson(res, 404, { error: "Ticket not found." });
        return;
      }
      const body = await parseBody(req);
      ticket.requester = String(body.requester || ticket.requester).trim();
      ticket.location = String(body.location || ticket.location).trim();
      ticket.issue = String(body.issue || ticket.issue).trim();
      ticket.priority = String(body.priority || ticket.priority).trim();
      ticket.status = String(body.status || ticket.status).trim();
      persistState();
      sendJson(res, 200, { ticket, kpis: computeKpis() });
      return;
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
  }

  if (ticketStatusMatch && req.method === "PATCH") {
    try {
      const body = await parseBody(req);
      const status = String(body.status || "").trim();
      const allowedStatuses = ["Open", "In Progress", "Closed"];
      if (!allowedStatuses.includes(status)) {
        sendJson(res, 400, { error: "status must be Open, In Progress, or Closed." });
        return;
      }

      const ticket = runtimeState.tickets.find((item) => item.id === ticketStatusMatch[1]);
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

  if (ticketIdMatch && req.method === "DELETE") {
    const index = runtimeState.tickets.findIndex((item) => item.id === ticketIdMatch[1]);
    if (index === -1) {
      sendJson(res, 404, { error: "Ticket not found." });
      return;
    }
    const [removed] = runtimeState.tickets.splice(index, 1);
    persistState();
    sendJson(res, 200, { removed, kpis: computeKpis() });
    return;
  }

  if (req.method === "GET" && pathname === "/api/finance/queue") {
    sendJson(res, 200, { items: runtimeState.financeQueue });
    return;
  }

  if (req.method === "POST" && pathname === "/api/finance/queue") {
    try {
      const body = await parseBody(req);
      const invoice = validateInvoicePayload(body);
      runtimeState.financeQueue.unshift(invoice);
      persistState();
      sendJson(res, 201, { invoice, total: runtimeState.financeQueue.length });
      return;
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }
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

  if (req.method === "GET" && pathname === "/api/app-categories") {
    sendJson(res, 200, [
      {
        id: "student-services",
        name: "Student Services",
        description: "Student profiles, attendance, and support workflows.",
        route: "/students",
        tasks: ["Search student records", "Track attendance", "View guardian contacts"],
      },
      {
        id: "ict-operations",
        name: "ICT Operations",
        description: "Track hardware, scheduled service, and incident tickets.",
        route: "/assets",
        tasks: ["Monitor equipment health", "Schedule maintenance", "Resolve support tickets"],
      },
      {
        id: "finance-sync",
        name: "Finance Sync",
        description: "Simulate fee invoice synchronization with 365 Business Central.",
        route: "/finance",
        tasks: ["Review pending invoices", "Push sync batches", "View sync logs"],
      },
      {
        id: "api-catalog",
        name: "API Catalog",
        description: "Review the available API endpoints and integration surface.",
        route: "/api-docs",
        tasks: ["Explore backend routes", "Inspect data models", "Download OpenAPI spec"],
      },
    ]);
    return;
  }

  sendJson(res, 404, { error: "API route not found." });
}

function serveStatic(res, pathname) {
  const requestPath = pathname === "/" ? "/index.html" : pathname;
  const requestedFile = path.normalize(path.join(FRONTEND_DIST, requestPath));

  if (!requestedFile.startsWith(FRONTEND_DIST)) {
    sendText(res, 400, "Bad request");
    return;
  }

  fs.stat(requestedFile, (statError, stats) => {
    if (!statError && stats.isFile()) {
      return serveFile(res, requestedFile);
    }

    const indexFile = path.join(FRONTEND_DIST, "index.html");
    fs.stat(indexFile, (indexError, indexStats) => {
      if (indexError || !indexStats.isFile()) {
        sendText(res, 404, "Not found");
        return;
      }
      serveFile(res, indexFile);
    });
  });
}

function serveFile(res, filePath) {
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
