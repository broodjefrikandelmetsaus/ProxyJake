import express from "express";
import http from "node:http";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { rm } from "node:fs/promises";
import httpProxy from "http-proxy";
const { createProxyServer } = httpProxy;
import { createClient } from "@supabase/supabase-js";

const PORT = 3001;
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://xwobalssqfjvnnnqvzqe.supabase.co";
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_1kicsqJJp2G41V7BwBJ2nA_lR-3_L1-";
const app = express();
const server = http.createServer(app);
const proxy = createProxyServer({ target: "http://127.0.0.1:6080", ws: true, changeOrigin: true });
app.use(express.json({ limit: "16kb" }));
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  next();
});

let session = null;
let processes = [];
let viewerToken = null;
let ownerId = null;
let browserTabs = new Map();
let activeTabId = null;
let closing = false;

async function authenticatedUser(req, res, next) {
  try {
    if (!SUPABASE_KEY) return res.status(503).json({ error: "Supabase public key is not configured in Codespaces." });
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return res.status(401).json({ error: "Sign in to ProxyJake first." });
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: "Your ProxyJake session is no longer valid." });
    req.user = data.user;
    next();
  } catch {
    res.status(401).json({ error: "Could not verify your ProxyJake account." });
  }
}

function startProcess(command, args) {
  const child = spawn(command, args, { stdio: "ignore", detached: false });
  processes.push(child);
  child.on("exit", () => { processes = processes.filter(item => item !== child); });
  return child;
}

async function stopBrowser() {
  if (closing) return;
  closing = true;
  try {
    if (session) {
      try { await session.close(); } catch {}
      session = null;
    }
    for (const child of [...processes].reverse()) {
      try { child.kill("SIGTERM"); } catch {}
    }
    processes = [];
    viewerToken = null;
    ownerId = null;
    browserTabs.clear();
    activeTabId = null;
    await rm("/tmp/proxyjake-session", { recursive: true, force: true });
  } finally {
    closing = false;
  }
}

app.post("/api/browser/start", authenticatedUser, async (req, res) => {
  if (session && ownerId !== req.user.id) return res.status(409).json({ error: "Another account owns this temporary browser session." });
  if (session) return res.json({ viewerToken, active: true, tabId: activeTabId });
  try {
    await rm("/tmp/proxyjake-session", { recursive: true, force: true });
    processes = [];
    startProcess("Xvfb", [":99", "-screen", "0", "1440x900x24", "-ac", "-nolisten", "tcp"]);
    await new Promise(resolve => setTimeout(resolve, 900));
    startProcess("x11vnc", ["-display", ":99", "-localhost", "-forever", "-shared", "-rfbport", "5900", "-nopw"]);
    startProcess("websockify", ["--web", "/usr/share/novnc", "--listen=127.0.0.1", "6080", "127.0.0.1:5900"]);
    await new Promise(resolve => setTimeout(resolve, 700));
    const { chromium: pwChromium } = await import("playwright");
    const browser = await pwChromium.launchPersistentContext("/tmp/proxyjake-session", {
      headless: false,
      executablePath: pwChromium.executablePath(),
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--kiosk", "--window-size=1440,900", "--remote-debugging-port=9222", "--remote-debugging-address=127.0.0.1"]
    });
    session = browser;
    ownerId = req.user.id;
    viewerToken = randomBytes(32).toString("hex");
    const firstPage = browser.pages()[0] || await browser.newPage();
    activeTabId = randomBytes(8).toString("hex");
    browserTabs.set(activeTabId, firstPage);
    res.json({ active: true, viewerToken, tabId: activeTabId });
  } catch (error) {
    await stopBrowser();
    res.status(500).json({ error: "The temporary browser could not start. Check the Codespaces setup log." });
  }
});

app.post("/api/browser/stop", authenticatedUser, async (req, res) => {
  if (ownerId && ownerId !== req.user.id) return res.status(403).json({ error: "This browser belongs to another account." });
  await stopBrowser();
  res.json({ active: false });
});

app.get("/api/browser/status", authenticatedUser, (req, res) => {
  res.json({ active: Boolean(session && ownerId === req.user.id) });
});

app.post("/api/browser/navigate", authenticatedUser, async (req, res) => {
  if (!session || ownerId !== req.user.id) return res.status(409).json({ error: "Start your temporary browser first." });
  const raw = String(req.body?.url || "").trim();
  let url;
  try {
    url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Unsupported protocol");
  } catch {
    return res.status(400).json({ error: "Enter a valid http or https address." });
  }
  try {
    const tabId = req.body?.tabId || activeTabId;
    const page = browserTabs.get(tabId);
    if (!page) return res.status(404).json({ error: "This browser tab no longer exists." });
    activeTabId = tabId;
    await page.bringToFront();
    await page.goto(url.href, { waitUntil: "domcontentloaded", timeout: 45000 });
    res.json({ url: page.url(), title: await page.title().catch(() => url.hostname) });
  } catch {
    res.status(502).json({ error: "This website did not load. It may block remote browsers or take too long." });
  }
});

