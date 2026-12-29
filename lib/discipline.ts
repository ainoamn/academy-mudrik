import { prisma } from './prisma';
import { notifyUser } from './notifications';
import { addDaysKey, muscatDate, muscatDateKey } from './muscat';

async function notifyGuardians(studentId: string, title: string, body: string) {
  const links = await prisma.parentStudent.findMany({
    where: { studentId, isVerified: true },
    include: { parent: true, student: { include: { user: true } } },
  });
  for (const link of links) {
    await notifyUser({ userId: link.parent.userId, title, body });
  }
  const student = links[0]?.student;
  if (student) await notifyUser({ userId: student.userId, title, body });
}

async function hasOpenEvent(studentId: string, title: string) {
  const existing = await prisma.behaviorEvent.findFirst({
    where: { studentId, title, resolvedAt: null },
  });
  return Boolean(existing);
}

async function issueWarning(studentId: string, title: string, details: string, severity: 'LOW' | 'MEDIUM' | 'HIGH') {
  if (await hasOpenEvent(studentId, title)) return;
  await prisma.behaviorEvent.create({
    data: {
      studentId,
      type: severity === 'HIGH' ? 'DISCIPLINARY_ACTION' : 'WARNING',
      severity,
      title,
      details,
      actionRequired: severity === 'HIGH',
      guardianNotifiedAt: new Date(),
    },
  });
  await prisma.studentProfile.update({
    where: { id: studentId },
    data: { academicStatus: severity === 'HIGH' ? 'EXCLUSION_RECOMMENDED' : 'WARNED' },
  });
  await notifyGuardians(studentId, title, details);
}

export async function evaluateWirdDiscipline(studentId: string) {
  const student = await prisma.studentProfile.findUnique({ where: { id: studentId } });
  if (!student) return 0;
  const today = muscatDateKey();
  const startKey = muscatDateKey(student.createdAt);
  const keys = [1, 2, 3, 4, 5, 6].map((offset) => addDaysKey(today, -offset)).filter((key) => key >= startKey);
  const records = await prisma.dailyWird.findMany({
    where: { studentId, wirdDate: { gte: muscatDate(new Date(`${addDaysKey(today, -6)}T00:00:00.000Z`)) } },
  });
  const done = new Set(
    records
      .filter((row) => row.status === 'COMPLETED' || row.status === 'EXCUSED')
      .map((row) => row.wirdDate.toISOString().slice(0, 10)),
  );
  let missed = 0;
  for (const key of keys) {
    if (done.has(key)) break;
    missed += 1;
  }
  if (missed >= 6) {
    await issueWarning(studentId, 'توصية استبعاد لانقطاع الورد', 'انقطع تسجيل الورد ستة أيام متتالية. الاستبعاد لا يتم إلا بعد مراجعة المشرف.', 'HIGH');
  } else if (missed >= 4) {
    await issueWarning(studentId, 'إنذار أخير لانقطاع الورد', 'انقطع تسجيل الورد أربعة أيام. سجّل الورد اليوم لتجنب توصية الاستبعاد.', 'MEDIUM');
  } else if (missed >= 2) {
    await issueWarning(studentId, 'إنذار أول لانقطاع الورد', 'انقطع تسجيل الورد يومين متتاليين. يرجى استئناف الورد اليومي.', 'LOW');
  }
  return missed;
}

export async function evaluateAbsenceDiscipline(studentId: string) {
  const recent = await prisma.attendance.findMany({
    where: { studentId },
    include: { session: true },
    orderBy: { markedAt: 'desc' },
    take: 6,
  });
  let consecutive = 0;
  for (const row of recent) {
    if (row.status === 'ABSENT') consecutive += 1;
    else break;
  }
  if (consecutive >= 2) {
    await issueWarning(studentId, 'توصية استبعاد لتكرار الغياب', 'تكرر الغياب عن حلقتين متتاليتين دون عذر مقبول. الاستبعاد يحتاج مراجعة بشرية.', 'HIGH');
  } else if (consecutive === 1) {
    await issueWarning(studentId, 'إنذار غياب عن الحلقة', 'سُجّل غياب عن الحلقة دون عذر مقبول.', 'LOW');
  }
  return consecutive;
}

export async function resolveAttendanceWarnings(studentId: string) {
  await prisma.behaviorEvent.updateMany({
    where: { studentId, title: 'إنذار غياب عن الحلقة', resolvedAt: null },
    data: { resolvedAt: new Date() },
  });
  const student = await prisma.studentProfile.findUnique({ where: { id: studentId } });
  if (student?.academicStatus === 'WARNED') {
    const open = await prisma.behaviorEvent.count({ where: { studentId, resolvedAt: null, type: { in: ['WARNING', 'DISCIPLINARY_ACTION'] } } });
    if (!open) {
      await prisma.studentProfile.update({ where: { id: studentId }, data: { academicStatus: 'ACTIVE' } });
    }
  }
}
