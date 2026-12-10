import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import type { Server } from "node:http";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import argon2 from "argon2";
import { app } from "../src/app";
import { isCloudinaryConfigured } from "../src/config/cloudinary";
import { closeDatabaseConnection, db } from "../src/config/db";
import { safeCleanupCloudinaryImage } from "../src/modules/uploads/uploads.service";

let server: Server;
let baseUrl = "";

const suffix = crypto.randomBytes(4).toString("hex");
const ownerEmail = `e2e-owner-${suffix}@example.com`;
const ownerPass = `E2eOwner!${suffix}`;
const phone = `633${String(Date.now()).slice(-7)}`;

let ownerId = "";
let destinationId = "";
let packageId = "";
let uploadedPublicId: string | null = null;
let enquiry1Id = "";
let enquiry2Id = "";
let customerId = "";
let bookingId = "";

describe("Phase 15 Part D Complete Business Workflow (Owner -> Package -> Enquiry -> Booking -> Payment -> PDF)", () => {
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
        name: "Workflow Owner",
        email: ownerEmail,
        password_hash: await argon2.hash(ownerPass, { type: argon2.argon2id }),
        role: "owner",
        is_active: true,
      })
      .returning(["id"]);
    ownerId = o.id;
  });

  after(async () => {
    try {
      if (bookingId) {
        await db("payments").where({ booking_id: bookingId }).del();
        await db("bookings").where({ id: bookingId }).del();
        await db("notifications").where({ link: `/admin/bookings/${bookingId}` }).del();
      }
      const enqIds = [enquiry1Id, enquiry2Id].filter(Boolean);
      if (enqIds.length > 0) {
        await db("enquiry_notes").whereIn("enquiry_id", enqIds).del();
        await db("enquiries").whereIn("id", enqIds).del();
        for (const eid of enqIds) {
          await db("notifications").where({ link: `/admin/enquiries/${eid}` }).del();
        }
      }
      if (customerId) {
        await db("customers").where({ id: customerId }).del();
      }
      if (packageId) {
        await db("packages").where({ id: packageId }).del();
      }
      if (destinationId) {
        await db("destinations").where({ id: destinationId }).del();
      }
      if (uploadedPublicId) {
        await safeCleanupCloudinaryImage(uploadedPublicId);
      }
      if (ownerId) {
        await db("users").where({ id: ownerId }).del();
      }
      const year = new Date().getUTCFullYear();
      const existingYearRows = await db("bookings")
        .where("booking_reference", "like", `EWT-${year}-%`)
        .select("booking_reference");
      let maxSeq = 0;
      for (const row of existingYearRows) {
        const match = /^EWT-\d{4}-(\d+)$/.exec(row.booking_reference);
        if (match) maxSeq = Math.max(maxSeq, Number(match[1]));
      }
      await db("booking_reference_counters").where({ year }).update({ last_seq: maxSeq });
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await closeDatabaseConnection();
    }
  });

  it("executes the full end-to-end travel agency business lifecycle", async () => {
    // 1. Owner logs in
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ownerEmail, password: ownerPass }),
    });
    assert.equal(loginRes.status, 200);
    const cookieHeader = loginRes.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    const csrfJson = (await (
      await fetch(`${baseUrl}/api/v1/auth/csrf-token`, {
        headers: { Cookie: cookieHeader },
      })
    ).json()) as { csrfToken: string };
    const authHeaders = {
      Cookie: cookieHeader,
      "X-CSRF-Token": csrfJson.csrfToken,
    };

    // 2. Creates destination
    const destSlug = `e2e-ladakh-${suffix}`;
    const destRes = await fetch(`${baseUrl}/api/v1/admin/destinations`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `Ladakh E2E ${suffix}`,
        slug: destSlug,
        country: "India",
        tagline: "High mountain passes and turquoise lakes",
        description: "End-to-end workflow test destination.",
        imageUrl: "/images/dest-kashmir.jpg",
        imageAlt: "Ladakh landscape",
        startingPrice: 29999,
        isPublished: true,
        isActive: true,
      }),
    });
    assert.equal(destRes.status, 201);
    destinationId = ((await destRes.json()) as { destination: { id: string } }).destination.id;

    // 3 & 4. Upload package image (uses Cloudinary if configured, else fallback image) & creates package
    let coverUrl = "/images/dest-kashmir.jpg";
    if (isCloudinaryConfigured()) {
      const sampleImgPath = path.resolve(
        __dirname,
        "../../frontend/public/images/dest-bali.jpg"
      );
      if (fs.existsSync(sampleImgPath)) {
        const imgBuf = fs.readFileSync(sampleImgPath);
        const form = new FormData();
        form.append("image", new Blob([imgBuf], { type: "image/jpeg" }), "e2e-cover.jpg");
        form.append("folder", "packages");
        const upRes = await fetch(`${baseUrl}/api/v1/admin/uploads`, {
          method: "POST",
          headers: authHeaders,
          body: form,
        });
        assert.equal(upRes.status, 201);
        const upJson = (await upRes.json()) as {
          image: { url: string; publicId: string };
        };
        coverUrl = upJson.image.url;
        uploadedPublicId = upJson.image.publicId;
      }
    }

    const pkgSlug = `e2e-ladakh-pkg-${suffix}`;
    const pkgRes = await fetch(`${baseUrl}/api/v1/admin/packages`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({
        destinationId,
        title: `Pangong Lake Expedition ${suffix}`,
        slug: pkgSlug,
        destinationName: `Ladakh E2E ${suffix}`,
        shortDescription: "Curated 5-day Ladakh expedition.",
        fullDescription: "Full 5-day Ladakh itinerary and highland stays.",
        durationDays: 5,
        durationNights: 4,
        pricePerPerson: 32000,
        currency: "INR",
        imageUrl: coverUrl,
        imagePublicId: uploadedPublicId,
        imageAlt: "Pangong Lake cover",
        isPublished: false,
      }),
    });
    assert.equal(pkgRes.status, 201);
    packageId = ((await pkgRes.json()) as { package: { id: string } }).package.id;

    // 5. Adds itinerary via dedicated itinerary builder endpoints
    const day1 = await fetch(`${baseUrl}/api/v1/admin/packages/${packageId}/itinerary`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({
        dayNumber: 1,
        title: "Arrival in Leh",
        description: "Acclimatization and Leh market walk.",
      }),
    });
    assert.equal(day1.status, 201);

    const day2 = await fetch(`${baseUrl}/api/v1/admin/packages/${packageId}/itinerary`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({
        dayNumber: 2,
        title: "Nubra Valley Drive",
        description: "Drive across Khardung La to Nubra Valley.",
      }),
    });
    assert.equal(day2.status, 201);

    // 6. Publishes package
    const pubStatusRes = await fetch(`${baseUrl}/api/v1/admin/packages/${packageId}/status`, {
      method: "PATCH",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: true }),
    });
    assert.equal(pubStatusRes.status, 200);

    // 7. Visitor views published package
    const publicPkgRes = await fetch(`${baseUrl}/api/v1/packages/${pkgSlug}`);
    assert.equal(publicPkgRes.status, 200);
    const publicPkgJson = (await publicPkgRes.json()) as {
      data: { imageUrl: string; itinerary: Array<{ day: number; title: string }> };
    };
    assert.equal(publicPkgJson.data.imageUrl, coverUrl);
    assert.equal(publicPkgJson.data.itinerary.length, 2);
    assert.equal(publicPkgJson.data.itinerary[0].day, 1);

    // 8 & 9. Visitor submits enquiry + customer deduplicated on 2nd submission
    const startDate = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const endDate = new Date(Date.now() + 25 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const enq1Res = await fetch(`${baseUrl}/api/v1/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        destinationId,
        packageId,
        fullName: "Karan E2E Traveller",
        mobileNumber: `+91 ${phone}`,
        email: `karan-${suffix}@example.com`,
        destination: `Ladakh E2E ${suffix}`,
        travelDate: startDate,
        travellers: 2,
      }),
    });
    assert.equal(enq1Res.status, 201);
    enquiry1Id = ((await enq1Res.json()) as { enquiry: { id: string } }).enquiry.id;

    const enq2Res = await fetch(`${baseUrl}/api/v1/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "Karan E2E Traveller",
        mobileNumber: `0${phone}`,
        destination: `Ladakh E2E ${suffix}`,
        travelDate: startDate,
        travellers: 2,
      }),
    });
    assert.equal(enq2Res.status, 201);
    enquiry2Id = ((await enq2Res.json()) as { enquiry: { id: string } }).enquiry.id;

    const custRows = await db("customers").where({ phone });
    assert.equal(custRows.length, 1);
    customerId = custRows[0].id;

    // 10 & 11. Admin manages enquiry & adds follow-up notes
    const patchEnqRes = await fetch(`${baseUrl}/api/v1/admin/enquiries/${enquiry1Id}`, {
      method: "PATCH",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ status: "quoted", assignedAdminId: ownerId }),
    });
    assert.equal(patchEnqRes.status, 200);

    const noteRes = await fetch(`${baseUrl}/api/v1/admin/enquiries/${enquiry1Id}/notes`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ note: "Quoted Rs 64,000 total for 2 guests." }),
    });
    assert.equal(noteRes.status, 201);

    // 12. Admin converts enquiry into booking
    const createBkRes = await fetch(`${baseUrl}/api/v1/admin/bookings`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({
        enquiryId: enquiry1Id,
        customerId,
        packageId,
        travelStartDate: startDate,
        travelEndDate: endDate,
        travellers: 2,
        agreedTotalAmount: 64000,
        currency: "INR",
        status: "confirmed",
      }),
    });
    assert.equal(createBkRes.status, 201);
    const bkJson = (await createBkRes.json()) as {
      booking: { id: string; bookingReference: string };
    };
    bookingId = bkJson.booking.id;
    assert.match(bkJson.booking.bookingReference, /^EWT-\d{4}-\d{4}$/);

    // 13 & 14. Admin records partial payment & verifies remaining balance
    const payRes = await fetch(`${baseUrl}/api/v1/admin/bookings/${bookingId}/payments`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: 24000,
        paymentMethod: "upi",
        paymentStatus: "paid",
        transactionReference: `E2E-UPI-${suffix}`,
      }),
    });
    assert.equal(payRes.status, 201);

    const checkBkRes = await fetch(`${baseUrl}/api/v1/admin/bookings/${bookingId}`, {
      headers: authHeaders,
    });
    const checkBkJson = (await checkBkRes.json()) as {
      booking: { amountPaid: number; remainingAmount: number };
    };
    assert.equal(checkBkJson.booking.amountPaid, 24000);
    assert.equal(checkBkJson.booking.remainingAmount, 40000);

    // 15. Admin generates booking confirmation PDF
    const pdfRes = await fetch(`${baseUrl}/api/v1/admin/bookings/${bookingId}/pdf`, {
      headers: authHeaders,
    });
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get("content-type"), "application/pdf");
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(pdfBuf.subarray(0, 5).toString("ascii"), "%PDF-");
    assert.ok(pdfBuf.length > 1500);
  });
});