app.post("/api/browser/action", authenticatedUser, async (req, res) => {
  if (!session || ownerId !== req.user.id) return res.status(409).json({ error: "Start your temporary browser first." });
  const action = req.body?.action;
  const tabId = req.body?.tabId || activeTabId;
  const page = browserTabs.get(tabId);
  if (!page) return res.status(409).json({ error: "No browser tab is open." });
  activeTabId = tabId;
  await page.bringToFront();
  try {
    if (action === "back") await page.goBack({ waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => null);
    else if (action === "forward") await page.goForward({ waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => null);
    else if (action === "reload") await page.reload({ waitUntil: "domcontentloaded", timeout: 30000 });
    else return res.status(400).json({ error: "Unknown browser action." });
    res.json({ url: page.url(), title: await page.title().catch(() => "") });
  } catch {
    res.status(502).json({ error: "The browser action could not be completed." });
  }
});

app.post("/api/browser/switch-tab", authenticatedUser, async (req, res) => {
  if (!session || ownerId !== req.user.id) return res.status(409).json({ error: "Start your temporary browser first." });
  const tabId = String(req.body?.tabId || "");
  const page = browserTabs.get(tabId);
  if (!page) return res.status(404).json({ error: "This browser tab no longer exists." });
  activeTabId = tabId;
  await page.bringToFront();
  res.json({ tabId, url: page.url(), title: await page.title().catch(() => "") });
});

app.post("/api/browser/new-tab", authenticatedUser, async (req, res) => {
  if (!session || ownerId !== req.user.id) return res.status(409).json({ error: "Start your temporary browser first." });
  try {
    const page = await session.newPage();
    const tabId = randomBytes(8).toString("hex");
    browserTabs.set(tabId, page);
    activeTabId = tabId;
    await page.goto("https://www.google.com", { waitUntil: "domcontentloaded", timeout: 30000 });
    res.json({ tabId, url: page.url(), title: await page.title().catch(() => "New tab") });
  } catch {
    res.status(502).json({ error: "A new browser tab could not be opened." });
  }
});

app.get("/remote/:token/viewer.html", (req, res) => {
  if (!viewerToken || req.params.token !== viewerToken) return res.sendStatus(404);
  res.type("html").send(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><style>html,body,#screen{margin:0;width:100%;height:100%;overflow:hidden;background:#101116}canvas{width:100%;height:100%;object-fit:contain}</style></head><body><div id="screen"></div><script type="module">import RFB from '/remote/${viewerToken}/core/rfb.js';const target=document.getElementById('screen');const scheme=location.protocol==='https:'?'wss':'ws';const rfb=new RFB(target,scheme+'://'+location.host+'/remote/${viewerToken}/websockify');rfb.scaleViewport=true;rfb.resizeSession=true;rfb.showDotCursor=true;window.addEventListener('pagehide',()=>rfb.disconnect());</script></body></html>`);
});

app.use("/remote/:token", (req, res, next) => {
  if (!viewerToken || req.params.token !== viewerToken) return res.sendStatus(404);
  req.url = req.url.replace(/^\//, "/");
  next();
}, (req, res) => {
  req.url = req.url.replace(/^\//, "/");
  proxy.web(req, res, { target: "http://127.0.0.1:6080", ignorePath: false, prependPath: false, selfHandleResponse: false });
});

server.on("upgrade", (req, socket, head) => {
  const match = req.url?.match(/^\/remote\/([^/]+)\/websockify(?:\?.*)?$/);
  if (!match || !viewerToken || match[1] !== viewerToken) return socket.destroy();
  req.url = req.url.replace(/^\/remote\/[^/]+/, "");
  proxy.ws(req, socket, head, { target: "ws://127.0.0.1:6080", prependPath: false });
});

process.on("SIGINT", async () => { await stopBrowser(); process.exit(0); });
process.on("SIGTERM", async () => { await stopBrowser(); process.exit(0); });
server.get("/api/health", (_req, res) => res.json({ ok: true, service: "LearningSpace browser broker" }));
server.listen(PORT, "127.0.0.1", () => console.log(`LearningSpace browser broker listening on ${PORT}`));
server.on("error", error => { console.error("Browser broker server error:", error); process.exitCode = 1; });
