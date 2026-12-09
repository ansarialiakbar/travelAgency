"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import type { DestinationRecord } from "@/types/api";

interface PackagesFilterBarProps {
  destinations: DestinationRecord[];
  initialSearch: string;
  initialDestination: string;
  initialMinPrice: string;
  initialMaxPrice: string;
}

export function PackagesFilterBar({
  destinations,
  initialSearch,
  initialDestination,
  initialMinPrice,
  initialMaxPrice,
}: PackagesFilterBarProps) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [destination, setDestination] = useState(initialDestination);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (destination.trim()) params.set("destination", destination.trim());
    if (minPrice.trim()) params.set("minPrice", minPrice.trim());
    if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
    params.set("page", "1");

    const qs = params.toString();
    router.push(qs ? `/packages?${qs}` : "/packages");
  };

  const clearFilters = () => {
    setSearch("");
    setDestination("");
    setMinPrice("");
    setMaxPrice("");
    router.push("/packages");
  };

  const hasFilters = Boolean(
    search || destination || minPrice || maxPrice
  );

  return (
    <form
      onSubmit={applyFilters}
      className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <label
            htmlFor="pkg-search"
            className="block text-xs font-semibold text-navy"
          >
            Search Package
          </label>
          <div className="relative mt-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              id="pkg-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. Kashmir, Bali, Alpine..."
              className="w-full rounded-lg border border-border-subtle bg-canvas py-2 pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus:outline-2 focus:outline-teal"
            />
          </div>
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="pkg-destination"
            className="block text-xs font-semibold text-navy"
          >
            Destination
          </label>
          <select
            id="pkg-destination"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-sm text-navy focus:outline-2 focus:outline-teal"
          >
            <option value="">All Destinations</option>
            {destinations.map((dest) => (
              <option key={dest.id} value={dest.slug}>
                {dest.name} ({dest.country})
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="pkg-min-price"
            className="block text-xs font-semibold text-navy"
          >
            Min Price (₹)
          </label>
          <input
            id="pkg-min-price"
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="0"
            className="mt-1 w-full rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-sm text-navy focus:outline-2 focus:outline-teal"
          />
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="pkg-max-price"
            className="block text-xs font-semibold text-navy"
          >
            Max Price (₹)
          </label>
          <input
            id="pkg-max-price"
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="150000"
            className="mt-1 w-full rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-sm text-navy focus:outline-2 focus:outline-teal"
          />
        </div>

        <div className="flex items-center gap-2 lg:col-span-1">
          <button
            type="submit"
            className="w-full cursor-pointer rounded-lg bg-teal px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-dark"
          >
            Filter
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              title="Clear filters"
              aria-label="Clear filters"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink-muted hover:bg-canvas hover:text-navy"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
