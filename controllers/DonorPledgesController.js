import { validationResult } from "express-validator";
import { sendApiError, sendValidationErrors } from "../utils/apiResponses.js";

/**
 * @class DonorPledgesController
 * @classdesc Controller responsible for managing donor pledge operations.
 * Provides methods for creating, retrieving, updating, and deleting donor pledges.
 */
export class DonorPledgesController {
  /**
   * Initializes the DonorPledgesController with a given service instance.
   * @param {Object} service - The service handling business logic and data access for donor pledges.
   */
  constructor(service) {
    this.service = service;
  }

  /**
   * Validates the incoming request using express-validator.
   * Sends a 400 response if validation errors exist.
   * @private
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {boolean} Returns true if validation errors are found, otherwise false.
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
   * Retrieves a list of all donor pledges.
   * @async
   * @route GET /donor_pledges
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a JSON array of all donor pledges.
   * @throws {Error} 500 - If a server or database error occurs.
   */
  list = async (req, res, next) => {
    try {
      res.json(await this.service.listPledges());
    } catch (e) {
      next(e);
    }
  };

  /**
   * Retrieves a specific donor pledge by its ID.
   * @async
   * @route GET /donor_pledges/:id
   * @param {import('express').Request} req - Express request object containing `params.id`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends the pledge record in JSON format.
   * @throws {Error} 404 - If the pledge record is not found.
   */
  get = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const pledge = await this.service.getPledge(req.params.id);
      if (!pledge) return sendApiError(res, 404, "Donor pledge not found");
      res.json(pledge);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Creates a new donor pledge.
   * @async
   * @route POST /donor_pledges
   * @param {import('express').Request} req - Express request object containing pledge data in `body`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends the newly created pledge record with status 201.
   * @throws {Error} 400 - If validation fails.
   */
  create = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      res.status(201).json(await this.service.createPledge(req.body));
    } catch (e) {
      next(e);
    }
  };

  /**
   * Updates an existing donor pledge by its ID.
   * @async
   * @route PUT /donor_pledges/:id
   * @param {import('express').Request} req - Express request object containing `params.id` and updated pledge data in `body`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends the updated pledge record in JSON format.
   * @throws {Error} 404 - If the pledge record is not found.
   */
  update = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const updated = await this.service.updatePledge(req.params.id, req.body);
      if (!updated) return sendApiError(res, 404, "Donor pledge not found");
      res.json(updated);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Deletes a donor pledge by its ID.
   * @async
   * @route DELETE /donor_pledges/:id
   * @param {import('express').Request} req - Express request object containing `params.id`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends 204 (No Content) on successful deletion.
   * @throws {Error} 404 - If the pledge record is not found.
   */
  delete = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const ok = await this.service.deletePledge(req.params.id);
      if (!ok) return sendApiError(res, 404, "Donor pledge not found");
      res.status(204).send();
    } catch (e) {
      next(e);
    }
  };
}
