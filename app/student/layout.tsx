import { PortalFrame } from '@/components/dashboard-shell';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <PortalFrame role="student">{children}</PortalFrame>;
}
