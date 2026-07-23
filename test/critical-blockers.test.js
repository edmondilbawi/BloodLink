import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { app, errorHandler } from "../index.js";
import { findEligibleDonors, HOSPITAL } from "../data/hospitalData.js";
import {
  _resetSecurityStateForTests,
  createSession,
  verifyCsrf
} from "../middleware/security.js";
import {
  accountNavigationForSession,
  donorCtaForSession
} from "../utils/navigation.js";
import { SUPPORTED_ROLES, normalizeRole } from "../utils/roles.js";

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(() => _resetSecurityStateForTests());

after(async () => {
  _resetSecurityStateForTests();
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
});

const csrfSession = async (page = "/login") => {
  const response = await fetch(`${baseUrl}${page}`);
  const html = await response.text();
  return {
    token: html.match(/name="_csrf" value="([a-f0-9]{64})"/)?.[1],
    cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ")
  };
};

const cookieForRole = (role) => {
  const headers = {};
  createSession(
    {
      getHeader: (name) => headers[name],
      setHeader: (name, value) => {
        headers[name] = value;
      }
    },
    {
      userId: `${role}-navigation-test`,
      full_name: `${role} navigation test`,
      email: `${role}-navigation@example.test`,
      phone: "+15550000000",
      role,
      blood_type: null,
      rhesus: null
    }
  );
  return headers["Set-Cookie"]
    .map((value) => value.split(";")[0])
    .join("; ");
};

test("browser login failures reach 429 on the eleventh attempt", async () => {
  const { token, cookie } = await csrfSession();
  const statuses = [];
  let rateLimitPayload;
  for (let attempt = 1; attempt <= 11; attempt += 1) {
    const response = await fetch(`${baseUrl}/login`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded", cookie },
      body: `_csrf=${token}&email=invalid&password=wrong`
    });
    statuses.push(response.status);
    if (attempt === 11) rateLimitPayload = await response.json();
  }
  assert.deepEqual(statuses, [...Array(10).fill(400), 429]);
  assert.deepEqual(rateLimitPayload, {
    error: "Too many authentication attempts. Please try again later."
  });
});

test("JSON login and registration thresholds remain enforced", async () => {
  const loginSession = await csrfSession();
  const loginStatuses = [];
  for (let attempt = 1; attempt <= 11; attempt += 1) {
    const response = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        cookie: loginSession.cookie,
        "x-csrf-token": loginSession.token
      },
      body: JSON.stringify({ email: "invalid", password: "wrong" })
    });
    loginStatuses.push(response.status);
  }
  assert.deepEqual(loginStatuses, [...Array(10).fill(400), 429]);

  _resetSecurityStateForTests();
  const registrationSession = await csrfSession("/register");
  const registrationStatuses = [];
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    const response = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        cookie: registrationSession.cookie,
        "x-csrf-token": registrationSession.token
      },
      body: JSON.stringify({})
    });
    registrationStatuses.push(response.status);
  }
  assert.deepEqual(registrationStatuses, [...Array(5).fill(400), 429]);
});

test("donor matching fails closed unless a profile is complete and verified", () => {
  const request = { needed_blood_type: "O", needed_rhesus: "+" };
  const valid = {
    userId: 1,
    role: "donor",
    profile_complete: true,
    blood_type: "O",
    rhesus: "-",
    availability_status: "Available",
    eligibility: true,
    is_verified: true
  };

  assert.deepEqual(findEligibleDonors([valid], request), [valid]);
  for (const invalid of [
    { ...valid, profile_complete: false },
    { ...valid, blood_type: null },
    { ...valid, availability_status: "Unavailable" },
    { ...valid, eligibility: false },
    { ...valid, is_verified: false },
    { ...valid, last_donation_at: "not-a-date" }
  ]) {
    assert.deepEqual(findEligibleDonors([invalid], request), []);
  }
});

test("CSRF failure format follows route type, not the Accept header", () => {
  const makeResponse = () => {
    const result = {};
    return {
      result,
      status(code) { result.status = code; return this; },
      json(body) { result.json = body; return this; },
      render(view, body) { result.view = view; result.body = body; return this; }
    };
  };
  const api = makeResponse();
  verifyCsrf({ originalUrl: "/api/users", headers: {}, body: {}, get: () => undefined, accepts: () => "html" }, api);
  assert.deepEqual(api.result, { status: 403, json: { error: "Invalid or missing CSRF token" } });

  const browser = makeResponse();
  verifyCsrf({ originalUrl: "/login", path: "/login", headers: {}, body: {}, get: () => undefined, accepts: () => "html" }, browser);
  assert.equal(browser.result.status, 403);
  assert.equal(browser.result.view, "pages/error");
});

