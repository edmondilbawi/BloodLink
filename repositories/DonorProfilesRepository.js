import { pool } from "../config/db.js";
import { DonorProfilesModel } from "../models/DonorProfilesModel.js";

/**
 * @class DonorProfilesRepository
 * @classdesc Handles all database operations related to donor profiles.
 * Executes PostgreSQL queries through the connection pool and maps results to {@link DonorProfilesModel}.
 */
export class DonorProfilesRepository {
  /**
   * Creates a new donor profile record in the database.
   * @async
   * @param {Object} data - The donor profile data to insert.
   * @param {string|Date} data.date_of_birth - Donor’s date of birth.
   * @param {boolean} data.is_verified - Indicates whether the donor profile is verified.
   * @param {string} data.availability_status - Donor’s current availability status (e.g., "Available", "Unavailable").
   * @param {string|Date|null} [data.unavailable_until=null] - Date until which the donor is unavailable.
   * @param {string|Date|null} [data.last_donation_at=null] - Timestamp of the donor’s last donation.
   * @param {string|Date|null} [data.cooldown_ends_at=null] - Date when the donor’s cooldown period ends.
   * @param {number} data.radius_km - The maximum donation radius in kilometers.
   * @param {string|Date|null} [data.dnd_until=null] - "Do Not Disturb" end date, if applicable.
   * @returns {Promise<DonorProfilesModel>} The newly created donor profile record.
   * @throws {Error} If the database insertion fails.
   */
  async create(data) {
    const sql = `
      INSERT INTO donor_profiles (
        "userId", "date_of_birth", blood_type, rhesus, "is_verified", "availability_status", eligibility,
        "unavailable_until", "last_donation_at", "cooldown_ends_at",
        "radius_km", "dnd_until"
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      RETURNING *;
    `;
    const values = [
      data.userId || null,
      data.date_of_birth,
      data.blood_type,
      data.rhesus,
      data.is_verified,
      data.availability_status,
      data.eligibility,
      data.unavailable_until,
      data.last_donation_at,
      data.cooldown_ends_at,
      data.radius_km,
      data.dnd_until
    ];

    const { rows } = await pool.query(sql, values);
    return new DonorProfilesModel(rows[0]);
  }

  /**
   * Updates an existing donor profile record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the donor profile to update.
   * @param {Object} data - The updated donor profile data.
   * @param {string|Date} data.date_of_birth - Updated date of birth.
   * @param {boolean} data.is_verified - Updated verification status.
   * @param {string} data.availability_status - Updated availability status.
   * @param {string|Date|null} [data.unavailable_until] - Updated unavailability period.
   * @param {string|Date|null} [data.last_donation_at] - Updated timestamp of last donation.
   * @param {string|Date|null} [data.cooldown_ends_at] - Updated cooldown end date.
   * @param {number} data.radius_km - Updated donation radius (km).
   * @param {string|Date|null} [data.dnd_until] - Updated "Do Not Disturb" end date.
   * @returns {Promise<DonorProfilesModel|null>} The updated donor profile, or null if not found.
   * @throws {Error} If the update query fails.
   */
  async update(id, data) {
    const sql = `
      UPDATE donor_profiles
      SET "date_of_birth"=$1, blood_type=$2, rhesus=$3, "is_verified"=$4,
          "availability_status"=$5, eligibility=$6, "unavailable_until"=$7,
          "last_donation_at"=$8, "cooldown_ends_at"=$9, "radius_km"=$10, "dnd_until"=$11
      WHERE "donorId"=$12
      RETURNING *;
    `;
    const { rows } = await pool.query(sql, [
      data.date_of_birth,
      data.blood_type,
      data.rhesus,
      data.is_verified,
      data.availability_status,
      data.eligibility,
      data.unavailable_until,
      data.last_donation_at,
      data.cooldown_ends_at,
      data.radius_km,
      data.dnd_until,
      id
    ]);
    return rows[0] ? new DonorProfilesModel(rows[0]) : null;
  }

  /**
   * Retrieves all donor profile records from the database.
   * @async
   * @returns {Promise<DonorProfilesModel[]>} A list of all donor profiles, ordered by newest first.
   * @throws {Error} If a database query fails.
   */
  async findAll() {
    const { rows } = await pool.query(`SELECT * FROM donor_profiles ORDER BY "donorId" DESC;`);
    return rows.map((r) => new DonorProfilesModel(r));
  }

  /**
   * Retrieves a donor profile record by its ID.
   * @async
   * @param {number|string} id - The unique identifier of the donor profile.
   * @returns {Promise<DonorProfilesModel|null>} The matching donor profile record, or null if not found.
   * @throws {Error} If a database query fails.
   */
  async findById(id) {
    const { rows } = await pool.query(`SELECT * FROM donor_profiles WHERE "donorId" = $1;`, [id]);
    return rows[0] ? new DonorProfilesModel(rows[0]) : null;
  }

  async findByUserId(userId) {
    const { rows } = await pool.query(`SELECT * FROM donor_profiles WHERE "userId" = $1;`, [userId]);
    return rows[0] ? new DonorProfilesModel(rows[0]) : null;
  }

  async saveRegistration(userId, data) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE users
         SET role='donor', phone=$1, home_address=$2, blood_type=$3, rhesus=$4
         WHERE "userId"=$5`,
        [data.phone, data.location, data.blood_type, data.rhesus, userId]
      );
      const { rows } = await client.query(
        `INSERT INTO donor_profiles
           ("userId", blood_type, rhesus, availability_status, location, eligibility, last_donation_at, cooldown_ends_at, radius_km)
         VALUES ($1, $2, $3, 'Available', $4, TRUE, $5, $6, 25)
         ON CONFLICT ("userId") DO UPDATE SET
           blood_type=EXCLUDED.blood_type,
           rhesus=EXCLUDED.rhesus,
           availability_status=EXCLUDED.availability_status,
           location=EXCLUDED.location,
           eligibility=EXCLUDED.eligibility,
           last_donation_at=EXCLUDED.last_donation_at,
           cooldown_ends_at=EXCLUDED.cooldown_ends_at
         RETURNING *`,
        [userId, data.blood_type, data.rhesus, data.location, data.last_donation_at, data.cooldown_ends_at]
      );
      await client.query("COMMIT");
      return new DonorProfilesModel(rows[0]);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Deletes a donor profile record by its ID.
   * @async
   * @param {number|string} id - The ID of the donor profile record to delete.
   * @returns {Promise<boolean>} True if the record was deleted, false if no matching record was found.
   * @throws {Error} If the deletion query fails.
   */
  async delete(id) {
    const { rowCount } = await pool.query(`DELETE FROM donor_profiles WHERE "donorId"=$1;`, [id]);
    return rowCount > 0;
  }
}
