import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { pool } from "../config/db.js";

const directory = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(directory, "..", "database", "schema.sql");

try {
  const schema = await readFile(schemaPath, "utf8");
  await pool.query(schema);
  console.log("BloodLink database schema is ready.");
} catch (error) {
  console.error(`Database setup failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
