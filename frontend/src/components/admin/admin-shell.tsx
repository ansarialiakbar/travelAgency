"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  MessageSquareQuote,
  Package,
  Settings,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/types/api";
import { Button } from "@/components/ui/button";

const AdminAuthContext = createContext<AuthUser | null>(null);

export function useAdminUser(): AuthUser | null {
  return useContext(AdminAuthContext);
}

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/destinations", label: "Destinations", icon: MapPin },
  { href: "/admin/packages", label: "Tour Packages", icon: Package },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote },
  { href: "/admin/settings", label: "Site Settings", icon: Settings },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const res = await apiRequest<{ status: "ok"; user: AuthUser }>(
          "/auth/me"
        );
        if (!active) return;
        if (res.user.role !== "admin") {
          router.replace("/admin/login");
          return;
        }
        setUser(res.user);
      } catch {
        if (active) {
          router.replace("/admin/login");
        }
      } finally {
        if (active) {
          setCheckingAuth(false);
        }
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
    }
  };

  const isVerified = !checkingAuth && Boolean(user);

  return (
    <AdminAuthContext.Provider value={user}>
      {!isVerified && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas">
          <div className="flex items-center gap-2.5 text-sm font-medium text-ink-muted">
            <Loader2 className="h-5 w-5 animate-spin text-teal" />
            <span>Verifying admin session...</span>
          </div>
        </div>
      )}

      <div
        aria-hidden={!isVerified}
        className={cn(
          "flex min-h-screen bg-canvas text-foreground",
          !isVerified && "invisible pointer-events-none select-none"
        )}
      >
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-navy text-slate-200 lg:flex">
          <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
              <Compass className="h-4 w-4 text-teal-soft" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-white">ExploreWorld</p>
              <p className="text-[11px] text-slate-300">Admin Dashboard</p>
            </div>
          </div>

          <nav className="flex-1 space-y-1 p-3" aria-label="Admin Navigation">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-teal text-white"
                      : "text-slate-200 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-white/10 p-4 space-y-3">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <span>View Public Website</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {user?.name ?? ""}
                </p>
                <p className="truncate text-[11px] text-slate-300">
                  {user?.email ?? ""}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                disabled={loggingOut}
                title="Log out"
                aria-label="Log out"
                className="text-slate-200 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex flex-1 flex-col min-w-0">
          {/* Top Mobile Bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-teal" aria-hidden="true" />
              <span className="text-sm font-bold text-navy">
                ExploreWorld Admin
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle admin navigation"
            >
              {mobileNavOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </Button>
          </header>

          {mobileNavOpen && (
            <div className="border-b border-border bg-navy p-3 text-white lg:hidden">
              <nav className="space-y-1">
                {ADMIN_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileNavOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                        isActive ? "bg-teal text-white" : "text-slate-200"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                <Link
                  href="/"
                  className="text-xs text-teal-soft underline"
                  onClick={() => setMobileNavOpen(false)}
                >
                  View Public Site
                </Link>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleLogout}
                  disabled={loggingOut}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </Button>
              </div>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </AdminAuthContext.Provider>
  );
}
