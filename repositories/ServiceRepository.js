import { pool } from "../config/db.js";
import { ServiceModel } from "../models/ServiceModel.js";
import { HttpError } from "../errors/HttpError.js";

const slugify = (value = "") =>
  String(value).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export class ServiceRepository {
  async findAll() {
    const { rows } = await pool.query(`SELECT * FROM services ORDER BY name ASC`);
    return rows.map((service) => ServiceModel.fromEntity(service));
  }

  async findBySlug(slug) {
    const { rows } = await pool.query(`SELECT * FROM services WHERE slug=$1`, [slug]);
    return rows[0] ? ServiceModel.fromEntity(rows[0]) : null;
  }

  async create(data) {
    if (!data.name) throw new HttpError(400, "Service name is required");
    const slug = slugify(data.name);
    const { rows } = await pool.query(
      `INSERT INTO services (slug, name, summary, description, image, treatments, tests)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (slug) DO UPDATE SET
         name=EXCLUDED.name, summary=EXCLUDED.summary, description=EXCLUDED.description,
         image=EXCLUDED.image, treatments=EXCLUDED.treatments, tests=EXCLUDED.tests
       RETURNING *`,
      [
        slug,
        data.name,
        data.summary || null,
        data.description || null,
        data.image || null,
        Array.isArray(data.treatments) ? data.treatments.join(", ") : data.treatments || null,
        Array.isArray(data.tests) ? data.tests.join(", ") : data.tests || null
      ]
    );
    return ServiceModel.fromEntity(rows[0]);
  }
}
