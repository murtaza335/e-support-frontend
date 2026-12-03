import { Suspense } from "react";

import { ComplaintListScreen } from "~/features/complaints/list/ComplaintListScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default function Page() {
  return (
    <RequireMenu menuId="submitted">
      <Suspense>
        <ComplaintListScreen view="submitted" />
      </Suspense>
    </RequireMenu>
  );
}
