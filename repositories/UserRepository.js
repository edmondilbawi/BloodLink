import { pool } from "../config/db.js";
import { UserModel } from "../models/UserModel.js";

/**
 * @class UserRepository
 * @classdesc Handles all database operations related to users.
 * Executes PostgreSQL queries through the connection pool and maps results to {@link UserModel}.
 */
export class UserRepository {
  /**
   * Creates a new user record in the database.
   * @async
   * @param {Object} data - The user data to insert.
   * @param {string} data.full_name - Full name of the user.
   * @param {string} data.email - User's email address.
   * @param {string} data.phone - User's contact phone number.
   * @param {string} data.password_hash - Hashed password for authentication.
   * @param {string} data.role - Role of the user (e.g., "donor", "recipient", "admin").
   * @param {string} data.home_address - User’s home address.
   * @param {string} data.blood_type - User’s blood type (e.g., "A", "B", "O", "AB").
   * @param {string} data.rhesus - Rhesus factor ("+" or "-").
   * @returns {Promise<UserModel>} The newly created user record.
   * @throws {Error} If the database insertion fails.
   */
  async create(data) {
    const sql = `
      INSERT INTO users (full_name, email, phone, password_hash, role, home_address, blood_type, rhesus)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      RETURNING *;
    `;

    const { rows } = await pool.query(sql, [
      data.full_name,
      data.email,
      data.phone,
      data.password_hash,
      data.role,
      data.home_address,
      data.blood_type,
      data.rhesus
    ]);

    return new UserModel(rows[0]);
  }

  /**
   * Updates an existing user record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the user to update.
   * @param {Object} data - The updated user data.
   * @param {string} data.full_name - Updated full name.
   * @param {string} data.email - Updated email address.
   * @param {string} data.phone - Updated phone number.
   * @param {string} data.password_hash - Updated password hash.
   * @param {string} data.role - Updated user role.
   * @param {string} data.home_address - Updated home address.
   * @param {string} data.blood_type - Updated blood type.
   * @param {string} data.rhesus - Updated rhesus factor.
   * @returns {Promise<UserModel|null>} The updated user record, or null if no record was found.
   * @throws {Error} If the update query fails.
   */
  async update(id, data) {
    const sql = `
      UPDATE users
      SET full_name=$1, email=$2, phone=$3, password_hash=$4,
          role=$5, home_address=$6, blood_type=$7, rhesus=$8
      WHERE "userId"=$9
      RETURNING *;
    `;

    const { rows } = await pool.query(sql, [
      data.full_name,
      data.email,
      data.phone,
      data.password_hash,
      data.role,
      data.home_address,
      data.blood_type,
      data.rhesus,
      id
    ]);

    return rows[0] ? new UserModel(rows[0]) : null;
  }

  /**
   * Retrieves all user records from the database.
   * @async
   * @returns {Promise<UserModel[]>} A list of all user records, ordered by newest first.
   * @throws {Error} If a database query fails.
   */
  async findAll() {
    const sql = `SELECT * FROM users ORDER BY "userId" DESC;`;
    const { rows } = await pool.query(sql);
    return rows.map(r => new UserModel(r));
  }

  /**
   * Retrieves a user record by its ID.
   * @async
   * @param {number|string} id - The unique identifier of the user.
   * @returns {Promise<UserModel|null>} The matching user record, or null if not found.
   * @throws {Error} If a database query fails.
   */
  async findById(id) {
    const sql = `SELECT * FROM users WHERE "userId"=$1;`;
    const { rows } = await pool.query(sql, [id]);
    return rows[0] ? new UserModel(rows[0]) : null;
  }

  /**
   * Retrieves a user record by email address.
   * @async
   * @param {string} email - User email to search for.
   * @returns {Promise<UserModel|null>} Matching user or null if not found.
   */
  async findByEmail(email) {
    const sql = `SELECT * FROM users WHERE email=$1 LIMIT 1;`;
    const { rows } = await pool.query(sql, [email]);
    return rows[0] ? new UserModel(rows[0]) : null;
  }

  /**
   * Deletes a user record by its ID.
   * @async
   * @param {number|string} id - The ID of the user record to delete.
   * @returns {Promise<boolean>} True if the record was deleted, false if no matching record was found.
   * @throws {Error} If the deletion query fails.
   */
  async delete(id) {
    const { rowCount } = await pool.query(`DELETE FROM users WHERE "userId"=$1;`, [id]);
    return rowCount > 0;
  }
}
