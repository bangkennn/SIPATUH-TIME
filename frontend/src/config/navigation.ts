export type NavIconKey =
  | "dashboard"
  | "clipboard"
  | "shield"
  | "users"
  | "book"
  | "fileText"
  | "folder"
  | "barChart";

export interface NavSubItem {
  id: string;
  label: string;
  href: string;
  statusColor?: "emerald" | "blue" | "slate";
  locked?: boolean;
  comingSoon?: boolean;
}

export interface NavItem {
  id: string;
  label: string;
  icon: NavIconKey;
  href?: string;
  comingSoon?: boolean;
  defaultExpanded?: boolean;
  subItems?: NavSubItem[];
}

export interface NavCategory {
  id: string;
  label: string;
  items: NavItem[];
}

const ADMIN_NAVIGATION: NavCategory[] = [
  {
    id: "menu-utama",
    label: "Menu Utama",
    items: [
      {
        id: "admin-dashboard",
        label: "Dashboard",
        icon: "dashboard",
        href: "/audit/admin/dashboard",
      },
    ],
  },
  {
    id: "kontrol-akun",
    label: "Kontrol Akun",
    items: [
      {
        id: "admin-users",
        label: "User Account",
        icon: "users",
        href: "/audit/admin/users",
      },
      {
        id: "admin-groups",
        label: "Groups",
        icon: "shield",
        href: "/audit/admin/groups",
      },
    ],
  },
];

const AUDITOR_NAVIGATION: NavCategory[] = [
  {
    id: "menu-utama",
    label: "Menu Utama",
    items: [
      {
        id: "auditor-dashboard",
        label: "Dashboard",
        icon: "dashboard",
        href: "/audit/auditor/dashboard",
      },
    ],
  },
  {
    id: "audit-internal",
    label: "Audit Mutu Internal",
    items: [
      {
        id: "auditor-pelaksanaan",
        label: "Pelaksanaan AMI",
        icon: "clipboard",
        defaultExpanded: true,
        subItems: [
          {
            id: "auditor-desk-eval",
            label: "Tahap 1 : Desk Evaluation",
            href: "/audit/auditor/ami/desk-evaluation",
            statusColor: "emerald",
            comingSoon: true,
          },
          {
            id: "auditor-visitasi",
            label: "Tahap 2 : Audit Lapangan",
            href: "/audit/auditor/ami/visitasi",
            statusColor: "emerald",
            comingSoon: true,
          },
          {
            id: "auditor-laporan-akhir",
            label: "Tahap 3 : Laporan Akhir",
            href: "/audit/auditor/ami/laporan",
            statusColor: "slate",
            locked: true,
          },
        ],
      },
      {
        id: "auditor-verifikasi",
        label: "Verifikasi KTS",
        icon: "shield",
        subItems: [
          {
            id: "auditor-kts-terbuka",
            label: "Temuan Terbuka",
            href: "/audit/auditor/kts/terbuka",
            statusColor: "blue",
            comingSoon: true,
          },
          {
            id: "auditor-kts-selesai",
            label: "Riwayat Verifikasi",
            href: "/audit/auditor/kts/riwayat",
            statusColor: "slate",
            comingSoon: true,
          },
        ],
      },
    ],
  },
  {
    id: "panduan-dokumen",
    label: "Panduan & Dokumen",
    items: [
      {
        id: "auditor-panduan",
        label: "Panduan Penggunaan",
        icon: "book",
        href: "/audit/auditor/panduan",
        comingSoon: true,
      },
      {
        id: "auditor-template-ba",
        label: "Template Berita Acara",
        icon: "fileText",
        href: "/audit/auditor/template-ba",
        comingSoon: true,
      },
    ],
  },
];

