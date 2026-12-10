"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass, Loader2, Lock } from "lucide-react";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import { isAdminPanelRole } from "@/lib/admin-helpers";
import type { AuthUser } from "@/types/api";
import { StatusBanner } from "@/components/admin/status-banner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<{ status: "ok"; user: AuthUser }>("/auth/me")
      .then((res) => {
        if (active && isAdminPanelRole(res.user.role)) {
          router.replace("/admin/dashboard");
        }
      })
      .catch(() => {
        // Expected when unauthenticated
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid credentials");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest<{ status: "ok"; user: AuthUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      router.replace("/admin/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to sign in. Make sure the backend server is running."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="mb-6 flex items-center gap-2.5 text-navy">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy text-white">
          <Compass className="h-5 w-5 text-teal-soft" aria-hidden="true" />
        </span>
        <div>
          <p className="text-lg font-bold tracking-tight">
            ExploreWorld Travels
          </p>
          <p className="text-xs text-muted-foreground">Admin Portal</p>
        </div>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <Lock className="h-4 w-4 text-teal" aria-hidden="true" />
            Admin Sign In
          </CardTitle>
          <CardDescription>
            Sign in with your administrator credentials to manage destinations,
            tour packages, and customer enquiries.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && <StatusBanner variant="error" message={error} />}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@exploreworld.example"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In to Dashboard"
              )}
            </Button>
          </form>

          <div className="mt-5 border-t border-border pt-4 text-center">
            <Link
              href="/"
              className="text-xs font-medium text-muted-foreground hover:text-teal-dark"
            >
              &larr; Back to ExploreWorld Public Website
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
