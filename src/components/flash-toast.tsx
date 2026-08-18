"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function FlashToast({
  type,
  title,
  description,
  replaceWith,
}: {
  type: "success" | "error";
  title: string;
  description?: string;
  replaceWith?: string;
}) {
  const router = useRouter();

  useEffect(() => {
    if (type === "success") {
      toast.success(title, { description });
    } else {
      toast.error(title, { description });
    }

    if (replaceWith) {
      router.replace(replaceWith);
    }
  }, [description, replaceWith, router, title, type]);

  return null;
}
