import { validationResult } from "express-validator";
import {
  authRateLimiter,
  createSession,
  destroySession,
  registrationRateLimiter,
  requireWebAuth,
  verifyCsrf
} from "../../middleware/security.js";
import {
  loginValidators,
  webRegistrationValidators
} from "../../validators/AuthValidators.js";
import { dashboardPathForRole, normalizePublicRole } from "../../utils/roles.js";
import { hashPassword, passwordMatches } from "../../utils/passwords.js";
import {
  formatErrors,
  renderLoginForm,
  renderRegisterForm,
  safeCreateUser,
  safeFindUserByEmail
} from "./context.js";

export const registerAuthRoutes = (router) => {
  router.get("/login", (req, res) => {
    renderLoginForm(res, {
      successMessage: req.query.registered
        ? "Account created. Sign in to continue."
        : null
    });
  });

  router.post(
    "/login",
    authRateLimiter,
    verifyCsrf,
    loginValidators(),
    async (req, res) => {
      const validation = validationResult(req);
      const values = { email: req.body.email || "" };

      if (!validation.isEmpty()) {
        return renderLoginForm(res, {
          status: 400,
          errors: formatErrors(validation),
          values
        });
      }

      try {
        const user = await safeFindUserByEmail(values.email);
        if (!user) {
          return renderLoginForm(res, {
            status: 401,
            errors: { email: "No account found with this email" },
            values
          });
        }

        if (!passwordMatches(req.body.password, user.password_hash)) {
          return renderLoginForm(res, {
            status: 401,
            errors: { password: "Incorrect password" },
            values
          });
        }

        createSession(res, user);
        return res.redirect(dashboardPathForRole(user.role));
      } catch (error) {
        console.error("Login failed:", error);
        return renderLoginForm(res, {
          status: 503,
          formError: "Unable to sign you in right now. Please try again.",
          values
        });
      }
    }
  );

  router.post("/logout", requireWebAuth(), verifyCsrf, (req, res) => {
    destroySession(req, res);
    res.redirect("/");
  });

  router.get("/register", (req, res) => {
    const role = req.query.role === "donor" ? "donor" : "patient";
    renderRegisterForm(res, {
      values: { role },
      donorIntent: role === "donor"
    });
  });

  router.post(
    "/register",
    registrationRateLimiter,
    verifyCsrf,
    webRegistrationValidators(),
    async (req, res) => {
      const validation = validationResult(req);
      const values = {
        full_name: req.body.full_name?.trim() || "",
        email: req.body.email || "",
        phone: req.body.phone?.trim() || "",
        home_address: req.body.home_address?.trim() || "",
        role: req.body.role || "patient"
      };

      if (!validation.isEmpty()) {
        return renderRegisterForm(res, {
          status: 400,
          errors: formatErrors(validation),
          values
        });
      }

      try {
        const existingUser = await safeFindUserByEmail(values.email);
        if (existingUser) {
          return renderRegisterForm(res, {
            status: 409,
            errors: { email: "This email address is already registered" },
            values
          });
        }

        const role = normalizePublicRole(values.role);
        const createdUser = await safeCreateUser({
          full_name: values.full_name,
          email: values.email,
          phone: values.phone,
          password_hash: hashPassword(req.body.password),
          role,
          home_address: values.home_address,
          blood_type: null,
          rhesus: null
        });

        createSession(res, createdUser);
        return res.redirect(
          role === "donor" ? "/donor/register" : "/patient/dashboard"
        );
      } catch (error) {
        console.error("Failed to register user via UI:", error);
        return renderRegisterForm(res, {
          status: 503,
          formError:
            "Unable to create your account right now. Please try again later.",
          values
        });
      }
    }
  );

  router.get("/choose-role", requireWebAuth(), (req, res) => {
    res.render("pages/choose-role", {
      title: "Choose role",
      currentPath: "/choose-role",
      fullName: req.session?.full_name || "there"
    });
  });
};
