import { PortalFrame } from '@/components/dashboard-shell';

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return <PortalFrame role="teacher">{children}</PortalFrame>;
}
