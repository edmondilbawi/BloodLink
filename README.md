# BloodLink

BloodLink is a hospital blood donation and donor outreach management platform built with Express, EJS, PostgreSQL, and role-based access control.

## Overview

BloodLink brings core blood-donation coordination workflows into one structured web application. Patients and donors can create role-specific accounts, donors can complete profiles with blood-group and availability information, and hospital administrators can review operational data through a protected dashboard.

The platform combines blood inventory tracking, emergency blood request management, donor eligibility checks, ABO/Rh compatibility matching, administrator review, and outreach draft preparation. Its server-rendered interface keeps public hospital information and authenticated workflows consistent across desktop and mobile layouts.

BloodLink is implemented for **Ilbawi's Hospital** as an academic software engineering showcase.

> BloodLink was built as an academic software engineering project and is designed for local showcase and review. It is not intended for real emergency use or clinical deployment without further compliance, auditing, and production infrastructure.

## Screenshots

### Landing Page

![BloodLink landing page](docs/screenshots/landing-page.png)

Public hospital overview with BloodLink identity and primary patient and donor actions.

### Doctor Directory

![BloodLink doctor directory](docs/screenshots/doctor-directory.png)

Filterable clinical directory with locally maintained specialty artwork.

### Donor Registration

![BloodLink donor registration](docs/screenshots/donor-registration.png)

Role-specific account creation leading into donor profile completion and eligibility review.

### Admin Dashboard

![BloodLink administrator dashboard](docs/screenshots/admin-dashboard.png)

Protected operational view for local-review requests, donor eligibility, hospital data, and outreach preparation.

### Blood Inventory Management

![BloodLink blood inventory management](docs/screenshots/inventory-management.png)

Structured inventory controls and status indicators for all eight ABO/Rh blood groups.

## Features

### Public Portal

- Hospital landing page
- Doctor directory
- Services directory
- Patient and donor registration
- Contact page
- Public blood inventory summary and emergency request view

### Donor Workflow

- Donor profile completion
- Blood group and eligibility fields
- Availability and 56-day donation-cooldown tracking
- Hospital verification requirement before matching
- Role-aware donor dashboard

### Admin Workflow

- Protected administrator authentication
- Emergency blood request management
- Blood inventory controls
- Doctor and service management
- Eligibility and blood-compatibility review
- Eligible donor outreach draft preparation

### Security and Reliability

- Password hashing
- Session-based authentication
- Role-based access control
- CSRF protection
- Login and registration rate limiting
- Generic server error responses
- PostgreSQL persistence
- Automated test coverage

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js, Express 5 |
| Frontend | EJS, Bootstrap 5, local SVG assets |
| Database | PostgreSQL with `pg` |
| Security | `bcryptjs`, Helmet, CSRF protection, rate limiting |
| Testing | Node test suite, project smoke checks, compatibility tests |

## Architecture Overview

BloodLink uses a layered Express architecture that separates HTTP concerns from persistence and domain rules:

- **Express application** registers shared middleware, web routes, JSON API routes, static assets, health checks, and centralized error handling.
- **EJS views** render the public portal and authenticated patient, donor, and administrator workflows on the server.
- **Web route modules** under `routes/web/` are separated by public, authentication, patient, donor, and administrator responsibility.
- **API route modules** expose domain-specific JSON endpoints for users, donor profiles, pledges, donations, blood requests, doctors, services, and inventory.
- **Middleware** manages opaque sessions, CSRF verification, role authorization, administrator API access, and authentication throttling.
- **Repositories** isolate PostgreSQL operations for each domain and keep persistence logic out of route handlers.
- **Compatibility logic** applies ABO/Rh rules and fail-closed donor eligibility requirements before a donor can be included in outreach preparation.

```mermaid
flowchart LR
    Browser["Browser"] --> Web["Web routes"]
    ApiClient["API client"] --> API["JSON API routes"]
    Web --> Security["Session, CSRF, authorization, and rate-limit middleware"]
    API --> Security
    Security --> Services["Controllers and domain services"]
    Services --> Matching["Eligibility and compatibility logic"]
    Services --> Repositories["PostgreSQL repositories"]
    Repositories --> Database[("PostgreSQL")]
    Web --> Views["Server-rendered EJS views"]
```

## Security Highlights

- Password hashes are never serialized in API responses.
- Public registration accepts patient and donor roles and cannot create administrator accounts.
- Administrator web routes require an authenticated administrator session.
- CSRF protection is applied to browser forms and session-authenticated protected API mutations.
- Login and registration throttling reduce brute-force and automated account-creation attempts.
- Donor matching fails closed unless profile completeness, blood group, eligibility, availability, cooldown, and hospital verification requirements are satisfied.
- Internal server errors are logged server-side and sanitized before reaching clients.
- Session cookies are opaque and HTTP-only, with `SameSite=Lax`; production mode also enables the `Secure` attribute.
- Helmet supplies baseline HTTP security headers.

