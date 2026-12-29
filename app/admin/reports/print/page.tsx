import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { canManageAcademics, isStaff } from '@/lib/permissions';
import { publicUserSelect } from '@/lib/safe-user';
import { redirect } from 'next/navigation';
import { getRequestLocale } from '@/lib/i18n/server';

export default async function PrintReportsPage() {
  const user = await requireUser().catch(() => null);
  if (!user) redirect('/login');
  if (!isStaff(user.role) && !canManageAcademics(user.role)) redirect('/admin');
  const locale = await getRequestLocale();
  const en = locale === 'en';
  const students = await prisma.studentProfile.findMany({
    include: {
      user: { select: publicUserSelect },
      currentLevel: true,
      enrollments: { where: { status: 'ACTIVE' }, include: { group: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 300,
  });
  return (
    <main className="print-report">
      <h1>{en ? 'Academy Mudrik — student list' : 'أكاديمية مدرك — كشف الطلاب'}</h1>
      <p>{en ? 'Operational report for printing or saving as PDF. Date: ' : 'تقرير تشغيلي للطباعة أو الحفظ PDF. التاريخ: '}{new Date().toISOString().slice(0, 10)}</p>
      <table>
        <thead><tr><th>{en ? 'Number' : 'الرقم'}</th><th>{en ? 'Name' : 'الاسم'}</th><th>{en ? 'Level' : 'المستوى'}</th><th>{en ? 'Status' : 'الحالة'}</th><th>{en ? 'Circles' : 'الحلقات'}</th></tr></thead>
        <tbody>
          {students.map((row) => (
            <tr key={row.id}>
              <td>{row.studentCode}</td>
              <td>{row.user.fullName}</td>
              <td>{row.currentLevel?.name || '—'}</td>
              <td>{row.academicStatus}</td>
              <td>{row.enrollments.map((item) => item.group.name).join(' | ') || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <script dangerouslySetInnerHTML={{ __html: 'window.print()' }} />
    </main>
  );
}
