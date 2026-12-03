import { CreateComplaintScreen } from "~/features/complaints/create/CreateComplaintScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default function Page() {
  return (
    <RequireMenu menuId="new">
      <CreateComplaintScreen />
    </RequireMenu>
  );
}
