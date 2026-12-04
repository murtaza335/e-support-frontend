import { DepartmentScreen } from "~/features/admin/departments/DepartmentScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <RequireMenu menuId="departments">
      <DepartmentScreen id={Number(id)} />
    </RequireMenu>
  );
}
