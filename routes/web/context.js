import { UserRepository } from "../../repositories/UserRepository.js";
import { BloodRequestsRepository } from "../../repositories/BloodRequestsRepository.js";
import { DonorProfilesRepository } from "../../repositories/DonorProfilesRepository.js";
import { DoctorRepository } from "../../repositories/DoctorRepository.js";
import { ServiceRepository } from "../../repositories/ServiceRepository.js";
import { BloodInventoryRepository } from "../../repositories/BloodInventoryRepository.js";
import {
  BLOOD_GROUPS,
  demoDonors,
  getDoctors,
  getEmergencyRequests,
  getInventory,
  getNextEligibleDate,
  getNotifications,
  getServices,
  getStatistics,
  HOSPITAL,
  registerEmergencyRequest
} from "../../data/hospitalData.js";
import { PUBLIC_ROLES } from "../../utils/roles.js";

export {
  BLOOD_GROUPS,
  getNextEligibleDate,
  getNotifications,
  getStatistics,
  HOSPITAL,
  registerEmergencyRequest
};

export const DAYS_BETWEEN_DONATIONS = 56;
export const URGENCY_LEVELS = Object.freeze(["Critical", "High", "Medium", "Low"]);

const DEMO_MODE =
  process.env.DEMO_MODE === "true" && process.env.NODE_ENV !== "production";

const userRepository = new UserRepository();
export const bloodRequestsRepository = new BloodRequestsRepository();
export const donorProfilesRepository = new DonorProfilesRepository();
export const doctorRepository = new DoctorRepository();
export const serviceRepository = new ServiceRepository();
export const bloodInventoryRepository = new BloodInventoryRepository();

const fallbackUsers = [
  ...demoDonors,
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

export const formatErrors = (result) =>
  result.array().reduce((errors, error) => {
    errors[error.path] = error.msg;
    return errors;
  }, {});

export const formatDateTimeLabel = (value) => {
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

export const urgencyVariant = (urgency = "") => {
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

export const splitBloodGroup = (bloodGroup = "") => ({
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
    if (!DEMO_MODE) throw error;
    console.warn("Using demo users because the database is unavailable:", error.message);
    return fallbackUsers;
  }
};

export const safeFindUserByEmail = async (email) => {
  try {
    return await userRepository.findByEmail(email);
  } catch (error) {
    if (!DEMO_MODE) throw error;
    console.warn("User lookup is unavailable in demo mode:", error.message);
    return null;
  }
};

export const safeCreateUser = async (data) => userRepository.create(data);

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
  const profileMap = new Map(
    profiles.map((profile) => [String(profile.userId || profile.donorId), profile])
  );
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
        blood_group: validBlood
          ? `${profile.blood_type}${profile.rhesus}`
          : "Not set"
      };
    });
};

export const getDonors = async () =>
  composeDonorList(await safeListUsers(), await safeListProfiles());

const mergeBy = (primary, secondary, keyFor) => {
  const seen = new Set();
  return [...primary, ...secondary].filter((item) => {
    const key = String(keyFor(item) || "").toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const listDoctors = async (filters = {}) => {
  try {
    const databaseDoctors = await doctorRepository.findAll(filters);
    return mergeBy(
      databaseDoctors,
      getDoctors(filters),
      (doctor) => doctor.email || doctor.name
    );
  } catch (error) {
    if (DEMO_MODE) return getDoctors(filters);
    throw error;
  }
};

export const listServices = async () => {
  try {
    const databaseServices = await serviceRepository.findAll();
    return mergeBy(databaseServices, getServices(), (service) => service.slug);
  } catch (error) {
    if (DEMO_MODE) return getServices();
    throw error;
  }
};

export const listInventory = async () => {
  try {
    const databaseInventory = await bloodInventoryRepository.findAll();
    return mergeBy(databaseInventory, getInventory(), (item) => item.blood_type);
  } catch (error) {
    if (DEMO_MODE) return getInventory();
    throw error;
  }
};

export const listRequests = async () => {
  try {
    const databaseRequests = await bloodRequestsRepository.findAll();
    return databaseRequests.map((request) => ({
      ...request,
      hospital_name: HOSPITAL.name,
      hospital_address: HOSPITAL.address,
      blood_group: `${request.needed_blood_type}${request.needed_rhesus}`
    }));
  } catch (error) {
    if (DEMO_MODE) return getEmergencyRequests();
    throw error;
  }
};

export const doctorMetadata = (doctors) => ({
  specialties: [...new Set(doctors.map((doctor) => doctor.specialty).filter(Boolean))].sort(),
  availabilityOptions: [
    ...new Set(doctors.map((doctor) => doctor.availability).filter(Boolean))
  ].sort(),
  genderOptions: [...new Set(doctors.map((doctor) => doctor.gender).filter(Boolean))].sort()
});

export const renderRegisterForm = (res, options = {}) => {
  res.status(options.status || 200).render("pages/register", {
    title: "Create account",
    currentPath: "/register",
    errors: options.errors || {},
    values: options.values || {},
    formError: options.formError || null,
    donorIntent:
      options.donorIntent === true || options.values?.role === "donor",
    roleOptions: PUBLIC_ROLES
  });
};

export const renderLoginForm = (res, options = {}) => {
  res.status(options.status || 200).render("pages/login", {
    title: "Sign in",
    currentPath: "/login",
    errors: options.errors || {},
    values: options.values || {},
    formError: options.formError || null,
    successMessage: options.successMessage || null
  });
};

export const renderDonorRegistrationForm = (req, res, options = {}) => {
  res.render("pages/donor-setup", {
    title: "Donor registration",
    currentPath: "/donor/register",
    errors: options.errors || {},
    values: options.values || {},
    successMessage: options.successMessage || null,
    formError: options.formError || null,
    bloodGroups: BLOOD_GROUPS,
    session: req.session
  });
};

export const renderAdminDashboard = async (res, options = {}) => {
  const [donors, rawInventory, rawRequests, doctors, services] =
    await Promise.all([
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

  res.status(options.status || 200).render("pages/admin-dashboard", {
    title: "Admin Dashboard",
    currentPath: "/admin",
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
    successMessage: options.successMessage || null,
    formError: options.formError || null,
    outreachSummary: options.outreachSummary || null
  });
};
