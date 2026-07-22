const BLOOD_TYPES = ["O", "A", "B", "AB"];
const RHESUS_FACTORS = ["+", "-"];

const ABO_COMPATIBILITY = {
  O: ["O", "A", "B", "AB"],
  A: ["A", "AB"],
  B: ["B", "AB"],
  AB: ["AB"]
};

const RHESUS_COMPATIBILITY = {
  "-": ["-", "+"], // Rh- donors can serve both.
  "+": ["+"] // Rh+ donors can only donate to Rh+ recipients.
};

/**
 * Normalizes ABO blood type values to uppercase and validates membership.
 * @param {string} value - Supplied blood type.
 * @returns {string|null} Normalized blood type or null if invalid.
 */
export const normalizeBloodType = (value) => {
  if (!value) return null;
  const normalized = value.toUpperCase();
  return BLOOD_TYPES.includes(normalized) ? normalized : null;
};

/**
 * Normalizes the rhesus factor to "+" or "-".
 * @param {string} value - Supplied rhesus value.
 * @returns {string|null} Normalized rhesus symbol or null.
 */
export const normalizeRhesus = (value) => {
  if (!value) return null;
  return value === "-" ? "-" : value === "+" ? "+" : null;
};

/**
 * Determines whether a donor's blood type is compatible with a recipient/request.
 * @param {string} donorType - ABO type of the donor.
 * @param {string} donorRhesus - Rhesus factor of the donor.
 * @param {string} recipientType - ABO type requested by the recipient.
 * @param {string} recipientRhesus - Rhesus factor requested by the recipient.
 * @returns {boolean} True if compatible, false otherwise.
 */
export const isBloodCompatible = (donorType, donorRhesus, recipientType, recipientRhesus) => {
  const normalizedDonorType = normalizeBloodType(donorType);
  const normalizedRecipientType = normalizeBloodType(recipientType);
  const normalizedDonorRhesus = normalizeRhesus(donorRhesus);
  const normalizedRecipientRhesus = normalizeRhesus(recipientRhesus);

  if (!normalizedDonorType || !normalizedRecipientType || !normalizedDonorRhesus || !normalizedRecipientRhesus) {
    return false;
  }

  const aboMatch = ABO_COMPATIBILITY[normalizedDonorType].includes(normalizedRecipientType);
  const rhesusMatch = RHESUS_COMPATIBILITY[normalizedDonorRhesus].includes(normalizedRecipientRhesus);
  return aboMatch && rhesusMatch;
};

export { BLOOD_TYPES, RHESUS_FACTORS };
