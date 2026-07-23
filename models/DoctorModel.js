import { doctorIllustrationFor } from "../utils/visualAssets.js";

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
    this.service_slug = entity.service_slug;
    this.profile_image = doctorIllustrationFor({
      serviceSlug: this.service_slug,
      specialty: this.specialty,
      profileImage: entity.profile_image
    });
  }

  static fromEntity(entity) {
    return new DoctorModel(entity);
  }
}
