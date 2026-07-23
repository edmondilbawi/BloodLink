import { Router } from "express";
import bcrypt from "bcryptjs";
import { body, validationResult } from "express-validator";
import { UserRepository } from "../repositories/UserRepository.js";
import { BloodRequestsRepository } from "../repositories/BloodRequestsRepository.js";
import { DonorProfilesRepository } from "../repositories/DonorProfilesRepository.js";
import { DoctorRepository } from "../repositories/DoctorRepository.js";
import { ServiceRepository } from "../repositories/ServiceRepository.js";
import { BloodInventoryRepository } from "../repositories/BloodInventoryRepository.js";
import {
  authRateLimiter,
  createSession,
  destroySession,
  registrationRateLimiter,
  requireWebAuth,
  updateSession,
  verifyCsrf
} from "../middleware/security.js";
import {
  BLOOD_GROUPS,
  demoDonors,
  findEligibleDonors,
  getDoctors,
  getEmergencyRequests,
  getInventory,
  getNextEligibleDate,
  getNotifications,
  getServices,
  getStatistics,
  HOSPITAL,
  registerEmergencyRequest,
} from "../data/hospitalData.js";

const router = Router();
const userRepository = new UserRepository();
const bloodRequestsRepository = new BloodRequestsRepository();
const donorProfilesRepository = new DonorProfilesRepository();
const doctorRepository = new DoctorRepository();
const serviceRepository = new ServiceRepository();
const bloodInventoryRepository = new BloodInventoryRepository();

const DAYS_BETWEEN_DONATIONS = 56;
const URGENCY_LEVELS = ["Critical", "High", "Medium", "Low"];
const ROLE_OPTIONS = ["patient", "donor"];
const AVAILABILITY_OPTIONS = ["Available", "Unavailable", "Cooldown"];
const DEMO_MODE = process.env.DEMO_MODE === "true" && process.env.NODE_ENV !== "production";

const fallbackUsers = [
  ...demoDonors.map((donor) => ({
    ...donor
  })),
  {
    userId: 201,
    full_name: "Sara Morgan",
    email: "patient@example.com",
    phone: "+15550147777",
    role: "patient",
    home_address: "Central City",
    blood_type: "O",
    rhesus: "+"
  }
];

const registerValidators = [
  body("full_name").trim().notEmpty().withMessage("Full name is required"),
  body("email").trim().isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters long"),
  body("phone")
    .trim()
    .matches(/^\+?\d[\d\s-]{6,18}$/)
    .withMessage("Phone number must be valid"),
  body("home_address").trim().notEmpty().withMessage("Home address is required"),
  body("role").isIn(ROLE_OPTIONS).withMessage("Choose patient or donor")
];

const loginValidators = [
  body("email").trim().isEmail().withMessage("Email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required")
];

const donorRegistrationValidators = [
  body("blood_group").isIn(BLOOD_GROUPS).withMessage("Select a valid blood type"),
  body("location").trim().notEmpty().withMessage("Location is required"),
  body("phone")
    .trim()
    .matches(/^\+?\d[\d\s-]{6,18}$/)
    .withMessage("Phone number must be valid"),
  body("eligibility").equals("yes").withMessage("Confirm donor eligibility to continue"),
  body("last_donation_date").optional({ checkFalsy: true }).isISO8601().withMessage("Use a valid donation date")
];

const bloodRequestValidators = [
  body("blood_group").isIn(BLOOD_GROUPS).withMessage("Select a valid blood type"),
  body("units_needed").isInt({ min: 1 }).withMessage("Units must be at least 1"),
  body("urgency").isIn(URGENCY_LEVELS).withMessage("Select an urgency level"),
  body("notes").optional({ checkFalsy: true }).trim().isLength({ max: 500 }).withMessage("Message is too long")
];

const formatErrors = (result) =>
  result.array().reduce((acc, error) => {
    acc[error.path] = error.msg;
    return acc;
  }, {});

const requireAdmin = requireWebAuth(["admin"]);

