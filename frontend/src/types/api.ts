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
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  startingPrice: number;
  startingPriceLabel: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ItineraryItem {
  day: number;
  title: string;
  description: string;
}

export interface TourPackageRecord {
  id: string;
  destinationId: string | null;
  slug: string;
  name: string;
  destinationName: string;
  duration: string;
  startingPrice: number;
  priceDisplay: string;
  description: string;
  highlights: string[];
  itinerary: ItineraryItem[];
  inclusions: string[];
  exclusions: string[];
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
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
  isFeatured: boolean;
  isActive: boolean;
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
  whatsappNumber: string;
  phoneDisplay: string;
  email: string;
  address: string;
  businessHours: string;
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
