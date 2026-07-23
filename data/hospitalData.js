import { isBloodCompatible } from "../services/utils/bloodMatching.js";

export const HOSPITAL = {
  name: "Ilbawi's Hospital",
  tagline: "Academic hospital and donor-workflow showcase.",
  contactName: "Edmond Ilbawi",
  email: "edmondilbawi@gmail.com",
  linkedin: "https://www.linkedin.com/in/edmond-ilbawi-ba2788300",
  github: "https://github.com/edmondilbawi",
  location: "Lebanon",
  address: "Lebanon",
  phone: "+1 555 010 0200",
  emergencyPhone: "+1 555 010 0911",
  hours: "Sample hours: Mon-Sat, 08:00-18:00"
};

export const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

const doctors = [
  {
    id: 1,
    name: "Dr. Maya Haddad",
    specialty: "Cardiology",
    gender: "Female",
    availability: "Available today",
    experience_years: 14,
    working_hours: "08:00 - 15:00",
    days_available: ["Mon", "Tue", "Thu", "Fri"],
    bio: "Consultant cardiologist focused on preventive cardiology, heart failure, and post-ICU cardiac recovery.",
    consultation_fee: 145,
    phone: "+15550148201",
    email: "maya.haddad@bloodlink.example",
    profile_image: "/assets/illustrations/doctors/cardiology.svg",
    service_slug: "cardiology"
  },
  {
    id: 2,
    name: "Dr. Daniel Brooks",
    specialty: "Neurology",
    gender: "Male",
    availability: "This week",
    experience_years: 18,
    working_hours: "09:00 - 16:00",
    days_available: ["Sun", "Mon", "Wed", "Thu"],
    bio: "Neurologist specializing in stroke care, epilepsy, migraine clinics, and neurodiagnostic planning.",
    consultation_fee: 160,
    phone: "+15550148202",
    email: "daniel.brooks@bloodlink.example",
    profile_image: "/assets/illustrations/doctors/neurology.svg",
    service_slug: "neurology"
  },
  {
    id: 3,
    name: "Dr. Leila Mansour",
    specialty: "Pediatrics",
    gender: "Female",
    availability: "Available today",
    experience_years: 11,
    working_hours: "10:00 - 18:00",
    days_available: ["Mon", "Tue", "Wed", "Sat"],
    bio: "Pediatrician providing newborn care, childhood immunization, and acute pediatric assessment.",
    consultation_fee: 95,
    phone: "+15550148203",
    email: "leila.mansour@bloodlink.example",
    profile_image: "/assets/illustrations/doctors/pediatrics.svg",
    service_slug: "pediatrics"
  },
  {
    id: 4,
    name: "Dr. Omar Khalil",
    specialty: "Orthopedics",
    gender: "Male",
    availability: "Limited",
    experience_years: 16,
    working_hours: "07:30 - 14:30",
    days_available: ["Tue", "Wed", "Fri"],
    bio: "Orthopedic surgeon for sports injuries, trauma stabilization, joint pain, and post-fracture recovery.",
    consultation_fee: 155,
    phone: "+15550148204",
    email: "omar.khalil@bloodlink.example",
    profile_image: "/assets/illustrations/doctors/orthopedics.svg",
    service_slug: "orthopedics"
  },
  {
    id: 5,
    name: "Dr. Sofia Alvarez",
    specialty: "Oncology",
    gender: "Female",
    availability: "This week",
    experience_years: 20,
    working_hours: "08:30 - 15:30",
    days_available: ["Mon", "Wed", "Thu"],
    bio: "Medical oncologist coordinating diagnosis, chemotherapy plans, and multidisciplinary tumor boards.",
    consultation_fee: 175,
    phone: "+15550148205",
    email: "sofia.alvarez@bloodlink.example",
    profile_image: "/assets/illustrations/doctors/oncology.svg",
    service_slug: "oncology"
  },
  {
    id: 6,
    name: "Dr. Karim Nassar",
    specialty: "Radiology",
    gender: "Male",
    availability: "Available today",
    experience_years: 13,
    working_hours: "08:00 - 17:00",
    days_available: ["Sun", "Mon", "Tue", "Thu", "Fri"],
    bio: "Diagnostic radiologist overseeing MRI, CT, ultrasound, and emergency imaging protocols.",
    consultation_fee: 120,
    phone: "+15550148206",
    email: "karim.nassar@bloodlink.example",
    profile_image: "/assets/illustrations/doctors/radiology.svg",
    service_slug: "radiology"
  }
];