test("API 400, 401, and 404 errors use the standard error field", async () => {
  const session = await csrfSession();
  const invalidLogin = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      cookie: session.cookie,
      "x-csrf-token": session.token
    },
    body: JSON.stringify({ email: "invalid", password: "" })
  });
  assert.equal(invalidLogin.status, 400);
  const validationPayload = await invalidLogin.json();
  assert.equal(validationPayload.error, "Validation failed");
  assert.ok(Array.isArray(validationPayload.details));

  const unauthorized = await fetch(`${baseUrl}/api/users`, {
    headers: { accept: "application/json" }
  });
  assert.equal(unauthorized.status, 401);
  assert.deepEqual(await unauthorized.json(), {
    error: "Administrator access required"
  });

  const notFound = await fetch(`${baseUrl}/api/not-a-route`, {
    headers: { accept: "application/json" }
  });
  assert.equal(notFound.status, 404);
  assert.deepEqual(await notFound.json(), { error: "Resource not found" });
});

test("admin aliases redirect safely and patient sessions are rejected", async () => {
  for (const path of ["/admin/login", "/admin/dashboard"]) {
    const response = await fetch(`${baseUrl}${path}`, { redirect: "manual" });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/admin");
  }

  const loginPage = await fetch(`${baseUrl}/admin`);
  assert.equal(loginPage.status, 200);
  assert.match(await loginPage.text(), /Admin Login/i);

  const headers = {};
  createSession(
    {
      getHeader: (name) => headers[name],
      setHeader: (name, value) => {
        headers[name] = value;
      }
    },
    {
      userId: "patient-test",
      full_name: "Patient Test",
      email: "patient-role@example.test",
      phone: "+15550000000",
      role: "patient",
      blood_type: null,
      rhesus: null
    }
  );
  const cookie = headers["Set-Cookie"]
    .map((value) => value.split(";")[0])
    .join("; ");
  const rejected = await fetch(`${baseUrl}/admin`, {
    headers: { cookie, accept: "text/html" }
  });
  assert.equal(rejected.status, 403);
});

test("role normalization supports only patient, donor, and admin", () => {
  assert.deepEqual(SUPPORTED_ROLES, ["patient", "donor", "admin"]);
  assert.equal(normalizeRole("donor"), "donor");
  assert.equal(normalizeRole("admin"), "admin");
  assert.equal(normalizeRole("user"), "patient");
  assert.equal(normalizeRole("unknown"), "patient");
});

test("donor calls to action and account navigation are role-aware", () => {
  assert.deepEqual(donorCtaForSession(null), {
    href: "/register?role=donor",
    label: "Register as donor"
  });
  assert.deepEqual(donorCtaForSession({ role: "patient" }), {
    href: "/patient/dashboard?donor_intent=1",
    label: "Donor registration"
  });
  assert.deepEqual(donorCtaForSession({ role: "donor" }), {
    href: "/donor/register",
    label: "Update donor profile"
  });
  assert.deepEqual(donorCtaForSession({ role: "admin" }), {
    href: "/admin#donors",
    label: "Review donors"
  });
  assert.deepEqual(accountNavigationForSession(null), {
    href: "/login",
    label: "Sign in"
  });
  assert.equal(
    accountNavigationForSession({ role: "donor" }).href,
    "/donor/dashboard"
  );
});

test("public donor intent and rendered CTAs use safe destination routes", async () => {
  const registerPage = await fetch(`${baseUrl}/register?role=donor`);
  const registerHtml = await registerPage.text();
  assert.equal(registerPage.status, 200);
  assert.match(registerHtml, /Create a BloodLink donor account/);
  assert.match(
    registerHtml,
    /option value="donor" selected>Donor<\/option>/
  );

  const anonymousContact = await fetch(`${baseUrl}/contact`);
  assert.match(
    await anonymousContact.text(),
    /href="\/register\?role=donor">Register as donor/
  );

  const expectedByRole = {
    patient: "/patient/dashboard?donor_intent=1",
    donor: "/donor/register",
    admin: "/admin#donors"
  };
  for (const [role, expectedHref] of Object.entries(expectedByRole)) {
    const response = await fetch(`${baseUrl}/contact`, {
      headers: { cookie: cookieForRole(role) }
    });
    assert.equal(response.status, 200, role);
    assert.match(
      await response.text(),
      new RegExp(`href="${expectedHref.replace(/[?]/g, "\\?")}"`)
    );
  }
});

test("unexpected API and browser errors never expose internal details", () => {
  const secret = "relation users failed at C:\\private\\database.sql";
  const jsonResult = {};
  errorHandler(new Error(secret), {
    originalUrl: "/api/failure",
    path: "/api/failure",
    accepts: () => "json"
  }, {
    status(code) { jsonResult.status = code; return this; },
    json(body) { jsonResult.body = body; return this; }
  });
  assert.deepEqual(jsonResult, { status: 500, body: { error: "Internal server error" } });

  const htmlResult = {};
  errorHandler(new Error(secret), {
    originalUrl: "/failure",
    path: "/failure",
    accepts: () => "html"
  }, {
    status(code) { htmlResult.status = code; return this; },
    render(view, body) { htmlResult.view = view; htmlResult.body = body; return this; }
  });
  assert.equal(htmlResult.status, 500);
  assert.equal(htmlResult.body.message, "Something went wrong. Please try again later.");
  assert.doesNotMatch(JSON.stringify(htmlResult), /private|database\.sql|relation users/i);
});

