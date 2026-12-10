"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CheckCheck, Menu, ShieldCheck } from "lucide-react";
import type { AuthUser, NotificationRecord } from "@/types/api";
import { ADMIN_NAV_ITEMS } from "@/components/admin/admin-sidebar";
import { Button } from "@/components/ui/button";

interface AdminHeaderProps {
  user: AuthUser | null;
  notifications: NotificationRecord[];
  unreadCount: number;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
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
  notifications,
  unreadCount,
  onMarkNotificationRead,
  onMarkAllRead,
  onOpenMobileMenu,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const pageTitle = resolvePageTitle(pathname);
  const [notifOpen, setNotifOpen] = useState(false);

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
        {/* In-App Notifications Popover (REST backed, no WebSockets) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-expanded={notifOpen}
            aria-label="Toggle notifications"
            className="relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-ink transition-colors hover:border-teal hover:text-navy"
          >
            <Bell className="h-4 w-4 text-teal-dark" aria-hidden="true" />
            <span className="hidden sm:inline">Notifications</span>
            {unreadCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-teal px-1.5 text-[11px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-surface p-3 shadow-lg sm:w-96">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-navy">
                  Recent Alerts ({unreadCount} unread)
                </p>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-teal-dark hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No notifications yet.
                </p>
              ) : (
                <ul className="mt-2 max-h-80 space-y-1.5 overflow-y-auto">
                  {notifications.map((notif) => (
                    <li
                      key={notif.id}
                      className={`rounded-lg border p-2.5 text-xs transition-colors ${
                        notif.isRead
                          ? "border-border/60 bg-canvas text-muted-foreground"
                          : "border-teal/30 bg-teal-soft/30 text-navy"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="font-semibold">{notif.title}</p>
                          <p className="leading-relaxed">{notif.message}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {new Date(notif.createdAt).toLocaleString("en-IN")}
                          </p>
                        </div>
                        {!notif.isRead && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal" />
                        )}
                      </div>
                      {notif.link && (
                        <Link
                          href={notif.link}
                          onClick={() => {
                            if (!notif.isRead) {
                              onMarkNotificationRead(notif.id);
                            }
                            setNotifOpen(false);
                          }}
                          className="mt-1.5 inline-block text-[11px] font-semibold text-teal-dark hover:underline"
                        >
                          Open &rarr;
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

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
                <span className="capitalize">
                  {user.role === "admin" ? "owner" : user.role}
                </span>
              </p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
