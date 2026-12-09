"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, ShieldCheck } from "lucide-react";
import type { AuthUser } from "@/types/api";
import { ADMIN_NAV_ITEMS } from "@/components/admin/admin-sidebar";
import { Button } from "@/components/ui/button";

interface AdminHeaderProps {
  user: AuthUser | null;
  newEnquiriesCount: number;
  onOpenMobileMenu: () => void;
}

function resolvePageTitle(pathname: string): string {
  if (pathname === "/admin" || pathname === "/admin/dashboard") {
    return "Dashboard Overview";
  }

  const matched = ADMIN_NAV_ITEMS.find(
    (item) => item.href !== "/admin/dashboard" && pathname.startsWith(item.href)
  );
  return matched ? matched.label : "Admin Console";
}

export function AdminHeader({
  user,
  newEnquiriesCount,
  onOpenMobileMenu,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const pageTitle = resolvePageTitle(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onOpenMobileMenu}
          aria-label="Open admin menu"
          className="lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-navy sm:text-lg">
            {pageTitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Notifications Area (real new enquiries count from API) */}
        <Link
          href="/admin/enquiries"
          title="View incoming enquiries"
          className="relative inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-ink transition-colors hover:border-teal hover:text-navy"
        >
          <Bell className="h-4 w-4 text-teal-dark" aria-hidden="true" />
          <span className="hidden sm:inline">Enquiries</span>
          {newEnquiriesCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-teal px-1.5 text-[11px] font-bold text-white">
              {newEnquiriesCount}
            </span>
          )}
        </Link>

        {/* Admin Profile */}
        {user && (
          <div className="flex items-center gap-2.5 rounded-lg border border-border bg-canvas px-3 py-1.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="hidden text-left md:block">
              <p className="text-xs font-semibold leading-none text-navy">
                {user.name}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3 w-3 text-teal" aria-hidden="true" />
                <span className="capitalize">{user.role}</span>
              </p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
