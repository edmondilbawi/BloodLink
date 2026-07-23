import { validationResult } from "express-validator";
import { sendApiError, sendValidationErrors } from "../utils/apiResponses.js";

/**
 * @class UserController
 * @classdesc Controller responsible for managing user operations.
 * Provides endpoints to create, read, update, and delete user records.
 */
export class UserController {
  /**
   * Initializes the UserController with a user service instance.
   * @param {Object} userService - The service that handles business logic and database operations for users.
   */
  constructor(userService) {
    this.userService = userService;
  }

  /**
   * Validates incoming requests using express-validator.
   * Sends a 400 Bad Request response if validation errors are found.
   * @private
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {boolean} Returns true if validation errors exist, otherwise false.
   */
  _validate(req, res) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      sendValidationErrors(res, errors);
      return true;
    }
    return false;
  }

  /**
   * Retrieves all user records.
   * @async
   * @route GET /users
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a 200 response with a JSON array of users.
   * @throws {Error} 500 - If a server or database error occurs.
   */
  list = async (req, res, next) => {
    try {
      res.json(await this.userService.listUsers());
    } catch (e) {
      next(e);
    }
  };

  /**
   * Retrieves a single user by ID.
   * @async
   * @route GET /users/:id
   * @param {import('express').Request} req - Express request object containing `params.id`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a 200 response with the user data in JSON format.
   * @throws {Error} 404 - If the user is not found.
   */
  get = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const data = await this.userService.getUser(req.params.id);
      if (!data) return sendApiError(res, 404, "User not found");
      res.status(200).json(data);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Creates a new user.
   * @async
   * @route POST /users
   * @param {import('express').Request} req - Express request object containing user data in `body`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a 201 response with the created user record.
   * @throws {Error} 400 - If validation fails.
   */
  create = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const data = await this.userService.createUser(req.body);
      res.status(201).json(data);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Updates an existing user by ID.
   * @async
   * @route PUT /users/:id
   * @param {import('express').Request} req - Express request object containing `params.id` and updated user data in `body`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a 200 response with the updated user record.
   * @throws {Error} 404 - If the user is not found.
   */
  update = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const data = await this.userService.updateUser(req.params.id, req.body);
      if (!data) return sendApiError(res, 404, "User not found");
      res.status(200).json(data);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Deletes a user by ID.
   * @async
   * @route DELETE /users/:id
   * @param {import('express').Request} req - Express request object containing `params.id`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a 204 (No Content) response if successful.
   * @throws {Error} 404 - If the user is not found.
   */
  delete = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const ok = await this.userService.deleteUser(req.params.id);
      if (!ok) return sendApiError(res, 404, "User not found");
      res.status(204).send();
    } catch (e) {
      next(e);
    }
  };
}
