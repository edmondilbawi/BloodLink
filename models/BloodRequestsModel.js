/**
 * @class BloodRequestsModel
 * @classdesc Represents a single blood request record.
 * This model maps raw database or service entities into a consistent application-level object.
 */
export class BloodRequestsModel {
  /**
   * Creates an instance of BloodRequestsModel.
   * @param {Object} entity - The raw blood request entity retrieved from the database.
   * @param {number|string} entity.requestId - Unique identifier for the blood request.
   * @param {string} entity.needed_blood_type - Requested blood type (e.g., "A", "B", "O", "AB").
   * @param {string} entity.needed_rhesus - Rhesus factor of the requested blood ("+" or "-").
   * @param {number} entity.units_needed - Number of blood units required.
   * @param {string} entity.hospital_name - Name of the hospital requesting the blood.
   * @param {string} entity.hospital_address - Address of the hospital.
   * @param {string} entity.urgency - Urgency level (e.g., "High", "Medium", "Low").
   * @param {string} entity.status - Current status of the request (e.g., "Pending", "Fulfilled", "Cancelled").
   * @param {string|Date} entity.needed_before - Deadline or required date before which the blood is needed.
   * @param {string} [entity.notes] - Additional comments or special instructions.
   * @param {string|Date} [entity.created_at] - Timestamp of when the request was created.
   */
  constructor(entity) {
    /** @type {number|string} */
    this.requestId = entity.requestId;
    /** @type {string} */
    this.needed_blood_type = entity.needed_blood_type;
    /** @type {string} */
    this.needed_rhesus = entity.needed_rhesus;
    /** @type {number} */
    this.units_needed = entity.units_needed;
    /** @type {string} */
    this.hospital_name = entity.hospital_name;
    /** @type {string} */
    this.hospital_address = entity.hospital_address;
    /** @type {string} */
    this.urgency = entity.urgency;
    /** @type {string} */
    this.status = entity.status;
    /** @type {string|Date} */
    this.needed_before = entity.needed_before;
    /** @type {string|undefined} */
    this.notes = entity.notes;
    /** @type {string|Date|undefined} */
    this.created_at = entity.created_at;
  }

  /**
   * Creates a new BloodRequestsModel instance from a raw entity.
   * @static
   * @param {Object} entity - Raw blood request entity object.
   * @returns {BloodRequestsModel} A new instance of BloodRequestsModel.
   */
  static fromEntity(entity) {
    return new BloodRequestsModel(entity);
  }
}
