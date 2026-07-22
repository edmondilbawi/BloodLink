/**
 * @class UserModel
 * @classdesc Represents a user in the BloodLink system.
 * This model maps raw user entity data into a standardized format used across the application.
 */
export class UserModel {
  /**
   * Creates an instance of UserModel.
   * @param {Object} entity - The raw user entity data.
   * @param {number|string|null} [entity.userId=null] - Unique identifier for the user.
   * @param {string} entity.full_name - Full name of the user.
   * @param {string} entity.email - User's email address, used for login and communication.
   * @param {string} entity.phone - User’s contact phone number.
   * @param {string} entity.password_hash - Hashed password stored securely in the database.
   * @param {string} entity.role - Role of the user (e.g., "donor", "recipient", "admin").
   * @param {string} entity.home_address - User’s home address.
   * @param {string} entity.blood_type - User’s blood type (e.g., "A", "B", "AB", "O").
   * @param {string} entity.rhesus - User’s Rhesus factor ("+" or "-").
   * @param {string|Date|null} [entity.created_at=null] - Timestamp of when the user account was created.
   */
  constructor({
    userId = null,
    full_name,
    email,
    phone,
    password_hash,
    role,
    home_address,
    blood_type,
    rhesus,
    created_at = null
  }) {
    /** @type {number|string|null} */
    this.userId = userId;

    /** @type {string} */
    this.full_name = full_name;

    /** @type {string} */
    this.email = email;

    /** @type {string} */
    this.phone = phone;

    /** @type {string} */
    this.password_hash = password_hash;

    /** @type {string} */
    this.role = role;

    /** @type {string} */
    this.home_address = home_address;

    /** @type {string} */
    this.blood_type = blood_type;

    /** @type {string} */
    this.rhesus = rhesus;

    /** @type {string|Date|null} */
    this.created_at = created_at;
  }

  /**
   * Converts a raw database entity into a UserModel instance.
   * @static
   * @param {Object} entity - The raw database entity representing a user.
   * @returns {UserModel} A new instance of UserModel populated with entity data.
   */
  static fromEntity(entity) {
    return new UserModel(entity);
  }

  /**
   * Returns the public representation used by JSON responses. Authentication
   * secrets deliberately remain available only to server-side login code.
   */
  toSafeObject() {
    return {
      userId: this.userId,
      full_name: this.full_name,
      email: this.email,
      phone: this.phone,
      role: this.role,
      home_address: this.home_address,
      blood_type: this.blood_type,
      rhesus: this.rhesus,
      created_at: this.created_at
    };
  }

  toJSON() {
    return this.toSafeObject();
  }
}
