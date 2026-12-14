"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { useState } from "react";
import { Sheet } from "./sheet";

export function TaskDrawer({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  return <AnimatePresence onExitComplete={() => router.back()}>
    {open && <Sheet title="Task" close={() => setOpen(false)}>{children}</Sheet>}
  </AnimatePresence>;
}
