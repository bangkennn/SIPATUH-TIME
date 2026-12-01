import { DashboardPlaceholder } from "@/components/dashboard/DashboardPlaceholder";

type DynamicRolePageProps = {
  params: Promise<{ role: string }>;
};

function formatRoleLabel(rawRole: string): string {
  return rawRole
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export default async function DynamicAuditRoleDashboardPage({
  params,
}: DynamicRolePageProps) {
  const { role } = await params;
  const label = formatRoleLabel(role);

  return (
    <DashboardPlaceholder
      title="Dashboard"
      subtitle={`Ruang kendali utama ${label} pada Portal Audit SIPATUH STMIK TIME.`}
    />
  );
}
