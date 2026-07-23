import { serviceIllustrationFor } from "../utils/visualAssets.js";

export class ServiceModel {
  constructor(entity = {}) {
    this.slug = entity.slug;
    this.name = entity.name;
    this.summary = entity.summary;
    this.description = entity.description;
    this.image = serviceIllustrationFor({
      slug: this.slug,
      image: entity.image
    });
    this.treatments = Array.isArray(entity.treatments)
      ? entity.treatments
      : String(entity.treatments || "").split(",").map((item) => item.trim()).filter(Boolean);
    this.tests = Array.isArray(entity.tests)
      ? entity.tests
      : String(entity.tests || "").split(",").map((item) => item.trim()).filter(Boolean);
    this.doctorIds = entity.doctorIds || entity.doctor_ids || [];
  }

  static fromEntity(entity) {
    return new ServiceModel(entity);
  }
}
