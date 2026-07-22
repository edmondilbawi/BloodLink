import { Pool } from "pg";
import dotenv from "dotenv";
dotenv.config({ quiet: true });

export const pool = new Pool({
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

export const healthCheck = async () => {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (error) {
    console.error("DB health check failed:", error.message);
    return false;
  }
};
