import { body } from "express-validator";
import { BLOOD_GROUPS } from "../data/hospitalData.js";

export const donorRegistrationValidators = () => [
  body("blood_group").isIn(BLOOD_GROUPS).withMessage("Select a valid blood type"),
  body("location").trim().notEmpty().withMessage("Location is required"),
  body("phone")
    .trim()
    .matches(/^\+?\d[\d\s-]{6,18}$/)
    .withMessage("Phone number must be valid"),
  body("eligibility").equals("yes").withMessage("Confirm donor eligibility to continue"),
  body("last_donation_date")
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage("Use a valid donation date")
];

export const bloodRequestValidators = (urgencyLevels) => [
  body("blood_group").isIn(BLOOD_GROUPS).withMessage("Select a valid blood type"),
  body("units_needed").isInt({ min: 1 }).withMessage("Units must be at least 1"),
  body("urgency").isIn(urgencyLevels).withMessage("Select an urgency level"),
  body("notes")
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Message is too long")
];
