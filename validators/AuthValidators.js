import { body } from "express-validator";
import { PUBLIC_ROLES } from "../utils/roles.js";

const email = () =>
  body("email")
    .trim()
    .isEmail()
    .withMessage("A valid email is required")
    .normalizeEmail();

const password = () =>
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long");

const phone = () =>
  body("phone")
    .trim()
    .matches(/^\+?\d[\d\s-]{6,18}$/)
    .withMessage("Phone number must be valid");

const commonRegistrationValidators = () => [
  body("full_name").trim().notEmpty().withMessage("Full name is required"),
  email(),
  password(),
  phone(),
  body("home_address").trim().notEmpty().withMessage("Home address is required")
];

export const loginValidators = () => [
  email(),
  body("password").notEmpty().withMessage("Password is required")
];

export const webRegistrationValidators = () => [
  ...commonRegistrationValidators(),
  body("role").isIn(PUBLIC_ROLES).withMessage("Choose patient or donor")
];

export const apiRegistrationValidators = () => [
  ...commonRegistrationValidators(),
  body("role").optional().isIn(PUBLIC_ROLES).withMessage("role must be patient or donor"),
  body("blood_type")
    .isIn(["A", "B", "AB", "O"])
    .withMessage("blood_type must be A, B, AB, or O"),
  body("rhesus").isIn(["+", "-"]).withMessage("rhesus must be + or -")
];
