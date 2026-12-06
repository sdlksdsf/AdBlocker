import { spawn } from "node:child_process";
const server = spawn("npm", ["run", "dev", "--", "--port", "5173"], {
  stdio: ["ignore", "pipe", "pipe"],
  detached: true,
});
const ready = new Promise((resolve, reject) => {
  const timer = setTimeout(
    () => reject(new Error("Dev server startup timeout")),
    30000,
  );
  server.stdout.on("data", (data) => {
    process.stdout.write(data);
    if (data.toString().includes("ready in")) {
      clearTimeout(timer);
      resolve();
    }
  });
  server.stderr.on("data", (data) => process.stderr.write(data));
  server.on("exit", (code) => {
    clearTimeout(timer);
    reject(new Error("Server exited: " + code));
  });
});
try {
  await ready;
  const child = spawn(process.execPath, ["scripts/browser-test.mjs"], {
    stdio: "inherit",
    env: { ...process.env, USE_FULL_CHROMIUM: "1", RUN_EXTENSION: "1" },
  });
  const code = await new Promise((resolve) => child.on("exit", resolve));
  process.exitCode = code ?? 1;
} catch (error) {
  console.error(
    "::error title=CI server runner::" +
      (error.stack || String(error))
        .replaceAll("%", "%25")
        .replaceAll("\n", "%0A"),
  );
  process.exitCode = 1;
} finally {
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {}
}
