"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, ExternalLink, MessageCircle } from "lucide-react";
import { DESTINATIONS } from "@/data/destinations";
import {
  buildContactEnquiryMessage,
  buildWhatsAppUrl,
  openWhatsAppChat,
} from "@/lib/whatsapp";
import type { EnquiryFormData } from "@/types";

type FormErrors = Partial<Record<keyof EnquiryFormData, string>>;

const INITIAL_FORM_DATA: EnquiryFormData = {
  fullName: "",
  mobileNumber: "",
  destination: "",
  travelDate: "",
  travellers: "2",
  message: "",
};

/**
 * Validates Indian 10-digit mobile numbers (accepts optional +91, 91, or leading 0,
 * plus spaces or hyphens, and checks that the 10-digit number starts with 6-9).
 */
export function validateIndianMobile(rawValue: string): {
  valid: boolean;
  error?: string;
} {
  const cleaned = rawValue.replace(/[\s()-]/g, "");

  if (!cleaned) {
    return { valid: false, error: "Mobile number is required." };
  }

  let digits = cleaned;
  if (digits.startsWith("+91")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(digits)) {
    return {
      valid: false,
      error: "Enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).",
    };
  }

  return { valid: true };
}

function getTodayIsoDate(): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function validateForm(data: EnquiryFormData): FormErrors {
  const errors: FormErrors = {};
  const todayIso = getTodayIsoDate();

  if (data.fullName.trim().length < 2) {
    errors.fullName = "Please enter your full name (at least 2 characters).";
  }

  const mobileCheck = validateIndianMobile(data.mobileNumber);
  if (!mobileCheck.valid && mobileCheck.error) {
    errors.mobileNumber = mobileCheck.error;
  }

  if (!data.destination.trim()) {
    errors.destination = "Please select a destination.";
  }

  if (!data.travelDate) {
    errors.travelDate = "Please select a preferred travel date.";
  } else if (data.travelDate < todayIso) {
    errors.travelDate = "Preferred travel date cannot be in the past.";
  }

  const travellerCount = Number(data.travellers);
  if (
    !data.travellers.trim() ||
    !Number.isInteger(travellerCount) ||
    travellerCount < 1 ||
    travellerCount > 50
  ) {
    errors.travellers = "Enter a valid number of travellers (1 to 50).";
  }

  return errors;
}

