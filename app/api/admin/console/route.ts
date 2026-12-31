import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { canManageAcademics, canManageFinance, canManageUsers, isStaff } from '@/lib/permissions';
import { hashPassword } from '@/lib/crypto';
import { sequentialCode, staffCode, studentCode } from '@/lib/ids';
import { uniqueLinkPin } from '@/lib/family';
import { writeAudit } from '@/lib/audit';
import { publicUserSelect } from '@/lib/safe-user';
import { getAdminRecord, listParents } from '@/lib/admin-records';
import type { UserRole } from '@prisma/client';

const STAFF_CREATE_ROLES: UserRole[] = [
  'SUPER_ADMIN', 'ADMIN', 'ACADEMIC_SUPERVISOR', 'ADMISSIONS_OFFICER', 'FINANCE_MANAGER', 'SUPPORT', 'TEACHER', 'PARENT', 'STUDENT',
];

async function requireAdmin() {
  const user = await requireUser();
  if (!isStaff(user.role) && user.role !== 'ACADEMIC_SUPERVISOR') {
    throw new AppError(403, 'FORBIDDEN', 'هذه الصفحة للإدارة فقط.');
  }
  return user;
}

let siteContentReady = false;

async function ensureSiteContent() {
  if (siteContentReady) return;
  const count = await prisma.siteContent.count();
  if (count) {
    siteContentReady = true;
    return;
  }
  await prisma.siteContent.createMany({
    data: [
      { slug: 'home-lead', titleAr: 'رحلة القرآن', titleEn: 'The Quran journey', bodyAr: 'منصة تعليمية تجمع أصالة تعليم القرآن الكريم مع سهولة التقنية الحديثة.', bodyEn: 'A learning platform that joins authentic Quran teaching with modern organisation.', status: 'PUBLISHED' },
      { slug: 'about', titleAr: 'عن الأكاديمية', titleEn: 'About the academy', bodyAr: 'تسعى أكاديمية مدرك إلى توفير بيئة تعليمية متكاملة تعين الطالب على الارتباط بكتاب الله.', bodyEn: 'Madrak Academy provides a complete learning environment that keeps the student close to the Book of Allah.', status: 'PUBLISHED' },
      { slug: 'news-1', titleAr: 'افتتاح التسجيل للفصل الجديد', titleEn: 'Registration is open for the new term', bodyAr: 'يمكن لأولياء الأمور تقديم طلب الالتحاق ومتابعة حالته من المنصة.', bodyEn: 'Parents can submit an admission request and follow its status on the platform.', status: 'PUBLISHED' },
    ],
  });
  siteContentReady = true;
}

