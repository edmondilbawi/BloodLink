export class ServiceModel {
  constructor(entity = {}) {
    this.slug = entity.slug;
    this.name = entity.name;
    this.summary = entity.summary;
    this.description = entity.description;
    this.image =
      typeof entity.image === "string" && entity.image.startsWith("/assets/")
        ? entity.image
        : "/assets/clinical-service.svg";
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
