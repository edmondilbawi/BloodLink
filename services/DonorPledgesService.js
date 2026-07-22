import { DonorPledgesModel } from "../models/DonorPledgesModel.js";

/**
 * @class DonorPledgesService
 * @classdesc Service layer responsible for handling business logic and validation
 * related to donor pledges. Acts as a bridge between the controller layer and
 * the {@link DonorPledgesRepository} for CRUD operations.
 */
export class DonorPledgesService {
  /**
   * Creates an instance of DonorPledgesService.
   * @param {import("../repositories/DonorPledgesRepository.js").DonorPledgesRepository} repo
   * The repository instance responsible for donor pledge database operations.
   */
  constructor(repo) {
    /** @private */
    this.repo = repo;
  }

  /**
   * Retrieves all donor pledge records.
   * @async
   * @returns {Promise<DonorPledgesModel[]>} A list of all donor pledges.
   * @throws {Error} If a database query fails.
   */
  async listPledges() {
    return this.repo.findAll();
  }

  /**
   * Retrieves a specific donor pledge record by its unique ID.
   * @async
   * @param {number|string} id - The unique identifier of the donor pledge.
   * @returns {Promise<DonorPledgesModel|null>} The donor pledge record, or null if not found.
   * @throws {Error} If the ID is invalid or the query fails.
   */
  async getPledge(id) {
    if (!id || isNaN(id)) throw new Error("Invalid pledge ID");
    return this.repo.findById(id);
  }

  /**
   * Creates a new donor pledge record.
   * @async
   * @param {Object} data - The data used to create a new donor pledge.
   * @param {string} data.pledge_status - Status of the pledge (e.g., "Pending", "Accepted", "Cancelled").
   * @param {number} data.pledged_units - Number of blood units pledged by the donor.
   * @param {string|null} [data.message=null] - Optional donor message or comment.
   * @returns {Promise<DonorPledgesModel>} The newly created donor pledge record.
   * @throws {Error} If required fields are missing or the repository operation fails.
   */
  async createPledge(data) {
    if (!data.pledge_status || data.pledged_units == null) {
      throw new Error("Missing required fields: pledge_status, pledged_units");
    }
    return this.repo.create(data);
  }

  /**
   * Updates an existing donor pledge record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the donor pledge to update.
   * @param {Object} data - The updated donor pledge data.
   * @param {string} [data.pledge_status] - Updated pledge status.
   * @param {number} [data.pledged_units] - Updated number of pledged blood units.
   * @param {string|null} [data.message] - Updated donor message or note.
   * @returns {Promise<DonorPledgesModel|null>} The updated donor pledge record, or null if not found.
   * @throws {Error} If the ID is invalid or the repository update fails.
   */
  async updatePledge(id, data) {
    if (!id || isNaN(id)) throw new Error("Invalid pledge ID");
    return this.repo.update(id, data);
  }

  /**
   * Deletes a donor pledge record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the donor pledge to delete.
   * @returns {Promise<boolean>} True if the record was deleted, false if not found.
   * @throws {Error} If the ID is invalid or the repository delete operation fails.
   */
  async deletePledge(id) {
    if (!id || isNaN(id)) throw new Error("Invalid pledge ID");
    return this.repo.delete(id);
  }
}
