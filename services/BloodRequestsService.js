import { BloodRequestsModel } from "../models/BloodRequestsModel.js";
import { HttpError } from "../errors/HttpError.js";
import { BLOOD_TYPES, RHESUS_FACTORS, normalizeBloodType, normalizeRhesus, isBloodCompatible } from "./utils/bloodMatching.js";

const ALLOWED_URGENCY = new Set(["Low", "Medium", "High"]);
const ALLOWED_STATUS = new Set(["pending", "matched", "fulfilled", "cancelled"]);

/**
 * @class BloodRequestsService
 * @classdesc Service layer responsible for business logic and orchestration
 * between the controller and the {@link BloodRequestsRepository}.
 * Provides CRUD operations for managing blood request records.
 */
export class BloodRequestsService {
  /**
   * Creates an instance of BloodRequestsService.
   * @param {import("../repositories/BloodRequestsRepository.js").BloodRequestsRepository} repository
   * The repository instance that handles database interactions.
   */
  constructor(repository) {
    /** @private */
    this.repository = repository;
  }

  /**
   * Ensures incoming request payloads include the expected values.
   * @private
   * @param {Object} payload - Request payload.
   * @param {boolean} [isUpdate=false] - Whether this validation is for an update operation.
   */
  _validatePayload(payload, isUpdate = false) {
    const bloodType = normalizeBloodType(payload.needed_blood_type);
    const rhesus = normalizeRhesus(payload.needed_rhesus);

    if (!bloodType) throw new HttpError(400, "needed_blood_type must be one of: " + BLOOD_TYPES.join(", "));
    if (!rhesus) throw new HttpError(400, "needed_rhesus must be '+' or '-'");
    if (!Number.isFinite(Number(payload.units_needed)) || Number(payload.units_needed) <= 0) {
      throw new HttpError(400, "units_needed must be a positive number");
    }
    if (!payload.hospital_name || !payload.hospital_address) {
      throw new HttpError(400, "hospital_name and hospital_address are required");
    }
    if (payload.urgency && !ALLOWED_URGENCY.has(payload.urgency)) {
      throw new HttpError(400, "urgency must be one of: " + Array.from(ALLOWED_URGENCY).join(", "));
    }

    if (payload.needed_before) {
      const neededBefore = new Date(payload.needed_before);
      if (Number.isNaN(neededBefore.getTime())) {
        throw new HttpError(400, "needed_before must be a valid date");
      }
      if (neededBefore < new Date()) {
        throw new HttpError(400, "needed_before must be a valid future date");
      }
    }

    if (payload.status && !ALLOWED_STATUS.has(payload.status.toLowerCase())) {
      throw new HttpError(400, "status must be one of: " + Array.from(ALLOWED_STATUS).join(", "));
    }
  }

  /**
   * Calculates the resulting status after a donation allocation.
   * @private
   * @param {string} currentStatus - Current status label.
   * @param {number} unitsRemaining - Units still needed after allocation.
   * @returns {string} The derived status.
   */
  _deriveStatusAfterAllocation(currentStatus, unitsRemaining) {
    if (unitsRemaining <= 0) return "fulfilled";
    if (currentStatus === "pending") return "matched";
    return currentStatus;
  }

  /**
   * Builds a persistence-ready payload from provided data.
   * @private
   * @param {Object} source - Raw source data.
   * @returns {Object} Cleaned payload.
   */
  _toPersistencePayload(source) {
    return {
      needed_blood_type: normalizeBloodType(source.needed_blood_type),
      needed_rhesus: normalizeRhesus(source.needed_rhesus),
      units_needed: Number(source.units_needed),
      hospital_name: source.hospital_name,
      hospital_address: source.hospital_address,
      urgency: source.urgency || "Medium",
      status: (source.status || "pending").toLowerCase(),
      needed_before: source.needed_before,
      notes: source.notes || null
    };
  }

  /**
   * Ensures status transitions remain valid (e.g., fulfilled can't revert).
   * @private
   * @param {string} currentStatus - Current status label.
   * @param {string} nextStatus - Desired status.
   */
  _guardStatusTransition(currentStatus, nextStatus) {
    if (!nextStatus) return;
    const normalizedNext = nextStatus.toLowerCase();
    if (!ALLOWED_STATUS.has(normalizedNext)) throw new HttpError(400, `Unsupported status: ${nextStatus}`);
    if (currentStatus === "fulfilled" && normalizedNext !== "fulfilled") {
      throw new HttpError(400, "Cannot move a fulfilled request back to a non-fulfilled status");
    }
    if (currentStatus === "cancelled" && normalizedNext !== "cancelled") {
      throw new HttpError(400, "Cannot modify a cancelled request");
    }
  }

