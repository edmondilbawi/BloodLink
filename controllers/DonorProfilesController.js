import { validationResult } from "express-validator";
import { sendApiError, sendValidationErrors } from "../utils/apiResponses.js";

/**
 * @class DonorProfilesController
 * @classdesc Controller responsible for managing donor profiles.
 * Provides CRUD operations to create, read, update, and delete donor profile records.
 */
export class DonorProfilesController {
  /**
   * Initializes the DonorProfilesController with a service instance.
   * @param {Object} service - The service handling donor profile business logic and database operations.
   */
  constructor(service) {
    this.service = service;
  }

  /**
   * Validates incoming requests using express-validator.
   * Sends a 400 response if validation errors exist.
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
   * Retrieves a list of all donor profiles.
   * @async
   * @route GET /donor_profiles
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a 200 response with a JSON array of donor profiles.
   * @throws {Error} 500 - If a server or database error occurs.
   */
  list = async (req, res, next) => {
    try {
      const data = await this.service.listProfiles();
      res.status(200).json(data);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Retrieves a donor profile by its ID.
   * @async
   * @route GET /donor_profiles/:id
   * @param {import('express').Request} req - Express request object containing `params.id`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a 200 response with the donor profile JSON data.
   * @throws {Error} 404 - If the donor profile is not found.
   */
  get = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const data = await this.service.getProfile(req.params.id);
      if (!data) return sendApiError(res, 404, "Donor profile not found");
      res.status(200).json(data);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Creates a new donor profile.
   * @async
   * @route POST /donor_profiles
   * @param {import('express').Request} req - Express request object containing donor profile data in `body`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a 201 response with the newly created donor profile.
   * @throws {Error} 400 - If validation fails.
   */
  create = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const data = await this.service.createProfile(req.body);
      res.status(201).json(data);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Updates an existing donor profile by ID.
   * @async
   * @route PUT /donor_profiles/:id
   * @param {import('express').Request} req - Express request object containing `params.id` and updated profile data in `body`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a 200 response with the updated donor profile.
   * @throws {Error} 404 - If the donor profile is not found.
   */
  update = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const data = await this.service.updateProfile(req.params.id, req.body);
      if (!data) return sendApiError(res, 404, "Donor profile not found");
      res.status(200).json(data);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Deletes a donor profile by ID.
   * @async
   * @route DELETE /donor_profiles/:id
   * @param {import('express').Request} req - Express request object containing `params.id`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends 204 (No Content) on successful deletion.
   * @throws {Error} 404 - If the donor profile is not found.
   */
  delete = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const ok = await this.service.deleteProfile(req.params.id);
      if (!ok) return sendApiError(res, 404, "Donor profile not found");
      res.status(204).send();
    } catch (e) {
      next(e);
    }
  };
}
