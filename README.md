# BloodLink Web

BloodLink is a hospital blood donation and request management platform built
with Express, EJS, Bootstrap, and PostgreSQL. It combines sample information for
**Ilbawi's Hospital** with role-protected patient, donor, and administrator
experiences.

## Demo identity and project contact

- Product/platform: **BloodLink**
- Demo hospital: **Ilbawi's Hospital**
- Project contact: **Edmond Ilbawi**
- Email: [edmondilbawi@gmail.com](mailto:edmondilbawi@gmail.com)
- LinkedIn: [www.linkedin.com/in/edmond-ilbawi-ba2788300](https://www.linkedin.com/in/edmond-ilbawi-ba2788300)
- GitHub: [github.com/edmondilbawi](https://github.com/edmondilbawi)
- Location: **Lebanon**

Ilbawi's Hospital is the demo hospital identity used by this academic showcase.
No telephone number is published as a hospital or project contact.

## Features

- Public hospital landing page, services, doctor directory, inventory summary, and emergency request list
- Patient and donor registration and password-based login
- Donor profile setup with blood group, location, eligibility, and 56-day cooldown tracking
- Administrator dashboard for blood inventory, doctors, services, donors, and emergency outreach drafts
- ABO/Rh compatibility matching across every donor/recipient combination
- PostgreSQL-backed accounts, donor profiles, blood requests, inventory, doctors, and services
- Protected JSON APIs with administrator or owner authorization
- Password hashing, opaque HTTP-only sessions, CSRF protection, authentication rate limiting, and security headers

## Tech stack

- Node.js and Express 5
- EJS and Bootstrap 5
- PostgreSQL with `pg`
- `bcryptjs` for password hashing
- Helmet and `express-rate-limit`
- A small application-owned session and double-submit CSRF layer

## Project structure

Server-rendered routes are grouped by responsibility under `routes/web/`:

- `publicRoutes.js` — public hospital pages and request listings
- `authRoutes.js` — browser registration, login, logout, and role redirects
- `patientRoutes.js` — patient dashboard and compatibility redirects
- `donorRoutes.js` — donor profile setup and dashboard
- `adminRoutes.js` — canonical admin workflow and protected mutations
- `context.js` — shared repositories, data composition, and rendering helpers

JSON API errors use `{ "error": "Message" }`. Validation failures also include a
`details` array. Unexpected errors remain generic to clients and are logged only
on the server.

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL 14 or newer

## Local setup

1. Clone this branch and enter the project directory:

   ```bash
   git clone --branch express-web-version https://github.com/edmondilbawi/BloodLink.git
   cd BloodLink
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and replace every placeholder with a local value. Use long random values for `ADMIN_PASSWORD` and `ADMIN_API_KEY`.

4. Create the PostgreSQL database named in `PGDATABASE`, then apply the schema:

   ```bash
   npm run db:setup
   ```

5. Start the application:

   ```bash
   npm start
   ```

6. Open `http://localhost:4000`. The health endpoint is available at `http://localhost:4000/health`.

For automatic restart during development, use `npm run dev`.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port; defaults to `4000` |
| `NODE_ENV` | Use `production` to enable secure cookies and disable demo fallbacks |
| `DEMO_MODE` | Optional local-only curated-data fallback (`true`/`false`) |
| `ADMIN_PASSWORD` | Local administrator dashboard password; no default exists |
| `ADMIN_API_KEY` | Optional key for administrative API automation |
| `PGHOST` | PostgreSQL host |
| `PGPORT` | PostgreSQL port |
| `PGDATABASE` | PostgreSQL database name |
| `PGUSER` | PostgreSQL user |
| `PGPASSWORD` | PostgreSQL password |

## Verification

```bash
npm run check
npm test
npm audit
```

The automated suite checks JavaScript and EJS syntax, password serialization, all 64 blood compatibility combinations, fail-closed donor eligibility, throttling, access control, CSRF enforcement, safe error responses, and baseline headers.

## Accounts and administration

Patients and donors register through `/register`. Donors are then directed to profile setup. A donor is matchable only when the persisted profile has a valid blood group, explicit `Available` status, eligibility set to true, a satisfied cooldown, and `is_verified=true`; new profiles require hospital verification. The local administrator signs in at `/admin` using `ADMIN_PASSWORD`; there is no hardcoded or default administrator credential.

The JSON APIs use the same role checks. Administrative API requests may authenticate with an administrator session, or with the locally configured `ADMIN_API_KEY` sent in the `x-admin-key` header. Session-authenticated mutations also require the CSRF token issued by the application.

## Demo accounts

No account password is committed. Create a patient or donor locally through `/register`, and configure the local administrator password through `ADMIN_PASSWORD`.

## Screenshots

No screenshots are committed yet. This avoids accidentally publishing local
account details, donor contact data, or administrator credentials. The planned
portfolio set is:

- `docs/screenshots/01-landing-desktop.png` — public BloodLink landing page at
  1440 px
- `docs/screenshots/02-landing-mobile.png` — public landing page at 390 px
- `docs/screenshots/03-patient-dashboard.png` — patient navigation and sample
  doctor cards
- `docs/screenshots/04-donor-profile.png` — donor profile setup using fictional
  values
- `docs/screenshots/05-admin-overview.png` — admin metrics and empty/prepared
  request states with fictional data only
- `docs/screenshots/06-admin-inventory.png` — sample inventory and confirmation
  feedback

Before adding any screenshot, start from a clean local database or curated demo
data, use only `.example` addresses and fictional phone numbers, hide browser
password prompts, and review the full image for tokens, cookies, personal data,
and local filesystem paths.

## Data behavior

Normal operation requires PostgreSQL. A failed write is surfaced to the user and is never presented as a successful save. Set `DEMO_MODE=true` only for a local presentation without a database; production mode always disables demo fallbacks.

Curated, explicitly fictional hospital content is included as starter data and
is merged with PostgreSQL-backed doctors, services, and inventory.
Administrator changes are stored in PostgreSQL. Doctor, service, and hospital
artwork uses lightweight repository-owned SVG illustrations under
`public/assets/illustrations/`.

## External dependencies in the browser

Clinical and profile imagery is local, so the interface does not depend on
third-party photo hosts. The browser still loads Bootstrap 5.3.3 CSS and
JavaScript plus Bootstrap Icons 1.11.3 from the jsDelivr CDN. Prepared outreach
records can expose a user-initiated `wa.me` preview link in authenticated
dashboards; BloodLink does not open it automatically and does not send a
message. These are the only intentional external browser resources/actions in
the current showcase.

## Current limitations

- Sessions and prepared donor notifications are held in process memory, so they do not survive a server restart and are not suitable for multi-instance deployment without a shared session/queue service.
- Notification records prepare email and WhatsApp-ready content but do not call an external delivery provider.
- Donations and donor pledges currently have protected administrator APIs but no complete browser workflow.
- The `patients` table is reserved for future medical-record integration; current patient pages use the account role and do not implement a clinical record system.
- Ilbawi's Hospital is a demo identity; its doctors, services, inventory,
  requests, and schedules are demonstration content and must not be represented
  as a real operating medical institution.
- This is an academic/demo application, not a production medical system; it does not provide clinical decision support or regulatory compliance guarantees.

## Security notes

Passwords are hashed, sensitive routes require role-aware authorization, user API responses are sanitized, form mutations use CSRF protection, and authentication endpoints are rate-limited. Never commit `.env`, database exports, logs, private keys, or real patient/donor data. The repository ignores these files by default. Rotate any credential that may previously have been shared outside the local machine.

## License

MIT
