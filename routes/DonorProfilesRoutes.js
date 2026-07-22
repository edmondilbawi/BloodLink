import { Router } from "express";
import { DonorProfilesRepository } from "../repositories/DonorProfilesRepository.js";
import { DonorProfilesService } from "../services/DonorProfilesService.js";
import { DonorProfilesController } from "../controllers/DonorProfilesController.js";
import { idParam, upsertDonorProfile } from "../validators/DonorProfilesValidators.js";
import { requireAdminApi, verifyApiMutation } from "../middleware/security.js";

const repo = new DonorProfilesRepository();
const service = new DonorProfilesService(repo);
const controller = new DonorProfilesController(service);

/**
 * Express router for managing donor profile endpoints.
 * @module routes/donorProfilesRoutes
 * @requires express
 * @requires ../repositories/DonorProfilesRepository
 * @requires ../services/DonorProfilesService
 * @requires ../controllers/DonorProfilesController
 * @requires ../validators/DonorProfilesValidators
 */
export const donorProfilesRoutes = Router();

/**
 * @route GET /donor_profiles
 * @group Donor Profiles
 * @summary Retrieves all donor profile records.
 * @description Fetches a list of all donor profiles from the database.
 * @returns {Promise<DonorProfilesModel[]>} 200 - A list of donor profiles.
 * @throws {500} ServerError - If an internal server error occurs.
 */
donorProfilesRoutes.get("/", requireAdminApi, controller.list);

/**
 * @route GET /donor_profiles/:id
 * @group Donor Profiles
 * @summary Retrieves a specific donor profile by ID.
 * @param {number} id.path.required - Unique identifier of the donor profile.
 * @returns {Promise<DonorProfilesModel>} 200 - The requested donor profile record.
 * @throws {400} ValidationError - If the ID is invalid.
 * @throws {404} NotFound - If no matching record exists.
 * @throws {500} ServerError - If an internal server error occurs.
 */
donorProfilesRoutes.get("/:id", requireAdminApi, idParam, controller.get);

/**
 * @route POST /donor_profiles
 * @group Donor Profiles
 * @summary Creates a new donor profile.
 * @param {string|Date} date_of_birth.body.required - Donor’s date of birth.
 * @param {boolean} is_verified.body.required - Indicates if the profile is verified.
 * @param {string} availability_status.body.required - Donor’s current availability (e.g., "Available", "Unavailable").
 * @param {string|Date} [unavailable_until.body] - Date until which the donor is unavailable.
 * @param {string|Date} [last_donation_at.body] - Date of the last donation made.
 * @param {string|Date} [cooldown_ends_at.body] - Date when donor’s cooldown period ends.
 * @param {number} radius_km.body.required - The radius (in kilometers) within which the donor is available.
 * @param {string|Date} [dnd_until.body] - “Do Not Disturb” end date, if applicable.
 * @returns {Promise<DonorProfilesModel>} 201 - The newly created donor profile.
 * @throws {400} ValidationError - If the request body validation fails.
 * @throws {500} ServerError - If the database operation fails.
 */
donorProfilesRoutes.post("/", requireAdminApi, verifyApiMutation, upsertDonorProfile, controller.create);

/**
 * @route PUT /donor_profiles/:id
 * @group Donor Profiles
 * @summary Updates an existing donor profile by ID.
 * @param {number} id.path.required - Unique identifier of the donor profile to update.
 * @param {string|Date} date_of_birth.body.required - Updated date of birth.
 * @param {boolean} is_verified.body.required - Updated verification status.
 * @param {string} availability_status.body.required - Updated availability status.
 * @param {string|Date} [unavailable_until.body] - Updated unavailability end date.
 * @param {string|Date} [last_donation_at.body] - Updated last donation date.
 * @param {string|Date} [cooldown_ends_at.body] - Updated cooldown period end date.
 * @param {number} radius_km.body.required - Updated donation radius in kilometers.
 * @param {string|Date} [dnd_until.body] - Updated “Do Not Disturb” period end date.
 * @returns {Promise<DonorProfilesModel>} 200 - The updated donor profile record.
 * @throws {400} ValidationError - If validation fails.
 * @throws {404} NotFound - If no record is found to update.
 * @throws {500} ServerError - If a database or server error occurs.
 */
donorProfilesRoutes.put("/:id", requireAdminApi, verifyApiMutation, [...idParam, ...upsertDonorProfile], controller.update);

/**
 * @route DELETE /donor_profiles/:id
 * @group Donor Profiles
 * @summary Deletes a donor profile record by ID.
 * @param {number} id.path.required - Unique identifier of the donor profile record.
 * @returns {Promise<void>} 204 - Successfully deleted; no content returned.
 * @throws {400} ValidationError - If the ID parameter is invalid.
 * @throws {404} NotFound - If the record does not exist.
 * @throws {500} ServerError - If an internal server error occurs.
 */
donorProfilesRoutes.delete("/:id", requireAdminApi, verifyApiMutation, idParam, controller.delete);
