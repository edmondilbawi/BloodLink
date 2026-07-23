import { UserModel } from "../models/UserModel.js";
import { hashPassword } from "../utils/passwords.js";

/**
 * @class UserService
 * @classdesc Service layer responsible for user management logic.
 * Acts as an intermediary between controllers and the {@link UserRepository},
 * handling data transformations and CRUD operations for user records.
 */
export class UserService {
  /**
   * Creates an instance of UserService.
   * @param {import("../repositories/UserRepository.js").UserRepository} userRepository
   * The repository instance responsible for user-related database operations.
   */
  constructor(userRepository) {
    /** @private */
    this.userRepository = userRepository;
  }

  /**
   * Retrieves all user records from the database.
   * @async
   * @returns {Promise<UserModel[]>} A list of all user records.
   * @throws {Error} If a database query fails.
   */
  async listUsers() {
    return (await this.userRepository.findAll())
      .map(user => UserModel.fromEntity(user));
  }

  /**
   * Retrieves a specific user record by its unique ID.
   * @async
   * @param {number|string} id - The unique identifier of the user.
   * @returns {Promise<UserModel|null>} The user record, or null if not found.
   * @throws {Error} If the repository query fails.
   */
  async getUser(id) {
    return await this.userRepository.findById(id);
  }

  /**
   * Creates a new user record.
   * @async
   * @param {Object} data - The user data for creating a new record.
   * @param {string} data.full_name - Full name of the user.
   * @param {string} data.email - User’s email address (must be unique).
   * @param {string} data.phone - User’s phone number.
   * @param {string} data.password - Plaintext password, hashed before repository storage.
   * @param {string} data.role - Role assigned to the user (e.g., "patient", "donor", "admin").
   * @param {string} data.home_address - User’s home address.
   * @param {("A"|"B"|"AB"|"O")} data.blood_type - User’s blood type.
   * @param {("+"|"-")} data.rhesus - User’s rhesus factor.
   * @returns {Promise<UserModel>} The newly created user record.
   * @throws {Error} If the repository create operation fails.
   */
  async createUser(data) {
    const { password, ...userData } = data;
    return await this.userRepository.create({
      ...userData,
      password_hash: hashPassword(password)
    });
  }

  /**
   * Updates an existing user record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the user to update.
   * @param {Object} data - The updated user information.
   * @param {string} [data.full_name] - Updated full name.
   * @param {string} [data.email] - Updated email address.
   * @param {string} [data.phone] - Updated phone number.
   * @param {string} data.password - Updated plaintext password, hashed before repository storage.
   * @param {string} [data.role] - Updated role.
   * @param {string} [data.home_address] - Updated home address.
   * @param {("A"|"B"|"AB"|"O")} [data.blood_type] - Updated blood type.
   * @param {("+"|"-")} [data.rhesus] - Updated rhesus factor.
   * @returns {Promise<UserModel|null>} The updated user record, or null if not found.
   * @throws {Error} If the repository update operation fails.
   */
  async updateUser(id, data) {
    const { password, ...userData } = data;
    return await this.userRepository.update(id, {
      ...userData,
      password_hash: hashPassword(password)
    });
  }

  /**
   * Deletes a user record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the user to delete.
   * @returns {Promise<boolean>} True if the user was deleted, false otherwise.
   * @throws {Error} If the repository delete operation fails.
   */
  async deleteUser(id) {
    return await this.userRepository.delete(id);
  }
}
