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
import { cn } from "@/lib/utils";
import type { AuthUser, EnquiryStats } from "@/types/api";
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
  const [newEnquiriesCount, setNewEnquiriesCount] = useState(0);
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
        if (res.user.role !== "admin") {
          router.replace("/admin/login");
          return;
        }
        setUser(res.user);

        apiRequest<{ status: "ok"; stats: EnquiryStats }>(
          "/admin/enquiries/stats"
        )
          .then((statsRes) => {
            if (active) {
              setNewEnquiriesCount(statsRes.stats.new);
            }
          })
          .catch(() => {
            // Non-blocking notification count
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
              newEnquiriesCount={newEnquiriesCount}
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
