import { pool } from "../config/db.js";
import { DonorPledgesModel } from "../models/DonorPledgesModel.js";

/**
 * @class DonorPledgesRepository
 * @classdesc Handles all database operations related to donor pledges.
 * Executes PostgreSQL queries through the connection pool and maps results to {@link DonorPledgesModel}.
 */
export class DonorPledgesRepository {
  /**
   * Creates a new donor pledge record in the database.
   * @async
   * @param {Object} data - The donor pledge data to insert.
   * @param {string} data.pledge_status - Current status of the pledge (e.g., "Pending", "Accepted", "Cancelled").
   * @param {number} data.pledged_units - Number of blood units pledged by the donor.
   * @param {string|null} [data.message=null] - Optional donor message or comment.
   * @returns {Promise<DonorPledgesModel>} The newly created donor pledge record.
   * @throws {Error} If the database insertion fails.
   */
  async create(data) {
    const sql = `
      INSERT INTO donor_pledges ("pledge_status", "pledged_units", "message")
      VALUES ($1,$2,$3)
      RETURNING *;
    `;
    const { rows } = await pool.query(sql, [
      data.pledge_status,
      data.pledged_units,
      data.message
    ]);
    return new DonorPledgesModel(rows[0]);
  }

  /**
   * Updates an existing donor pledge record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the donor pledge to update.
   * @param {Object} data - The updated pledge data.
   * @param {string} data.pledge_status - Updated status of the pledge.
   * @param {number} data.pledged_units - Updated number of pledged blood units.
   * @param {string|null} [data.message=null] - Updated donor message or note.
   * @returns {Promise<DonorPledgesModel|null>} The updated donor pledge record, or null if not found.
   * @throws {Error} If the update query fails.
   */
  async update(id, data) {
    const sql = `
      UPDATE donor_pledges
      SET "pledge_status"=$1, "pledged_units"=$2, "message"=$3,
          "updated_at"=CURRENT_TIMESTAMP
      WHERE "pledgeId"=$4
      RETURNING *;
    `;
    const { rows } = await pool.query(sql, [
      data.pledge_status,
      data.pledged_units,
      data.message,
      id
    ]);
    return rows[0] ? new DonorPledgesModel(rows[0]) : null;
  }

  /**
   * Retrieves all donor pledge records from the database.
   * @async
   * @returns {Promise<DonorPledgesModel[]>} A list of all donor pledge records, ordered by newest first.
   * @throws {Error} If a database query fails.
   */
  async findAll() {
    const { rows } = await pool.query(`SELECT * FROM donor_pledges ORDER BY "pledgeId" DESC`);
    return rows.map(r => new DonorPledgesModel(r));
  }

  /**
   * Retrieves a donor pledge record by its ID.
   * @async
   * @param {number|string} id - The unique identifier of the donor pledge.
   * @returns {Promise<DonorPledgesModel|null>} The matching donor pledge record, or null if not found.
   * @throws {Error} If a database query fails.
   */
  async findById(id) {
    const { rows } = await pool.query(`SELECT * FROM donor_pledges WHERE "pledgeId"=$1`, [id]);
    return rows[0] ? new DonorPledgesModel(rows[0]) : null;
  }

  /**
   * Deletes a donor pledge record by its ID.
   * @async
   * @param {number|string} id - The ID of the donor pledge record to delete.
   * @returns {Promise<boolean>} True if the record was deleted, false if no matching record was found.
   * @throws {Error} If the deletion query fails.
   */
  async delete(id) {
    const { rowCount } = await pool.query(`DELETE FROM donor_pledges WHERE "pledgeId"=$1`, [id]);
    return rowCount > 0;
  }
}
