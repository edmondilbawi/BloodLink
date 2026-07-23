import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { app } from "../index.js";
import { UserModel } from "../models/UserModel.js";
import { isBloodCompatible } from "../services/utils/bloodMatching.js";
import { _resetSecurityStateForTests } from "../middleware/security.js";

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  _resetSecurityStateForTests();
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
});

test("password hashes are excluded from serialized users", () => {
  const user = new UserModel({
    userId: 1,
    full_name: "Test User",
    email: "test@example.com",
    phone: "+15550000000",
    password_hash: "sensitive-hash",
    role: "patient",
    home_address: "Test City",
    blood_type: "O",
    rhesus: "+"
  });

  assert.equal(JSON.stringify(user).includes("sensitive-hash"), false);
  assert.equal(Object.hasOwn(user.toSafeObject(), "password_hash"), false);
});

test("all 64 donor and recipient blood-group combinations are correct", () => {
  const groups = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];
  const expectedRecipients = {
    "O-": groups,
    "O+": ["O+", "A+", "B+", "AB+"],
    "A-": ["A-", "A+", "AB-", "AB+"],
    "A+": ["A+", "AB+"],
    "B-": ["B-", "B+", "AB-", "AB+"],
    "B+": ["B+", "AB+"],
    "AB-": ["AB-", "AB+"],
    "AB+": ["AB+"]
  };

  let checked = 0;
  for (const donor of groups) {
    for (const recipient of groups) {
      const actual = isBloodCompatible(donor.replace(/[+-]/g, ""), donor.at(-1), recipient.replace(/[+-]/g, ""), recipient.at(-1));
      assert.equal(actual, expectedRecipients[donor].includes(recipient), `${donor} -> ${recipient}`);
      checked += 1;
    }
  }
  assert.equal(checked, 64);
});

test("protected browser dashboards redirect anonymous users", async () => {
  for (const path of ["/patient/dashboard", "/donor/dashboard", "/donors"]) {
    const response = await fetch(`${baseUrl}${path}`, { redirect: "manual" });
    assert.equal(response.status, 302, path);
    assert.match(response.headers.get("location"), /^\/login\?next=/);
  }
});

test("sensitive API collections reject anonymous users", async () => {
  for (const path of ["/api/users", "/api/donor_profiles", "/api/donations"]) {
    const response = await fetch(`${baseUrl}${path}`, { headers: { accept: "application/json" } });
    assert.equal(response.status, 401, path);
  }
});

test("CSRF protection rejects state-changing form requests without a token", async () => {
  const response = await fetch(`${baseUrl}/login`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=test%40example.com&password=wrong-password"
  });
  assert.equal(response.status, 403);
});

test("login page issues a CSRF token and security headers", async () => {
  const response = await fetch(`${baseUrl}/login`);
  const html = await response.text();
  const cookies = response.headers.getSetCookie();
  assert.equal(response.status, 200);
  assert.match(html, /name="_csrf" value="[a-f0-9]{64}"/);
  assert.ok(cookies.some((cookie) => cookie.startsWith("mh_csrf=")));
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "SAMEORIGIN");
});

test("public registration rejects a client-selected administrator role", async () => {
  const page = await fetch(`${baseUrl}/register`);
  const html = await page.text();
  const csrfToken = html.match(/name="_csrf" value="([a-f0-9]{64})"/)?.[1];
  const cookie = page.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");

  const response = await fetch(`${baseUrl}/auth/register`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      cookie,
      "x-csrf-token": csrfToken
    },
    body: JSON.stringify({
      full_name: "Untrusted Admin",
      email: "untrusted-admin@example.test",
      phone: "+15550001111",
      password: "not-an-admin-password",
      role: "admin",
      home_address: "Test City",
      blood_type: "O",
      rhesus: "+"
    })
  });

  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.error, "Validation failed");
  assert.ok(payload.details.some((error) => error.path === "role"));
});
