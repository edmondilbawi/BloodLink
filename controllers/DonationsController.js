import { validationResult } from "express-validator";
import { sendApiError, sendValidationErrors } from "../utils/apiResponses.js";

/**
 * @class DonationsController
 * @classdesc Controller handling CRUD operations for donation records.
 * Acts as an intermediary between HTTP requests and the service layer.
 */
export class DonationsController {
  /**
   * Initializes the DonationsController with a given service.
   * @param {Object} service - The donations service instance responsible for business logic and database access.
   */
  constructor(service) {
    this.service = service;
  }

  /**
   * Validates incoming requests using express-validator.
   * Sends a 400 response if validation fails.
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
   * Retrieves all donation records.
   * @async
   * @route GET /donations
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends a JSON array of donations.
   * @throws {Error} 500 - If a server or database error occurs.
   */
  list = async (req, res, next) => {
    try {
      res.json(await this.service.listDonations());
    } catch (e) {
      next(e);
    }
  };

  /**
   * Retrieves a single donation record by ID.
   * @async
   * @route GET /donations/:id
   * @param {import('express').Request} req - Express request object containing `params.id`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends the donation record in JSON format.
   * @throws {Error} 404 - If the donation with the specified ID is not found.
   */
  get = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const donation = await this.service.getDonation(req.params.id);
      if (!donation) return sendApiError(res, 404, "Donation not found");
      res.json(donation);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Creates a new donation record.
   * @async
   * @route POST /donations
   * @param {import('express').Request} req - Express request object containing donation data in `body`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends the created donation record in JSON format.
   * @throws {Error} 400 - If validation fails.
   */
  create = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      res.status(201).json(await this.service.createDonation(req.body));
    } catch (e) {
      next(e);
    }
  };

  /**
   * Updates an existing donation record by ID.
   * @async
   * @route PUT /donations/:id
   * @param {import('express').Request} req - Express request object containing `params.id` and update data in `body`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends the updated donation record in JSON format.
   * @throws {Error} 404 - If the donation record is not found.
   */
  update = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const updated = await this.service.updateDonation(req.params.id, req.body);
      if (!updated) return sendApiError(res, 404, "Donation not found");
      res.json(updated);
    } catch (e) {
      next(e);
    }
  };

  /**
   * Deletes a donation record by ID.
   * @async
   * @route DELETE /donations/:id
   * @param {import('express').Request} req - Express request object containing `params.id`.
   * @param {import('express').Response} res - Express response object.
   * @param {import('express').NextFunction} next - Express next middleware function.
   * @returns {Promise<void>} Sends 204 (No Content) on successful deletion.
   * @throws {Error} 404 - If the donation record is not found.
   */
  delete = async (req, res, next) => {
    try {
      if (this._validate(req, res)) return;
      const ok = await this.service.deleteDonation(req.params.id);
      if (!ok) return sendApiError(res, 404, "Donation not found");
      res.status(204).send();
    } catch (e) {
      next(e);
    }
  };
}