export async function GET(request: Request) {
  try {
    const user = await requireAdmin();
    const params = new URL(request.url).searchParams;
    const section = params.get('section') || 'overview';
    const id = params.get('id');
    await ensureSiteContent();

    if (id) {
      const payload = await getAdminRecord(section, id);
      if (!payload) throw new AppError(404, 'NOT_FOUND', 'السجل غير موجود.');
      return jsonOk(payload);
    }

    if (section === 'overview') {
      const [students, teachers, supervisors, groups, pendingRequests, subscriptions, packages, workshops, assessments] = await Promise.all([
        prisma.studentProfile.count(),
        prisma.user.count({ where: { role: 'TEACHER' } }),
        prisma.user.count({ where: { role: { in: ['ACADEMIC_SUPERVISOR', 'ADMISSIONS_OFFICER', 'FINANCE_MANAGER', 'SUPPORT', 'ADMIN', 'SUPER_ADMIN'] } } }),
        prisma.learningGroup.count({ where: { status: 'ACTIVE' } }),
        prisma.enrollmentRequest.count({ where: { status: { in: ['NEW', 'UNDER_REVIEW', 'NEEDS_ASSESSMENT'] } } }),
        prisma.subscription.count({ where: { status: 'ACTIVE' } }),
        prisma.academyPackage.count({ where: { status: 'ACTIVE' } }),
        prisma.course.count({ where: { kind: 'WORKSHOP' } }),
        prisma.assessment.count(),
      ]);
      return jsonOk({
        name: user.fullName,
        metrics: { students, teachers, supervisors, groups, pendingRequests, subscriptions, packages, workshops, assessments },
      });
    }

    if (section === 'students') {
      const students = await prisma.studentProfile.findMany({
        select: {
          id: true,
          studentCode: true,
          academicStatus: true,
          createdAt: true,
          user: { select: { id: true, fullName: true, phone: true, email: true, status: true } },
          currentLevel: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      });
      const ids = students.map((row) => row.id);
      const [enrollments, parentLinks, subscriptions, invoices, payments, attendance, assessments] = await Promise.all([
        prisma.enrollment.findMany({ where: { studentId: { in: ids } }, select: { studentId: true, group: { select: { name: true, teacher: { select: { fullName: true } } } } } }),
        prisma.parentStudent.findMany({ where: { studentId: { in: ids } }, select: { studentId: true, parent: { select: { user: { select: publicUserSelect } } } } }),
        prisma.subscription.findMany({ where: { studentId: { in: ids } }, select: { studentId: true, status: true, amount: true } }),
        prisma.invoice.findMany({ where: { studentId: { in: ids } }, select: { studentId: true, total: true, status: true } }),
        prisma.payment.findMany({ where: { studentId: { in: ids } }, select: { studentId: true, amount: true, status: true } }),
        prisma.attendance.findMany({ where: { studentId: { in: ids } }, select: { studentId: true, status: true } }),
        prisma.assessment.findMany({ where: { studentId: { in: ids } }, select: { studentId: true, score: true } }),
      ]);
      const byStudent = <T extends { studentId: string | null }>(rows: T[]) => {
        const map = new Map<string, T[]>();
        for (const row of rows) {
          if (!row.studentId) continue;
          const list = map.get(row.studentId) || [];
          list.push(row);
          map.set(row.studentId, list);
        }
        return map;
      };
      const enrollmentMap = byStudent(enrollments);
      const parentMap = byStudent(parentLinks);
      const subscriptionMap = byStudent(subscriptions);
      const invoiceMap = byStudent(invoices);
      const paymentMap = byStudent(payments);
      const attendanceMap = byStudent(attendance);
      const assessmentMap = byStudent(assessments);
      return jsonOk({
        students: students.map((row) => {
          const rowInvoices = invoiceMap.get(row.id) || [];
          const rowPayments = paymentMap.get(row.id) || [];
          const rowAttendance = attendanceMap.get(row.id) || [];
          const rowAssessments = assessmentMap.get(row.id) || [];
          const rowSubscriptions = subscriptionMap.get(row.id) || [];
          const billed = rowInvoices.filter((item) => item.status !== 'DRAFT' && item.status !== 'VOID').reduce((sum, item) => sum + Number(item.total), 0);
          const paid = rowPayments.filter((item) => item.status === 'SUCCEEDED').reduce((sum, item) => sum + Number(item.amount), 0);
          const present = rowAttendance.filter((item) => item.status === 'PRESENT' || item.status === 'LATE').length;
          const scores = rowAssessments.map((item) => Number(item.score || 0)).filter((score) => score > 0);
          return {
            ...row,
            enrollments: enrollmentMap.get(row.id) || [],
            parentLinks: parentMap.get(row.id) || [],
            subscriptions: rowSubscriptions,
            invoices: rowInvoices,
            payments: rowPayments,
            attendance: rowAttendance,
            assessments: rowAssessments,
            finance: { billed: billed.toFixed(3), paid: paid.toFixed(3), due: Math.max(0, billed - paid).toFixed(3) },
            attendanceSummary: { present, absent: rowAttendance.filter((item) => item.status === 'ABSENT').length, total: rowAttendance.length },
            evaluation: scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : null,
            subscription: rowSubscriptions[0] ? { status: rowSubscriptions[0].status, amount: String(rowSubscriptions[0].amount) } : null,
          };
        }),
      });
    }

    if (section === 'teachers') {
      const teachers = await prisma.user.findMany({
        where: { role: 'TEACHER' },
        include: {
          teacherProfile: { include: { contracts: { where: { isActive: true }, take: 1 } } },
          teachingGroups: { select: { id: true, name: true, status: true, enrollments: { select: { studentId: true } } } },
          payouts: true,
        },
        orderBy: { createdAt: 'desc' },
      });
      return jsonOk({
        teachers: teachers.map((row) => {
          const earned = row.payouts.reduce((sum, item) => sum + Number(item.netAmount), 0);
          const paid = row.payouts.filter((item) => item.status === 'PAID').reduce((sum, item) => sum + Number(item.netAmount), 0);
          const students = new Set(row.teachingGroups.flatMap((group) => group.enrollments.map((item) => item.studentId))).size;
          return {
            ...row,
            studentsCount: students,
            payModel: row.teacherProfile?.contracts[0]?.payModel || 'VOLUNTEER',
            finance: { earned: earned.toFixed(3), paid: paid.toFixed(3), remaining: Math.max(0, earned - paid).toFixed(3) },
          };
        }),
      });
    }

    if (section === 'parents') {
      return jsonOk({ parents: await listParents() });
    }

    if (section === 'supervisors') {
      const supervisors = await prisma.user.findMany({
        where: { role: { in: ['ACADEMIC_SUPERVISOR', 'ADMISSIONS_OFFICER', 'FINANCE_MANAGER', 'SUPPORT', 'ADMIN', 'SUPER_ADMIN'] } },
        orderBy: { createdAt: 'desc' },
        select: { id: true, fullName: true, phone: true, email: true, role: true, status: true, lastLoginAt: true },
      });
      return jsonOk({ supervisors });
    }

    if (section === 'accounts') {
      if (!canManageUsers(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة الحسابات.');
      const accounts = await prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 300,
        select: { id: true, fullName: true, phone: true, email: true, role: true, status: true, lastLoginAt: true, createdAt: true },
      });
      return jsonOk({ accounts });
    }

    if (section === 'subscriptions' || section === 'finance') {
      if (!canManageFinance(user.role) && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية السجلات المالية.');
      }
      const [subscriptions, invoices, payments] = await Promise.all([
        prisma.subscription.findMany({ include: { student: { include: { user: { select: publicUserSelect } } }, courseEnrollment: { include: { course: true } } }, orderBy: { createdAt: 'desc' }, take: 150 }),
        prisma.invoice.findMany({ include: { student: { include: { user: { select: publicUserSelect } } } }, orderBy: { createdAt: 'desc' }, take: 100 }),
        prisma.payment.findMany({ include: { student: { include: { user: { select: publicUserSelect } } } }, orderBy: { createdAt: 'desc' }, take: 100 }),
      ]);
      return jsonOk({ subscriptions, invoices, payments });
    }

    if (section === 'packages') {
      const packages = await prisma.academyPackage.findMany({ orderBy: { createdAt: 'desc' } });
      return jsonOk({ packages });
    }

    if (section === 'schedules' || section === 'groups') {
      const [groups, teachers, programs, levels] = await Promise.all([
        prisma.learningGroup.findMany({
          include: { teacher: { select: publicUserSelect }, program: true, learningLevel: true, schedules: true, enrollments: true },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.user.findMany({ where: { role: 'TEACHER', status: 'ACTIVE' }, select: publicUserSelect }),
        prisma.program.findMany({ orderBy: { displayOrder: 'asc' } }),
        prisma.learningLevel.findMany({ orderBy: { sequence: 'asc' } }),
      ]);
      return jsonOk({ groups, teachers, programs, levels });
    }

    if (section === 'workshops') {
      const workshops = await prisma.course.findMany({ where: { kind: 'WORKSHOP' }, include: { level: true, enrollments: true }, orderBy: { createdAt: 'desc' } });
      const levels = await prisma.learningLevel.findMany({ orderBy: { sequence: 'asc' } });
      return jsonOk({ workshops, levels });
    }

    if (section === 'evaluations') {
      const [assessments, students, records] = await Promise.all([
        prisma.assessment.findMany({ include: { student: { include: { user: { select: publicUserSelect } } }, teacher: { select: publicUserSelect } }, orderBy: { assessedAt: 'desc' }, take: 150 }),
        prisma.studentProfile.findMany({ include: { user: { select: publicUserSelect } }, take: 200 }),
        prisma.memorizationRecord.findMany({ include: { student: { include: { user: { select: publicUserSelect } } } }, orderBy: { recordedAt: 'desc' }, take: 80 }),
      ]);
      return jsonOk({ assessments, students, records });
    }

    if (section === 'website') {
      const [contents, programs] = await Promise.all([
        prisma.siteContent.findMany({ orderBy: { slug: 'asc' } }),
        prisma.program.findMany({ orderBy: { displayOrder: 'asc' } }),
      ]);
      return jsonOk({ contents, programs });
    }

    if (section === 'reports') {
      const [students, attendance, assessments, subscriptions] = await Promise.all([
        prisma.studentProfile.findMany({ include: { user: { select: publicUserSelect }, currentLevel: true, enrollments: { include: { group: true } } }, take: 200 }),
        prisma.attendance.findMany({ take: 500 }),
        prisma.assessment.count(),
        prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      ]);
      const present = attendance.filter((row) => row.status === 'PRESENT' || row.status === 'LATE').length;
      return jsonOk({
        students: students.map((row) => ({
          id: row.id,
          code: row.studentCode,
          name: row.user.fullName,
          level: row.currentLevel?.name || '',
          status: row.academicStatus,
          groups: row.enrollments.map((item) => item.group.name).join('، '),
        })),
        metrics: {
          students: students.length,
          attendanceRate: attendance.length ? Math.round((present / attendance.length) * 100) : 0,
          assessments,
          subscriptions,
        },
      });
    }

    if (section === 'admissions') {
      const requests = await prisma.enrollmentRequest.findMany({ include: { program: true }, orderBy: { submittedAt: 'desc' }, take: 100 });
      return jsonOk({ requests });
    }

    throw new AppError(400, 'UNKNOWN_SECTION', 'قسم الإدارة غير معروف.');
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdmin();
    const body = await request.json();
    const action = String(body.action || '');

    if (action === 'createAccount') {
      if (!canManageUsers(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إنشاء الحسابات.');
      const role = body.role as UserRole;
      if (!STAFF_CREATE_ROLES.includes(role)) throw new AppError(400, 'INVALID_ROLE', 'الدور غير صحيح.');
      const phone = String(body.phone || '').trim();
      const fullName = String(body.fullName || '').trim();
      if (!phone || !fullName) throw new AppError(400, 'INVALID_ACCOUNT', 'الاسم ورقم الهاتف مطلوبان.');
      const tempPassword = body.password || `Md${Math.floor(100000 + Math.random() * 900000)}`;
      const created = await prisma.user.create({
        data: {
          fullName,
          phone,
          email: body.email || null,
          passwordHash: await hashPassword(tempPassword),
          role,
          status: 'ACTIVE',
          parentProfile: role === 'PARENT' ? { create: {} } : undefined,
          teacherProfile: role === 'TEACHER' ? { create: { staffCode: staffCode(), specializations: body.specializations || [] } } : undefined,
          studentProfile: role === 'STUDENT' ? { create: { studentCode: studentCode(), linkPin: await uniqueLinkPin() } } : undefined,
        },
      });
      await writeAudit({ userId: actor.id, action: 'ADMIN_CREATE_ACCOUNT', entityType: 'User', entityId: created.id, metadata: { role } });
      return jsonOk({ user: { id: created.id, fullName: created.fullName, role: created.role }, tempPassword }, 201);
    }

    if (action === 'updateAccount') {
      if (!canManageUsers(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية تعديل الحسابات.');
      const updated = await prisma.user.update({
        where: { id: body.id },
        data: {
          fullName: body.fullName,
          status: body.status,
          role: body.role,
          email: body.email,
        },
        select: { id: true, fullName: true, role: true, status: true },
      });
      return jsonOk({ user: updated });
    }

    if (action === 'updateStudent') {
      if (!canManageAcademics(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة الطلاب.');
      const student = await prisma.studentProfile.update({
        where: { id: body.id },
        data: {
          academicStatus: body.academicStatus,
          currentLevelId: body.currentLevelId || undefined,
          learningNotes: body.learningNotes,
          governorate: body.governorate,
          wilayat: body.wilayat,
        },
      });
      if (body.fullName || body.status) {
        await prisma.user.update({
          where: { id: student.userId },
          data: { fullName: body.fullName, status: body.status },
        });
      }
      return jsonOk({ student });
    }

    if (action === 'createGroup') {
      if (!canManageAcademics(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إنشاء الحلقات.');
      let programId = body.programId as string | undefined;
      if (!programId) {
        const program = await prisma.program.findFirst({ orderBy: { displayOrder: 'asc' } });
        if (!program) {
          const createdProgram = await prisma.program.create({ data: { code: sequentialCode('PR'), name: 'برنامج الأكاديمية', status: 'ACTIVE' } });
          programId = createdProgram.id;
        } else programId = program.id;
      }
      const group = await prisma.learningGroup.create({
        data: {
          code: sequentialCode('GR'),
          name: body.name,
          programId,
          teacherId: body.teacherId,
          levelId: body.levelId || null,
          capacity: Number(body.capacity || 10),
          status: 'ACTIVE',
        },
      });
      return jsonOk({ group }, 201);
    }

    if (action === 'createSchedule') {
      if (!canManageAcademics(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة الجداول.');
      const schedule = await prisma.groupSchedule.create({
        data: {
          groupId: body.groupId,
          dayOfWeek: Number(body.dayOfWeek),
          startTime: body.startTime,
          durationMinutes: Number(body.durationMinutes || 45),
        },
      });
      return jsonOk({ schedule }, 201);
    }

    if (action === 'createWorkshop') {
      if (!canManageAcademics(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة الورش.');
      const feeType = body.feeType === 'PAID' ? 'PAID' : 'FREE';
      const workshop = await prisma.course.create({
        data: {
          code: sequentialCode('WS'),
          title: body.title,
          description: body.description,
          kind: 'WORKSHOP',
          feeType,
          price: feeType === 'PAID' ? body.price || 0 : 0,
          status: 'OPEN',
          capacity: body.capacity ? Number(body.capacity) : null,
          levelId: body.levelId || null,
        },
      });
      return jsonOk({ workshop }, 201);
    }

    if (action === 'createPackage') {
      if (!canManageFinance(actor.role) && actor.role !== 'ADMIN' && actor.role !== 'SUPER_ADMIN') {
        throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة الباقات.');
      }
      const pack = await prisma.academyPackage.create({
        data: {
          code: sequentialCode('PK'),
          name: body.name,
          description: body.description,
          price: body.price || 0,
          billingCycle: body.billingCycle || 'MONTHLY',
          sessionsPerWeek: body.sessionsPerWeek ? Number(body.sessionsPerWeek) : null,
          status: 'ACTIVE',
        },
      });
      return jsonOk({ package: pack }, 201);
    }

    if (action === 'updatePackage') {
      if (!canManageFinance(actor.role) && actor.role !== 'ADMIN' && actor.role !== 'SUPER_ADMIN') {
        throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة الباقات.');
      }
      const pack = await prisma.academyPackage.update({
        where: { id: body.id },
        data: { name: body.name, price: body.price, status: body.status, description: body.description },
      });
      return jsonOk({ package: pack });
    }

    if (action === 'updateSubscription') {
      if (!canManageFinance(actor.role) && actor.role !== 'ADMIN' && actor.role !== 'SUPER_ADMIN') {
        throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة الاشتراكات.');
      }
      const subscription = await prisma.subscription.update({
        where: { id: body.id },
        data: { status: body.status },
      });
      return jsonOk({ subscription });
    }

    if (action === 'createAssessment') {
      if (!canManageAcademics(actor.role) && actor.role !== 'TEACHER') throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية تسجيل التقييم.');
      const assessment = await prisma.assessment.create({
        data: {
          studentId: body.studentId,
          teacherId: actor.id,
          assessmentType: body.assessmentType || 'RECITATION',
          score: body.score,
          gradeLabel: body.gradeLabel,
          strengths: body.strengths,
          improvement: body.improvement,
          isPublished: true,
        },
      });
      return jsonOk({ assessment }, 201);
    }

    if (action === 'saveSiteContent') {
      if (!canManageUsers(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة الموقع.');
      const content = await prisma.siteContent.upsert({
        where: { slug: body.slug },
        update: { titleAr: body.titleAr, titleEn: body.titleEn, bodyAr: body.bodyAr, bodyEn: body.bodyEn, status: body.status || 'PUBLISHED' },
        create: { slug: body.slug, titleAr: body.titleAr, titleEn: body.titleEn, bodyAr: body.bodyAr, bodyEn: body.bodyEn, status: body.status || 'PUBLISHED' },
      });
      return jsonOk({ content });
    }

    if (action === 'updateProgram') {
      if (!canManageAcademics(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة البرامج.');
      const program = await prisma.program.update({
        where: { id: body.id },
        data: { name: body.name, status: body.status, description: body.description },
      });
      return jsonOk({ program });
    }

    if (action === 'updateTeacherContract') {
      if (!canManageFinance(actor.role) && actor.role !== 'ADMIN' && actor.role !== 'SUPER_ADMIN') {
        throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية عقود المدرسين.');
      }
      const teacher = await prisma.user.findFirst({ where: { id: body.teacherId, role: 'TEACHER' }, include: { teacherProfile: true } });
      if (!teacher?.teacherProfile) throw new AppError(404, 'NOT_FOUND', 'المدرس غير موجود.');
      const existing = await prisma.teacherContract.findFirst({ where: { teacherUserId: teacher.id, isActive: true } });
      const data = {
        payModel: body.payModel || 'VOLUNTEER',
        rateAmount: body.rateAmount || null,
        preference: body.preference || teacher.teacherProfile.teachingPreference,
        notes: body.notes || null,
        isActive: true,
      };
      const contract = existing
        ? await prisma.teacherContract.update({ where: { id: existing.id }, data })
        : await prisma.teacherContract.create({
          data: { ...data, teacherUserId: teacher.id, teacherProfileId: teacher.teacherProfile.id },
        });
      return jsonOk({ contract });
    }

    if (action === 'createPayout') {
      if (!canManageFinance(actor.role) && actor.role !== 'ADMIN' && actor.role !== 'SUPER_ADMIN') {
        throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية المستحقات.');
      }
      const teacher = await prisma.user.findFirst({ where: { id: body.teacherId, role: 'TEACHER' }, include: { teacherProfile: true } });
      if (!teacher?.teacherProfile) throw new AppError(404, 'NOT_FOUND', 'المدرس غير موجود.');
      let contract = await prisma.teacherContract.findFirst({ where: { teacherUserId: teacher.id, isActive: true } });
      if (!contract) {
        contract = await prisma.teacherContract.create({
          data: {
            teacherUserId: teacher.id,
            teacherProfileId: teacher.teacherProfile.id,
            preference: teacher.teacherProfile.teachingPreference,
            payModel: 'VOLUNTEER',
          },
        });
      }
      const payout = await prisma.teacherPayout.create({
        data: {
          teacherUserId: teacher.id,
          contractId: contract.id,
          periodStart: body.periodStart ? new Date(body.periodStart) : new Date(),
          periodEnd: body.periodEnd ? new Date(body.periodEnd) : new Date(),
          sessionsCount: Number(body.sessionsCount || 0),
          hoursTaught: body.hoursTaught || 0,
          grossAmount: body.amount || 0,
          netAmount: body.amount || 0,
          status: 'PENDING',
          notes: body.notes || null,
        },
      });
      return jsonOk({ payout }, 201);
    }

    if (action === 'markPayoutPaid') {
      if (!canManageFinance(actor.role) && actor.role !== 'ADMIN' && actor.role !== 'SUPER_ADMIN') {
        throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية صرف المستحقات.');
      }
      const payout = await prisma.teacherPayout.update({
        where: { id: body.id },
        data: { status: 'PAID', paidAt: new Date() },
      });
      return jsonOk({ payout });
    }

    if (action === 'linkParentStudent') {
      if (!canManageUsers(actor.role) && !canManageAcademics(actor.role)) {
        throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية ربط ولي الأمر.');
      }
      const parent = await prisma.user.findFirst({ where: { id: body.parentId, role: 'PARENT' }, include: { parentProfile: true } });
      if (!parent) throw new AppError(404, 'NOT_FOUND', 'ولي الأمر غير موجود.');
      const profile = parent.parentProfile || await prisma.parentProfile.create({ data: { userId: parent.id } });
      const link = await prisma.parentStudent.upsert({
        where: { parentId_studentId: { parentId: profile.id, studentId: body.studentId } },
        update: { relationship: body.relationship || 'ولي أمر', isVerified: true, isPrimary: Boolean(body.isPrimary) },
        create: { parentId: profile.id, studentId: body.studentId, relationship: body.relationship || 'ولي أمر', isVerified: true, isPrimary: Boolean(body.isPrimary) },
      });
      return jsonOk({ link });
    }

    if (action === 'updateParent') {
      if (!canManageUsers(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية تعديل ولي الأمر.');
      const parent = await prisma.user.update({
        where: { id: body.id },
        data: { fullName: body.fullName, email: body.email, status: body.status },
      });
      await prisma.parentProfile.upsert({
        where: { userId: parent.id },
        update: { occupation: body.occupation, nationalId: body.nationalId || undefined },
        create: { userId: parent.id, occupation: body.occupation, nationalId: body.nationalId || undefined },
      });
      return jsonOk({ parent: { id: parent.id } });
    }

    if (action === 'updateTeacherProfile') {
      if (!canManageAcademics(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية تعديل المدرس.');
      const teacher = await prisma.user.update({
        where: { id: body.id },
        data: { fullName: body.fullName, email: body.email, status: body.status },
      });
      await prisma.teacherProfile.update({
        where: { userId: teacher.id },
        data: {
          qualifications: body.qualifications,
          biography: body.biography,
          employmentStatus: body.employmentStatus,
          teachingPreference: body.teachingPreference,
        },
      });
      return jsonOk({ teacher: { id: teacher.id } });
    }

    if (action === 'enrollStudent') {
      if (!canManageAcademics(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية تسكين الطلاب.');
      const enrollment = await prisma.enrollment.upsert({
        where: { studentId_groupId: { studentId: body.studentId, groupId: body.groupId } },
        update: { status: 'ACTIVE' },
        create: { studentId: body.studentId, groupId: body.groupId, status: 'ACTIVE' },
      });
      return jsonOk({ enrollment });
    }

    throw new AppError(400, 'UNKNOWN_ACTION', 'الإجراء غير معروف.');
  } catch (error) {
    return jsonError(error);
  }
}
