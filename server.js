// Harbor Energy customer portal. Run: node server.js

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const CUSTOMERS = require("./data.json");
const PUBLIC = path.join(__dirname, "public");
const sessions = new Map(); // session token -> customer id

const FILES = {
  "/": ["index.html", "text/html"],
  "/account": ["account.html", "text/html"],
  "/style.css": ["style.css", "text/css"],
  "/app.js": ["app.js", "text/javascript"]
};

function json(res, status, obj, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise(resolve => {
    let data = "";
    req.on("data", c => (data += c));
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); } });
  });
}

function sessionToken(req) {
  const m = /(?:^|;\s*)session=([a-f0-9]+)/.exec(req.headers.cookie || "");
  return m && m[1];
}
const currentUser = req => sessions.get(sessionToken(req));

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  // --- Pages and static files ---
  if (req.method === "GET" && FILES[url.pathname]) {
    if (url.pathname === "/account" && !currentUser(req)) {
      res.writeHead(302, { Location: "/" });
      return res.end();
    }
    const [file, type] = FILES[url.pathname];
    res.writeHead(200, { "Content-Type": type });
    return res.end(fs.readFileSync(path.join(PUBLIC, file)));
  }

  // --- Demo helper: who can I sign in as? ---
  if (req.method === "GET" && url.pathname === "/api/users") {
    return json(res, 200, Object.values(CUSTOMERS).map(({ id, name, email }) => ({ id, name, email })));
  }

  // --- Sign in / out (demo: no password) ---
  if (req.method === "POST" && url.pathname === "/api/login") {
    const { id } = await readBody(req);
    if (!CUSTOMERS[id]) return json(res, 400, { error: "Unknown customer" });
    const token = crypto.randomBytes(16).toString("hex");
    sessions.set(token, String(id));
    return json(res, 200, { ok: true }, { "Set-Cookie": `session=${token}; HttpOnly; SameSite=Lax; Path=/` });
  }
  if (req.method === "POST" && url.pathname === "/api/logout") {
    sessions.delete(sessionToken(req));
    return json(res, 200, { ok: true }, { "Set-Cookie": "session=; Max-Age=0; Path=/" });
  }

  // --- The account endpoint ---
  if (req.method === "GET" && url.pathname === "/api/account") {
    const userId = currentUser(req);
    if (!userId) return json(res, 401, { error: "Not signed in" });          

    const requestedId = url.searchParams.get("id");
    const customer = CUSTOMERS[requestedId];
    if (!customer) return json(res, 404, { error: "No account found" });
    return json(res, 200, { customer, viewer: { id: userId, name: CUSTOMERS[userId].name }});
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
});

server.listen(PORT, () => {
  console.log(`Harbor Energy demo running at http://localhost:${PORT}`);
});
