import assert from "node:assert/strict";
import crypto from "node:crypto";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import argon2 from "argon2";
import { app } from "../src/app";
import { closeDatabaseConnection, db } from "../src/config/db";

let server: Server;
let baseUrl = "";

const suffix = crypto.randomBytes(4).toString("hex");
const ownerEmail = `test-owner-${suffix}@example.com`;
const ownerPass = `OwnerTest!${suffix}`;
const staffEmail = `test-staff-${suffix}@example.com`;
const staffPass = `StaffTest!${suffix}`;
const inactiveEmail = `test-inactive-${suffix}@example.com`;
const inactivePass = `InactiveTest!${suffix}`;

let ownerId = "";
let staffId = "";
let inactiveId = "";
let privatePkgId = "";
let publicEnquiryId = "";
let customerId = "";

async function loginAs(email: string, password: string) {
  const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(loginRes.status, 200);
  const setCookie = loginRes.headers.getSetCookie();
  const cookieHeader = setCookie.map((c) => c.split(";")[0]).join("; ");

  const csrfRes = await fetch(`${baseUrl}/api/v1/auth/csrf-token`, {
    headers: { Cookie: cookieHeader },
  });
  assert.equal(csrfRes.status, 200);
  const csrfJson = (await csrfRes.json()) as { csrfToken: string };

  return {
    setCookie,
    cookieHeader,
    csrfToken: csrfJson.csrfToken,
    headers: {
      Cookie: cookieHeader,
      "X-CSRF-Token": csrfJson.csrfToken,
    },
  };
}

