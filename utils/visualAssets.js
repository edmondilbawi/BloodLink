const serviceIllustrations = new Set([
  "cardiology",
  "neurology",
  "orthopedics",
  "radiology",
  "oncology",
  "emergency",
  "pediatrics"
]);

const doctorIllustrations = new Set([
  "cardiology",
  "neurology",
  "orthopedics",
  "radiology",
  "oncology",
  "pediatrics"
]);

const normalizeKey = (value = "") =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const isLocalAsset = (value) =>
  typeof value === "string" && value.startsWith("/assets/");

export const serviceIllustrationFor = ({ slug, image } = {}) => {
  const key = normalizeKey(slug);
  if (serviceIllustrations.has(key)) {
    return `/assets/illustrations/services/${key}.svg`;
  }
  if (isLocalAsset(image) && !image.endsWith("/clinical-service.svg")) {
    return image;
  }
  return "/assets/illustrations/services/general.svg";
};

export const doctorIllustrationFor = ({
  serviceSlug,
  specialty,
  profileImage
} = {}) => {
  const key = normalizeKey(serviceSlug || specialty);
  if (doctorIllustrations.has(key)) {
    return `/assets/illustrations/doctors/${key}.svg`;
  }
  if (isLocalAsset(profileImage) && !profileImage.endsWith("/doctor-placeholder.svg")) {
    return profileImage;
  }
  return "/assets/illustrations/doctors/general.svg";
};
