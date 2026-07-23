import { validationResult } from "express-validator";
import {
  requireWebAuth,
  updateSession,
  verifyCsrf
} from "../../middleware/security.js";
import { donorRegistrationValidators } from "../../validators/WebValidators.js";
import {
  BLOOD_GROUPS,
  DAYS_BETWEEN_DONATIONS,
  donorProfilesRepository,
  formatDateTimeLabel,
  formatErrors,
  getDonors,
  getNextEligibleDate,
  getNotifications,
  renderDonorRegistrationForm,
  splitBloodGroup,
  urgencyVariant
} from "./context.js";

const requireDonor = requireWebAuth(["donor"]);

export const registerDonorRoutes = (router) => {
  router.get(
    ["/donor/register", "/donor/setup"],
    requireDonor,
    (req, res) => {
      renderDonorRegistrationForm(req, res, { values: {} });
    }
  );

  router.post(
    ["/donor/register", "/donor/setup"],
    requireDonor,
    verifyCsrf,
    donorRegistrationValidators(),
    async (req, res) => {
      const validation = validationResult(req);
      const values = {
        blood_group: req.body.blood_group || "",
        location: req.body.location?.trim() || "",
        phone: req.body.phone?.trim() || "",
        eligibility: req.body.eligibility || "",
        last_donation_date: req.body.last_donation_date || ""
      };

      if (!validation.isEmpty()) {
        return renderDonorRegistrationForm(req, res, {
          errors: formatErrors(validation),
          values
        });
      }

      const parsed = splitBloodGroup(values.blood_group);
      const lastDonation = values.last_donation_date || null;
      const cooldownEnds = lastDonation
        ? new Date(`${lastDonation}T00:00:00`)
        : null;
      if (cooldownEnds) {
        cooldownEnds.setDate(
          cooldownEnds.getDate() + DAYS_BETWEEN_DONATIONS
        );
      }

      try {
        await donorProfilesRepository.saveRegistration(req.session.userId, {
          phone: values.phone,
          location: values.location,
          blood_type: parsed.blood_type,
          rhesus: parsed.rhesus,
          last_donation_at: lastDonation,
          cooldown_ends_at: cooldownEnds
            ? cooldownEnds.toISOString().slice(0, 10)
            : null
        });
        updateSession(req, {
          phone: values.phone,
          role: "donor",
          blood_type: parsed.blood_type,
          rhesus: parsed.rhesus
        });
        return renderDonorRegistrationForm(req, res, {
          successMessage:
            "Donor profile saved and pending hospital verification. Matching begins only after verification.",
          values: {}
        });
      } catch (error) {
        console.error("Failed to persist donor profile:", error);
        return res.status(503).render("pages/donor-setup", {
          title: "Donor registration",
          currentPath: "/donor/register",
          errors: {},
          values,
          successMessage: null,
          formError:
            "Your donor profile could not be saved. No changes were recorded; please try again later.",
          bloodGroups: BLOOD_GROUPS,
          session: req.session
        });
      }
    }
  );

  router.get("/donor/dashboard", requireDonor, async (req, res) => {
    const donors = await getDonors();
    const donor =
      donors.find((item) => item.email === req.session.email) || null;
    const donorNotifications = getNotifications()
      .filter(
        (notification) =>
          !donor || notification.donorEmail === donor.email
      )
      .map((notification) => ({
        ...notification,
        created_at_label: formatDateTimeLabel(notification.created_at),
        urgencyVariant: urgencyVariant(notification.urgency)
      }));

    res.render("pages/donor-dashboard", {
      title: "Donor Dashboard",
      currentPath: "/donor/dashboard",
      donor,
      nextEligibleDate: getNextEligibleDate(donor?.last_donation_at),
      notifications: donorNotifications
    });
  });

  router.get("/donor/matches", requireDonor, (req, res) => {
    res.redirect("/donor/dashboard");
  });

  router.post("/donor/matches", requireDonor, verifyCsrf, (req, res) => {
    res.redirect("/donor/dashboard");
  });
};
