import { pool } from "../config/db.js";
import { DonationsModel } from "../models/DonationsModel.js";

/**
 * @class DonationsRepository
 * @classdesc Handles all database operations related to blood donations.
 * Executes PostgreSQL queries through the connection pool and maps results to {@link DonationsModel}.
 */
export class DonationsRepository {
  /**
   * Creates a new donation record in the database.
   * @async
   * @param {Object} data - The donation data to insert.
   * @param {number} data.units_donated - Number of blood units donated.
   * @param {string} data.outcome - Outcome or status of the donation (e.g., "Accepted", "Rejected", "Pending").
   * @param {boolean} data.confirmed_by_requester - Indicates whether the donation was confirmed by the requester.
   * @returns {Promise<DonationsModel>} The newly created donation record.
   * @throws {Error} If the database insertion fails.
   */
  async create(data) {
    const sql = `
      INSERT INTO donations ("units_donated", "outcome", "confirmed_by_requester")
      VALUES ($1,$2,$3)
      RETURNING *;
    `;
    const { rows } = await pool.query(sql, [
      data.units_donated,
      data.outcome,
      data.confirmed_by_requester
    ]);

    return new DonationsModel(rows[0]);
  }

  /**
   * Updates an existing donation record by its ID.
   * @async
   * @param {number|string} id - The unique identifier of the donation to update.
   * @param {Object} data - The updated donation data.
   * @param {number} data.units_donated - Updated number of donated blood units.
   * @param {string} data.outcome - Updated donation outcome or status.
   * @param {boolean} data.confirmed_by_requester - Updated confirmation status by the requester.
   * @returns {Promise<DonationsModel|null>} The updated donation record, or null if not found.
   * @throws {Error} If the update query fails.
   */
  async update(id, data) {
    const sql = `
      UPDATE donations
      SET "units_donated"=$1, "outcome"=$2, "confirmed_by_requester"=$3
      WHERE "donationId"=$4
      RETURNING *;
    `;
    const { rows } = await pool.query(sql, [
      data.units_donated,
      data.outcome,
      data.confirmed_by_requester,
      id
    ]);

    return rows[0] ? new DonationsModel(rows[0]) : null;
  }

  /**
   * Retrieves all donation records from the database.
   * @async
   * @returns {Promise<DonationsModel[]>} A list of all donation records, ordered by newest first.
   * @throws {Error} If a database query fails.
   */
  async findAll() {
    const { rows } = await pool.query(`SELECT * FROM donations ORDER BY "donationId" DESC`);
    return rows.map(r => new DonationsModel(r));
  }

  /**
   * Retrieves a single donation record by its ID.
   * @async
   * @param {number|string} id - The unique identifier of the donation.
   * @returns {Promise<DonationsModel|null>} The matching donation record, or null if not found.
   * @throws {Error} If a database query fails.
   */
  async findById(id) {
    const { rows } = await pool.query(`SELECT * FROM donations WHERE "donationId"=$1`, [id]);
    return rows[0] ? new DonationsModel(rows[0]) : null;
  }

  /**
   * Deletes a donation record by its ID.
   * @async
   * @param {number|string} id - The ID of the donation record to delete.
   * @returns {Promise<boolean>} True if the record was deleted, false if no matching record was found.
   * @throws {Error} If the deletion query fails.
   */
  async delete(id) {
    const { rowCount } = await pool.query(`DELETE FROM donations WHERE "donationId"=$1`, [id]);
    return rowCount > 0;
  }
}
