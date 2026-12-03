import type { ReactNode } from "react";

import { AppShell } from "~/components/shell/AppShell";
import { V2Providers } from "~/components/Providers";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <V2Providers>
      <AppShell>{children}</AppShell>
    </V2Providers>
  );
}
