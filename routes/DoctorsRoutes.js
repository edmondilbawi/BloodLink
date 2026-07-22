import { Router } from "express";
import { DoctorsController } from "../controllers/DoctorsController.js";
import { DoctorRepository } from "../repositories/DoctorRepository.js";
import { requireAdminApi, verifyApiMutation } from "../middleware/security.js";

const controller = new DoctorsController(new DoctorRepository());
export const doctorsRoutes = Router();

doctorsRoutes.get("/", controller.list);
doctorsRoutes.post("/", requireAdminApi, verifyApiMutation, controller.create);
