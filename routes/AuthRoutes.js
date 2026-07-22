import { Router } from "express";
import bcrypt from "bcryptjs";
import { body, validationResult } from "express-validator";
import { UserRepository } from "../repositories/UserRepository.js";
import { authRateLimiter, createSession, registrationRateLimiter, verifyCsrf } from "../middleware/security.js";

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
  [
    body("full_name").trim().notEmpty(),
    body("email").trim().isEmail().normalizeEmail(),
    body("phone").trim().isString().notEmpty(),
    body("password").isLength({ min: 8 }),
    body("role").optional().isIn(["patient", "donor"]),
    body("home_address").trim().isString().notEmpty(),
    body("blood_type").isIn(["A", "B", "AB", "O"]),
    body("rhesus").isIn(["+", "-"])
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const existingUser = await repo.findByEmail(req.body.email);
      if (existingUser) return res.status(409).json({ message: "Email already registered" });

      const hashed = bcrypt.hashSync(req.body.password, 10);
      const userData = {
        full_name: req.body.full_name,
        email: req.body.email,
        phone: req.body.phone,
        password_hash: hashed,
        role: req.body.role === "donor" ? "donor" : "patient",
        home_address: req.body.home_address,
        blood_type: req.body.blood_type,
        rhesus: req.body.rhesus
      };

      const newUser = await repo.create(userData);
      createSession(res, newUser);
      return res.status(201).json({ user: newUser.toSafeObject() });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Server error during registration" });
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
  [
    body("email").isEmail(),
    body("password").isString()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const user = await repo.findByEmail(req.body.email);

      if (!user) return res.status(401).json({ message: "Invalid email or password" });

      const validPassword = bcrypt.compareSync(req.body.password, user.password_hash);
      if (!validPassword) return res.status(401).json({ message: "Invalid email or password" });

      createSession(res, user);
      return res.json({ message: "Login successful", user: user.toSafeObject() });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Server error during login" });
    }
  }
);
