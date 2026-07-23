import { requireWebAuth, verifyCsrf } from "../../middleware/security.js";
import { HOSPITAL, listDoctors, listServices } from "./context.js";

const requirePatient = requireWebAuth(["patient"]);

export const registerPatientRoutes = (router) => {
  router.get("/patient/dashboard", requirePatient, async (req, res) => {
    const [services, doctors] = await Promise.all([
      listServices(),
      listDoctors()
    ]);
    res.render("pages/patient-dashboard", {
      title: "Patient Dashboard",
      currentPath: "/patient/dashboard",
      session: req.session,
      hospital: HOSPITAL,
      donorIntent: req.query.donor_intent === "1",
      services: services.slice(0, 4),
      doctors: doctors.slice(0, 4)
    });
  });

  router.get("/recipient/request", requirePatient, (req, res) => {
    res.redirect("/contact?blood_request=admin_only");
  });

  router.post("/recipient/request", requirePatient, verifyCsrf, (req, res) => {
    res.redirect("/contact?blood_request=admin_only");
  });

  router.get("/my_requests", requirePatient, (req, res) => {
    res.redirect("/requests");
  });
};
