export class DoctorModel {
  constructor(entity = {}) {
    this.id = entity.id ?? null;
    this.name = entity.name;
    this.specialty = entity.specialty;
    this.gender = entity.gender;
    this.availability = entity.availability;
    this.experience_years = Number(entity.experience_years || 0);
    this.working_hours = entity.working_hours;
    this.days_available = Array.isArray(entity.days_available)
      ? entity.days_available
      : String(entity.days_available || "").split(",").map((day) => day.trim()).filter(Boolean);
    this.bio = entity.bio;
    this.consultation_fee = Number(entity.consultation_fee || 0);
    this.phone = entity.phone;
    this.email = entity.email;
    this.profile_image =
      typeof entity.profile_image === "string" &&
      entity.profile_image.startsWith("/assets/")
        ? entity.profile_image
        : "/assets/doctor-placeholder.svg";
    this.service_slug = entity.service_slug;
  }

  static fromEntity(entity) {
    return new DoctorModel(entity);
  }
}
