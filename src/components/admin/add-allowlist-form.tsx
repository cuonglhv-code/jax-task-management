"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { addAllowlistEntry } from "@/lib/actions/admin";
import type { AppRole } from "@/types/next-auth";

const ROLES: { value: AppRole; label: string }[] = [
  { value: "manager", label: "Manager" },
  { value: "sales", label: "Sales consultant" },
  { value: "teacher", label: "Teacher" },
  { value: "customer_care", label: "Customer care" },
  { value: "admin_support", label: "Admin support" },
];

export function AddAllowlistForm() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AppRole>("sales");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit() {
    if (!email.trim()) return;
    startTransition(async () => {
      try {
        await addAllowlistEntry({ email, role });
        setEmail("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to add entry");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-muted-foreground">Email</label>
        <Input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@company.com"
          className="w-64"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-muted-foreground">Role</label>
        <Select value={role} onValueChange={(v) => v && setRole(v as AppRole)}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ROLES.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button onClick={handleSubmit} disabled={isPending || !email.trim()}>
        {isPending ? "Adding…" : "Add to allowlist"}
      </Button>
    </div>
  );
}
