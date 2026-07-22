import { Router } from "express";
import { UserRepository } from "../repositories/UserRepository.js";
import { UserService } from "../services/UserService.js";
import { UserController } from "../controllers/UserController.js";
import { idParam, upsertUser } from "../validators/UserValidators.js";
import { requireAdminApi, requireSelfOrAdmin, verifyApiMutation } from "../middleware/security.js";

const repo = new UserRepository();
const service = new UserService(repo);
const controller = new UserController(service);

/**
 * Express router for managing user endpoints.
 * @module routes/userRoutes
 * @requires express
 * @requires ../repositories/UserRepository
 * @requires ../services/UserService
 * @requires ../controllers/UserController
 * @requires ../validators/UserValidators
 */
export const userRoutes = Router();

/**
 * @route GET /users
 * @group Users
 * @summary Retrieves all user records.
 * @description Fetches a list of all users stored in the database.
 * @returns {Promise<UserModel[]>} 200 - A list of user records.
 * @throws {500} ServerError - If an internal server error occurs.
 */
userRoutes.get("/", requireAdminApi, controller.list);

/**
 * @route GET /users/:id
 * @group Users
 * @summary Retrieves a specific user record by ID.
 * @param {number} id.path.required - Unique identifier of the user.
 * @returns {Promise<UserModel>} 200 - The requested user record.
 * @throws {400} ValidationError - If the ID is invalid.
 * @throws {404} NotFound - If no matching user is found.
 * @throws {500} ServerError - If an internal server error occurs.
 */
userRoutes.get("/:id", requireSelfOrAdmin, idParam, controller.get);

/**
 * @route POST /users
 * @group Users
 * @summary Creates a new user record.
 * @param {string} full_name.body.required - Full name of the user.
 * @param {string} email.body.required - User’s email address.
 * @param {string} phone.body.required - User’s phone number.
 * @param {string} password.body.required - Plaintext password; it is hashed before storage.
 * @param {string} role.body.required - Role of the user (e.g., "donor", "recipient", "admin").
 * @param {string} home_address.body.required - Home address of the user.
 * @param {("A"|"B"|"AB"|"O")} blood_type.body.required - User’s blood type.
 * @param {("+"|"-")} rhesus.body.required - User’s rhesus factor.
 * @returns {Promise<UserModel>} 201 - The newly created user record.
 * @throws {400} ValidationError - If the request body validation fails.
 * @throws {500} ServerError - If the database operation fails.
 */
userRoutes.post("/", requireAdminApi, verifyApiMutation, upsertUser, controller.create);

/**
 * @route PUT /users/:id
 * @group Users
 * @summary Updates an existing user record by ID.
 * @param {number} id.path.required - Unique identifier of the user to update.
 * @param {string} full_name.body.required - Updated full name.
 * @param {string} email.body.required - Updated email address.
 * @param {string} phone.body.required - Updated phone number.
 * @param {string} password.body.required - Updated plaintext password; it is hashed before storage.
 * @param {string} role.body.required - Updated user role.
 * @param {string} home_address.body.required - Updated home address.
 * @param {("A"|"B"|"AB"|"O")} blood_type.body.required - Updated blood type.
 * @param {("+"|"-")} rhesus.body.required - Updated rhesus factor.
 * @returns {Promise<UserModel>} 200 - The updated user record.
 * @throws {400} ValidationError - If validation fails.
 * @throws {404} NotFound - If the record to update does not exist.
 * @throws {500} ServerError - If an internal or database error occurs.
 */
userRoutes.put("/:id", requireAdminApi, verifyApiMutation, [...idParam, ...upsertUser], controller.update);

/**
 * @route DELETE /users/:id
 * @group Users
 * @summary Deletes a user record by ID.
 * @param {number} id.path.required - Unique identifier of the user to delete.
 * @returns {Promise<void>} 204 - Successfully deleted; no content returned.
 * @throws {400} ValidationError - If the ID is invalid.
 * @throws {404} NotFound - If the record does not exist.
 * @throws {500} ServerError - If an internal server error occurs.
 */
userRoutes.delete("/:id", requireAdminApi, verifyApiMutation, idParam, controller.delete);
