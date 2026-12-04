import { DepartmentsScreen } from "~/features/admin/departments/DepartmentsScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default function Page() {
  return (
    <RequireMenu menuId="departments">
      <DepartmentsScreen />
    </RequireMenu>
  );
}
