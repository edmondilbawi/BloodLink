import { body, param } from "express-validator";

/**
 * @module validators/BloodRequestsValidators
 * @description
 * Validation middleware for the Blood Requests API.
 * Ensures that all incoming request parameters and body fields
 * meet the expected data types and constraints before reaching
 * the controller or service layer.
 */

/**
 * Validation chain for verifying the `id` route parameter.
 * Ensures that the provided ID is a positive integer.
 *
 * @constant
 * @type {import("express-validator").ValidationChain[]}
 * @example
 * // Usage:
 * router.get("/:id", idParam, controller.get);
 */
export const idParam = [
  param("id")
    .isInt({ gt: 0 })
    .withMessage("id must be a positive integer")
];

/**
 * Validation chain for creating or updating a blood request record.
 * Ensures all mandatory fields are valid and optional fields, if present,
 * match their expected types.
 *
 * @constant
 * @type {import("express-validator").ValidationChain[]}
 * @example
 * // Usage:
 * router.post("/", upsertRequest, controller.create);
 * router.put("/:id", [...idParam, ...upsertRequest], controller.update);
 */
export const upsertRequest = [
  body("needed_blood_type")
    .isString()
    .withMessage("needed_blood_type must be a string"),

  body("needed_rhesus")
    .isString()
    .withMessage("needed_rhesus must be a string"),

  body("units_needed")
    .isInt({ gt: 0 })
    .withMessage("units_needed must be a positive integer"),

  body("hospital_name")
    .isString()
    .withMessage("hospital_name must be a string"),

  body("hospital_address")
    .isString()
    .withMessage("hospital_address must be a string"),

  body("urgency")
    .isString()
    .withMessage("urgency must be a string (e.g., 'Low', 'Medium', 'High')"),

  body("status")
    .optional()
    .isString()
    .withMessage("status must be a string if provided"),

  body("needed_before")
    .isISO8601()
    .withMessage("needed_before must be a valid ISO 8601 date"),

  body("notes")
    .optional()
    .isString()
    .withMessage("notes must be a string if provided")
];
