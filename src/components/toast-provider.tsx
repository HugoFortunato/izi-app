"use client";

import { useEffect, useState } from "react";
import { Toaster } from "sonner";

export function ToastProvider() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <Toaster
      position="top-right"
      expand={true}
      richColors={true}
      closeButton={true}
      duration={4000}
    />
  );
}
