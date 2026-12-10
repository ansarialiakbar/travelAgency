"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquareQuote,
  Package,
  Route,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { isOwnerRole } from "@/lib/admin-helpers";
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/types/api";
import { Button } from "@/components/ui/button";

export const ADMIN_NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, ownerOnly: false },
  { href: "/admin/packages", label: "Packages", icon: Package, ownerOnly: true },
  { href: "/admin/destinations", label: "Destinations", icon: MapPin, ownerOnly: true },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox, ownerOnly: false },
  { href: "/admin/customers", label: "Customers", icon: Users, ownerOnly: false },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck, ownerOnly: true },
  { href: "/admin/itineraries", label: "Itineraries", icon: Route, ownerOnly: true },
  { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote, ownerOnly: true },
  { href: "/admin/team", label: "Team & Roles", icon: ShieldCheck, ownerOnly: true },
  { href: "/admin/settings", label: "Settings", icon: Settings, ownerOnly: true },
] as const;

interface AdminSidebarProps {
  user: AuthUser | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
  loggingOut: boolean;
}

function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/admin/dashboard") {
    return pathname === "/admin" || pathname === "/admin/dashboard";
  }
  return pathname.startsWith(href);
}

export function AdminSidebar({
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
  loggingOut,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const owner = isOwnerRole(user?.role);
  const visibleItems = ADMIN_NAV_ITEMS.filter(
    (item) => !item.ownerOnly || owner
  );

  const renderNavLinks = (isCollapsed: boolean, onItemClick?: () => void) => (
    <nav className="flex-1 space-y-1 p-3" aria-label="Admin Navigation">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const active = isNavItemActive(pathname, item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onItemClick}
            title={isCollapsed ? item.label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              isCollapsed && "justify-center px-2",
              active
                ? "bg-teal text-white shadow-xs"
                : "text-slate-200 hover:bg-white/10 hover:text-white"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop / Tablet Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-navy text-slate-200 transition-[width] duration-200 lg:flex",
          collapsed ? "w-16" : "w-64"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-white/10 px-4",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          {!collapsed && (
            <Link
              href="/admin/dashboard"
              className="flex items-center gap-2.5 text-white"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                <Compass className="h-4 w-4 text-teal-soft" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold leading-none text-white">
                  ExploreWorld
                </p>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  Admin Console
                </p>
              </div>
            </Link>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNavLinks(collapsed)}

        <div className="border-t border-white/10 p-3 space-y-2">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            title={collapsed ? "View Public Website" : undefined}
            className={cn(
              "flex items-center rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white",
              collapsed ? "justify-center px-2" : "justify-between"
            )}
          >
            {!collapsed && <span>View Public Website</span>}
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            title={collapsed ? "Logout" : undefined}
            className={cn(
              "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-red-500/20 hover:text-white disabled:opacity-50",
              collapsed && "justify-center px-2"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>{loggingOut ? "Logging out..." : "Logout"}</span>}
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-navy text-slate-200 shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                  <Compass className="h-4 w-4 text-teal-soft" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">ExploreWorld</p>
                  <p className="text-[11px] text-slate-300">Admin Console</p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onCloseMobile}
                aria-label="Close navigation"
                className="text-slate-200 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {renderNavLinks(false, onCloseMobile)}

            <div className="border-t border-white/10 p-4 space-y-3">
              {user && (
                <div className="rounded-lg bg-white/5 px-3 py-2">
                  <p className="truncate text-xs font-semibold text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-300">
                    {user.email}
                  </p>
                </div>
              )}

              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={onCloseMobile}
                className="flex items-center justify-between rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <span>View Public Website</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onLogout();
                }}
                disabled={loggingOut}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-white hover:bg-red-500/30"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{loggingOut ? "Logging out..." : "Logout"}</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
