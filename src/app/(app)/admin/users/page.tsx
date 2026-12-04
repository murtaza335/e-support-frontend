import { UsersScreen } from "~/features/admin/users/UsersScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default function Page() {
  return (
    <RequireMenu menuId="users">
      <UsersScreen />
    </RequireMenu>
  );
}
