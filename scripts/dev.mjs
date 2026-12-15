#!/usr/bin/env node
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");

const env = { ...process.env };
const nodeMajor = Number(process.versions.node.split(".")[0]);
if (nodeMajor >= 25) {
  const existing = env.NODE_OPTIONS ? `${env.NODE_OPTIONS} ` : "";
  if (!existing.includes("--no-experimental-webstorage")) {
    env.NODE_OPTIONS = `${existing}--no-experimental-webstorage`.trim();
  }
}

const child = spawn(process.execPath, [nextBin, "dev", ...process.argv.slice(2)], {
  cwd: rootDir,
  env,
  stdio: "inherit",
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});