const services = [
  {
    slug: "cardiology",
    name: "Cardiology",
    summary: "Heart diagnostics, interventional planning, and chronic cardiac care.",
    description: "Our cardiology department combines rapid diagnostics, consultant-led treatment planning, and long-term prevention programs for cardiac patients.",
    image: "/assets/illustrations/services/cardiology.svg",
    treatments: ["Heart failure management", "Chest pain assessment", "Hypertension clinics", "Cardiac rehabilitation"],
    tests: ["ECG", "Echocardiogram", "Stress Test", "Blood Test"],
    doctorIds: [1]
  },
  {
    slug: "neurology",
    name: "Neurology",
    summary: "Specialist care for stroke, epilepsy, headaches, and nerve disorders.",
    description: "Neurology teams support emergency stroke pathways, outpatient diagnostics, and coordinated care for complex neurological disease.",
    image: "/assets/illustrations/services/neurology.svg",
    treatments: ["Stroke assessment", "Epilepsy care", "Migraine clinics", "Neuro-rehabilitation"],
    tests: ["MRI", "CT Scan", "EEG", "Blood Test"],
    doctorIds: [2]
  },
  {
    slug: "orthopedics",
    name: "Orthopedics",
    summary: "Bone, joint, trauma, spine, and sports injury care.",
    description: "Orthopedics handles fracture stabilization, joint pain programs, sports medicine, and coordinated rehabilitation after injury or surgery.",
    image: "/assets/illustrations/services/orthopedics.svg",
    treatments: ["Fracture care", "Joint pain treatment", "Sports injury clinics", "Post-surgery rehabilitation"],
    tests: ["X-Ray", "MRI", "CT Scan", "Ultrasound"],
    doctorIds: [4]
  },
  {
    slug: "radiology",
    name: "Radiology",
    summary: "MRI, CT, X-Ray, ultrasound, and emergency imaging.",
    description: "Radiology provides high-resolution imaging with fast reporting for emergency, inpatient, and outpatient care pathways.",
    image: "/assets/illustrations/services/radiology.svg",
    treatments: ["Diagnostic imaging", "Emergency scan protocols", "Image-guided referrals", "Preventive screening"],
    tests: ["MRI", "CT Scan", "X-Ray", "Ultrasound"],
    doctorIds: [6]
  },
  {
    slug: "oncology",
    name: "Oncology",
    summary: "Cancer diagnosis, chemotherapy planning, and follow-up clinics.",
    description: "The oncology service coordinates diagnostics, treatment plans, infusion services, and survivorship follow-up through multidisciplinary teams.",
    image: "/assets/illustrations/services/oncology.svg",
    treatments: ["Chemotherapy planning", "Tumor board review", "Symptom control", "Survivorship care"],
    tests: ["CT Scan", "MRI", "Blood Test", "Ultrasound"],
    doctorIds: [5]
  },
  {
    slug: "emergency",
    name: "Emergency",
    summary: "Emergency triage, trauma stabilization, and urgent transfusion coordination.",
    description: "The emergency service covers triage, resuscitation, diagnostic access, and coordination with BloodLink donor outreach lists.",
    image: "/assets/illustrations/services/emergency.svg",
    treatments: ["Trauma stabilization", "Critical care triage", "Urgent transfusion support", "Observation care"],
    tests: ["Blood Test", "ECG", "X-Ray", "CT Scan"],
    doctorIds: []
  },
  {
    slug: "pediatrics",
    name: "Pediatrics",
    summary: "Child health, newborn care, vaccination, and pediatric emergency assessment.",
    description: "Pediatric care covers newborn follow-up, child development, vaccination, acute illness, and coordination with specialty teams.",
    image: "/assets/illustrations/services/pediatrics.svg",
    treatments: ["Newborn care", "Vaccination", "Childhood illness clinics", "Growth monitoring"],
    tests: ["Blood Test", "Ultrasound", "X-Ray", "ECG"],
    doctorIds: [3]
  }
];

