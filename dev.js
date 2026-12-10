import { spawn } from "node:child_process";
import { once } from "node:events";
const children = new Set();
function run(file, args) {
  const child = spawn(process.execPath, [file, ...args], { stdio: "inherit" });
  children.add(child);
  child.once("exit", () => children.delete(child));
  return child;
}
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    for (const c of children) c.kill();
    process.exit();
  });
const vite = "node_modules/vite/bin/vite.js",
  worker = "node_modules/wrangler/bin/wrangler.js";
for (const [file, args] of [
  [vite, ["build"]],
  [worker, ["d1", "execute", "project-76", "--local", "--file", "schema.sql"]],
]) {
  const [code] = await once(run(file, args), "exit");
  if (code) process.exit(code);
}
try {
  await fetch("http://127.0.0.1:8787/api/session", {
    signal: AbortSignal.timeout(500),
  });
} catch {
  run(worker, ["dev", "--port", "8787"]);
}
run(vite, ["--host", "0.0.0.0", ...process.argv.slice(2)]);
