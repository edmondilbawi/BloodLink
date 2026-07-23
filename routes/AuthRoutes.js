import { Router } from "express";
import { validationResult } from "express-validator";
import { UserRepository } from "../repositories/UserRepository.js";
import { authRateLimiter, createSession, registrationRateLimiter, verifyCsrf } from "../middleware/security.js";
import { apiRegistrationValidators, loginValidators } from "../validators/AuthValidators.js";
import { normalizePublicRole } from "../utils/roles.js";
import { sendApiError, sendValidationErrors } from "../utils/apiResponses.js";
import { hashPassword, passwordMatches } from "../utils/passwords.js";

const repo = new UserRepository();
export const authRoutes = Router();

/**
 * @route POST /register
 * @group Authentication
 * @summary Registers a new user.
 * @description Validates input data, hashes the password, and creates a new user record in the database.
 * @param {string} full_name.body.required - Full name of the user.
 * @param {string} email.body.required - Email address (must be a valid email format).
 * @param {string} phone.body.required - Phone number.
 * @param {string} password.body.required - Password (minimum 8 characters).
 * @param {string} role.body - Optional public role: "patient" or "donor" only.
 * @param {string} home_address.body.required - User’s home address.
 * @param {("A"|"B"|"AB"|"O")} blood_type.body.required - User’s blood type.
 * @param {("+"|"-")} rhesus.body.required - User’s Rhesus factor.
 * @returns {Promise<UserModel>} 201 - The newly registered user record.
 * @throws {400} ValidationError - If input validation fails.
 * @throws {500} ServerError - If the database operation fails.
 */
authRoutes.post(
  "/register",
  registrationRateLimiter,
  verifyCsrf,
  apiRegistrationValidators(),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return sendValidationErrors(res, errors);

    try {
      const existingUser = await repo.findByEmail(req.body.email);
      if (existingUser) return sendApiError(res, 409, "Email already registered");

      const hashed = hashPassword(req.body.password);
      const userData = {
        full_name: req.body.full_name,
        email: req.body.email,
        phone: req.body.phone,
        password_hash: hashed,
        role: normalizePublicRole(req.body.role),
        home_address: req.body.home_address,
        blood_type: req.body.blood_type,
        rhesus: req.body.rhesus
      };

      const newUser = await repo.create(userData);
      createSession(res, newUser);
      return res.status(201).json({ user: newUser.toSafeObject() });
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * @route POST /login
 * @group Authentication
 * @summary Authenticates an existing user.
 * @description Verifies email and password credentials and returns a success message if valid.
 * @param {string} email.body.required - User’s registered email address.
 * @param {string} password.body.required - Plaintext password.
 * @returns {Promise<Object>} 200 - Success response containing user data.
 * @returns {401} Unauthorized - Invalid email or password.
 * @throws {400} ValidationError - If input validation fails.
 * @throws {500} ServerError - If an unexpected error occurs.
 */
authRoutes.post(
  "/login",
  authRateLimiter,
  verifyCsrf,
  loginValidators(),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return sendValidationErrors(res, errors);

    try {
      const user = await repo.findByEmail(req.body.email);

      if (!user) return sendApiError(res, 401, "Invalid email or password");

      const validPassword = passwordMatches(req.body.password, user.password_hash);
      if (!validPassword) return sendApiError(res, 401, "Invalid email or password");

      createSession(res, user);
      return res.json({ message: "Login successful", user: user.toSafeObject() });
    } catch (error) {
      return next(error);
    }
  }
);