const bloodInventory = [
  { blood_type: "A+", units: 18 },
  { blood_type: "A-", units: 6 },
  { blood_type: "B+", units: 13 },
  { blood_type: "B-", units: 4 },
  { blood_type: "AB+", units: 11 },
  { blood_type: "AB-", units: 3 },
  { blood_type: "O+", units: 9 },
  { blood_type: "O-", units: 2 }
];

let emergencyRequests = [];
let notifications = [];

export const demoDonors = [
  {
    userId: 101,
    full_name: "Nadine Salem",
    email: "nadine.salem@example.com",
    phone: "+15550149001",
    is_demo: true,
    role: "donor",
    home_address: "North District",
    blood_type: "O",
    rhesus: "-",
    availability_status: "Available",
    profile_complete: true,
    is_verified: true,
    eligibility: true,
    last_donation_at: "2026-01-20",
    location: "North District"
  },
  {
    userId: 102,
    full_name: "Adam Pierce",
    email: "adam.pierce@example.com",
    phone: "+15550149002",
    is_demo: true,
    role: "donor",
    home_address: "Central City",
    blood_type: "A",
    rhesus: "+",
    availability_status: "Available",
    profile_complete: true,
    is_verified: true,
    eligibility: true,
    last_donation_at: "2026-02-02",
    location: "Central City"
  },
  {
    userId: 103,
    full_name: "Rana Youssef",
    email: "rana.youssef@example.com",
    phone: "+15550149003",
    is_demo: true,
    role: "donor",
    home_address: "West End",
    blood_type: "B",
    rhesus: "-",
    availability_status: "Cooldown",
    profile_complete: true,
    is_verified: true,
    eligibility: true,
    last_donation_at: "2026-03-25",
    location: "West End"
  },
  {
    userId: 104,
    full_name: "Michael Chen",
    email: "michael.chen@example.com",
    phone: "+15550149004",
    is_demo: true,
    role: "donor",
    home_address: "East Village",
    blood_type: "AB",
    rhesus: "+",
    availability_status: "Available",
    profile_complete: true,
    is_verified: true,
    eligibility: true,
    last_donation_at: "2025-12-18",
    location: "East Village"
  }
];

const parseBloodGroup = (bloodGroup = "") => {
  const normalized = String(bloodGroup).trim().toUpperCase();
  const rhesus = normalized.endsWith("-") ? "-" : normalized.endsWith("+") ? "+" : "";
  return {
    blood_type: normalized.replace(/[+-]/g, ""),
    rhesus
  };
};

export const getDoctors = (filters = {}) => {
  return doctors.filter((doctor) => {
    if (filters.specialty && doctor.specialty !== filters.specialty) return false;
    if (filters.availability && doctor.availability !== filters.availability) return false;
    if (filters.gender && doctor.gender !== filters.gender) return false;
    if (filters.experience && doctor.experience_years < Number(filters.experience)) return false;
    return true;
  });
};

export const getServices = () => services;

export const getInventory = () =>
  bloodInventory.map((item) => ({
    ...item,
    status: getInventoryStatus(item.units)
  }));