## Project Structure

```text
BloodLink/
├── config/          # Database configuration and health checks
├── controllers/     # JSON API request handling
├── data/            # Curated hospital presentation data
├── database/        # PostgreSQL schema
├── middleware/      # Sessions, CSRF, authorization, and rate limits
├── models/          # Domain model mapping
├── public/          # Styles, favicon assets, and local illustrations
├── repositories/    # PostgreSQL data access
├── routes/
│   └── web/         # Public and role-specific browser routes
├── scripts/         # Project validation and database setup
├── services/        # Application and domain services
├── test/            # Security and critical-workflow tests
├── utils/           # Matching, roles, navigation, and API helpers
└── views/           # EJS layouts, pages, and reusable partials
```

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL 14 or newer

## Getting Started

Clone the repository, switch to the Express web branch, and install dependencies:

```bash
git clone https://github.com/edmondilbawi/BloodLink.git
cd BloodLink
git checkout express-web-version
npm install
copy .env.example .env
```

Open `.env` and replace every example value with local configuration. Use long, unique values for `ADMIN_PASSWORD` and `ADMIN_API_KEY`, and never commit the completed file.

Create the PostgreSQL database named by `PGDATABASE`, apply the schema, and start BloodLink:

```bash
npm run db:setup
npm start
```

Open `http://localhost:4000`. The application health endpoint is available at `http://localhost:4000/health`. For automatic restart during development, run `npm run dev`.

### Environment Variables

| Variable | Purpose |
| --- | --- |
| `PORT` | Application port; defaults to `4000` |
| `NODE_ENV` | Runtime environment; production mode enables secure-cookie behavior |
| `DEMO_MODE` | Optional local showcase-data fallback, disabled in production |
| `ADMIN_PASSWORD` | Local administrator dashboard credential; no default is provided |
| `ADMIN_API_KEY` | Optional credential for authorized administrative API automation |
| `PGHOST` | PostgreSQL host |
| `PGPORT` | PostgreSQL port |
| `PGDATABASE` | PostgreSQL database name |
| `PGUSER` | PostgreSQL user |
| `PGPASSWORD` | PostgreSQL password |

## Application Access

Patients and donors register through `/register`. Donors are directed to profile completion after account creation, and matching begins after hospital verification and all eligibility conditions are satisfied.

The administrator signs in through `/admin` using the locally configured `ADMIN_PASSWORD`. No account password or administrator credential is committed to the repository. Administrative API requests may use an administrator session or the configured `ADMIN_API_KEY` in the `x-admin-key` header; session-authenticated mutations also require the CSRF token issued by BloodLink.

## Testing

Run the complete local verification sequence:

```bash
npm run check
npm test
npm audit
```

The current suite covers:

- All 64 ABO/Rh blood compatibility combinations
- Login and registration throttling
- Fail-closed donor eligibility matching
- CSRF behavior for JSON and browser requests
- Consistent API error formats
- Administrator route protection
- Role normalization and safe role-aware navigation
- Password serialization safeguards
- Generic handling of unexpected server errors
- Local visual-asset and approved-contact checks

`npm run check` validates JavaScript and EJS syntax in addition to the automated Node test suite.

## Data and Outreach Behavior

PostgreSQL stores accounts, donor profiles, blood requests, blood inventory, doctors, services, pledges, and donation records. A failed write is surfaced to the user and is never presented as a successful operation.

Administrator-created emergency requests are evaluated against donor blood compatibility and eligibility rules. BloodLink prepares email and WhatsApp-ready outreach content for eligible donors; delivery through external providers remains an explicit production integration boundary. Any user-initiated WhatsApp preview link is never opened automatically.

Hospital and clinical artwork is stored locally under `public/assets/illustrations/`. Bootstrap and Bootstrap Icons are the current browser-delivered UI dependencies.

## Current Scope and Production Considerations

BloodLink is ready for local review and portfolio presentation. Before any real deployment, the following would be required:

- Persistent distributed session storage
- External email and WhatsApp provider integration
- Production logging, monitoring, and alerting
- Deployment and infrastructure hardening
- Healthcare compliance, security auditing, and privacy review
- Real hospital identity and operational data integration
- Backup, restore, and disaster-recovery strategy
- Multi-instance coordination for outreach records and background work

These boundaries keep the current implementation focused on a reviewable software-engineering scope while documenting the operational controls expected of a production healthcare platform.

## Contact

BloodLink uses **Ilbawi's Hospital** as its consistent project hospital identity.

- **Edmond Ilbawi**
- [edmondilbawi@gmail.com](mailto:edmondilbawi@gmail.com)
- [www.linkedin.com/in/edmond-ilbawi-ba2788300](https://www.linkedin.com/in/edmond-ilbawi-ba2788300)
- [https://github.com/edmondilbawi](https://github.com/edmondilbawi)
- **Lebanon**

## License

This project is available under the [MIT License](LICENSE).
