"use client";

import { useState } from "react";
import type { SiteData } from "@/lib/types";
import { SiteShell } from "./site-shell";
import { StoreProvider, liveAdapter } from "./store";

/** Hydrates the SSR storefront data into the client store. */
export function SiteRoot({ data, children }: { data: SiteData; children: React.ReactNode }) {
  const [siteData] = useState<SiteData>(data);
  return (
    <StoreProvider mode="live" data={siteData} adapter={liveAdapter} base="">
      <SiteShell>{children}</SiteShell>
    </StoreProvider>
  );
}
