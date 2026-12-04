import { AnalyticsScreen } from "~/features/analytics/AnalyticsScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default function Page() {
  return (
    <RequireMenu menuId="analytics">
      <AnalyticsScreen />
    </RequireMenu>
  );
}
