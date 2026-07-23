import { body, param } from "express-validator";

/**
 * @module validators/DonorProfilesValidators
 * @description
 * Validation middleware for the Donor Profiles API.
 * Ensures all incoming parameters and request body fields meet
 * the expected format and constraints before being passed to controllers or services.
 */

/**
 * Validation chain for verifying the `id` route parameter.
 * Ensures that the provided donor profile ID is a positive integer.
 *
 * @constant
 * @type {import("express-validator").ValidationChain[]}
 * @example
 * // Usage:
 * router.get("/:id", idParam, controller.get);
 * router.delete("/:id", idParam, controller.delete);
 */
export const idParam = [
  param("id")
    .isInt({ gt: 0 })
    .withMessage("id must be a positive integer"),
];

/**
 * Validation chain for creating or updating donor profile records.
 * Ensures all required fields are valid and optional fields, if present,
 * follow the expected format and type.
 *
 * @constant
 * @type {import("express-validator").ValidationChain[]}
 * @example
 * // Usage:
 * router.post("/", upsertDonorProfile, controller.create);
 * router.put("/:id", [...idParam, ...upsertDonorProfile], controller.update);
 */
export const upsertDonorProfile = [
  body("blood_type").isIn(["A", "B", "AB", "O"]).withMessage("blood_type must be A, B, AB, or O"),
  body("rhesus").isIn(["+", "-"]).withMessage("rhesus must be + or -"),
  body("eligibility").isBoolean().withMessage("eligibility must be true or false"),
  body("date_of_birth")
    .isISO8601()
    .withMessage("date_of_birth must be a valid date"),

  body("is_verified")
    .isBoolean()
    .withMessage("is_verified must be true or false"),

  body("availability_status")
    .isString()
    .isLength({ min: 1, max: 100 })
    .withMessage("availability_status is required and must be a string between 1–100 characters"),

  body("unavailable_until")
    .optional()
    .isISO8601()
    .withMessage("unavailable_until must be a valid ISO 8601 timestamp"),

  body("last_donation_at")
    .optional()
    .isISO8601()
    .withMessage("last_donation_at must be a valid ISO 8601 timestamp"),

  body("cooldown_ends_at")
    .optional()
    .isISO8601()
    .withMessage("cooldown_ends_at must be a valid ISO 8601 timestamp"),

  body("radius_km")
    .isInt({ min: 0 })
    .withMessage("radius_km must be a non-negative integer"),

  body("dnd_until")
    .optional()
    .isISO8601()
    .withMessage("dnd_until must be a valid ISO 8601 timestamp"),
];