export function EnquiryForm() {
  const [formData, setFormData] = useState<EnquiryFormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<FormErrors>({});
  const [preparedWhatsAppUrl, setPreparedWhatsAppUrl] = useState<string | null>(
    null
  );

  const handleFieldChange = (field: keyof EnquiryFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (preparedWhatsAppUrl) {
      setPreparedWhatsAppUrl(null);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationErrors = validateForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setPreparedWhatsAppUrl(null);
      return;
    }

    const message = buildContactEnquiryMessage(formData);
    const whatsappUrl = buildWhatsAppUrl(message);
    setErrors({});
    setPreparedWhatsAppUrl(whatsappUrl);
    openWhatsAppChat(message);
  };

  const inputBaseClass =
    "mt-1.5 w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-400 transition-colors focus:outline-2 focus:outline-offset-0 focus:outline-teal";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-xs sm:p-8"
    >
      <div className="mb-6">
        <h3 className="text-xl font-bold text-navy">Plan Your Trip</h3>
        <p className="mt-1 text-sm text-ink-muted">
          Fill in your trip preferences below. Clicking Submit Enquiry will open
          WhatsApp with your message ready to review and send.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Full Name */}
        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-navy">
            Full Name <span className="text-red-600">*</span>
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="e.g. Priya Sharma"
            value={formData.fullName}
            onChange={(e) => handleFieldChange("fullName", e.target.value)}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? "fullName-error" : undefined}
            className={`${inputBaseClass} ${
              errors.fullName ? "border-red-500" : "border-border-subtle"
            }`}
          />
          {errors.fullName && (
            <p id="fullName-error" className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {errors.fullName}
            </p>
          )}
        </div>

        {/* Mobile Number */}
        <div>
          <label htmlFor="mobileNumber" className="block text-sm font-medium text-navy">
            Mobile Number (India) <span className="text-red-600">*</span>
          </label>
          <input
            id="mobileNumber"
            name="mobileNumber"
            type="tel"
            autoComplete="tel"
            placeholder="e.g. 9876543210"
            value={formData.mobileNumber}
            onChange={(e) => handleFieldChange("mobileNumber", e.target.value)}
            aria-invalid={Boolean(errors.mobileNumber)}
            aria-describedby={errors.mobileNumber ? "mobileNumber-error" : undefined}
            className={`${inputBaseClass} ${
              errors.mobileNumber ? "border-red-500" : "border-border-subtle"
            }`}
          />
          {errors.mobileNumber && (
            <p id="mobileNumber-error" className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {errors.mobileNumber}
            </p>
          )}
        </div>

        {/* Destination */}
        <div>
          <label htmlFor="destination" className="block text-sm font-medium text-navy">
            Destination <span className="text-red-600">*</span>
          </label>
          <select
            id="destination"
            name="destination"
            value={formData.destination}
            onChange={(e) => handleFieldChange("destination", e.target.value)}
            aria-invalid={Boolean(errors.destination)}
            aria-describedby={errors.destination ? "destination-error" : undefined}
            className={`${inputBaseClass} ${
              errors.destination ? "border-red-500" : "border-border-subtle"
            }`}
          >
            <option value="">Select a destination</option>
            {DESTINATIONS.map((dest) => (
              <option key={dest.id} value={dest.name}>
                {dest.name} ({dest.country})
              </option>
            ))}
            <option value="Custom / Other Destination">
              Custom / Other Destination
            </option>
          </select>
          {errors.destination && (
            <p id="destination-error" className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {errors.destination}
            </p>
          )}
        </div>

        {/* Preferred Travel Date */}
        <div>
          <label htmlFor="travelDate" className="block text-sm font-medium text-navy">
            Preferred Travel Date <span className="text-red-600">*</span>
          </label>
          <input
            id="travelDate"
            name="travelDate"
            type="date"
            value={formData.travelDate}
            onChange={(e) => handleFieldChange("travelDate", e.target.value)}
            aria-invalid={Boolean(errors.travelDate)}
            aria-describedby={errors.travelDate ? "travelDate-error" : undefined}
            className={`${inputBaseClass} ${
              errors.travelDate ? "border-red-500" : "border-border-subtle"
            }`}
          />
          {errors.travelDate && (
            <p id="travelDate-error" className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {errors.travelDate}
            </p>
          )}
        </div>

        {/* Number of Travellers */}
        <div className="sm:col-span-2">
          <label htmlFor="travellers" className="block text-sm font-medium text-navy">
            Number of Travellers <span className="text-red-600">*</span>
          </label>
          <input
            id="travellers"
            name="travellers"
            type="number"
            min={1}
            max={50}
            value={formData.travellers}
            onChange={(e) => handleFieldChange("travellers", e.target.value)}
            aria-invalid={Boolean(errors.travellers)}
            aria-describedby={errors.travellers ? "travellers-error" : undefined}
            className={`${inputBaseClass} ${
              errors.travellers ? "border-red-500" : "border-border-subtle"
            }`}
          />
          {errors.travellers && (
            <p id="travellers-error" className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {errors.travellers}
            </p>
          )}
        </div>

        {/* Additional Message */}
        <div className="sm:col-span-2">
          <label htmlFor="message" className="block text-sm font-medium text-navy">
            Additional Message <span className="text-xs font-normal text-ink-muted">(Optional)</span>
          </label>
          <textarea
            id="message"
            name="message"
            rows={4}
            placeholder="Share hotel preferences, departure city, or special occasions..."
            value={formData.message}
            onChange={(e) => handleFieldChange("message", e.target.value)}
            className={`${inputBaseClass} border-border-subtle`}
          />
        </div>
      </div>

      {/* Submit Button */}
      <div className="mt-6">
        <button
          type="submit"
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-teal px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Submit Enquiry via WhatsApp
        </button>
        <p className="mt-2.5 text-center text-xs text-ink-muted">
          No data is stored on this website. Your details are formatted into a
          WhatsApp message for you to review before sending.
        </p>
      </div>

      {/* WhatsApp Launched Helper Banner */}
      {preparedWhatsAppUrl && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-teal/30 bg-teal-soft/50 p-4 text-sm text-navy"
        >
          <p className="font-semibold">WhatsApp chat prepared</p>
          <p className="mt-1 text-xs leading-relaxed text-ink">
            WhatsApp should now open in a new tab with your enquiry details
            prefilled. Please review the message and press Send in WhatsApp.
          </p>
          <a
            href={preparedWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-dark underline hover:text-navy"
          >
            <span>Did not open? Click here to open WhatsApp</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      )}
    </form>
  );
}
