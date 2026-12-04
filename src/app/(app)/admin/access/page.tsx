import { AccessScreen } from "~/features/admin/access/AccessScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default function Page() {
  return (
    <RequireMenu menuId="access">
      <AccessScreen />
    </RequireMenu>
  );
}
