export interface Destination {
  id: string;
  name: string;
  country: string;
  tagline: string;
  description: string;
  image: string;
  imageAlt: string;
  startingPriceLabel: string;
}

export interface TourPackage {
  id: string;
  slug: string;
  name: string;
  destination: string;
  duration: string;
  startingPrice: number;
  priceDisplay: string;
  description: string;
  highlights: string[];
  image: string;
  imageAlt: string;
}

export type BenefitIconName =
  | "compass"
  | "sparkles"
  | "badge-indian-rupee"
  | "headphones";

export interface BenefitItem {
  id: string;
  title: string;
  description: string;
  iconName: BenefitIconName;
}

export interface Testimonial {
  id: string;
  name: string;
  location: string;
  trip: string;
  quote: string;
  rating: number;
}

export interface EnquiryFormData {
  fullName: string;
  mobileNumber: string;
  email?: string;
  destination: string;
  travelDate: string;
  travellers: string;
  message: string;
}
