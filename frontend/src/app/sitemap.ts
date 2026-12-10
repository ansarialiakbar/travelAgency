import type { MetadataRoute } from "next";
import {
  fetchPublicDestinations,
  fetchPublicPackages,
} from "@/lib/public-api";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "weekly", priority: 1 },
    {
      url: `${siteUrl}/destinations`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    { url: `${siteUrl}/packages`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/contact`, changeFrequency: "monthly", priority: 0.8 },
  ];

  const [destRes, firstPkgPage] = await Promise.all([
    fetchPublicDestinations(),
    fetchPublicPackages({ page: 1, limit: 50 }),
  ]);

  const allPackages = [...firstPkgPage.packages];
  if (firstPkgPage.ok && firstPkgPage.meta.totalPages > 1) {
    const remainingPages = await Promise.all(
      Array.from(
        { length: Math.min(firstPkgPage.meta.totalPages - 1, 10) },
        (_, idx) => fetchPublicPackages({ page: idx + 2, limit: 50 })
      )
    );
    for (const pageRes of remainingPages) {
      if (pageRes.ok) {
        allPackages.push(...pageRes.packages);
      }
    }
  }

  const destinationRoutes: MetadataRoute.Sitemap = destRes.ok
    ? destRes.destinations.map((dest) => ({
        url: `${siteUrl}/destinations/${dest.slug}`,
        lastModified: dest.updatedAt ? new Date(dest.updatedAt) : undefined,
        changeFrequency: "weekly",
        priority: 0.8,
      }))
    : [];

  const packageRoutes: MetadataRoute.Sitemap = allPackages.map((pkg) => ({
    url: `${siteUrl}/packages/${pkg.slug}`,
    lastModified: pkg.updatedAt ? new Date(pkg.updatedAt) : undefined,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...destinationRoutes, ...packageRoutes];
}
