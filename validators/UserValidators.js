import { body, param } from "express-validator";
import { SUPPORTED_ROLES } from "../utils/roles.js";

/**
 * @module validators/UserValidators
 * @description
 * Validation middleware for the Users API.
 * Ensures that all incoming parameters and body fields conform to expected
 * types and business rules before passing data to the controller or service layer.
 */

/**
 * Validation chain for verifying the `id` route parameter.
 * Ensures that the provided user ID is a positive integer.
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
 * Validation chain for creating or updating user records.
 * Validates all required user attributes such as name, email, role, and blood type.
 *
 * @constant
 * @type {import("express-validator").ValidationChain[]}
 * @example
 * // Usage:
 * router.post("/", upsertUser, controller.create);
 * router.put("/:id", [...idParam, ...upsertUser], controller.update);
 */
export const upsertUser = [
  body("full_name")
    .isString()
    .isLength({ min: 1 })
    .withMessage("full_name is required and must be a non-empty string"),

  body("email")
    .isEmail()
    .withMessage("A valid email is required"),

  body("phone")
    .isString()
    .withMessage("phone is required and must be a string"),

  body("password")
    .isString()
    .isLength({ min: 8 })
    .withMessage("password must be at least 8 characters long"),

  body("role")
    .isString()
    .isIn(SUPPORTED_ROLES)
    .withMessage("role must be one of: patient, donor, or admin"),

  body("home_address")
    .isString()
    .withMessage("home_address is required and must be a string"),

  body("blood_type")
    .isIn(["A", "B", "AB", "O"])
    .withMessage("blood_type must be one of: A, B, AB, or O"),

  body("rhesus")
    .isIn(["+", "-"])
    .withMessage("rhesus must be '+' or '-'"),
];
