import { AuditScreen } from "~/features/admin/audit/AuditScreen";
import { RequireMenu } from "~/features/permissions/RequireMenu";

export default function Page() {
  return (
    <RequireMenu menuId="audit">
      <AuditScreen />
    </RequireMenu>
  );
}
