import { Router } from "express";
import { ServicesController } from "../controllers/ServicesController.js";
import { ServiceRepository } from "../repositories/ServiceRepository.js";
import { requireAdminApi, verifyApiMutation } from "../middleware/security.js";

const controller = new ServicesController(new ServiceRepository());
export const servicesRoutes = Router();

servicesRoutes.get("/", controller.list);
servicesRoutes.get("/:slug", controller.get);
servicesRoutes.post("/", requireAdminApi, verifyApiMutation, controller.create);
