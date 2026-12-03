"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Skeleton } from "~/components/ui";

import { useMetadata } from "./hooks";
import { landingPath } from "./menu";

/** "/" goes to the first suitable menu item: team queue, then assigned, then mine. */
export function Landing() {
  const router = useRouter();
  const map = useMetadata().data?.permissions;

  useEffect(() => {
    // The landing choice never depends on "File a complaint", so hasSubmittable is irrelevant here.
    if (map) router.replace(landingPath({ map, hasSubmittable: false }));
  }, [map, router]);

  return <Skeleton className="h-8 w-48" />;
}
