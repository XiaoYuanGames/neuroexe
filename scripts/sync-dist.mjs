import { cpSync, existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const outDir = resolve("out");
const distDir = resolve("dist");

if (!existsSync(outDir)) {
  console.error("sync-dist: expected Next.js static export directory 'out/' to exist.");
  process.exit(1);
}

rmSync(distDir, { recursive: true, force: true });
cpSync(outDir, distDir, { recursive: true });
console.log("sync-dist: synced out/ -> dist/");
