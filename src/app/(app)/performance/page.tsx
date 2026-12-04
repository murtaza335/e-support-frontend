import { PerformanceScreen } from "~/features/analytics/PerformanceScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default function Page() {
  return (
    <RequireMenu menuId="performance">
      <PerformanceScreen />
    </RequireMenu>
  );
}
