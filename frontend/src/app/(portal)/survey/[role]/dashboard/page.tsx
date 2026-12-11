function formatRoleLabel(slug: string): string {
  return slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

interface SurveyRoleDashboardPageProps {
  params: Promise<{ role: string }>;
}

export default async function SurveyRoleDashboardPage({
  params,
}: SurveyRoleDashboardPageProps) {
  const { role } = await params;
  const roleLabel = formatRoleLabel(role);

  return (
    <div className="w-full">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Ruang kendali utama {roleLabel} SIPATUH STMIK TIME.
        </p>
      </div>

      <section
        aria-label={`Area Konten Dashboard ${roleLabel}`}
        className="mt-6 min-h-[430px] w-full rounded-2xl border border-slate-200/80 bg-white p-8 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
      />
    </div>
  );
}
