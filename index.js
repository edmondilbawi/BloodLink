import express from "express";
import dotenv from "dotenv";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { healthCheck } from "./config/db.js";
import { userRoutes } from "./routes/UserRoutes.js";
import { donorProfilesRoutes } from "./routes/DonorProfilesRoutes.js";
import { donorPledgesRoutes } from "./routes/DonorPledgesRoutes.js";
import { donationsRoutes } from "./routes/DonationsRoutes.js";
import { bloodRequestsRoutes } from "./routes/BloodRequestsRoutes.js";
import { doctorsRoutes } from "./routes/DoctorsRoutes.js";
import { servicesRoutes } from "./routes/ServicesRoutes.js";
import { bloodInventoryRoutes } from "./routes/BloodInventoryRoutes.js";
import { authRoutes } from "./routes/AuthRoutes.js";
import { webRoutes } from "./routes/WebRoutes.js";
import { HttpError } from "./errors/HttpError.js";
import { attachSession, issueCsrfToken } from "./middleware/security.js";
import { HOSPITAL } from "./data/hospitalData.js";

dotenv.config({ quiet: true });
export const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  })
);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.use(attachSession);
app.use(issueCsrfToken);
app.use((req, res, next) => {
  res.locals.hospital = HOSPITAL;
  next();
});

/**
 * @fileoverview
 * Main Express server setup for the BloodLink API.
 * This file initializes the application, registers routes, and connects to the database.
 * It also includes a `/health` endpoint for uptime and database connectivity checks.
 *
 * @module server
 */

/**
 * @route GET /health
 * @group System
 * @summary Health check endpoint.
 * @description
 * Returns the current status of the server and verifies the database connection.
 * This endpoint is commonly used by monitoring tools such as Docker, Kubernetes,
 * or uptime monitors to ensure the API is responsive.
 *
 * @returns {200} JSON response indicating `UP` and `CONNECTED` if successful.
 * @returns {500} JSON response indicating failure or database connection issues.
 *
 * @example
 * // Successful response
 * {
 *   "status": "UP",
 *   "db": "CONNECTED"
 * }
 */
app.get("/health", async (req, res) => {
  try {
    const healthy = await healthCheck();
    if (healthy) {
      res.status(200).json({ status: "UP", db: "CONNECTED" });
    } else {
      res
        .status(500)
        .json({ status: "DOWN", db: "FAILED", error: "Health check failed" });
    }
  } catch (error) {
    console.error("Health check failed:", error);
    res.status(500).json({ status: "DOWN", error: "Health check failed" });
  }
});

/**
 * @section API Routes
 * @description
 * Register all major API route modules. Each module handles its respective
 * domain logic (users, donations, donor profiles, etc.) through controllers and services.
 */
app.use("/", webRoutes);
app.use("/api/users", userRoutes);
app.use("/api/donor_profiles", donorProfilesRoutes);
app.use("/api/donor_pledges", donorPledgesRoutes);
app.use("/api/donations", donationsRoutes);
app.use("/api/blood_requests", bloodRequestsRoutes);
app.use("/api/doctors", doctorsRoutes);
app.use("/api/services", servicesRoutes);
app.use("/api/blood_inventory", bloodInventoryRoutes);
app.use("/auth", authRoutes);

/**
 * Catch-all handler for routes that were not matched earlier. Sends JSON for API paths and
 * renders the error view for browser requests.
 */
app.use((req, res, next) => {
  const notFoundError = new HttpError(404, "Resource not found");
  next(notFoundError);
});

/**
 * Centralized error-handling middleware. Ensures consistent error responses for both API
 * consumers and server-rendered pages.
 * eslint-disable-next-line no-unused-vars
 */
export const errorHandler = (err, req, res, next) => {
  const status =
    Number.isInteger(err?.status) && err.status >= 400 && err.status < 600
      ? err.status
      : 500;
  const isUnexpected = status >= 500;
  const message = isUnexpected
    ? "Internal server error"
    : err?.message || "Request failed";
  const isApiRoute =
    req.originalUrl?.startsWith("/api/") || req.originalUrl?.startsWith("/auth/");

  if (isUnexpected) {
    console.error("Unhandled request error:", err);
  }

  if (isApiRoute || req.accepts(["html", "json"]) === "json") {
    const payload = { error: message };
    if (!isUnexpected && err?.details) payload.details = err.details;
    return res.status(status).json(payload);
  }

  return res.status(status).render("pages/error", {
    title: "Error",
    currentPath: req.path,
    message: isUnexpected
      ? "Something went wrong. Please try again later."
      : message
  });
};

app.use(errorHandler);

/**
 * Application server port configuration.
 * Defaults to 4000 if `PORT` is not specified in `.env`.
 * @constant
 * @type {number}
 */
const PORT = process.env.PORT || 4000;

/**
 * Starts the Express server and connects to the PostgreSQL database.
 * Logs the result to the console for startup diagnostics.
 *
 * @async
 * @function
 */
export const startServer = (port = PORT) =>
  app.listen(port, async () => {
    try {
      await healthCheck();
      console.log(`The server is running on port ${port}`);
    } catch (err) {
      console.error("Database connection error:", err.message);
    }
  });

const isMainModule = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMainModule) startServer();