test("showcase templates do not claim unsupported outcomes or delivery", () => {
  const root = path.resolve("views");
  const templates = fs.readdirSync(path.join(root, "pages"))
    .filter((name) => name.endsWith(".ejs"))
    .map((name) => fs.readFileSync(path.join(root, "pages", name), "utf8"))
    .join("\n");
  assert.doesNotMatch(templates, /blood donations saved|patients served|lifesaver badge|rewards active|create and send notifications|no notifications have been sent|testimonial-card/i);
});

test("BloodLink branding stays honest and imagery remains local", () => {
  const viewRoot = path.resolve("views");
  const dataRoot = path.resolve("data");
  const cssPath = path.resolve("public", "css", "styles.css");
  const source = [
    ...fs.readdirSync(path.join(viewRoot, "pages"))
      .filter((name) => name.endsWith(".ejs"))
      .map((name) => fs.readFileSync(path.join(viewRoot, "pages", name), "utf8")),
    fs.readFileSync(path.join(viewRoot, "layouts", "base-start.ejs"), "utf8"),
    fs.readFileSync(path.join(viewRoot, "partials", "navbar.ejs"), "utf8"),
    fs.readFileSync(path.join(viewRoot, "partials", "footer.ejs"), "utf8"),
    fs.readFileSync(path.join(dataRoot, "hospitalData.js"), "utf8"),
    fs.readFileSync(cssPath, "utf8")
  ].join("\n");

  assert.doesNotMatch(source, /My Hospital|myhospital/i);
  assert.doesNotMatch(source, /unsplash\.com|randomuser\.me|fonts\.googleapis\.com/i);
  assert.doesNotMatch(source, /Student-built hospital coordination project/i);
  assert.match(source, /BloodLink is a student-built project and is not an emergency medical service/i);
  assert.match(source, /\/favicon\.svg/i);
  assert.doesNotMatch(source, /brand-icon"><i class="bi bi-plus-lg/i);
  for (const asset of [
    "illustrations/hospital-coordination.svg",
    "illustrations/services/cardiology.svg",
    "illustrations/services/neurology.svg",
    "illustrations/services/orthopedics.svg",
    "illustrations/services/radiology.svg",
    "illustrations/services/oncology.svg",
    "illustrations/services/emergency.svg",
    "illustrations/services/pediatrics.svg",
    "illustrations/services/general.svg",
    "illustrations/doctors/cardiology.svg",
    "illustrations/doctors/neurology.svg",
    "illustrations/doctors/orthopedics.svg",
    "illustrations/doctors/radiology.svg",
    "illustrations/doctors/oncology.svg",
    "illustrations/doctors/pediatrics.svg",
    "illustrations/doctors/general.svg"
  ]) {
    const assetPath = path.resolve("public", "assets", asset);
    assert.equal(
      fs.existsSync(assetPath),
      true,
      asset
    );
    if (asset.includes("/services/") || asset.includes("/doctors/")) {
      assert.doesNotMatch(fs.readFileSync(assetPath, "utf8"), /<text\b/i, asset);
    }
  }
});

test("public demo identity uses only the approved project contact", async () => {
  assert.equal(HOSPITAL.name, "Ilbawi's Hospital");
  assert.equal(HOSPITAL.contactName, "Edmond Ilbawi");
  assert.equal(HOSPITAL.email, "edmondilbawi@gmail.com");
  assert.equal(HOSPITAL.linkedin, "https://www.linkedin.com/in/edmond-ilbawi-ba2788300");
  assert.equal(HOSPITAL.github, "https://github.com/edmondilbawi");
  assert.equal(HOSPITAL.location, "Lebanon");
  assert.equal(HOSPITAL.address, "Lebanon");

  const publicPages = await Promise.all([
    fetch(`${baseUrl}/`),
    fetch(`${baseUrl}/contact`),
    fetch(`${baseUrl}/doctors`),
    fetch(`${baseUrl}/services`)
  ]);
  for (const response of publicPages) {
    assert.equal(response.status, 200);
  }

  const html = (await Promise.all(publicPages.map((response) => response.text()))).join("\n");
  assert.match(html, /Ilbawi's Hospital/);
  assert.match(html, /Edmond Ilbawi/);
  assert.match(html, /edmondilbawi@gmail\.com/);
  assert.match(html, /www\.linkedin\.com\/in\/edmond-ilbawi-ba2788300/);
  assert.match(html, /github\.com\/edmondilbawi/);
  assert.match(html, />Lebanon</);
  assert.doesNotMatch(html, /href="tel:|portal@bloodlink\.example|\+1 555|100 Demo Avenue/i);
});

test("web routes are split and obsolete templates are absent", () => {
  const routeRoot = path.resolve("routes", "web");
  for (const name of [
    "publicRoutes.js",
    "authRoutes.js",
    "patientRoutes.js",
    "donorRoutes.js",
    "adminRoutes.js",
    "context.js"
  ]) {
    assert.equal(fs.existsSync(path.join(routeRoot, name)), true, name);
  }
  for (const name of [
    "donor-matches.ejs",
    "my-requests.ejs",
    "recipient-request.ejs"
  ]) {
    assert.equal(fs.existsSync(path.resolve("views", "pages", name)), false, name);
  }
});
