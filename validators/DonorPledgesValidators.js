import { body, param } from "express-validator";

/**
 * @module validators/DonorPledgesValidators
 * @description
 * Validation middleware for the Donor Pledges API.
 * Ensures all incoming request parameters and body fields meet
 * the expected types and constraints before reaching the controller or service layer.
 */

/**
 * Validation chain for verifying the `id` route parameter.
 * Ensures that the provided donor pledge ID is a positive integer.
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
 * Validation chain for creating or updating donor pledge records.
 * Ensures all required fields are present and properly formatted.
 *
 * @constant
 * @type {import("express-validator").ValidationChain[]}
 * @example
 * // Usage:
 * router.post("/", upsertDonorPledge, controller.create);
 * router.put("/:id", [...idParam, ...upsertDonorPledge], controller.update);
 */
export const upsertDonorPledge = [
  body("pledge_status")
    .isString()
    .withMessage("pledge_status is required and must be a string"),

  body("pledged_units")
    .isInt({ min: 0 })
    .withMessage("pledged_units must be a non-negative integer"),

  body("message")
    .optional()
    .isString()
    .withMessage("message must be a string if provided")
];
