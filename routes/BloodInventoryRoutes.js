import { Router } from "express";
import { BloodInventoryController } from "../controllers/BloodInventoryController.js";
import { BloodInventoryRepository } from "../repositories/BloodInventoryRepository.js";
import { requireAdminApi, verifyApiMutation } from "../middleware/security.js";

const controller = new BloodInventoryController(new BloodInventoryRepository());
export const bloodInventoryRoutes = Router();

bloodInventoryRoutes.get("/", controller.list);
bloodInventoryRoutes.put("/:bloodType", requireAdminApi, verifyApiMutation, controller.update);
