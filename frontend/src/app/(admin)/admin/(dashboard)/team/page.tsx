"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2, Plus, ShieldAlert, ShieldCheck, UserCheck, UserX } from "lucide-react";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import { isOwnerRole } from "@/lib/admin-helpers";
import type { TeamUserRecord } from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { StatusBanner } from "@/components/admin/status-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const createTeamUserSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  role: z.enum(["owner", "staff"]),
});

export default function AdminTeamPage() {
  const adminUser = useAdminUser();
  const isOwner = isOwnerRole(adminUser?.role);

  const [users, setUsers] = useState<TeamUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"owner" | "staff">("staff");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    const res = await apiRequest<{ status: "ok"; users: TeamUserRecord[] }>(
      "/admin/users"
    );
    return res.users;
  }, []);

  useEffect(() => {
    if (!adminUser) return;
    if (!isOwnerRole(adminUser.role)) {
      return;
    }
    let active = true;

    fetchUsers()
      .then((list) => {
        if (active) setUsers(list);
      })
      .catch((err) => {
        if (active) {
          setBanner({
            variant: "error",
            message:
              err instanceof ApiError
                ? err.message
                : "Failed to load team accounts",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, fetchUsers]);

  if (adminUser && !isOwner) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Team & Role Management"
          description="Restricted to agency Owner accounts."
        />
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={ShieldAlert}
              title="Owner Permissions Required"
              description="Only agency Owners can view, create, or change admin and staff roles."
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = createTeamUserSchema.safeParse({
      name,
      email,
      password,
      role,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please check all fields");
      return;
    }

    setCreating(true);
    try {
      await apiRequest("/admin/users", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setDialogOpen(false);
      setName("");
      setEmail("");
      setPassword("");
      setRole("staff");
      setBanner({
        variant: "success",
        message: `Created ${parsed.data.role} account for ${parsed.data.name}.`,
      });
      const updated = await fetchUsers();
      setUsers(updated);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to create team account"
      );
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (target: TeamUserRecord) => {
    setUpdatingId(target.id);
    setBanner(null);
    try {
      await apiRequest(`/admin/users/${target.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      setBanner({
        variant: "success",
        message: `${target.name} is now ${
          !target.isActive ? "active" : "deactivated"
        }.`,
      });
      const updated = await fetchUsers();
      setUsers(updated);
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to update account status",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRoleChange = async (
    target: TeamUserRecord,
    nextRole: "owner" | "staff"
  ) => {
    setUpdatingId(target.id);
    setBanner(null);
    try {
      await apiRequest(`/admin/users/${target.id}`, {
        method: "PATCH",
        body: JSON.stringify({ role: nextRole }),
      });
      setBanner({
        variant: "success",
        message: `Updated ${target.name}'s role to ${nextRole.toUpperCase()}.`,
      });
      const updated = await fetchUsers();
      setUsers(updated);
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to update role",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team & Role Management"
        description="Manage Owner (full access) and Staff (assigned enquiries & linked customer view) accounts."
        actions={
          <Button type="button" onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Team Member
          </Button>
        }
      />

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal" />
            Admin &amp; Staff Accounts ({users.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-teal" />
              <span>Loading team accounts...</span>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((member) => {
                  const normalizedRole =
                    member.role === "admin" ? "owner" : member.role;
                  const isSelf = member.id === adminUser?.id;

                  return (
                    <TableRow key={member.id}>
                      <TableCell className="font-semibold text-navy">
                        {member.name}{" "}
                        {isSelf && (
                          <Badge variant="outline" className="ml-1.5 text-[10px]">
                            You
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {member.email}
                      </TableCell>
                      <TableCell>
                        <select
                          aria-label={`Role for ${member.name}`}
                          value={normalizedRole === "owner" ? "owner" : "staff"}
                          disabled={updatingId === member.id || isSelf}
                          onChange={(e) =>
                            handleRoleChange(
                              member,
                              e.target.value as "owner" | "staff"
                            )
                          }
                          className="flex h-8 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground"
                        >
                          <option value="owner">Owner</option>
                          <option value="staff">Staff</option>
                        </select>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={member.isActive ? "active" : "hidden"}
                          label={member.isActive ? "Active" : "Inactive"}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={updatingId === member.id || isSelf}
                          onClick={() => handleToggleActive(member)}
                        >
                          {member.isActive ? (
                            <>
                              <UserX className="h-3.5 w-3.5" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
                              Activate
                            </>
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Team Account</DialogTitle>
            <DialogDescription>
              Staff members can only view and work on enquiries explicitly assigned to them.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4">
            {formError && <StatusBanner variant="error" message={formError} />}

            <div className="space-y-1.5">
              <Label htmlFor="team-name">Full Name *</Label>
              <Input
                id="team-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="team-email">Email Address *</Label>
              <Input
                id="team-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="team-password">Temporary Password (min 8 chars) *</Label>
              <Input
                id="team-password"
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="team-role">Role *</Label>
              <select
                id="team-role"
                value={role}
                onChange={(e) => setRole(e.target.value as "owner" | "staff")}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground"
              >
                <option value="staff">Staff (Assigned Enquiries Only)</option>
                <option value="owner">Owner (Full Agency Control)</option>
              </select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Account"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
