import { pool } from "../config/db.js";
import { BloodInventoryModel } from "../models/BloodInventoryModel.js";
import { HttpError } from "../errors/HttpError.js";

export class BloodInventoryRepository {
  async findAll() {
    const { rows } = await pool.query(`SELECT * FROM blood_inventory ORDER BY blood_type`);
    return rows.map((item) => BloodInventoryModel.fromEntity(item));
  }

  async update(bloodType, units) {
    const normalized = String(bloodType || "").toUpperCase();
    if (!/^(A|B|AB|O)[+-]$/.test(normalized)) throw new HttpError(400, "Invalid blood type");
    if (!Number.isInteger(Number(units)) || Number(units) < 0) throw new HttpError(400, "Units must be a non-negative integer");
    const { rows } = await pool.query(
      `INSERT INTO blood_inventory (blood_type, units, updated_at)
       VALUES ($1,$2,NOW())
       ON CONFLICT (blood_type) DO UPDATE SET units=EXCLUDED.units, updated_at=NOW()
       RETURNING *`,
      [normalized, Number(units)]
    );
    return BloodInventoryModel.fromEntity(rows[0]);
  }
}
