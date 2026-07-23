import { Router } from "express";
import { registerAdminRoutes } from "./web/adminRoutes.js";
import { registerAuthRoutes } from "./web/authRoutes.js";
import { registerDonorRoutes } from "./web/donorRoutes.js";
import { registerPatientRoutes } from "./web/patientRoutes.js";
import { registerPublicRoutes } from "./web/publicRoutes.js";

const router = Router();

registerPublicRoutes(router);
registerAuthRoutes(router);
registerPatientRoutes(router);
registerDonorRoutes(router);
registerAdminRoutes(router);

export const webRoutes = router;
