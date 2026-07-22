import { Router } from "express";
import { DonationsRepository } from "../repositories/DonationsRepository.js";
import { DonationsService } from "../services/DonationsService.js";
import { DonationsController } from "../controllers/DonationsController.js";
import { idParam, upsertDonation } from "../validators/DonationsValidators.js";
import { BloodRequestsRepository } from "../repositories/BloodRequestsRepository.js";
import { BloodRequestsService } from "../services/BloodRequestsService.js";
import { requireAdminApi, verifyApiMutation } from "../middleware/security.js";

const repo = new DonationsRepository();
const bloodRequestsRepo = new BloodRequestsRepository();
const bloodRequestsService = new BloodRequestsService(bloodRequestsRepo);
const service = new DonationsService(repo, { bloodRequestsService });
const controller = new DonationsController(service);

/**
 * Express router for managing donation endpoints.
 * @module routes/donationsRoutes
 * @requires express
 * @requires ../repositories/DonationsRepository
 * @requires ../services/DonationsService
 * @requires ../controllers/DonationsController
 * @requires ../validators/DonationsValidators
 */
export const donationsRoutes = Router();

/**
 * @route GET /donations
 * @group Donations
 * @summary Retrieves all donation records.
 * @description Fetches a list of all donation records from the database.
 * @returns {Promise<DonationsModel[]>} 200 - A list of all donations.
 * @throws {500} ServerError - If an internal server error occurs.
 */
donationsRoutes.get("/", requireAdminApi, controller.list);

/**
 * @route GET /donations/:id
 * @group Donations
 * @summary Retrieves a specific donation record by ID.
 * @param {number} id.path.required - Unique identifier of the donation.
 * @returns {Promise<DonationsModel>} 200 - The requested donation record.
 * @throws {400} ValidationError - If the ID is invalid.
 * @throws {404} NotFound - If no matching record is found.
 * @throws {500} ServerError - If an internal server error occurs.
 */
donationsRoutes.get("/:id", requireAdminApi, idParam, controller.get);

/**
 * @route POST /donations
 * @group Donations
 * @summary Creates a new donation record.
 * @param {number} units_donated.body.required - Number of blood units donated.
 * @param {string} outcome.body.required - Outcome or status of the donation (e.g., "Accepted", "Pending").
 * @param {boolean} confirmed_by_requester.body.required - Indicates whether the donation has been confirmed by the requester.
 * @returns {Promise<DonationsModel>} 201 - The newly created donation record.
 * @throws {400} ValidationError - If request body validation fails.
 * @throws {500} ServerError - If the database operation fails.
 */
donationsRoutes.post("/", requireAdminApi, verifyApiMutation, upsertDonation, controller.create);

/**
 * @route PUT /donations/:id
 * @group Donations
 * @summary Updates an existing donation record by ID.
 * @param {number} id.path.required - Unique identifier of the donation record to update.
 * @param {number} units_donated.body.required - Updated number of donated blood units.
 * @param {string} outcome.body.required - Updated donation outcome or status.
 * @param {boolean} confirmed_by_requester.body.required - Updated requester confirmation flag.
 * @returns {Promise<DonationsModel>} 200 - The updated donation record.
 * @throws {400} ValidationError - If validation fails.
 * @throws {404} NotFound - If the record to update does not exist.
 * @throws {500} ServerError - If a database or server error occurs.
 */
donationsRoutes.put("/:id", requireAdminApi, verifyApiMutation, [...idParam, ...upsertDonation], controller.update);

/**
 * @route DELETE /donations/:id
 * @group Donations
 * @summary Deletes a donation record by ID.
 * @param {number} id.path.required - Unique identifier of the donation record.
 * @returns {Promise<void>} 204 - Successfully deleted, no content returned.
 * @throws {400} ValidationError - If the ID is invalid.
 * @throws {404} NotFound - If the record does not exist.
 * @throws {500} ServerError - If an internal server error occurs.
 */
donationsRoutes.delete("/:id", requireAdminApi, verifyApiMutation, idParam, controller.delete);
