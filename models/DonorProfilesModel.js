/**
 * @class DonorProfilesModel
 * @classdesc Represents a donor's profile in the blood donation system.
 * Provides structured mapping for donor-related data such as verification, availability, and donation history.
 */
export class DonorProfilesModel {
  /**
   * Creates an instance of DonorProfilesModel.
   * @param {Object} entity - The raw donor profile entity data.
   * @param {number|string|null} [entity.donorId=null] - Unique identifier for the donor profile.
   * @param {string|Date} entity.date_of_birth - Donor’s date of birth (used for eligibility validation).
   * @param {boolean} [entity.is_verified=false] - Indicates if the donor’s identity and information have been verified.
   * @param {string} entity.availability_status - Current donor availability (e.g., "Available", "Unavailable", "Busy").
   * @param {string|Date|null} [entity.unavailable_until=null] - Date until which the donor is unavailable.
   * @param {string|Date|null} [entity.last_donation_at=null] - Timestamp of the donor’s last blood donation.
   * @param {string|Date|null} [entity.cooldown_ends_at=null] - Date when the donor’s post-donation cooldown period ends.
   * @param {number} entity.radius_km - The radius (in kilometers) within which the donor is willing to donate.
   * @param {string|Date|null} [entity.dnd_until=null] - "Do Not Disturb" period end date, if applicable.
   */
  constructor({
    donorId = null,
    userId = null,
    date_of_birth,
    blood_type = null,
    rhesus = null,
    is_verified = false,
    availability_status,
    unavailable_until = null,
    last_donation_at = null,
    cooldown_ends_at = null,
    radius_km,
    dnd_until = null,
    location = null,
    eligibility = false
  }) {
    /** @type {number|string|null} */
    this.donorId = donorId;

    this.userId = userId;

    /** @type {string|Date} */
    this.date_of_birth = date_of_birth;
    this.blood_type = blood_type;
    this.rhesus = rhesus;

    /** @type {boolean} */
    this.is_verified = is_verified;

    /** @type {string} */
    this.availability_status = availability_status;

    /** @type {string|Date|null} */
    this.unavailable_until = unavailable_until;

    /** @type {string|Date|null} */
    this.last_donation_at = last_donation_at;

    /** @type {string|Date|null} */
    this.cooldown_ends_at = cooldown_ends_at;

    /** @type {number} */
    this.radius_km = radius_km;

    /** @type {string|Date|null} */
    this.dnd_until = dnd_until;

    this.location = location;

    this.eligibility = eligibility;
  }

  /**
   * Converts a raw entity object into a DonorProfilesModel instance.
   * @static
   * @param {Object} entity - The raw database entity representing a donor profile.
   * @returns {DonorProfilesModel} A new instance of DonorProfilesModel.
   */
  static fromEntity(entity) {
    return new DonorProfilesModel(entity);
  }
}