const formatDateLabel = (value) => {
  if (!value) return "Not set";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
};

const formatDateTimeLabel = (value) => {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
};

const urgencyVariant = (urgency = "") => {
  const normalized = urgency.toLowerCase();
  if (normalized === "critical" || normalized === "high") return "high";
  if (normalized === "medium") return "medium";
  return "low";
};

const inventoryVariant = (status = "") => {
  const normalized = status.toLowerCase();
  if (normalized === "critical") return "critical";
  if (normalized === "low") return "low";
  return "stable";
};

const splitBloodGroup = (bloodGroup = "") => ({
  blood_type: bloodGroup.replace(/[+-]/g, ""),
  rhesus: bloodGroup.includes("-") ? "-" : "+"
});

const mergeUniqueUsers = (primary = [], secondary = []) => {
  const seen = new Set();
  return [...primary, ...secondary].filter((user) => {
    const key = String(user.email || user.userId || "").toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const safeListUsers = async () => {
  try {
    const users = await userRepository.findAll();
    return DEMO_MODE ? mergeUniqueUsers(users, fallbackUsers) : users;
  } catch (error) {
    if (DEMO_MODE) {
      console.warn("Using demo users because the database is unavailable:", error.message);
      return fallbackUsers;
    }
    throw error;
  }
};

const safeFindUserByEmail = async (email) => {
  try {
    return await userRepository.findByEmail(email);
  } catch (error) {
    if (!DEMO_MODE) throw error;
    console.warn("User lookup is unavailable in demo mode:", error.message);
    return null;
  }
};

const safeCreateUser = async (data) => userRepository.create(data);

const safeListProfiles = async () => {
  try {
    return await donorProfilesRepository.findAll();
  } catch (error) {
    if (!DEMO_MODE) throw error;
    console.warn("Using demo donor profiles because the database is unavailable:", error.message);
    return fallbackUsers
      .filter((user) => String(user.role).toLowerCase() === "donor")
      .map((user) => ({
        donorId: user.userId,
        userId: user.userId,
        blood_type: user.blood_type,
        rhesus: user.rhesus,
        availability_status: user.availability_status,
        eligibility: true,
        is_verified: true,
        last_donation_at: user.last_donation_at || null,
        cooldown_ends_at: user.cooldown_ends_at || null
      }));
  }
};

const composeDonorList = (users, profiles) => {
  const profileMap = new Map(profiles.map((profile) => [String(profile.userId || profile.donorId), profile]));
  return users
    .filter((user) => String(user.role || "").toLowerCase() === "donor")
    .map((user) => {
      const profile = profileMap.get(String(user.userId));
      const validBlood =
        ["A", "B", "AB", "O"].includes(profile?.blood_type) &&
        ["+", "-"].includes(profile?.rhesus);
      const lastDonation = profile?.last_donation_at || null;
      return {
        ...user,
        blood_type: validBlood ? profile.blood_type : null,
        rhesus: validBlood ? profile.rhesus : null,
        profile_complete: Boolean(profile && validBlood),
        is_verified: profile?.is_verified === true,
        eligibility: profile?.eligibility === true,
        availability_status: profile?.availability_status || "Incomplete",
        last_donation_at: lastDonation,
        location: profile?.location || user.home_address,
        next_eligible_date: getNextEligibleDate(lastDonation),
        blood_group: validBlood ? `${profile.blood_type}${profile.rhesus}` : "Not set"
      };
    });
};

const getDonors = async () => composeDonorList(await safeListUsers(), await safeListProfiles());

const mergeBy = (primary, secondary, keyFor) => {
  const seen = new Set();
  return [...primary, ...secondary].filter((item) => {
    const key = String(keyFor(item) || "").toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const listDoctors = async (filters = {}) => {
  try {
    const databaseDoctors = await doctorRepository.findAll(filters);
    return mergeBy(databaseDoctors, getDoctors(filters), (doctor) => doctor.email || doctor.name);
  } catch (error) {
    if (DEMO_MODE) return getDoctors(filters);
    throw error;
  }
};

const listServices = async () => {
  try {
    const databaseServices = await serviceRepository.findAll();
    return mergeBy(databaseServices, getServices(), (service) => service.slug);
  } catch (error) {
    if (DEMO_MODE) return getServices();
    throw error;
  }
};

const listInventory = async () => {
  try {
    const databaseInventory = await bloodInventoryRepository.findAll();
    return mergeBy(databaseInventory, getInventory(), (item) => item.blood_type);
  } catch (error) {
    if (DEMO_MODE) return getInventory();
    throw error;
  }
};

const listRequests = async () => {
  try {
    const databaseRequests = await bloodRequestsRepository.findAll();
    return databaseRequests.map((request) => ({
      ...request,
      blood_group: `${request.needed_blood_type}${request.needed_rhesus}`
    }));
  } catch (error) {
    if (DEMO_MODE) return getEmergencyRequests();
    throw error;
  }
};

const doctorMetadata = (doctors) => ({
  specialties: [...new Set(doctors.map((doctor) => doctor.specialty).filter(Boolean))].sort(),
  availabilityOptions: [...new Set(doctors.map((doctor) => doctor.availability).filter(Boolean))].sort(),
  genderOptions: [...new Set(doctors.map((doctor) => doctor.gender).filter(Boolean))].sort()
});

const renderRegisterForm = (res, options = {}) => {
  res.render("pages/register", {
    title: "Create account",
    currentPath: "/register",
    errors: options.errors || {},
    values: options.values || {},
    formError: options.formError || null,
    roleOptions: ROLE_OPTIONS
  });
};

const renderLoginForm = (res, options = {}) => {
  res.status(options.status || 200).render("pages/login", {
    title: "Sign in",
    currentPath: "/login",
    errors: options.errors || {},
    values: options.values || {},
    formError: options.formError || null,
    successMessage: options.successMessage || null
  });
};

const renderDonorRegistrationForm = (req, res, options = {}) => {
  const session = req.session;
  res.render("pages/donor-setup", {
    title: "Donor registration",
    currentPath: "/donor/register",
    errors: options.errors || {},
    values: options.values || {},
    successMessage: options.successMessage || null,
    formError: options.formError || null,
    bloodGroups: BLOOD_GROUPS,
    session
  });
};

const renderAdminDashboard = async (req, res, options = {}) => {
  const [donors, rawInventory, rawRequests, doctors, services] = await Promise.all([
    getDonors(),
    listInventory(),
    listRequests(),
    listDoctors(),
    listServices()
  ]);
  const inventory = rawInventory.map((item) => ({
    ...item,
    variant: inventoryVariant(item.status)
  }));
  const requests = rawRequests.map((request) => ({
    ...request,
    created_at_label: formatDateTimeLabel(request.created_at),
    urgencyVariant: urgencyVariant(request.urgency)
  }));
  const notifications = getNotifications().map((notification) => ({
    ...notification,
    created_at_label: formatDateTimeLabel(notification.created_at),
    urgencyVariant: urgencyVariant(notification.urgency)
  }));

  res.render("pages/admin-dashboard", {
    title: "Admin Dashboard",
    currentPath: "/admin",
    hospital: HOSPITAL,
    stats: {
      ...getStatistics(),
      donors: donors.length,
      activeRequests: requests.length,
      notifications: notifications.length,
      criticalStock: inventory.filter((item) => item.status === "Critical").length
    },
    doctors,
    services,
    donors,
    inventory,
    requests,
    notifications,
    bloodGroups: BLOOD_GROUPS,
    urgencyLevels: URGENCY_LEVELS,
    availabilityOptions: AVAILABILITY_OPTIONS,
    successMessage: options.successMessage || null,
    formError: options.formError || null,
    broadcastSummary: options.broadcastSummary || null
  });
};

router.get("/", async (req, res) => {
  const [allServices, allDoctors, inventory] = await Promise.all([
    listServices(),
    listDoctors(),
    listInventory()
  ]);
  const services = allServices.slice(0, 6);
  const doctors = allDoctors.slice(0, 3);

  res.render("pages/home", {
    title: "Home",
    currentPath: "/",
    hospital: HOSPITAL,
    stats: getStatistics(),
    services,
    doctors,
    inventory,
    criticalTypes: inventory.filter((item) => item.status === "Critical")
  });
});

router.get("/login", (req, res) => {
  renderLoginForm(res, {
    successMessage: req.query.registered ? "Account created. Sign in to continue." : null
  });
});

router.post("/login", authRateLimiter, verifyCsrf, loginValidators, async (req, res) => {
  const validation = validationResult(req);
  const values = { email: req.body.email || "" };

  if (!validation.isEmpty()) {
    return renderLoginForm(res, { status: 400, errors: formatErrors(validation), values });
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

    const validPassword = bcrypt.compareSync(req.body.password, user.password_hash);
    if (!validPassword) {
      return renderLoginForm(res, {
        status: 401,
        errors: { password: "Incorrect password" },
        values
      });
    }

    createSession(res, user);
    const role = String(user.role || "patient").toLowerCase();
    if (role === "admin") return res.redirect("/admin");
    if (role === "donor") return res.redirect("/donor/dashboard");
    return res.redirect("/patient/dashboard");
  } catch (error) {
    console.error("Login failed:", error);
    return renderLoginForm(res, {
      status: 503,
      formError: "Unable to sign you in right now. Please try again.",
      values
    });
  }
});

router.post("/logout", requireWebAuth(), verifyCsrf, (req, res) => {
  destroySession(req, res);
  res.redirect("/");
});

router.get("/register", (req, res) => {
  renderRegisterForm(res, { values: { role: "patient" } });
});

router.post("/register", registrationRateLimiter, verifyCsrf, registerValidators, async (req, res) => {
  const validation = validationResult(req);
  const values = {
    full_name: req.body.full_name?.trim() || "",
    email: req.body.email || "",
    phone: req.body.phone?.trim() || "",
    home_address: req.body.home_address?.trim() || "",
    role: req.body.role || "patient"
  };

  if (!validation.isEmpty()) {
    return renderRegisterForm(res, { errors: formatErrors(validation), values });
  }

  try {
    const existingUser = await safeFindUserByEmail(values.email);
    if (existingUser) {
      return renderRegisterForm(res, {
        errors: { email: "This email address is already registered" },
        values
      });
    }

    const hashedPassword = bcrypt.hashSync(req.body.password, 10);
    const createdUser = await safeCreateUser({
      full_name: values.full_name,
      email: values.email,
      phone: values.phone,
      password_hash: hashedPassword,
      role: values.role,
      home_address: values.home_address,
      blood_type: null,
      rhesus: null
    });

    createSession(res, createdUser);
    if (values.role === "donor") return res.redirect("/donor/register");
    return res.redirect("/patient/dashboard");
  } catch (error) {
    console.error("Failed to register user via UI:", error);
    return renderRegisterForm(res, {
      formError: "Unable to create your account right now. Please try again later.",
      values
    });
  }
});

router.get("/choose-role", requireWebAuth(), (req, res) => {
  const session = req.session;
  res.render("pages/choose-role", {
    title: "Choose role",
    currentPath: "/choose-role",
    fullName: session?.full_name || "there"
  });
});

router.get("/patient/dashboard", requireWebAuth(["patient"]), async (req, res) => {
  const session = req.session;
  const [services, doctors] = await Promise.all([listServices(), listDoctors()]);
  res.render("pages/patient-dashboard", {
    title: "Patient Dashboard",
    currentPath: "/patient/dashboard",
    session,
    hospital: HOSPITAL,
    services: services.slice(0, 4),
    doctors: doctors.slice(0, 4)
  });
});

router.get("/doctors", async (req, res) => {
  const filters = {
    specialty: req.query.specialty || "",
    availability: req.query.availability || "",
    gender: req.query.gender || "",
    experience: req.query.experience || ""
  };
  const [doctors, allDoctors] = await Promise.all([listDoctors(filters), listDoctors()]);
  const meta = doctorMetadata(allDoctors);
  res.render("pages/doctors", {
    title: "Find a Doctor",
    currentPath: "/doctors",
    filters,
    doctors,
    specialties: meta.specialties,
    availabilityOptions: meta.availabilityOptions,
    genderOptions: meta.genderOptions
  });
});

router.get("/services", async (req, res) => {
  const [services, doctors] = await Promise.all([listServices(), listDoctors()]);
  res.render("pages/services", {
    title: "Services",
    currentPath: "/services",
    hospital: HOSPITAL,
    services,
    doctors
  });
});

router.get("/services/:slug", async (req, res, next) => {
  const [services, allDoctors] = await Promise.all([listServices(), listDoctors()]);
  const service = services.find((item) => item.slug === req.params.slug);
  if (!service) return next();
  const doctors = allDoctors.filter(
    (doctor) => service.doctorIds?.includes(doctor.id) || doctor.service_slug === service.slug
  );
  res.render("pages/service-detail", {
    title: service.name,
    currentPath: "/services",
    hospital: HOSPITAL,
    service,
    doctors
  });
});

router.get("/about", (req, res) => {
  res.render("pages/about", {
    title: "About",
    currentPath: "/about",
    hospital: HOSPITAL,
    stats: getStatistics()
  });
});

router.get("/contact", (req, res) => {
  res.render("pages/contact", {
    title: "Contact",
    currentPath: "/contact",
    hospital: HOSPITAL,
    adminOnlyMessage: Boolean(req.query.blood_request)
  });
});

router.get(["/donor/register", "/donor/setup"], requireWebAuth(["donor"]), (req, res) => {
  renderDonorRegistrationForm(req, res, { values: {} });
});

router.post(
  ["/donor/register", "/donor/setup"],
  requireWebAuth(["donor"]),
  verifyCsrf,
  donorRegistrationValidators,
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
    return renderDonorRegistrationForm(req, res, { errors: formatErrors(validation), values });
  }

  const parsed = splitBloodGroup(values.blood_group);
  const lastDonation = values.last_donation_date || null;
  const cooldownEnds = lastDonation ? new Date(`${lastDonation}T00:00:00`) : null;
  if (cooldownEnds) cooldownEnds.setDate(cooldownEnds.getDate() + DAYS_BETWEEN_DONATIONS);

  try {
    await donorProfilesRepository.saveRegistration(req.session.userId, {
      phone: values.phone,
      location: values.location,
      blood_type: parsed.blood_type,
      rhesus: parsed.rhesus,
      last_donation_at: lastDonation,
      cooldown_ends_at: cooldownEnds ? cooldownEnds.toISOString().slice(0, 10) : null
    });
    updateSession(req, {
      phone: values.phone,
      role: "donor",
      blood_type: parsed.blood_type,
      rhesus: parsed.rhesus
    });
    return renderDonorRegistrationForm(req, res, {
      successMessage: "Donor profile saved and pending hospital verification. Matching begins only after verification.",
      values: {}
    });
  } catch (error) {
    console.error("Failed to persist donor profile:", error.message);
    return res.status(503).render("pages/donor-setup", {
      title: "Donor registration",
      currentPath: "/donor/register",
      errors: {},
      values,
      successMessage: null,
      formError: "Your donor profile could not be saved. No changes were recorded; please try again later.",
      bloodGroups: BLOOD_GROUPS,
      session: req.session
    });
  }
});

router.get("/donor/dashboard", requireWebAuth(["donor"]), async (req, res) => {
  const session = req.session;
  const donors = await getDonors();
  const donor = donors.find((item) => item.email === session.email) || null;
  const donorNotifications = getNotifications()
    .filter((notification) => !donor || notification.donorEmail === donor.email)
    .map((notification) => ({
      ...notification,
      created_at_label: formatDateTimeLabel(notification.created_at),
      urgencyVariant: urgencyVariant(notification.urgency)
    }));

  res.render("pages/donor-dashboard", {
    title: "Donor Dashboard",
    currentPath: "/donor/dashboard",
    donor,
    donations: [],
    nextEligibleDate: getNextEligibleDate(donor?.last_donation_at),
    notifications: donorNotifications,
    hospital: HOSPITAL
  });
});

router.get("/donor/matches", requireWebAuth(["donor"]), (req, res) => {
  res.redirect("/donor/dashboard");
});

router.post("/donor/matches", requireWebAuth(["donor"]), verifyCsrf, (req, res) => {
  res.redirect("/donor/dashboard");
});

router.get("/recipient/request", requireWebAuth(["patient"]), (req, res) => {
  res.redirect("/contact?blood_request=admin_only");
});

router.post("/recipient/request", requireWebAuth(["patient"]), verifyCsrf, (req, res) => {
  res.redirect("/contact?blood_request=admin_only");
});

router.get("/my_requests", requireWebAuth(["patient"]), (req, res) => {
  res.redirect("/requests");
});

router.get("/requests", async (req, res) => {
  const requests = (await listRequests()).map((request) => ({
    ...request,
    created_at_label: formatDateTimeLabel(request.created_at),
    urgencyVariant: urgencyVariant(request.urgency)
  }));

  res.render("pages/requests", {
    title: "Emergency Blood Requests",
    currentPath: "/requests",
    requests,
    bloodGroups: BLOOD_GROUPS,
    urgencyLevels: URGENCY_LEVELS
  });
});

router.get("/donors", requireAdmin, async (req, res) => {
  const donors = await getDonors();
  res.render("pages/donors", {
    title: "Donor Database",
    currentPath: "/donors",
    donors
  });
});

router.get("/admin", async (req, res) => {
  const session = req.session;
  if (session?.role !== "admin") {
    return res.render("pages/admin-login", { title: "Admin Login", currentPath: "/admin", error: null });
  }
  return renderAdminDashboard(req, res);
});

router.post("/admin/login", authRateLimiter, verifyCsrf, (req, res) => {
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
    blood_type: "O",
    rhesus: "+"
  });
  res.redirect("/admin");
});

router.post("/admin/logout", requireAdmin, verifyCsrf, (req, res) => {
  destroySession(req, res);
  res.redirect("/admin");
});

router.post("/admin/blood-request", requireAdmin, verifyCsrf, bloodRequestValidators, async (req, res) => {
  const validation = validationResult(req);
  if (!validation.isEmpty()) {
    return renderAdminDashboard(req, res, { formError: validation.array()[0].msg });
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
    console.error("Emergency request could not be saved:", error.message);
    return res.status(503).render("pages/error", {
      title: "Request not saved",
      currentPath: "/admin",
      statusCode: 503,
      message: "The emergency request could not be saved. No outreach drafts were prepared."
    });
  }

  const donors = await getDonors();
  const result = registerEmergencyRequest(
    {
      blood_group: req.body.blood_group,
      units_needed: req.body.units_needed,
      urgency: req.body.urgency,
      notes: req.body.notes
    },
    donors
  );

  return renderAdminDashboard(req, res, {
    successMessage: "Urgent blood request saved and donor outreach drafts prepared. No messages were sent externally.",
    broadcastSummary: {
      bloodGroup: result.request.blood_group,
      units: result.request.units_needed,
      urgency: result.request.urgency,
      donorCount: result.eligibleDonors.length
    }
  });
});

router.post("/admin/inventory", requireAdmin, verifyCsrf, async (req, res) => {
  await bloodInventoryRepository.update(req.body.blood_type, req.body.units);
  res.redirect("/admin#inventory");
});

router.post("/admin/doctors", requireAdmin, verifyCsrf, async (req, res) => {
  await doctorRepository.create(req.body);
  res.redirect("/admin#doctors");
});

router.post("/admin/services", requireAdmin, verifyCsrf, async (req, res) => {
  await serviceRepository.create(req.body);
  res.redirect("/admin#services");
});

export const webRoutes = router;
