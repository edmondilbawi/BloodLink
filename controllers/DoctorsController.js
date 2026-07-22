export class DoctorsController {
  constructor(repository) {
    this.repository = repository;
  }

  list = async (req, res, next) => {
    try {
      res.json(await this.repository.findAll(req.query));
    } catch (error) {
      next(error);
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
