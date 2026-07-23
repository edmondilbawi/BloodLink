-- PostgreSQL schema for the BloodLink academic showcase.
-- Keeps the original BloodLink column names used by the existing repositories.

CREATE TABLE IF NOT EXISTS users (
  "userId" SERIAL PRIMARY KEY,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  phone VARCHAR(40) NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(30) NOT NULL CHECK (role IN ('patient', 'donor', 'admin')),
  home_address TEXT NOT NULL,
  blood_type VARCHAR(3),
  rhesus VARCHAR(1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS patients (
  "patientId" SERIAL PRIMARY KEY,
  "userId" INTEGER UNIQUE REFERENCES users("userId") ON DELETE CASCADE,
  medical_record_number VARCHAR(80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donor_profiles (
  "donorId" SERIAL PRIMARY KEY,
  "userId" INTEGER REFERENCES users("userId") ON DELETE CASCADE,
  date_of_birth DATE,
  blood_type VARCHAR(3) CHECK (blood_type IN ('A', 'B', 'AB', 'O')),
  rhesus VARCHAR(1) CHECK (rhesus IN ('+', '-')),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  availability_status VARCHAR(40),
  location TEXT,
  eligibility BOOLEAN NOT NULL DEFAULT FALSE,
  unavailable_until TIMESTAMPTZ,
  last_donation_at DATE,
  cooldown_ends_at DATE,
  radius_km INTEGER NOT NULL DEFAULT 25,
  dnd_until TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS doctors (
  id SERIAL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  specialty VARCHAR(120) NOT NULL,
  gender VARCHAR(40),
  availability VARCHAR(80),
  experience_years INTEGER NOT NULL DEFAULT 0,
  working_hours VARCHAR(120),
  days_available TEXT,
  bio TEXT,
  consultation_fee NUMERIC(10, 2),
  phone VARCHAR(40),
  email VARCHAR(180),
  profile_image TEXT,
  service_slug VARCHAR(140),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  slug VARCHAR(140) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  summary TEXT,
  description TEXT,
  image TEXT,
  treatments TEXT,
  tests TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blood_inventory (
  blood_type VARCHAR(3) PRIMARY KEY,
  units INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blood_requests (
  "requestId" SERIAL PRIMARY KEY,
  needed_blood_type VARCHAR(3) NOT NULL,
  needed_rhesus VARCHAR(1) NOT NULL,
  units_needed INTEGER NOT NULL CHECK (units_needed > 0),
  hospital_name VARCHAR(180) NOT NULL,
  hospital_address TEXT NOT NULL,
  urgency VARCHAR(40) NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'prepared',
  needed_before TIMESTAMPTZ NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donations (
  "donationId" SERIAL PRIMARY KEY,
  "donorId" INTEGER REFERENCES donor_profiles("donorId") ON DELETE SET NULL,
  units_donated INTEGER NOT NULL DEFAULT 1,
  outcome VARCHAR(80) NOT NULL,
  confirmed_by_requester BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donor_pledges (
  "pledgeId" SERIAL PRIMARY KEY,
  pledge_status VARCHAR(80) NOT NULL,
  pledged_units INTEGER NOT NULL DEFAULT 1,
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  "notificationId" SERIAL PRIMARY KEY,
  "requestId" INTEGER REFERENCES blood_requests("requestId") ON DELETE CASCADE,
  "donorId" INTEGER REFERENCES donor_profiles("donorId") ON DELETE SET NULL,
  channel VARCHAR(80) NOT NULL,
  message TEXT NOT NULL,
  whatsapp_url TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Idempotent upgrades for databases created by earlier BloodLink versions.
ALTER TABLE donor_profiles
  ADD COLUMN IF NOT EXISTS "userId" INTEGER REFERENCES users("userId") ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS blood_type VARCHAR(3),
  ADD COLUMN IF NOT EXISTS rhesus VARCHAR(1),
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS eligibility BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE donor_profiles
  ALTER COLUMN date_of_birth DROP NOT NULL,
  ALTER COLUMN is_verified SET DEFAULT FALSE,
  ALTER COLUMN availability_status DROP DEFAULT,
  ALTER COLUMN eligibility SET DEFAULT FALSE,
  ALTER COLUMN radius_km SET DEFAULT 25;

ALTER TABLE users
  ALTER COLUMN blood_type DROP NOT NULL,
  ALTER COLUMN blood_type DROP DEFAULT,
  ALTER COLUMN rhesus DROP NOT NULL,
  ALTER COLUMN rhesus DROP DEFAULT;

UPDATE users SET role = 'patient' WHERE role = 'user';
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users
  ADD CONSTRAINT users_role_check CHECK (role IN ('patient', 'donor', 'admin'));

ALTER TABLE blood_requests
  ALTER COLUMN status SET DEFAULT 'prepared';

ALTER TABLE donations
  ADD COLUMN IF NOT EXISTS "donorId" INTEGER REFERENCES donor_profiles("donorId") ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_blood ON users(blood_type, rhesus);
CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_user ON patients("userId");
CREATE UNIQUE INDEX IF NOT EXISTS idx_donor_profiles_user ON donor_profiles("userId");
CREATE INDEX IF NOT EXISTS idx_donor_profiles_availability ON donor_profiles(availability_status, eligibility);
CREATE INDEX IF NOT EXISTS idx_blood_requests_urgency ON blood_requests(urgency, status);