describe("Phase 15 Security, Auth, RBAC, Validation & Public/Private Boundaries", () => {
  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        if (addr && typeof addr === "object") {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });

    const [o] = await db("users")
      .insert({
        name: "Test Suite Owner",
        email: ownerEmail,
        password_hash: await argon2.hash(ownerPass, { type: argon2.argon2id }),
        role: "owner",
        is_active: true,
      })
      .returning(["id"]);
    ownerId = o.id;

    const [s] = await db("users")
      .insert({
        name: "Test Suite Staff",
        email: staffEmail,
        password_hash: await argon2.hash(staffPass, { type: argon2.argon2id }),
        role: "staff",
        is_active: true,
      })
      .returning(["id"]);
    staffId = s.id;

    const [i] = await db("users")
      .insert({
        name: "Test Suite Inactive",
        email: inactiveEmail,
        password_hash: await argon2.hash(inactivePass, { type: argon2.argon2id }),
        role: "owner",
        is_active: false,
      })
      .returning(["id"]);
    inactiveId = i.id;
  });

  after(async () => {
    try {
      if (publicEnquiryId) {
        await db("notifications")
          .where({ link: `/admin/enquiries/${publicEnquiryId}` })
          .del();
        await db("enquiries").where({ id: publicEnquiryId }).del();
      }
      if (customerId) {
        await db("customers").where({ id: customerId }).del();
      }
      if (privatePkgId) {
        await db("packages").where({ id: privatePkgId }).del();
      }
      const userIds = [ownerId, staffId, inactiveId].filter(Boolean);
      if (userIds.length > 0) {
        await db("users").whereIn("id", userIds).del();
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await closeDatabaseConnection();
    }
  });

  it("enforces password hashing, active status, cookie attributes, and logout", async () => {
    // Password hash must differ from plaintext
    const dbRow = await db("users").where({ id: ownerId }).first("password_hash");
    assert.ok(dbRow.password_hash.startsWith("$argon2id$"));

    // Invalid password -> 401
    const badLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ownerEmail, password: "WrongPassword1!" }),
    });
    assert.equal(badLogin.status, 401);

    // Inactive admin -> 401
    const inactiveLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inactiveEmail, password: inactivePass }),
    });
    assert.equal(inactiveLogin.status, 401);

    // Valid login -> HttpOnly SameSite=Lax cookie, no password hash in /me
    const session = await loginAs(ownerEmail, ownerPass);
    const cookieStr = session.setCookie.join("; ");
    assert.ok(cookieStr.includes("ew_sid="));
    assert.ok(cookieStr.includes("HttpOnly"));
    assert.ok(cookieStr.includes("SameSite=Lax"));

    const meRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Cookie: session.cookieHeader },
    });
    const meJson = (await meRes.json()) as { user: Record<string, unknown> };
    assert.equal(meRes.status, 200);
    assert.equal("password_hash" in meJson.user, false);
    assert.equal("passwordHash" in meJson.user, false);

    // Logout destroys session
    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: "POST",
      headers: session.headers,
    });
    assert.equal(logoutRes.status, 200);

    const afterLogoutMe = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Cookie: session.cookieHeader },
    });
    assert.equal(afterLogoutMe.status, 401);
  });

  it("enforces CSRF protection on cookie-authenticated mutations", async () => {
    const session = await loginAs(ownerEmail, ownerPass);

    // Missing both Origin/Referer and X-CSRF-Token -> 403
    const missingCsrf = await fetch(`${baseUrl}/api/v1/admin/users`, {
      method: "POST",
      headers: {
        Cookie: session.cookieHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    assert.equal(missingCsrf.status, 403);

    // Invalid X-CSRF-Token -> 403
    const invalidCsrf = await fetch(`${baseUrl}/api/v1/admin/users`, {
      method: "POST",
      headers: {
        Cookie: session.cookieHeader,
        "X-CSRF-Token": "invalid-csrf-token",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    assert.equal(invalidCsrf.status, 403);

    // Cross-site Sec-Fetch-Site -> 403
    const crossSite = await fetch(`${baseUrl}/api/v1/admin/users`, {
      method: "POST",
      headers: {
        ...session.headers,
        "Sec-Fetch-Site": "cross-site",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    assert.equal(crossSite.status, 403);

    // Disallowed Origin -> 403
    const badOrigin = await fetch(`${baseUrl}/api/v1/admin/users`, {
      method: "POST",
      headers: {
        ...session.headers,
        Origin: "https://evil.example",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    assert.equal(badOrigin.status, 403);
  });

  it("prevents SQL injection, enforces upload rules, and isolates unpublished records", async () => {
    const ownerSession = await loginAs(ownerEmail, ownerPass);
    const staffSession = await loginAs(staffEmail, staffPass);

    // SQL injection attempt via query string stays safely parameterized
    const sqliRes = await fetch(
      `${baseUrl}/api/v1/packages?search=${encodeURIComponent("' OR '1'='1'; --")}`
    );
    assert.equal(sqliRes.status, 200);

    // Unpublished package cannot be accessed publicly
    const privSlug = `private-pkg-${suffix}`;
    const createPriv = await fetch(`${baseUrl}/api/v1/admin/packages`, {
      method: "POST",
      headers: { ...ownerSession.headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Hidden Private Draft Package",
        slug: privSlug,
        destinationName: "Kashmir",
        shortDescription: "Draft package hidden from public API.",
        fullDescription: "Draft full description.",
        durationDays: 2,
        durationNights: 1,
        pricePerPerson: 15000,
        currency: "INR",
        imageUrl: "/images/dest-kashmir.jpg",
        imageAlt: "Draft alt",
        isPublished: false,
      }),
    });
    assert.equal(createPriv.status, 201);
    privatePkgId = ((await createPriv.json()) as { package: { id: string } }).package.id;

    const pubGetPriv = await fetch(`${baseUrl}/api/v1/packages/${privSlug}`);
    assert.equal(pubGetPriv.status, 404);

    // Staff cannot access Owner routes or upload images
    const staffUpload = await fetch(`${baseUrl}/api/v1/admin/uploads`, {
      method: "POST",
      headers: staffSession.headers,
    });
    assert.equal(staffUpload.status, 403);

    // Invalid upload MIME -> 400
    const badMimeForm = new FormData();
    badMimeForm.append(
      "image",
      new Blob(["plain text"], { type: "text/plain" }),
      "bad.txt"
    );
    badMimeForm.append("folder", "general");
    const badMimeRes = await fetch(`${baseUrl}/api/v1/admin/uploads`, {
      method: "POST",
      headers: ownerSession.headers,
      body: badMimeForm,
    });
    assert.equal(badMimeRes.status, 400);

    // Public enquiry hides internalNotes & adminNotes
    const phone = `644${String(Date.now()).slice(-7)}`;
    const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const enqRes = await fetch(`${baseUrl}/api/v1/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "Boundary Check User",
        mobileNumber: phone,
        destination: "Kashmir",
        travelDate: futureDate,
        travellers: 2,
      }),
    });
    assert.equal(enqRes.status, 201);
    const enqJson = (await enqRes.json()) as { enquiry: Record<string, unknown> };
    publicEnquiryId = String(enqJson.enquiry.id);
    customerId = (await db("customers").where({ phone }).first("id")).id;
    assert.equal("adminNotes" in enqJson.enquiry, false);
    assert.equal("internalNotes" in enqJson.enquiry, false);

    // Unauthenticated access to private customer CRM blocked
    assert.equal((await fetch(`${baseUrl}/api/v1/admin/customers`)).status, 401);
  });
});
