import { PortalFrame } from '@/components/dashboard-shell';

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  return <PortalFrame role="parent">{children}</PortalFrame>;
}
