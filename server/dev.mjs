import { spawn } from "node:child_process";

const specs = [
  ["browser broker", "server/index.mjs"],
  ["Vite frontend", "node_modules/vite/bin/vite.js", "--host", "0.0.0.0"]
];
const children = specs.map(([label, script, ...args]) => {
  const child = spawn(process.execPath, [script, ...args], { stdio: "inherit" });
  child.on("error", error => {
    console.error(`[LearningSpace] Could not start ${label}:`, error);
    shutdown(1);
  });
  child.on("exit", (code, signal) => {
    if (!shuttingDown) {
      console.error(`[LearningSpace] ${label} stopped (code=${code}, signal=${signal}).`);
      shutdown(code || 1);
    }
  });
  return child;
});

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) {
      try { child.kill("SIGTERM"); } catch {}
    }
  }
  process.exitCode = code;
}
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
