import { db } from "../../config/db";
import type { GetAnalyticsQuery } from "./analytics.schema";

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  enquiries: number;
  bookings: number;
  agreedAmount: number;
}

export interface PopularDestinationAnalytics {
  id: string;
  name: string;
  slug: string;
  country: string;
  imageUrl: string;
  startingPriceLabel: string;
  isPublished: boolean;
  packageCount: number;
  enquiryCount: number;
}

export interface RecentEnquiryAnalytics {
  id: string;
  enquiryReference: string;
  fullName: string;
  mobileNumber: string;
  destination: string;
  travelDate: string;
  travellers: number;
  status: string;
  createdAt: Date;
}

export interface RecentBookingAnalytics {
  id: string;
  bookingReference: string;
  customerName: string;
  packageName: string;
  travelStartDate: string;
  agreedTotalAmount: number;
  currency: string;
  status: string;
  createdAt: Date;
}

export interface DashboardAnalyticsDto {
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
  popularDestinations: PopularDestinationAnalytics[];
  recentEnquiries: RecentEnquiryAnalytics[];
  recentBookings: RecentBookingAnalytics[];
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(Date.UTC(y, (m || 1) - 1, 1));
  return d.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDateOnly(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function buildMonthKeys(
  months: number,
  dateFrom?: string,
  dateTo?: string
): string[] {
  const endDate = dateTo ? new Date(`${dateTo}T00:00:00Z`) : new Date();
  let startDate: Date;

  if (dateFrom) {
    startDate = new Date(`${dateFrom}T00:00:00Z`);
  } else {
    startDate = new Date(
      Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth() - (months - 1), 1)
    );
  }

  const startMonth = new Date(
    Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1)
  );
  const endMonth = new Date(
    Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), 1)
  );

  const keys: string[] = [];
  const cursor = new Date(startMonth);
  let guard = 0;
  while (cursor <= endMonth && guard < 36) {
    const yyyy = cursor.getUTCFullYear();
    const mm = String(cursor.getUTCMonth() + 1).padStart(2, "0");
    keys.push(`${yyyy}-${mm}`);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    guard += 1;
  }

  return keys;
}

