import { validationResult } from "express-validator";
import {
  authRateLimiter,
  createSession,
  destroySession,
  requireWebAuth,
  verifyCsrf
} from "../../middleware/security.js";
import { bloodRequestValidators } from "../../validators/WebValidators.js";
import {
  HOSPITAL,
  URGENCY_LEVELS,
  bloodInventoryRepository,
  bloodRequestsRepository,
  doctorRepository,
  getDonors,
  registerEmergencyRequest,
  renderAdminDashboard,
  serviceRepository,
  splitBloodGroup
} from "./context.js";

const requireAdmin = requireWebAuth(["admin"]);

export const registerAdminRoutes = (router) => {
  router.get(["/admin/login", "/admin/dashboard"], (req, res) => {
    res.redirect("/admin");
  });

  router.get("/admin", async (req, res) => {
    if (!req.session) {
      return res.render("pages/admin-login", {
        title: "Admin Login",
        currentPath: "/admin",
        error: null
      });
    }
    if (req.session.role !== "admin") {
      return res.status(403).render("pages/error", {
        title: "Access denied",
        currentPath: "/admin",
        message: "You do not have permission to view the admin dashboard."
      });
    }
    return renderAdminDashboard(res);
  });

  router.post(
    "/admin/login",
    authRateLimiter,
    verifyCsrf,
    (req, res) => {
      const password = String(req.body.password || "").trim();
      const adminPassword = String(process.env.ADMIN_PASSWORD || "").trim();
      if (!adminPassword || password !== adminPassword) {
        return res.status(401).render("pages/admin-login", {
          title: "Admin Login",
          currentPath: "/admin",
          error: "Invalid admin password"
        });
      }

      createSession(res, {
        userId: "admin",
        full_name: "Hospital Admin",
        email: "admin@myhospital.example",
        phone: HOSPITAL.phone,
        role: "admin",
        blood_type: null,
        rhesus: null
      });
      return res.redirect("/admin");
    }
  );

  router.post("/admin/logout", requireAdmin, verifyCsrf, (req, res) => {
    destroySession(req, res);
    res.redirect("/admin");
  });

  router.get("/donors", requireAdmin, async (req, res) => {
    res.render("pages/donors", {
      title: "Donor Database",
      currentPath: "/donors",
      donors: await getDonors()
    });
  });

  router.post(
    "/admin/blood-request",
    requireAdmin,
    verifyCsrf,
    bloodRequestValidators(URGENCY_LEVELS),
    async (req, res) => {
      const validation = validationResult(req);
      if (!validation.isEmpty()) {
        return renderAdminDashboard(res, {
          formError: validation.array()[0].msg
        });
      }

      try {
        const parsed = splitBloodGroup(req.body.blood_group);
        const neededBefore = new Date();
        neededBefore.setDate(neededBefore.getDate() + 1);
        await bloodRequestsRepository.create({
          needed_blood_type: parsed.blood_type,
          needed_rhesus: parsed.rhesus,
          units_needed: Number(req.body.units_needed),
          hospital_name: HOSPITAL.name,
          hospital_address: HOSPITAL.address,
          urgency: req.body.urgency,
          status: "prepared",
          needed_before: neededBefore,
          notes: req.body.notes || null
        });
      } catch (error) {
        console.error("Emergency request could not be saved:", error);
        return res.status(503).render("pages/error", {
          title: "Request not saved",
          currentPath: "/admin",
          statusCode: 503,
          message:
            "The emergency request could not be saved. No outreach drafts were prepared."
        });
      }

      const result = registerEmergencyRequest(
        {
          blood_group: req.body.blood_group,
          units_needed: req.body.units_needed,
          urgency: req.body.urgency,
          notes: req.body.notes
        },
        await getDonors()
      );

      return renderAdminDashboard(res, {
        successMessage:
          "Urgent blood request saved and donor outreach drafts prepared. No messages were sent externally.",
        outreachSummary: {
          bloodGroup: result.request.blood_group,
          units: result.request.units_needed,
          urgency: result.request.urgency,
          donorCount: result.eligibleDonors.length
        }
      });
    }
  );

  router.post(
    "/admin/inventory",
    requireAdmin,
    verifyCsrf,
    async (req, res) => {
      await bloodInventoryRepository.update(
        req.body.blood_type,
        req.body.units
      );
      res.redirect("/admin#inventory");
    }
  );

  router.post(
    "/admin/doctors",
    requireAdmin,
    verifyCsrf,
    async (req, res) => {
      await doctorRepository.create(req.body);
      res.redirect("/admin#doctors");
    }
  );

  router.post(
    "/admin/services",
    requireAdmin,
    verifyCsrf,
    async (req, res) => {
      await serviceRepository.create(req.body);
      res.redirect("/admin#services");
    }
  );
};
