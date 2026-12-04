import { AccessReviewScreen } from "~/features/admin/review/AccessReviewScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default function Page() {
  return (
    <RequireMenu menuId="access-review">
      <AccessReviewScreen />
    </RequireMenu>
  );
}
