import { DonorProfilesModel } from "../models/DonorProfilesModel.js";

/**
 * @class DonorProfilesService
 * @classdesc Service layer for managing donor profile operations.
 * Handles validation, business logic, and entity transformations
 * between the controller and {@link DonorProfilesRepository}.
 */
export class DonorProfilesService {
  /**
   * Creates an instance of DonorProfilesService.
   * @param {import("../repositories/DonorProfilesRepository.js").DonorProfilesRepository} repo
   * The repository instance responsible for donor profile database interactions.
   */
  constructor(repo) {
    /** @private */
    this.repo = repo;
  }

  /**
   * Retrieves all donor profile records.
   * @async
   * @returns {Promise<DonorProfilesModel[]>} A list of all donor profiles.
   * @throws {Error} If the database query fails.
   */
  async listProfiles() {
    try {
      const profiles = await this.repo.findAll();
      return profiles.map((p) => DonorProfilesModel.fromEntity(p));
    } catch (error) {
      throw new Error(`Failed to list donor profiles: ${error.message}`);
    }
  }

  /**
   * Retrieves a specific donor profile by ID.
   * @async
   * @param {number|string} id - The unique identifier of the donor profile.
   * @returns {Promise<DonorProfilesModel|null>} The donor profile record, or null if not found.
   * @throws {Error} If the ID is invalid or the query fails.
   */
  async getProfile(id) {
    try {
      if (!id || isNaN(id)) throw new Error("Invalid donor ID");
      const profile = await this.repo.findById(id);
      return profile ? DonorProfilesModel.fromEntity(profile) : null;
    } catch (error) {
      throw new Error(`Failed to get donor profile: ${error.message}`);
    }
  }

  /**
   * Creates a new donor profile record.
   * @async
   * @param {Object} data - The donor profile data to create.
   * @param {string|Date} data.date_of_birth - Donor’s date of birth.
   * @param {boolean} [data.is_verified=false] - Indicates whether the profile is verified.
   * @param {string} data.availability_status - Current availability (e.g., "Available", "Unavailable").
   * @param {string|Date|null} [data.unavailable_until=null] - Date until which the donor is unavailable.
   * @param {string|Date|null} [data.last_donation_at=null] - Timestamp of last donation.
   * @param {string|Date|null} [data.cooldown_ends_at=null] - Date when cooldown ends.
   * @param {number} data.radius_km - The radius (in kilometers) within which the donor is willing to donate.
   * @param {string|Date|null} [data.dnd_until=null] - “Do Not Disturb” end date, if applicable.
   * @returns {Promise<DonorProfilesModel>} The newly created donor profile record.
   * @throws {Error} If required fields are missing or database insertion fails.
   */
  async createProfile(data) {
    try {
      if (!data || !data.date_of_birth || data.radius_km === undefined) {
        throw new Error("Missing required fields: date_of_birth, radius_km");
      }
      const profile = await this.repo.create(data);
      return DonorProfilesModel.fromEntity(profile);
    } catch (error) {
      throw new Error(`Failed to create donor profile: ${error.message}`);
    }
  }

  /**
   * Updates an existing donor profile by ID.
   * @async
   * @param {number|string} id - The unique identifier of the donor profile to update.
   * @param {Object} data - The updated donor profile data.
   * @returns {Promise<DonorProfilesModel|null>} The updated donor profile, or null if not found.
   * @throws {Error} If the ID is invalid, no data is provided, or the update fails.
   */
  async updateProfile(id, data) {
    try {
      if (!id || isNaN(id)) throw new Error("Invalid donor ID");
      if (!data || Object.keys(data).length === 0)
        throw new Error("No data provided for update");
      const updated = await this.repo.update(id, data);
      return updated ? DonorProfilesModel.fromEntity(updated) : null;
    } catch (error) {
      throw new Error(`Failed to update donor profile: ${error.message}`);
    }
  }

  /**
   * Deletes a donor profile record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the donor profile to delete.
   * @returns {Promise<boolean>} True if the record was deleted, false otherwise.
   * @throws {Error} If the ID is invalid or the delete operation fails.
   */
  async deleteProfile(id) {
    try {
      if (!id || isNaN(id)) throw new Error("Invalid donor ID");
      return await this.repo.delete(id);
    } catch (error) {
      throw new Error(`Failed to delete donor profile: ${error.message}`);
    }
  }
}
