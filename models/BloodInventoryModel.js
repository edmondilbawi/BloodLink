export class BloodInventoryModel {
  constructor(entity = {}) {
    this.blood_type = entity.blood_type;
    this.units = Number(entity.units || 0);
    this.status = entity.status || (this.units <= 3 ? "Critical" : this.units <= 7 ? "Low" : "Stable");
  }

  static fromEntity(entity) {
    return new BloodInventoryModel(entity);
  }
}
