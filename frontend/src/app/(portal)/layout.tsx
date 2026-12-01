import { PortalShell } from "@/components/layout/PortalShell";

export default function PortalGroupLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <PortalShell>{children}</PortalShell>;
}
