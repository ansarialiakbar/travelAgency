"use client";

import {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { isAdminPanelRole } from "@/lib/admin-helpers";
import { cn } from "@/lib/utils";
import type { AuthUser, NotificationRecord } from "@/types/api";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

const AdminAuthContext = createContext<AuthUser | null>(null);

export function useAdminUser(): AuthUser | null {
  return useContext(AdminAuthContext);
}

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const res = await apiRequest<{ status: "ok"; user: AuthUser }>(
          "/auth/me"
        );
        if (!active) return;
        if (!isAdminPanelRole(res.user.role)) {
          router.replace("/admin/login");
          return;
        }
        setUser(res.user);

        apiRequest<{
          status: "ok";
          notifications: NotificationRecord[];
          unreadCount: number;
        }>("/admin/notifications?limit=15")
          .then((notifRes) => {
            if (active) {
              setNotifications(notifRes.notifications);
              setUnreadCount(notifRes.unreadCount);
            }
          })
          .catch(() => {
            // Non-blocking notification fetch
          });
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

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await apiRequest(`/admin/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore non-blocking read error
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest("/admin/notifications/read-all", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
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
        <Suspense fallback={<div className="hidden w-64 shrink-0 border-r border-border bg-navy lg:block" />}>
          <AdminSidebar
            user={user}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
            mobileOpen={mobileNavOpen}
            onCloseMobile={() => setMobileNavOpen(false)}
            onLogout={handleLogout}
            loggingOut={loggingOut}
          />
        </Suspense>

        <div className="flex flex-1 flex-col min-w-0">
          <Suspense fallback={<header className="sticky top-0 z-30 h-16 border-b border-border bg-surface" />}>
            <AdminHeader
              user={user}
              notifications={notifications}
              unreadCount={unreadCount}
              onMarkNotificationRead={handleMarkNotificationRead}
              onMarkAllRead={handleMarkAllRead}
              onOpenMobileMenu={() => setMobileNavOpen(true)}
            />
          </Suspense>
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <Suspense
              fallback={
                <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-teal" />
                  <span>Loading page...</span>
                </div>
              }
            >
              {children}
            </Suspense>
          </main>
        </div>
      </div>
    </AdminAuthContext.Provider>
  );
}
