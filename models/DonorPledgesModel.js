/**
 * @class DonorPledgesModel
 * @classdesc Represents a donor pledge record.
 * This model defines the structure and data mapping for donor pledges in the system.
 */
export class DonorPledgesModel {
  /**
   * Creates an instance of DonorPledgesModel.
   * @param {Object} entity - The raw donor pledge entity data.
   * @param {number|string|null} [entity.pledgeId=null] - Unique identifier for the donor pledge.
   * @param {string} entity.pledge_status - Current status of the pledge (e.g., "Pending", "Accepted", "Cancelled").
   * @param {number} entity.pledged_units - Number of blood units pledged by the donor.
   * @param {string|null} [entity.message=null] - Optional message or note from the donor.
   * @param {string|Date|null} [entity.created_at=null] - Timestamp of when the pledge was created.
   * @param {string|Date|null} [entity.updated_at=null] - Timestamp of the last update to the pledge.
   */
  constructor({
    pledgeId = null,
    pledge_status,
    pledged_units,
    message = null,
    created_at = null,
    updated_at = null
  }) {
    /** @type {number|string|null} */
    this.pledgeId = pledgeId;

    /** @type {string} */
    this.pledge_status = pledge_status;

    /** @type {number} */
    this.pledged_units = pledged_units;

    /** @type {string|null} */
    this.message = message;

    /** @type {string|Date|null} */
    this.created_at = created_at;

    /** @type {string|Date|null} */
    this.updated_at = updated_at;
  }

  /**
   * Converts a raw entity object into a DonorPledgesModel instance.
   * @static
   * @param {Object} entity - The raw database entity representing a donor pledge.
   * @returns {DonorPledgesModel} A new instance of DonorPledgesModel.
   */
  static fromEntity(entity) {
    return new DonorPledgesModel(entity);
  }
}
