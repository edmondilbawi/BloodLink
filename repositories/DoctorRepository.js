import { pool } from "../config/db.js";
import { DoctorModel } from "../models/DoctorModel.js";
import { HttpError } from "../errors/HttpError.js";

export class DoctorRepository {
  async findAll(filters = {}) {
    const { rows } = await pool.query(`SELECT * FROM doctors ORDER BY id DESC`);
    return rows.map((doctor) => DoctorModel.fromEntity(doctor)).filter((doctor) => {
      if (filters.specialty && doctor.specialty !== filters.specialty) return false;
      if (filters.availability && doctor.availability !== filters.availability) return false;
      if (filters.gender && doctor.gender !== filters.gender) return false;
      if (filters.experience && doctor.experience_years < Number(filters.experience)) return false;
      return true;
    });
  }

  async create(data) {
    if (!data.name || !data.specialty) throw new HttpError(400, "Doctor name and specialty are required");
    const { rows } = await pool.query(
      `INSERT INTO doctors
        (name, specialty, gender, availability, experience_years, working_hours,
         days_available, bio, consultation_fee, phone, email, profile_image, service_slug)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [
        data.name,
        data.specialty,
        data.gender || null,
        data.availability || null,
        Number(data.experience_years || 0),
        data.working_hours || null,
        Array.isArray(data.days_available) ? data.days_available.join(", ") : data.days_available || null,
        data.bio || null,
        Number(data.consultation_fee || 0),
        data.phone || null,
        data.email || null,
        data.profile_image || null,
        data.service_slug || null
      ]
    );
    return DoctorModel.fromEntity(rows[0]);
  }
}