export const getInventoryStatus = (units) => {
  if (Number(units) <= 3) return "Critical";
  if (Number(units) <= 7) return "Low";
  return "Stable";
};

export const getStatistics = () => ({
  doctors: doctors.length,
  departments: services.length,
  bloodGroups: BLOOD_GROUPS.length,
  compatibilityCases: BLOOD_GROUPS.length * BLOOD_GROUPS.length
});

export const getEmergencyRequests = () => emergencyRequests;

export const getNotifications = () => notifications;

export const registerEmergencyRequest = (data, donors = []) => {
  const parsed = parseBloodGroup(data.blood_group);
  const request = {
    id: emergencyRequests.length ? Math.max(...emergencyRequests.map((item) => item.id)) + 1 : 1,
    needed_blood_type: parsed.blood_type,
    needed_rhesus: parsed.rhesus,
    blood_group: data.blood_group,
    units_needed: Number(data.units_needed || 1),
    urgency: data.urgency || "High",
    notes: data.notes || "",
    hospital_name: HOSPITAL.name,
    hospital_address: HOSPITAL.address,
    status: "prepared",
    created_at: new Date().toISOString()
  };

  const eligibleDonors = findEligibleDonors(donors, request);
  const createdNotifications = eligibleDonors.map((donor) => createNotification(donor, request));
  emergencyRequests = [request, ...emergencyRequests];
  notifications = [...createdNotifications, ...notifications];

  return { request, eligibleDonors, notifications: createdNotifications };
};

export const findEligibleDonors = (donors = [], request) => {
  return donors.filter((donor) => {
    const availability = donor.availability_status || donor.availabilityStatus;
    const isAvailable = String(availability).toLowerCase() === "available";
    const hasValidBlood =
      ["A", "B", "AB", "O"].includes(donor.blood_type) &&
      ["+", "-"].includes(donor.rhesus);
    const lastDonation = donor.last_donation_at || donor.last_donation || donor.cooldown_ends_at;
    const eligibleByDate = isDonationEligible(lastDonation);
    return (
      String(donor.role || "").toLowerCase() === "donor" &&
      donor.profile_complete === true &&
      donor.is_verified === true &&
      donor.eligibility === true &&
      hasValidBlood &&
      isAvailable &&
      eligibleByDate &&
      isBloodCompatible(donor.blood_type, donor.rhesus, request.needed_blood_type, request.needed_rhesus)
    );
  });
};

export const isDonationEligible = (lastDonation) => {
  if (!lastDonation) return true;
  const lastDate = new Date(lastDonation);
  if (Number.isNaN(lastDate.getTime())) return false;
  const nextEligible = new Date(lastDate);
  nextEligible.setDate(nextEligible.getDate() + 56);
  return nextEligible <= new Date();
};

export const getNextEligibleDate = (lastDonation) => {
  if (!lastDonation) return "Eligible now";
  const lastDate = new Date(lastDonation);
  if (Number.isNaN(lastDate.getTime())) return "Eligible now";
  const nextEligible = new Date(lastDate);
  nextEligible.setDate(nextEligible.getDate() + 56);
  return nextEligible <= new Date() ? "Eligible now" : nextEligible.toISOString().slice(0, 10);
};

const createNotification = (donor, request) => {
  const cleanPhone = String(donor.phone || "").replace(/[^\d]/g, "");
  const message = `Urgent ${request.blood_group} blood request at ${HOSPITAL.name}: ${request.units_needed} unit(s). Please email ${HOSPITAL.email} if you can donate.`;
  return {
    id: `${Date.now()}-${donor.userId || donor.email}`,
    donorName: donor.full_name,
    donorEmail: donor.email,
    donorPhone: donor.phone,
    blood_group: `${donor.blood_type}${donor.rhesus}`,
    urgency: request.urgency,
    channel: "Draft: email + WhatsApp",
    message,
    whatsappUrl: cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}` : "",
    created_at: new Date().toISOString()
  };
};