  /**
   * Retrieves all blood request records.
   * @async
   * @returns {Promise<BloodRequestsModel[]>} A list of all blood requests.
   * @throws {Error} If the repository query fails.
   */
  async listRequests() {
    return await this.repository.findAll();
  }

  /**
   * Retrieves a specific blood request by its unique ID.
   * @async
   * @param {number|string} id - The unique identifier of the blood request.
   * @returns {Promise<BloodRequestsModel|null>} The requested blood request, or null if not found.
   * @throws {Error} If the repository query fails.
   */
  async getRequest(id) {
    return await this.repository.findById(id);
  }

  /**
   * Creates a new blood request record.
   * @async
   * @param {Object} data - The data used to create a new blood request.
   * @param {string} data.needed_blood_type - Requested blood type (e.g., "A", "B", "O", "AB").
   * @param {string} data.needed_rhesus - Requested rhesus factor ("+" or "-").
   * @param {number} data.units_needed - Number of blood units needed.
   * @param {string} data.hospital_name - Name of the requesting hospital.
   * @param {string} data.hospital_address - Address of the hospital.
   * @param {string} data.urgency - Urgency level ("High", "Medium", "Low").
   * @param {string} [data.status="pending"] - Current status of the request.
   * @param {string|Date} data.needed_before - Deadline before which blood is required.
   * @param {string|null} [data.notes=null] - Optional notes or comments.
   * @returns {Promise<BloodRequestsModel>} The newly created blood request record.
   * @throws {Error} If the repository create operation fails.
   */
  async createRequest(data) {
    this._validatePayload(data);
    const payload = this._toPersistencePayload(data);
    return await this.repository.create(payload);
  }

  /**
   * Updates an existing blood request record by ID.
   * @async
   * @param {number|string} id - The ID of the blood request to update.
   * @param {Object} data - The updated blood request data.
   * @returns {Promise<BloodRequestsModel|null>} The updated blood request record, or null if not found.
   * @throws {Error} If the repository update operation fails.
   */
  async updateRequest(id, data) {
    const existing = await this.getRequest(id);
    if (!existing) return null;
    this._guardStatusTransition(existing.status, data.status);
    this._validatePayload({ ...existing, ...data }, true);
    const payload = this._toPersistencePayload({ ...existing, ...data });
    return await this.repository.update(id, payload);
  }

  /**
   * Deletes a blood request record by ID.
   * @async
   * @param {number|string} id - The unique identifier of the blood request to delete.
   * @returns {Promise<boolean>} True if the record was deleted, false if no record was found.
   * @throws {Error} If the repository delete operation fails.
   */
  async deleteRequest(id) {
    return await this.repository.delete(id);
  }

  /**
   * Applies a donation's impact to the specified request. Used by the donation service to
   * automatically move requests to fulfilled once enough units have been pledged.
   * @param {number|string} requestId - Target request ID.
   * @param {number} unitsDonated - Units being allocated.
   * @param {{ donor_blood_type?: string, donor_rhesus?: string }} [metadata] - Optional donor metadata for compatibility checks.
   * @returns {Promise<BloodRequestsModel>} Updated request.
   */
  async applyDonationToRequest(requestId, unitsDonated, metadata = {}) {
    const request = await this.getRequest(requestId);
    if (!request) throw new HttpError(404, "Request not found");
    if (["fulfilled", "cancelled"].includes((request.status || "").toLowerCase())) {
      throw new HttpError(409, "Cannot apply donation to a fulfilled or cancelled request");
    }
    if (metadata.donor_blood_type && metadata.donor_rhesus) {
      const compatible = isBloodCompatible(
        metadata.donor_blood_type,
        metadata.donor_rhesus,
        request.needed_blood_type,
        request.needed_rhesus
      );
      if (!compatible) {
        throw new HttpError(400, "Donor blood type does not satisfy the request requirements");
      }
    }
    const nextUnits = Math.max(0, Number(request.units_needed) - Number(unitsDonated || 0));
    const status = this._deriveStatusAfterAllocation((request.status || "").toLowerCase(), nextUnits);

    const payload = this._toPersistencePayload({
      ...request,
      units_needed: nextUnits,
      status
    });

    return await this.repository.update(requestId, payload);
  }
}
