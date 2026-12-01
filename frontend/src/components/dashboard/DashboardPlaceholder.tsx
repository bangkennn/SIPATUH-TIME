import { LayoutGrid } from "lucide-react";

interface DashboardPlaceholderProps {
  title?: string;
  subtitle: string;
}

export function DashboardPlaceholder({
  title = "Dashboard",
  subtitle,
}: DashboardPlaceholderProps) {
  return (
    <div className="w-full">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>

      <section
        aria-label="Area Konten Dashboard"
        className="mt-6 flex min-h-[430px] w-full flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#0B3B82]">
          <LayoutGrid className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-bold text-slate-900">
          Area Konten Dashboard
        </h2>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-500 sm:text-[13px]">
          Struktur layout desktop (Sidebar, Header, Body, dan Footer) telah
          terpasang. Konten widget, statistik, dan tabel siap ditambahkan pada
          task berikutnya.
        </p>
      </section>
    </div>
  );
}
