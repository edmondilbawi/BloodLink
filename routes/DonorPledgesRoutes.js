import { Router } from "express";
import { DonorPledgesRepository } from "../repositories/DonorPledgesRepository.js";
import { DonorPledgesService } from "../services/DonorPledgesService.js";
import { DonorPledgesController } from "../controllers/DonorPledgesController.js";
import { idParam, upsertDonorPledge } from "../validators/DonorPledgesValidators.js";
import { requireAdminApi, verifyApiMutation } from "../middleware/security.js";

const repo = new DonorPledgesRepository();
const service = new DonorPledgesService(repo);
const controller = new DonorPledgesController(service);

/**
 * Express router for managing donor pledge endpoints.
 * @module routes/donorPledgesRoutes
 * @requires express
 * @requires ../repositories/DonorPledgesRepository
 * @requires ../services/DonorPledgesService
 * @requires ../controllers/DonorPledgesController
 * @requires ../validators/DonorPledgesValidators
 */
export const donorPledgesRoutes = Router();

/**
 * @route GET /donor_pledges
 * @group Donor Pledges
 * @summary Retrieves all donor pledge records.
 * @description Fetches a list of all donor pledge records from the database.
 * @returns {Promise<DonorPledgesModel[]>} 200 - A list of donor pledges.
 * @throws {500} ServerError - If an internal server error occurs.
 */
donorPledgesRoutes.get("/", requireAdminApi, controller.list);

/**
 * @route GET /donor_pledges/:id
 * @group Donor Pledges
 * @summary Retrieves a specific donor pledge record by ID.
 * @param {number} id.path.required - Unique identifier of the donor pledge.
 * @returns {Promise<DonorPledgesModel>} 200 - The requested donor pledge record.
 * @throws {400} ValidationError - If the ID parameter is invalid.
 * @throws {404} NotFound - If no matching record exists.
 * @throws {500} ServerError - If a database or internal error occurs.
 */
donorPledgesRoutes.get("/:id", requireAdminApi, idParam, controller.get);

/**
 * @route POST /donor_pledges
 * @group Donor Pledges
 * @summary Creates a new donor pledge record.
 * @param {string} pledge_status.body.required - Status of the pledge (e.g., "Pending", "Accepted", "Cancelled").
 * @param {number} pledged_units.body.required - Number of blood units pledged by the donor.
 * @param {string} [message.body] - Optional donor message or note.
 * @returns {Promise<DonorPledgesModel>} 201 - The newly created donor pledge record.
 * @throws {400} ValidationError - If the request body validation fails.
 * @throws {500} ServerError - If the database operation fails.
 */
donorPledgesRoutes.post("/", requireAdminApi, verifyApiMutation, upsertDonorPledge, controller.create);

/**
 * @route PUT /donor_pledges/:id
 * @group Donor Pledges
 * @summary Updates an existing donor pledge record by ID.
 * @param {number} id.path.required - Unique identifier of the donor pledge to update.
 * @param {string} pledge_status.body.required - Updated pledge status.
 * @param {number} pledged_units.body.required - Updated pledged blood units.
 * @param {string} [message.body] - Updated donor message or note.
 * @returns {Promise<DonorPledgesModel>} 200 - The updated donor pledge record.
 * @throws {400} ValidationError - If validation fails.
 * @throws {404} NotFound - If the record to update does not exist.
 * @throws {500} ServerError - If an internal or database error occurs.
 */
donorPledgesRoutes.put("/:id", requireAdminApi, verifyApiMutation, [...idParam, ...upsertDonorPledge], controller.update);

/**
 * @route DELETE /donor_pledges/:id
 * @group Donor Pledges
 * @summary Deletes a donor pledge record by ID.
 * @param {number} id.path.required - Unique identifier of the donor pledge record.
 * @returns {Promise<void>} 204 - Successfully deleted; no content returned.
 * @throws {400} ValidationError - If the ID parameter is invalid.
 * @throws {404} NotFound - If the record does not exist.
 * @throws {500} ServerError - If a database or internal error occurs.
 */
donorPledgesRoutes.delete("/:id", requireAdminApi, verifyApiMutation, idParam, controller.delete);
