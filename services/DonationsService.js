import { DonationsModel } from "../models/DonationsModel.js";
import { HttpError } from "../errors/HttpError.js";
import { BLOOD_TYPES, RHESUS_FACTORS, normalizeBloodType, normalizeRhesus } from "./utils/bloodMatching.js";

/**
 * @class DonationsService
 * @classdesc Service layer responsible for handling business logic and validation
 * for donation operations. It bridges the {@link DonationsController} and
 * {@link DonationsRepository} layers, performing validation before data access.
 */
export class DonationsService {
  /**
   * Creates an instance of DonationsService.
   * @param {import("../repositories/DonationsRepository.js").DonationsRepository} repo
   * The repository instance for database operations.
   */
  constructor(repo, options = {}) {
    /** @private */
    this.repo = repo;
    /** @private */
    this.bloodRequestsRepository = options.bloodRequestsRepository || null;
    /** @private */
    this.bloodRequestsService = options.bloodRequestsService || null;
  }

  /**
   * Valid donation outcomes.
   * @private
   */
  get _supportedOutcomes() {
    return ["Pending", "Accepted", "Rejected", "Cancelled"];
  }

  /**
   * Ensures donation payloads meet domain requirements.
   * @private
   * @param {Object} payload - Raw donation data.
   */
  _validatePayload(payload) {
    if (!Number.isInteger(Number(payload.units_donated)) || Number(payload.units_donated) <= 0) {
      throw new HttpError(400, "units_donated must be a positive integer");
    }
    if (Number(payload.units_donated) > 2) {
      throw new HttpError(400, "A single donation cannot exceed two units");
    }
    if (!payload.outcome || !this._supportedOutcomes.includes(payload.outcome)) {
      throw new HttpError(400, `outcome must be one of: ${this._supportedOutcomes.join(", ")}`);
    }
    if (payload.donor_blood_type && !BLOOD_TYPES.includes(normalizeBloodType(payload.donor_blood_type))) {
      throw new HttpError(400, "donor_blood_type must be one of: " + BLOOD_TYPES.join(", "));
    }
    if (payload.donor_rhesus && !RHESUS_FACTORS.includes(normalizeRhesus(payload.donor_rhesus))) {
      throw new HttpError(400, "donor_rhesus must be '+' or '-'");
    }
  }

  /**
   * Splits persisted columns from metadata-only fields.
   * @private
   * @param {Object} payload - Source payload.
   * @returns {{ record: Object, metadata: Object }}
   */
  _partitionPayload(payload) {
    const { request_id, donor_blood_type, donor_rhesus, ...record } = payload;
    return {
      record: {
        units_donated: Number(record.units_donated),
        outcome: record.outcome,
        confirmed_by_requester: Boolean(record.confirmed_by_requester)
      },
      metadata: {
        request_id: request_id ? Number(request_id) : null,
        donor_blood_type: donor_blood_type ? normalizeBloodType(donor_blood_type) : null,
        donor_rhesus: donor_rhesus ? normalizeRhesus(donor_rhesus) : null
      }
    };
  }

  /**
   * Ensures that when metadata references a specific request we have the required dependencies.
   * @private
   * @param {{ request_id: number|null }} metadata - Donation metadata.
   */
  _assertRequestDependency(metadata) {
    if (!metadata.request_id) return;
    if (!this.bloodRequestsService) {
      throw new HttpError(500, "Blood request allocation requires the blood request service");
    }
  }

  /**
   * Retrieves all donation records.
   * @async
   * @returns {Promise<DonationsModel[]>} A list of all donation records.
   * @throws {Error} If the repository query fails.
   */
  async listDonations() {
    return this.repo.findAll();
  }

  /**
   * Retrieves a single donation record by its unique ID.
   * @async
   * @param {number|string} id - The unique identifier of the donation record.
   * @returns {Promise<DonationsModel|null>} The donation record, or null if not found.
   * @throws {Error} If the ID is invalid or the repository query fails.
   */
  async getDonation(id) {
    if (!id || isNaN(id)) throw new HttpError(400, "Invalid donation ID");
    return this.repo.findById(id);
  }

  /**
   * Creates a new donation record.
   * @async
   * @param {Object} data - The data for creating a new donation.
   * @param {number} data.units_donated - Number of blood units donated.
   * @param {string} data.outcome - Outcome of the donation (e.g., "Accepted", "Rejected", "Pending").
   * @param {boolean} [data.confirmed_by_requester=false] - Indicates whether the donation was confirmed by the requester.
   * @returns {Promise<DonationsModel>} The newly created donation record.
   * @throws {Error} If required fields are missing or the repository operation fails.
   */
  async createDonation(data) {
    this._validatePayload(data);
    const { record, metadata } = this._partitionPayload(data);
    this._assertRequestDependency(metadata);

    const donation = await this.repo.create(record);

    try {
      if (metadata.request_id && record.outcome === "Accepted") {
        await this.bloodRequestsService.applyDonationToRequest(metadata.request_id, record.units_donated, metadata);
      }
    } catch (error) {
      // Attempt to roll back the persisted donation if the request update failed.
      if (donation?.donationId) {
        await this.repo.delete(donation.donationId).catch(() => {});
      }
      throw error;
    }

    return donation;
  }

  /**
   * Updates an existing donation record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the donation record to update.
   * @param {Object} data - The updated donation data.
   * @param {number} [data.units_donated] - Updated number of blood units donated.
   * @param {string} [data.outcome] - Updated donation outcome or status.
   * @param {boolean} [data.confirmed_by_requester] - Updated confirmation flag.
   * @returns {Promise<DonationsModel|null>} The updated donation record, or null if not found.
   * @throws {Error} If the ID is invalid or the repository update fails.
   */
  async updateDonation(id, data) {
    if (!id || isNaN(id)) throw new HttpError(400, "Invalid donation ID");
    if (Object.keys(data).length === 0) throw new HttpError(400, "No fields supplied for update");

    const current = await this.repo.findById(id);
    if (!current) return null;

    const merged = {
      units_donated: data.units_donated ?? current.units_donated,
      outcome: data.outcome ?? current.outcome,
      confirmed_by_requester: data.confirmed_by_requester ?? current.confirmed_by_requester,
      donor_blood_type: data.donor_blood_type,
      donor_rhesus: data.donor_rhesus
    };

    if (data.units_donated || data.outcome || data.donor_blood_type || data.donor_rhesus) {
      this._validatePayload({
        units_donated: merged.units_donated,
        outcome: merged.outcome,
        donor_blood_type: merged.donor_blood_type,
        donor_rhesus: merged.donor_rhesus
      });
    }

    const { record } = this._partitionPayload(merged);
    return this.repo.update(id, record);
  }

  /**
   * Deletes a donation record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the donation record to delete.
   * @returns {Promise<boolean>} True if the record was deleted, false if not found.
   * @throws {Error} If the ID is invalid or the repository delete operation fails.
   */
  async deleteDonation(id) {
    if (!id || isNaN(id)) throw new HttpError(400, "Invalid donation ID");
    return this.repo.delete(id);
  }
}