export async function getDashboardAnalytics(
  query: Partial<GetAnalyticsQuery> = {}
): Promise<DashboardAnalyticsDto> {
  const { dateFrom, dateTo, months = 6 } = query;

  const enquiryCountQuery = db("enquiries");
  if (dateFrom) {
    enquiryCountQuery.whereRaw("created_at::date >= ?", [dateFrom]);
  }
  if (dateTo) {
    enquiryCountQuery.whereRaw("created_at::date <= ?", [dateTo]);
  }

  const bookingCountQuery = db("bookings");
  if (dateFrom) {
    bookingCountQuery.whereRaw("created_at::date >= ?", [dateFrom]);
  }
  if (dateTo) {
    bookingCountQuery.whereRaw("created_at::date <= ?", [dateTo]);
  }

  const [
    pkgCounts,
    destCount,
    custCount,
    enqStatsRows,
    bkStatsRows,
    agreedRow,
    monthlyEnqRows,
    monthlyBkRows,
    popularDestRows,
    recentEnqRows,
    recentBkRows,
  ] = await Promise.all([
    db("packages")
      .select(
        db.raw("COUNT(*) AS total"),
        db.raw(
          "COUNT(*) FILTER (WHERE is_active = true AND is_published = true) AS published"
        )
      )
      .first(),
    db("destinations").count<{ count: string }>("id as count").first(),
    db("customers").count<{ count: string }>("id as count").first(),
    enquiryCountQuery
      .clone()
      .select("status")
      .count<{ status: string; count: string }[]>("id as count")
      .groupBy("status"),
    bookingCountQuery
      .clone()
      .select("status")
      .count<{ status: string; count: string }[]>("id as count")
      .groupBy("status"),
    bookingCountQuery
      .clone()
      .whereNot({ status: "cancelled" })
      .sum<{ total: string }>("agreed_total_amount as total")
      .first(),
    enquiryCountQuery
      .clone()
      .select(
        db.raw("TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month_key"),
        db.raw("COUNT(*) AS count")
      )
      .groupByRaw("1")
      .orderByRaw("1 ASC"),
    bookingCountQuery
      .clone()
      .select(
        db.raw("TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month_key"),
        db.raw("COUNT(*) AS count"),
        db.raw(
          "COALESCE(SUM(CASE WHEN status != 'cancelled' THEN agreed_total_amount ELSE 0 END), 0) AS agreed_sum"
        )
      )
      .groupByRaw("1")
      .orderByRaw("1 ASC"),
    db("destinations")
      .leftJoin("packages", "destinations.id", "packages.destination_id")
      .leftJoin("enquiries", "destinations.id", "enquiries.destination_id")
      .groupBy("destinations.id")
      .select(
        "destinations.id",
        "destinations.name",
        "destinations.slug",
        "destinations.country",
        "destinations.image_url",
        "destinations.starting_price_label",
        "destinations.is_published",
        db.raw("COUNT(DISTINCT packages.id) AS package_count"),
        db.raw("COUNT(DISTINCT enquiries.id) AS enquiry_count")
      )
      .orderByRaw("COUNT(DISTINCT enquiries.id) DESC, COUNT(DISTINCT packages.id) DESC")
      .limit(6),
    db("enquiries")
      .select(
        "id",
        "enquiry_reference",
        "full_name",
        "mobile_number",
        "destination",
        "travel_date",
        "travellers",
        "status",
        "created_at"
      )
      .orderBy("created_at", "desc")
      .limit(5),
    db("bookings")
      .join("customers", "bookings.customer_id", "customers.id")
      .join("packages", "bookings.package_id", "packages.id")
      .select(
        "bookings.id",
        "bookings.booking_reference",
        "customers.full_name as customer_name",
        db.raw("COALESCE(packages.title, packages.name) as package_name"),
        "bookings.travel_start_date",
        "bookings.agreed_total_amount",
        "bookings.currency",
        "bookings.status",
        "bookings.created_at"
      )
      .orderBy("bookings.created_at", "desc")
      .limit(5),
  ]);

  let totalEnquiries = 0;
  let newEnquiries = 0;
  let convertedEnquiries = 0;
  for (const row of enqStatsRows) {
    const c = Number(row.count);
    totalEnquiries += c;
    if (row.status === "new") newEnquiries = c;
    if (row.status === "converted") convertedEnquiries = c;
  }

  let confirmedBookings = 0;
  for (const row of bkStatsRows) {
    if (row.status === "confirmed") {
      confirmedBookings = Number(row.count);
    }
  }

  const enqMap = new Map<string, number>();
  for (const row of monthlyEnqRows) {
    enqMap.set(String(row.month_key), Number(row.count));
  }

  const bkMap = new Map<string, { count: number; agreed: number }>();
  for (const row of monthlyBkRows) {
    bkMap.set(String(row.month_key), {
      count: Number(row.count),
      agreed: Number(row.agreed_sum ?? 0),
    });
  }

  const monthKeys = buildMonthKeys(months, dateFrom, dateTo);
  const monthlyTrends: MonthlyTrendPoint[] = monthKeys.map((monthKey) => ({
    monthKey,
    label: formatMonthLabel(monthKey),
    enquiries: enqMap.get(monthKey) ?? 0,
    bookings: bkMap.get(monthKey)?.count ?? 0,
    agreedAmount: bkMap.get(monthKey)?.agreed ?? 0,
  }));

  return {
    overview: {
      totalPackages: Number(pkgCounts?.total ?? 0),
      publishedPackages: Number(pkgCounts?.published ?? 0),
      totalDestinations: Number(destCount?.count ?? 0),
      totalCustomers: Number(custCount?.count ?? 0),
      totalEnquiries,
      newEnquiries,
      convertedEnquiries,
      confirmedBookings,
      totalAgreedRevenue: Number(agreedRow?.total ?? 0),
    },
    monthlyTrends,
    popularDestinations: popularDestRows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      slug: String(row.slug),
      country: String(row.country),
      imageUrl: String(row.image_url),
      startingPriceLabel: String(row.starting_price_label),
      isPublished: Boolean(row.is_published),
      packageCount: Number(row.package_count ?? 0),
      enquiryCount: Number(row.enquiry_count ?? 0),
    })),
    recentEnquiries: recentEnqRows.map((row) => ({
      id: String(row.id),
      enquiryReference: String(row.enquiry_reference),
      fullName: String(row.full_name),
      mobileNumber: String(row.mobile_number),
      destination: String(row.destination),
      travelDate: formatDateOnly(row.travel_date),
      travellers: Number(row.travellers),
      status: String(row.status),
      createdAt: row.created_at as Date,
    })),
    recentBookings: recentBkRows.map((row) => ({
      id: String(row.id),
      bookingReference: String(row.booking_reference),
      customerName: String(row.customer_name),
      packageName: String(row.package_name),
      travelStartDate: formatDateOnly(row.travel_start_date),
      agreedTotalAmount: Number(row.agreed_total_amount),
      currency: String(row.currency),
      status: String(row.status),
      createdAt: row.created_at as Date,
    })),
  };
}
