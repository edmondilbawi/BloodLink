import { Router } from "express";
import { BloodRequestsRepository } from "../repositories/BloodRequestsRepository.js";
import { BloodRequestsService } from "../services/BloodRequestsService.js";
import { BloodRequestsController } from "../controllers/BloodRequestsController.js";
import { idParam, upsertRequest } from "../validators/BloodRequestsValidators.js";
import { requireAdminApi, verifyApiMutation } from "../middleware/security.js";

const repo = new BloodRequestsRepository();
const service = new BloodRequestsService(repo);
const controller = new BloodRequestsController(service);

/**
 * Express router for managing blood request endpoints.
 * @module routes/bloodRequestsRoutes
 * @requires express
 * @requires ../repositories/BloodRequestsRepository
 * @requires ../services/BloodRequestsService
 * @requires ../controllers/BloodRequestsController
 * @requires ../validators/BloodRequestsValidators
 */
export const bloodRequestsRoutes = Router();

/**
 * @route GET /blood_requests
 * @group Blood Requests
 * @summary Retrieves all blood requests.
 * @description Fetches a list of all blood request records from the database.
 * @returns {Promise<BloodRequestsModel[]>} 200 - A list of blood requests.
 * @throws {500} ServerError - If an internal server error occurs.
 */
bloodRequestsRoutes.get("/", controller.list);

/**
 * @route GET /blood_requests/:id
 * @group Blood Requests
 * @summary Retrieves a specific blood request by ID.
 * @param {number} id.path.required - Unique identifier of the blood request.
 * @returns {Promise<BloodRequestsModel>} 200 - The requested blood request record.
 * @throws {400} ValidationError - If the ID is invalid.
 * @throws {404} NotFound - If no matching record is found.
 * @throws {500} ServerError - If an internal server error occurs.
 */
bloodRequestsRoutes.get("/:id", idParam, controller.get);

/**
 * @route POST /blood_requests
 * @group Blood Requests
 * @summary Creates a new blood request.
 * @param {string} needed_blood_type.body.required - Requested blood type (e.g., "A", "B", "O", "AB").
 * @param {string} needed_rhesus.body.required - Rhesus factor ("+" or "-").
 * @param {number} units_needed.body.required - Number of blood units needed.
 * @param {string} hospital_name.body.required - Name of the requesting hospital.
 * @param {string} hospital_address.body.required - Address of the hospital.
 * @param {string} urgency.body.required - Urgency level (e.g., "High", "Medium", "Low").
 * @param {string} [status.body] - Current status of the request (default: "pending").
 * @param {string|Date} needed_before.body.required - Date before which the blood is required.
 * @param {string} [notes.body] - Optional additional notes.
 * @returns {Promise<BloodRequestsModel>} 201 - The newly created blood request record.
 * @throws {400} ValidationError - If request body validation fails.
 * @throws {500} ServerError - If the database operation fails.
 */
bloodRequestsRoutes.post("/", requireAdminApi, verifyApiMutation, upsertRequest, controller.create);

/**
 * @route PUT /blood_requests/:id
 * @group Blood Requests
 * @summary Updates an existing blood request by ID.
 * @param {number} id.path.required - Unique identifier of the blood request to update.
 * @param {string} needed_blood_type.body.required - Updated blood type.
 * @param {string} needed_rhesus.body.required - Updated rhesus factor.
 * @param {number} units_needed.body.required - Updated number of blood units.
 * @param {string} hospital_name.body.required - Updated hospital name.
 * @param {string} hospital_address.body.required - Updated hospital address.
 * @param {string} urgency.body.required - Updated urgency level.
 * @param {string} status.body.required - Updated request status.
 * @param {string|Date} needed_before.body.required - Updated required-by date.
 * @param {string} [notes.body] - Updated notes or comments.
 * @returns {Promise<BloodRequestsModel>} 200 - The updated blood request record.
 * @throws {400} ValidationError - If validation fails.
 * @throws {404} NotFound - If the record to update does not exist.
 * @throws {500} ServerError - If a database or server error occurs.
 */
bloodRequestsRoutes.put("/:id", requireAdminApi, verifyApiMutation, [...idParam, ...upsertRequest], controller.update);

/**
 * @route DELETE /blood_requests/:id
 * @group Blood Requests
 * @summary Deletes a blood request by ID.
 * @param {number} id.path.required - Unique identifier of the blood request.
 * @returns {Promise<void>} 204 - Successfully deleted, no content returned.
 * @throws {400} ValidationError - If the ID is invalid.
 * @throws {404} NotFound - If the record does not exist.
 * @throws {500} ServerError - If an internal server error occurs.
 */
bloodRequestsRoutes.delete("/:id", requireAdminApi, verifyApiMutation, idParam, controller.delete);
