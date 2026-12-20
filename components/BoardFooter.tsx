"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/Footer";

export default function BoardFooter() {
  const pathname = usePathname();

  const hideOnMobile =
    pathname === "/messages" ||
    pathname === "/notifications";

  return (
    <div className={hideOnMobile ? "hidden md:block" : ""}>
      <Footer />
    </div>
  );
}