const AUDITEE_NAVIGATION: NavCategory[] = [
  {
    id: "menu-utama",
    label: "Menu Utama",
    items: [
      {
        id: "auditee-dashboard",
        label: "Dashboard",
        icon: "dashboard",
        href: "/audit/auditee/dashboard",
      },
    ],
  },
  {
    id: "evaluasi-mutu",
    label: "Evaluasi & Bukti Mutu",
    items: [
      {
        id: "auditee-siklus-ami",
        label: "Siklus AMI Unit",
        icon: "clipboard",
        defaultExpanded: true,
        subItems: [
          {
            id: "auditee-evaluasi-diri",
            label: "Tahap 1 : Evaluasi Diri",
            href: "/audit/auditee/ami/evaluasi-diri",
            statusColor: "emerald",
            comingSoon: true,
          },
          {
            id: "auditee-bukti-mutu",
            label: "Tahap 2 : Unggah Bukti Mutu",
            href: "/audit/auditee/ami/bukti-mutu",
            statusColor: "emerald",
            comingSoon: true,
          },
          {
            id: "auditee-tindak-lanjut",
            label: "Tahap 3 : Tindak Lanjut KTS",
            href: "/audit/auditee/ami/tindak-lanjut",
            statusColor: "slate",
            locked: true,
          },
        ],
      },
    ],
  },
  {
    id: "panduan-dokumen",
    label: "Panduan & Dokumen",
    items: [
      {
        id: "auditee-panduan",
        label: "Panduan Penggunaan",
        icon: "book",
        href: "/audit/auditee/panduan",
        comingSoon: true,
      },
      {
        id: "auditee-template-laporan",
        label: "Template Laporan",
        icon: "folder",
        href: "/audit/auditee/template-laporan",
        comingSoon: true,
      },
    ],
  },
];

const PIMPINAN_NAVIGATION: NavCategory[] = [
  {
    id: "menu-utama",
    label: "Menu Utama",
    items: [
      {
        id: "pimpinan-dashboard",
        label: "Dashboard",
        icon: "dashboard",
        href: "/audit/pimpinan/dashboard",
      },
    ],
  },
  {
    id: "monitoring-rtm",
    label: "Monitoring & RTM",
    items: [
      {
        id: "pimpinan-eksekutif",
        label: "Laporan Eksekutif",
        icon: "barChart",
        defaultExpanded: true,
        subItems: [
          {
            id: "pimpinan-capaian",
            label: "Capaian Standar Mutu",
            href: "/audit/pimpinan/laporan/capaian",
            statusColor: "emerald",
            comingSoon: true,
          },
          {
            id: "pimpinan-hasil-ami",
            label: "Ringkasan Hasil AMI",
            href: "/audit/pimpinan/laporan/hasil-ami",
            statusColor: "emerald",
            comingSoon: true,
          },
          {
            id: "pimpinan-rtm",
            label: "Rapat Tinjauan Manajemen",
            href: "/audit/pimpinan/laporan/rtm",
            statusColor: "blue",
            comingSoon: true,
          },
        ],
      },
    ],
  },
  {
    id: "panduan-dokumen",
    label: "Panduan & Dokumen",
    items: [
      {
        id: "pimpinan-dokumen-mutu",
        label: "Dokumen Mutu Institusi",
        icon: "folder",
        href: "/audit/pimpinan/dokumen",
        comingSoon: true,
      },
    ],
  },
];

const SURVEY_ADMIN_NAVIGATION: NavCategory[] = [
  {
    id: "menu-utama",
    label: "Menu Utama",
    items: [
      {
        id: "survey-admin-dashboard",
        label: "Dashboard",
        icon: "dashboard",
        href: "/survey/admin/dashboard",
      },
    ],
  },
];

export function getNavigationByRole(
  activeRole: string | null,
  groups: string[],
  fallbackDashboardRoute = "/dashboard"
): NavCategory[] {
  const roleKey = activeRole ?? groups[0] ?? "";

  switch (roleKey) {
    case "ADMIN_SPMI":
      return ADMIN_NAVIGATION;
    case "SURVEY_ADMIN":
      return SURVEY_ADMIN_NAVIGATION;
    case "AUDITOR":
      return AUDITOR_NAVIGATION;
    case "AUDITEE":
      return AUDITEE_NAVIGATION;
    case "PIMPINAN":
      return PIMPINAN_NAVIGATION;
    default:
      return [
        {
          id: "menu-utama",
          label: "Menu Utama",
          items: [
            {
              id: "default-dashboard",
              label: "Dashboard",
              icon: "dashboard",
              href: fallbackDashboardRoute,
            },
          ],
        },
      ];
  }
}
