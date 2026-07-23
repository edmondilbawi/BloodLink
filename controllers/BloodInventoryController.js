import { sendApiError } from "../utils/apiResponses.js";

export class BloodInventoryController {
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

  update = async (req, res, next) => {
    try {
      const item = await this.repository.update(req.params.bloodType, req.body.units);
      if (!item) return sendApiError(res, 404, "Inventory item not found");
      return res.json(item);
    } catch (error) {
      return next(error);
    }
  };
}
