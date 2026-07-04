"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { removeAllowlistEntry } from "@/lib/actions/admin";

export function RemoveAllowlistButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleRemove() {
    startTransition(async () => {
      try {
        await removeAllowlistEntry(id);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to remove entry");
      }
    });
  }

  return (
    <Button variant="ghost" size="sm" onClick={handleRemove} disabled={isPending}>
      Remove
    </Button>
  );
}
