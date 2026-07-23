import { validationResult } from "express-validator";
import { sendApiError, sendValidationErrors } from "../utils/apiResponses.js";

/**
 * Controller class for handling HTTP requests related to Blood Requests.
 * It acts as an intermediary between the routes and the service layer.
 */
export class BloodRequestsController {
  /**
   * Initializes the controller with a given service instance.
   * @param {Object} service - The service responsible for business logic and data access.
   */
  constructor(service) {
    this.service = service;
  }

  /**
   * Validates the incoming request using express-validator.
   * Sends a 400 response with error details if validation fails.
   * @param {Object} req - The Express request object.
   * @param {Object} res - The Express response object.
   * @returns {boolean} Returns false if validation passes, otherwise sends a response and returns true.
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
   * Handles GET requests to list all blood requests.
   * @route GET /blood_requests
   * @returns {Array} List of all blood requests.
   */
  list = async (req, res, next) => {
    try {
      const requests = await this.service.listRequests();
      res.json(requests);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handles GET requests to retrieve a specific blood request by ID.
   * @route GET /blood_requests/:id
   * @returns {Object} The requested blood request, or 404 if not found.
   */
  get = async (req, res, next) => {
    if (this._validate(req, res)) return;
    try {
      const result = await this.service.getRequest(req.params.id);
      if (!result) {
        return sendApiError(res, 404, "Blood request not found");
      }
      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handles POST requests to create a new blood request.
   * @route POST /blood_requests
   * @returns {Object} The created blood request with status 201.
   */
  create = async (req, res, next) => {
    if (this._validate(req, res)) return;
    try {
      const result = await this.service.createRequest(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handles PUT requests to update an existing blood request by ID.
   * @route PUT /blood_requests/:id
   * @returns {Object} The updated blood request, or 404 if not found.
   */
  update = async (req, res, next) => {
    if (this._validate(req, res)) return;
    try {
      const result = await this.service.updateRequest(req.params.id, req.body);
      if (!result) {
        return sendApiError(res, 404, "Blood request not found");
      }
      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handles DELETE requests to remove a blood request by ID.
   * @route DELETE /blood_requests/:id
   * @returns {void} Sends 204 on successful deletion, or 404 if not found.
   */
  delete = async (req, res, next) => {
    if (this._validate(req, res)) return;
    try {
      const ok = await this.service.deleteRequest(req.params.id);
      if (!ok) {
        return sendApiError(res, 404, "Blood request not found");
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
