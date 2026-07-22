import { body, param } from "express-validator";
import { BLOOD_TYPES, RHESUS_FACTORS } from "../services/utils/bloodMatching.js";

/**
 * @module validators/DonationsValidators
 * @description
 * Validation middleware for the Donations API.
 * Ensures all incoming route parameters and body fields are correctly formatted
 * before being passed to the controller or service layer.
 */

/**
 * Validation chain for verifying the `id` route parameter.
 * Ensures that the provided donation ID is a positive integer.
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
    .withMessage("id must be a positive integer")
];

/**
 * Validation chain for creating or updating donation records.
 * Ensures all required fields are valid and optional fields are properly typed.
 *
 * @constant
 * @type {import("express-validator").ValidationChain[]}
 * @example
 * // Usage:
 * router.post("/", upsertDonation, controller.create);
 * router.put("/:id", [...idParam, ...upsertDonation], controller.update);
 */
export const upsertDonation = [
  body("units_donated")
    .isInt({ min: 1 })
    .withMessage("units_donated must be >= 1"),

  body("outcome")
    .isString()
    .isLength({ min: 1 })
    .withMessage("outcome is required and must be a non-empty string"),

  body("confirmed_by_requester")
    .optional()
    .isBoolean()
    .withMessage("confirmed_by_requester must be a boolean value if provided"),

  body("request_id")
    .optional()
    .isInt({ gt: 0 })
    .withMessage("request_id must be a positive integer"),

  body("donor_blood_type")
    .optional()
    .isString()
    .customSanitizer((value) => value && value.toUpperCase())
    .isIn(BLOOD_TYPES)
    .withMessage(`donor_blood_type must be one of: ${BLOOD_TYPES.join(", ")}`),

  body("donor_rhesus")
    .optional()
    .isIn(RHESUS_FACTORS)
    .withMessage("donor_rhesus must be either '+' or '-'")
];
