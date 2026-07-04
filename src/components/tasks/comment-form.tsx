"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { addComment } from "@/lib/actions/tasks";

export function CommentForm({ taskId }: { taskId: string }) {
  const [body, setBody] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit() {
    if (!body.trim()) return;
    startTransition(async () => {
      try {
        await addComment(taskId, { body });
        setBody("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to add comment");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Add a comment…"
        rows={2}
      />
      <Button
        size="sm"
        className="self-end"
        onClick={handleSubmit}
        disabled={isPending || !body.trim()}
      >
        {isPending ? "Posting…" : "Comment"}
      </Button>
    </div>
  );
}
