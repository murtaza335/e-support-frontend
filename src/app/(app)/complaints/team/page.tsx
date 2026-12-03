import { Suspense } from "react";

import { TeamQueueScreen } from "~/features/complaints/list/TeamQueueScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default function Page() {
  return (
    <RequireMenu menuId="team">
      <Suspense>
        <TeamQueueScreen />
      </Suspense>
    </RequireMenu>
  );
}
