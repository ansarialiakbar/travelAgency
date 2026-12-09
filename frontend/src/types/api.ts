export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface DestinationRecord {
  id: string;
  slug: string;
  name: string;
  country: string;
  tagline: string;
  description: string;
  highlights?: string[];
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  startingPrice: number;
  startingPriceLabel: string;
  isFeatured: boolean;
  isActive: boolean;
  isPublished?: boolean;
  displayOrder: number;
  packageCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ItineraryItem {
  day: number;
  title: string;
  description: string;
  imageUrl?: string | null;
}

export interface PackageDestinationSummary {
  id: string;
  slug: string;
  name: string;
  country: string;
}

export interface TourPackageRecord {
  id: string;
  destinationId: string | null;
  destination?: PackageDestinationSummary | null;
  slug: string;
  name: string;
  title?: string;
  destinationName: string;
  duration: string;
  durationDays?: number;
  durationNights?: number;
  startingPrice: number;
  pricePerPerson?: number;
  currency?: string;
  priceDisplay: string;
  description: string;
  shortDescription?: string;
  fullDescription?: string;
  highlights: string[];
  itinerary: ItineraryItem[];
  gallery?: string[];
  inclusions: string[];
  exclusions: string[];
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  isFeatured: boolean;
  isActive: boolean;
  isPublished?: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type EnquiryStatus = "new" | "contacted" | "quoted" | "closed";

export interface EnquiryRecord {
  id: string;
  packageId: string | null;
  packageName: string | null;
  fullName: string;
  mobileNumber: string;
  destination: string;
  travelDate: string;
  travellers: number;
  message: string | null;
  status: EnquiryStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryStats {
  total: number;
  new: number;
  contacted: number;
  quoted: number;
  closed: number;
}

export interface TestimonialRecord {
  id: string;
  name: string;
  location: string;
  trip: string;
  quote: string;
  rating: number;
  imageUrl?: string | null;
  isFeatured: boolean;
  isActive: boolean;
  isPublished?: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettingsRecord {
  id: string;
  key: string;
  agencyName: string;
  tagline: string;
  description: string;
  logoUrl?: string | null;
  whatsappNumber: string;
  phoneDisplay: string;
  email: string;
  address: string;
  businessHours: string;
  aboutDescription?: string | null;
  heroTitle?: string | null;
  heroDescription?: string | null;
  socialLinks?: Record<string, string>;
  demoNotice: string | null;
  updatedAt: string;
}

export interface UploadedImage {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}
