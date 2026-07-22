/**
 * @class DonationsModel
 * @classdesc Represents a blood donation record.
 * This model provides a structured representation of donation data retrieved from or sent to the database.
 */
export class DonationsModel {
  /**
   * Creates an instance of DonationsModel.
   * @param {Object} entity - The raw donation entity data.
   * @param {number|string|null} [entity.donationId=null] - Unique identifier for the donation record.
   * @param {number} entity.units_donated - Number of blood units donated.
   * @param {string} entity.outcome - Outcome or status of the donation (e.g., "Accepted", "Rejected", "Pending").
   * @param {boolean} [entity.confirmed_by_requester=false] - Whether the donation has been confirmed by the requester.
   * @param {string|Date|null} [entity.created_at=null] - Timestamp of when the donation was created or recorded.
   */
  constructor({
    donationId = null,
    units_donated,
    outcome,
    confirmed_by_requester = false,
    created_at = null
  }) {
    /** @type {number|string|null} */
    this.donationId = donationId;

    /** @type {number} */
    this.units_donated = units_donated;

    /** @type {string} */
    this.outcome = outcome;

    /** @type {boolean} */
    this.confirmed_by_requester = confirmed_by_requester;

    /** @type {string|Date|null} */
    this.created_at = created_at;
  }

  /**
   * Converts a raw entity object into a DonationsModel instance.
   * @static
   * @param {Object} entity - The raw database entity representing a donation.
   * @returns {DonationsModel} A new instance of DonationsModel.
   */
  static fromEntity(entity) {
    return new DonationsModel(entity);
  }
}
