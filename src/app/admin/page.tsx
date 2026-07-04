import { format } from "date-fns";
import { requireRole } from "@/lib/auth/require-role";
import { listAllowlist, listAllUsers } from "@/lib/db/queries/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AddAllowlistForm } from "@/components/admin/add-allowlist-form";
import { RemoveAllowlistButton } from "@/components/admin/allowlist-row-actions";
import { ToggleActiveButton } from "@/components/admin/toggle-active-button";

export default async function AdminPage() {
  await requireRole(["manager", "admin_support"]);

  const [allowlistEntries, allUsers] = await Promise.all([
    listAllowlist(),
    listAllUsers(),
  ]);

  const provisionedEmails = new Set(allUsers.map((u) => u.email));

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
          Team
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Admin</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Allowlist</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <AddAllowlistForm />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Added</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {allowlistEntries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>{entry.email}</TableCell>
                  <TableCell>{entry.assignedRole}</TableCell>
                  <TableCell>
                    {provisionedEmails.has(entry.email) ? "Signed in" : "Pending"}
                  </TableCell>
                  <TableCell>{format(new Date(entry.createdAt), "MMM d, yyyy")}</TableCell>
                  <TableCell>
                    <RemoveAllowlistButton id={entry.id} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {allUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.role}</TableCell>
                  <TableCell>{user.isActive ? "Active" : "Inactive"}</TableCell>
                  <TableCell>
                    <ToggleActiveButton userId={user.id} isActive={user.isActive} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
