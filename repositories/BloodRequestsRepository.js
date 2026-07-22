import { pool } from "../config/db.js";
import { BloodRequestsModel } from "../models/BloodRequestsModel.js";

/**
 * @class BloodRequestsRepository
 * @classdesc Handles all database operations related to blood requests.
 * Uses PostgreSQL queries via the connection pool and maps results to {@link BloodRequestsModel}.
 */
export class BloodRequestsRepository {
  /**
   * Retrieves all blood request records from the database, ordered by newest first.
   * @async
   * @returns {Promise<BloodRequestsModel[]>} A list of all blood request records.
   * @throws {Error} If a database query fails.
   */
  async findAll() {
    const sql = `SELECT * FROM blood_requests ORDER BY "requestId" DESC`;
    const { rows } = await pool.query(sql);
    return rows.map(r => BloodRequestsModel.fromEntity(r));
  }

  /**
   * Retrieves a single blood request record by its unique ID.
   * @async
   * @param {number|string} id - The unique identifier of the blood request.
   * @returns {Promise<BloodRequestsModel|null>} The matching blood request record, or null if not found.
   * @throws {Error} If a database query fails.
   */
  async findById(id) {
    const sql = `SELECT * FROM blood_requests WHERE "requestId" = $1`;
    const { rows } = await pool.query(sql, [id]);
    return rows[0] ? BloodRequestsModel.fromEntity(rows[0]) : null;
  }

  /**
   * Creates a new blood request record in the database.
   * @async
   * @param {Object} data - The blood request data to insert.
   * @param {string} data.needed_blood_type - Requested blood type (e.g., "A", "B", "O", "AB").
   * @param {string} data.needed_rhesus - Rhesus factor ("+" or "-").
   * @param {number} data.units_needed - Number of blood units required.
   * @param {string} data.hospital_name - Name of the requesting hospital.
   * @param {string} data.hospital_address - Address of the requesting hospital.
   * @param {string} data.urgency - Urgency level ("High", "Medium", "Low").
   * @param {string} [data.status="pending"] - Current status of the request.
   * @param {string|Date} data.needed_before - Deadline date before which blood is needed.
   * @param {string|null} [data.notes=null] - Optional notes or comments.
   * @returns {Promise<BloodRequestsModel>} The newly created blood request.
   * @throws {Error} If insertion fails or required fields are missing.
   */
  async create(data) {
    const sql = `
      INSERT INTO blood_requests
      (needed_blood_type, needed_rhesus, units_needed, hospital_name,
       hospital_address, urgency, status, needed_before, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *;
    `;
    const params = [
      data.needed_blood_type,
      data.needed_rhesus,
      data.units_needed,
      data.hospital_name,
      data.hospital_address,
      data.urgency,
      data.status || "pending",
      data.needed_before,
      data.notes || null
    ];

    const { rows } = await pool.query(sql, params);
    return new BloodRequestsModel(rows[0]);
  }

  /**
   * Updates an existing blood request record by ID.
   * @async
   * @param {number|string} id - The ID of the blood request to update.
   * @param {Object} data - The updated blood request data.
   * @param {string} data.needed_blood_type - Updated blood type.
   * @param {string} data.needed_rhesus - Updated rhesus factor.
   * @param {number} data.units_needed - Updated number of blood units.
   * @param {string} data.hospital_name - Updated hospital name.
   * @param {string} data.hospital_address - Updated hospital address.
   * @param {string} data.urgency - Updated urgency level.
   * @param {string} data.status - Updated status ("pending", "fulfilled", etc.).
   * @param {string|Date} data.needed_before - Updated deadline date.
   * @param {string|null} [data.notes] - Updated notes.
   * @returns {Promise<BloodRequestsModel|null>} The updated record, or null if not found.
   * @throws {Error} If the update query fails.
   */
  async update(id, data) {
    const sql = `
      UPDATE blood_requests
      SET needed_blood_type=$1, needed_rhesus=$2, units_needed=$3,
          hospital_name=$4, hospital_address=$5, urgency=$6,
          status=$7, needed_before=$8, notes=$9
      WHERE "requestId"=$10
      RETURNING *;
    `;
    const params = [
      data.needed_blood_type,
      data.needed_rhesus,
      data.units_needed,
      data.hospital_name,
      data.hospital_address,
      data.urgency,
      data.status,
      data.needed_before,
      data.notes,
      id
    ];

    const { rows } = await pool.query(sql, params);
    return rows[0] ? BloodRequestsModel.fromEntity(rows[0]) : null;
  }

  /**
   * Deletes a blood request record by ID.
   * @async
   * @param {number|string} id - The ID of the blood request to delete.
   * @returns {Promise<boolean>} True if the record was deleted, false if no matching record was found.
   * @throws {Error} If the deletion query fails.
   */
  async delete(id) {
    const sql = `DELETE FROM blood_requests WHERE "requestId"=$1`;
    const { rowCount } = await pool.query(sql, [id]);
    return rowCount > 0;
  }
}
