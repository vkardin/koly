// Bundles the TypeScript tests with esbuild and runs them with node:test.
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const out = mkdtempSync(join(process.cwd(), "node_modules/.koly-tests-"));
const entries = readdirSync("tests").filter((f) => f.endsWith(".test.ts")).map((f) => join("tests", f));
await build({ entryPoints: entries, bundle: true, platform: "node", format: "esm", external: ["miniflare"], outdir: out, outExtension: { ".js": ".mjs" }, logLevel: "warning" });
const files = readdirSync(out).map((f) => join(out, f));
// The server is tested as it runs on Cloudflare: the real bundle in their local runtime.
await build({ entryPoints: ["src/server/index.ts"], bundle: true, format: "esm", target: "es2022", external: ["cloudflare:workers"], outfile: join(out, "worker.js"), logLevel: "warning" });
const res = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit", env: { ...process.env, WORKER: join(out, "worker.js") } });
rmSync(out, { recursive: true, force: true });
process.exit(res.status ?? 1);
