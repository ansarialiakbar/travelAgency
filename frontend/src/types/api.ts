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

export interface PackageItineraryDayRecord {
  id: string;
  packageId: string;
  dayNumber: number;
  title: string;
  description: string;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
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

export type EnquiryStatus =
  | "new"
  | "contacted"
  | "follow_up"
  | "quoted"
  | "converted"
  | "cancelled"
  | "closed";

export interface EnquiryRecord {
  id: string;
  enquiryReference: string;
  customerId: string | null;
  destinationId: string | null;
  packageId: string | null;
  packageName: string | null;
  assignedAdminId: string | null;
  assignedAdminName: string | null;
  fullName: string;
  mobileNumber: string;
  email: string | null;
  destination: string;
  travelDate: string;
  travellers: number;
  message: string | null;
  status: EnquiryStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryNoteRecord {
  id: string;
  enquiryId: string;
  adminId: string;
  adminName: string;
  adminEmail: string;
  note: string;
  createdAt: string;
}

export interface EnquiryDetailRecord extends EnquiryRecord {
  customer: {
    id: string;
    fullName: string;
    phone: string;
    email: string | null;
  } | null;
  assignedAdmin: {
    id: string;
    name: string;
    email: string;
  } | null;
  notes: EnquiryNoteRecord[];
}

export interface AssignableAdminRecord {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface EnquiryStats {
  total: number;
  new: number;
  contacted: number;
  follow_up: number;
  quoted: number;
  converted: number;
  cancelled: number;
  closed: number;
}

export interface CustomerRecord {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  internalNotes: string | null;
  enquiryCount: number;
  bookingCount: number;
  lastEnquiryAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerEnquiryHistoryItem {
  id: string;
  enquiryReference: string;
  destination: string;
  packageId: string | null;
  packageName: string | null;
  travelDate: string;
  travellers: number;
  status: EnquiryStatus;
  assignedAdminName: string | null;
  createdAt: string;
}

export interface CustomerBookingHistoryItem {
  id: string;
  bookingReference: string;
  enquiryId: string | null;
  packageId: string;
  packageName: string;
  travelStartDate: string;
  travelEndDate: string;
  travellers: number;
  agreedTotalAmount: number;
  currency: string;
  status: string;
  notes: string | null;
  createdAt: string;
}

export interface CustomerDetailResponse {
  status: "ok";
  customer: CustomerRecord;
  enquiries: CustomerEnquiryHistoryItem[];
  bookings: CustomerBookingHistoryItem[];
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

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

export type PaymentMethod =
  | "upi"
  | "bank_transfer"
  | "card"
  | "cash"
  | "cheque"
  | "other";

export type PaymentStatus = "paid" | "pending" | "failed" | "refunded";

export interface BookingPaymentRecord {
  id: string;
  bookingId: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionReference: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface BookingRecord {
  id: string;
  bookingReference: string;
  enquiryId: string | null;
  enquiryReference: string | null;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  packageId: string;
  packageName: string;
  packageSlug: string;
  travelStartDate: string;
  travelEndDate: string;
  travellers: number;
  agreedTotalAmount: number;
  amountPaid: number;
  remainingAmount: number;
  paymentCount: number;
  currency: string;
  status: BookingStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingDetailRecord extends BookingRecord {
  payments: BookingPaymentRecord[];
}

export interface BookingStats {
  total: number;
  pending: number;
  confirmed: number;
  completed: number;
  cancelled: number;
  totalAgreedAmount: number;
  totalCollectedAmount: number;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  enquiries: number;
  bookings: number;
  agreedAmount: number;
}

export interface DashboardAnalytics {
  overview: {
    totalPackages: number;
    publishedPackages: number;
    totalDestinations: number;
    totalCustomers: number;
    totalEnquiries: number;
    newEnquiries: number;
    convertedEnquiries: number;
    confirmedBookings: number;
    totalAgreedRevenue: number;
  };
  monthlyTrends: MonthlyTrendPoint[];
  popularDestinations: Array<{
    id: string;
    name: string;
    slug: string;
    country: string;
    imageUrl: string;
    startingPriceLabel: string;
    isPublished: boolean;
    packageCount: number;
    enquiryCount: number;
  }>;
  recentEnquiries: Array<{
    id: string;
    enquiryReference: string;
    fullName: string;
    mobileNumber: string;
    destination: string;
    travelDate: string;
    travellers: number;
    status: string;
    createdAt: string;
  }>;
  recentBookings: Array<{
    id: string;
    bookingReference: string;
    customerName: string;
    packageName: string;
    travelStartDate: string;
    agreedTotalAmount: number;
    currency: string;
    status: string;
    createdAt: string;
  }>;
}

export interface NotificationRecord {
  id: string;
  recipientUserId: string | null;
  type: "new_enquiry" | "enquiry_assigned" | "booking_created";
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface TeamUserRecord {
  id: string;
  name: string;
  email: string;
  role: "owner" | "staff" | string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
