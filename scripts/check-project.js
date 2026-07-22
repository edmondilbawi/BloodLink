import { readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ejs from "ejs";
import { readFile } from "node:fs/promises";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ignored = new Set([".git", "node_modules", "coverage"]);

const collect = async (directory, extension) => {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collect(fullPath, extension)));
    else if (entry.name.endsWith(extension)) files.push(fullPath);
  }
  return files;
};

let failed = false;
for (const file of await collect(root, ".js")) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    failed = true;
    console.error(result.stderr.trim());
  }
}

for (const file of await collect(path.join(root, "views"), ".ejs")) {
  try {
    ejs.compile(await readFile(file, "utf8"), { filename: file });
  } catch (error) {
    failed = true;
    console.error(`${path.relative(root, file)}: ${error.message}`);
  }
}

if (failed) process.exitCode = 1;
else console.log("JavaScript syntax and EJS template checks passed.");
