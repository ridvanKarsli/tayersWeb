"use client";

import { usePathname } from "next/navigation";
import { SiteSearch } from "./SiteSearch";

/** Üst banttaki arama; kendi arama kutusu olan sayfalarda gösterilmez. */
export function HeaderSearch() {
  const path = usePathname();
  return path === "/" || path.startsWith("/harita/") ? null : (
    <div className="site-search">
      <SiteSearch />
    </div>
  );
}
