import { sendApiError } from "../utils/apiResponses.js";

export class ServicesController {
  constructor(repository) {
    this.repository = repository;
  }

  list = async (req, res, next) => {
    try {
      res.json(await this.repository.findAll());
    } catch (error) {
      next(error);
    }
  };

  get = async (req, res, next) => {
    try {
      const service = await this.repository.findBySlug(req.params.slug);
      if (!service) return sendApiError(res, 404, "Service not found");
      return res.json(service);
    } catch (error) {
      return next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      res.status(201).json(await this.repository.create(req.body));
    } catch (error) {
      next(error);
    }
  };
}
