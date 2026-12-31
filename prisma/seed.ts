import { PrismaClient, TeachingPreference } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const PASSWORD = 'AcademyZ#2026';

async function upsertUser(input: {
  fullName: string;
  phone: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'TEACHER' | 'PARENT' | 'STUDENT' | 'FINANCE_MANAGER' | 'ACADEMIC_SUPERVISOR';
}) {
  return prisma.user.upsert({
    where: { phone: input.phone },
    update: { fullName: input.fullName, email: input.email, role: input.role, status: 'ACTIVE' },
    create: {
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      role: input.role,
      status: 'ACTIVE',
      passwordHash: await bcrypt.hash(PASSWORD, 12),
      phoneVerifiedAt: new Date(),
    },
  });
}

async function main() {
  const admin = await upsertUser({ fullName: 'مدير الأكاديمية', phone: '90000001', email: 'admin@academy-mudrik.om', role: 'SUPER_ADMIN' });
  const teacher = await upsertUser({ fullName: 'مريم البلوشية', phone: '90000002', email: 'teacher@academy-mudrik.om', role: 'TEACHER' });
  const parent = await upsertUser({ fullName: 'أحمد الرواحي', phone: '90000003', email: 'parent@academy-mudrik.om', role: 'PARENT' });
  const studentUser = await upsertUser({ fullName: 'سارة أحمد', phone: '90000004', email: 'student@academy-mudrik.om', role: 'STUDENT' });
  const student2User = await upsertUser({ fullName: 'محمد أحمد', phone: '90000005', email: 'student2@academy-mudrik.om', role: 'STUDENT' });
  await upsertUser({ fullName: 'مشرف أكاديمي', phone: '90000006', email: 'academic@academy-mudrik.om', role: 'ACADEMIC_SUPERVISOR' });
  await upsertUser({ fullName: 'مدير المالية', phone: '90000007', email: 'finance@academy-mudrik.om', role: 'FINANCE_MANAGER' });

  const parentProfile = await prisma.parentProfile.upsert({
    where: { userId: parent.id },
    update: {},
    create: { userId: parent.id, occupation: 'موظف' },
  });

  const programs = [
    { code: 'PRG-FOUND', name: 'مسار التأسيس والتجويد', displayOrder: 1 },
    { code: 'PRG-HIFZ', name: 'مسار حفظ القرآن الكريم', displayOrder: 2 },
    { code: 'PRG-REV', name: 'مسار المراجعة والتثبيت', displayOrder: 3 },
    { code: 'PRG-IJZ', name: 'مسار المتون والإجازات', displayOrder: 4 },
  ];
  for (const program of programs) {
    await prisma.program.upsert({
      where: { code: program.code },
      update: { name: program.name, status: 'ACTIVE', displayOrder: program.displayOrder },
      create: { ...program, status: 'ACTIVE', description: program.name },
    });
  }
  const foundation = await prisma.program.findUniqueOrThrow({ where: { code: 'PRG-FOUND' } });
  const hifz = await prisma.program.findUniqueOrThrow({ where: { code: 'PRG-HIFZ' } });

  const levels = [
    { code: 'LV-01', name: 'التأسيس والقراءة', sequence: 1, description: 'الحروف ومخارجها والقراءة الصحيحة.' },
    { code: 'LV-02', name: 'المبتدئ في التلاوة والحفظ', sequence: 2, description: 'السور القصيرة وأساسيات التجويد.' },
    { code: 'LV-03', name: 'الحفظ المنهجي', sequence: 3, description: 'حفظ جديد ومراجعة وفق خطة منظمة.' },
    { code: 'LV-04', name: 'التجويد المتقدم والإتقان', sequence: 4, description: 'التجويد التطبيقي وضبط المحفوظ.' },
    { code: 'LV-05', name: 'الإجازة والقراءات', sequence: 5, description: 'مسار متخصص وفق شروط قبول خاصة.' },
  ];
  for (const level of levels) {
    await prisma.learningLevel.upsert({
      where: { code: level.code },
      update: { ...level, status: 'ACTIVE', programId: foundation.id, requiresAssessment: true, passingScore: 70 },
      create: { ...level, status: 'ACTIVE', programId: foundation.id, requiresAssessment: true, passingScore: 70 },
    });
  }
  const beginner = await prisma.learningLevel.findUniqueOrThrow({ where: { code: 'LV-02' } });
  const foundationLevel = await prisma.learningLevel.findUniqueOrThrow({ where: { code: 'LV-01' } });

  const courses = [
    { code: 'CR-101', title: 'حلقة الأطفال التأسيسية', feeType: 'FREE' as const, price: 0, minAge: 5, maxAge: 9, isChildFriendly: true, levelId: foundationLevel.id },
    { code: 'CR-102', title: 'التلاوة الصحيحة للصغار', feeType: 'FREE' as const, price: 0, minAge: 8, maxAge: 12, isChildFriendly: true, levelId: beginner.id },
    { code: 'CR-201', title: 'برنامج الحفظ المنهجي', feeType: 'PAID' as const, price: 18, minAge: 10, maxAge: 40, isChildFriendly: false, levelId: beginner.id },
    { code: 'CR-202', title: 'دورة التجويد والإتقان', feeType: 'PAID' as const, price: 25, minAge: 13, maxAge: 60, isChildFriendly: false, levelId: beginner.id },
  ];
  for (const course of courses) {
    await prisma.course.upsert({
      where: { code: course.code },
      update: { ...course, status: 'OPEN', programId: hifz.id, capacity: 20, currency: 'OMR' },
      create: { ...course, status: 'OPEN', programId: hifz.id, capacity: 20, currency: 'OMR', description: course.title, needsGuardianConsent: course.isChildFriendly },
    });
  }

  const teacherProfile = await prisma.teacherProfile.upsert({
    where: { userId: teacher.id },
    update: { approvedAt: new Date(), employmentStatus: 'ACTIVE', biography: 'معلمة تجويد وتحفيظ، تتابع الورد اليومي والتسميع داخل الحلقة.' },
    create: {
      userId: teacher.id,
      staffCode: 'TC-0001',
      qualifications: 'إجازة في رواية حفص',
      specializations: ['تجويد', 'تحفيظ'],
      biography: 'معلمة تجويد وتحفيظ، تتابع الورد اليومي والتسميع داخل الحلقة.',
      teachingPreference: TeachingPreference.PAID,
      approvedAt: new Date(),
    },
  });
  await prisma.teacherContract.upsert({
    where: { id: 'seed-contract-teacher' },
    update: {},
    create: {
      id: 'seed-contract-teacher',
      teacherUserId: teacher.id,
      teacherProfileId: teacherProfile.id,
      preference: 'PAID',
      payModel: 'PER_SESSION',
      rateAmount: 8,
    },
  }).catch(async () => {
    const existing = await prisma.teacherContract.findFirst({ where: { teacherUserId: teacher.id } });
    if (!existing) {
      await prisma.teacherContract.create({
        data: {
          teacherUserId: teacher.id,
          teacherProfileId: teacherProfile.id,
          preference: 'PAID',
          payModel: 'PER_SESSION',
          rateAmount: 8,
        },
      });
    }
  });

  const sara = await prisma.studentProfile.upsert({
    where: { userId: studentUser.id },
    update: { currentLevelId: beginner.id, requestedLevelId: beginner.id, linkPin: '482915' },
    create: { userId: studentUser.id, studentCode: 'ST-0001', linkPin: '482915', currentLevelId: beginner.id, requestedLevelId: beginner.id, gender: 'أنثى' },
  });
  const muhammad = await prisma.studentProfile.upsert({
    where: { userId: student2User.id },
    update: { currentLevelId: foundationLevel.id, linkPin: '739204' },
    create: { userId: student2User.id, studentCode: 'ST-0002', linkPin: '739204', currentLevelId: foundationLevel.id, gender: 'ذكر' },
  });

  await prisma.parentStudent.upsert({
    where: { parentId_studentId: { parentId: parentProfile.id, studentId: sara.id } },
    update: { isVerified: true, isPrimary: true },
    create: { parentId: parentProfile.id, studentId: sara.id, isVerified: true, isPrimary: true, relationship: 'ابنة' },
  });
  await prisma.parentStudent.upsert({
    where: { parentId_studentId: { parentId: parentProfile.id, studentId: muhammad.id } },
    update: { isVerified: true },
    create: { parentId: parentProfile.id, studentId: muhammad.id, isVerified: true, relationship: 'ابن' },
  });

  await prisma.consentRecord.create({
    data: {
      studentId: sara.id,
      guardianUserId: parent.id,
      type: 'CLASSROOM_PARTICIPATION',
      purpose: 'المشاركة في الحلقات المباشرة',
      policyVersion: '2026-12',
      granted: true,
      grantedAt: new Date(),
    },
  }).catch(() => undefined);

  const group = await prisma.learningGroup.upsert({
    where: { code: 'GR-NOOR' },
    update: { teacherId: teacher.id, status: 'ACTIVE' },
    create: {
      code: 'GR-NOOR',
      name: 'حلقة التلاوة والتجويد',
      programId: foundation.id,
      teacherId: teacher.id,
      levelId: beginner.id,
      status: 'ACTIVE',
      capacity: 12,
    },
  });
  const existingSchedules = await prisma.groupSchedule.count({ where: { groupId: group.id } });
  if (!existingSchedules) {
    await prisma.groupSchedule.createMany({
      data: [
        { groupId: group.id, dayOfWeek: 0, startTime: '16:30', durationMinutes: 45 },
        { groupId: group.id, dayOfWeek: 2, startTime: '16:30', durationMinutes: 45 },
      ],
    });
  }

  await prisma.enrollment.upsert({
    where: { studentId_groupId: { studentId: sara.id, groupId: group.id } },
    update: { status: 'ACTIVE' },
    create: { studentId: sara.id, groupId: group.id, status: 'ACTIVE' },
  });
  await prisma.enrollment.upsert({
    where: { studentId_groupId: { studentId: muhammad.id, groupId: group.id } },
    update: { status: 'ACTIVE' },
    create: { studentId: muhammad.id, groupId: group.id, status: 'ACTIVE' },
  });
  await prisma.companionPair.upsert({
    where: { groupId_studentId: { groupId: group.id, studentId: sara.id } },
    update: { companionId: muhammad.id, status: 'ACTIVE' },
    create: { groupId: group.id, studentId: sara.id, companionId: muhammad.id, status: 'ACTIVE' },
  });

  const session = await prisma.learningSession.findFirst({ where: { groupId: group.id } }) ?? await prisma.learningSession.create({
    data: {
      groupId: group.id,
      teacherId: teacher.id,
      title: 'حلقة التلاوة والتجويد',
      scheduledAt: new Date(),
      status: 'SCHEDULED',
    },
  });

  await prisma.videoRoom.upsert({
    where: { roomCode: 'noor-group' },
    update: { hostId: teacher.id, groupId: group.id, sessionId: session.id, status: 'OPEN' },
    create: {
      roomCode: 'noor-group',
      title: 'حلقة التلاوة والتجويد',
      roomType: 'GROUP',
      status: 'OPEN',
      hostId: teacher.id,
      groupId: group.id,
      sessionId: session.id,
      liveKitRoomName: 'az-noor-group',
      maxParticipants: 12,
    },
  });
  await prisma.videoRoomParticipant.upsert({
    where: { roomId_userId: { roomId: (await prisma.videoRoom.findUniqueOrThrow({ where: { roomCode: 'noor-group' } })).id, userId: studentUser.id } },
    update: { status: 'APPROVED' },
    create: {
      roomId: (await prisma.videoRoom.findUniqueOrThrow({ where: { roomCode: 'noor-group' } })).id,
      userId: studentUser.id,
      studentId: sara.id,
      status: 'APPROVED',
      guardianConsentVerified: true,
    },
  });

  await prisma.memorizationPlan.create({
    data: {
      studentId: sara.id,
      title: 'خطة الأسبوع',
      newTarget: 'سورة القلم، الآيات ١–١٠',
      revisionTarget: 'مراجعة سورة الملك',
      weekStart: new Date(),
      weekEnd: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      progressPct: 40,
    },
  });

  const existingReward = await prisma.rewardEvent.findFirst({ where: { studentId: sara.id, source: 'SEED' } });
  if (!existingReward) {
    await prisma.rewardEvent.create({
      data: { studentId: sara.id, issuedById: teacher.id, kind: 'CROWN', title: 'تاج المواظبة', points: 100, source: 'SEED' },
    });
  }

  const existingRecord = await prisma.memorizationRecord.findFirst({ where: { studentId: sara.id } });
  if (!existingRecord) {
    await prisma.memorizationRecord.create({
      data: { studentId: sara.id, teacherId: teacher.id, sessionId: session.id, recordType: 'RECITATION', surahNumber: 68, startVerse: 1, endVerse: 5, teacherNotes: 'تلاوة طيبة مع ضبط المدود.' },
    });
  }
  await prisma.attendance.upsert({
    where: { sessionId_studentId: { sessionId: session.id, studentId: sara.id } },
    update: { status: 'PRESENT' },
    create: { sessionId: session.id, studentId: sara.id, status: 'PRESENT', markedById: teacher.id },
  });
  const existingHomework = await prisma.homework.findFirst({ where: { studentId: sara.id } });
  if (!existingHomework) {
    await prisma.homework.create({
      data: { studentId: sara.id, teacherId: teacher.id, sessionId: session.id, title: 'مراجعة سورة القلم 1–10', details: 'سمّعي المقطع على رفيق التسميع قبل الحلقة القادمة.', status: 'ASSIGNED' },
    });
  }
  await prisma.certificate.upsert({
    where: { verificationCode: 'AZVERIFY1' },
    update: { status: 'ISSUED', issuedAt: new Date() },
    create: {
      studentId: sara.id,
      title: 'شهادة المواظبة في حلقة التلاوة',
      description: 'تقديراً للانتظام في الورد والحضور.',
      certificateNo: 'AZC-2026-0001',
      verificationCode: 'AZVERIFY1',
      status: 'ISSUED',
      issuedAt: new Date(),
    },
  });

  const paidCourse = await prisma.course.findUniqueOrThrow({ where: { code: 'CR-201' } });
  await prisma.courseEnrollment.upsert({
    where: { studentId_courseId: { studentId: sara.id, courseId: paidCourse.id } },
    update: { status: 'PENDING' },
    create: { studentId: sara.id, courseId: paidCourse.id, status: 'PENDING', feeTypeAtEnrollment: 'PAID', priceAtEnrollment: 18 },
  });
  const courseEnrollment = await prisma.courseEnrollment.findUniqueOrThrow({ where: { studentId_courseId: { studentId: sara.id, courseId: paidCourse.id } } });
  const subscription = await prisma.subscription.upsert({
    where: { courseEnrollmentId: courseEnrollment.id },
    update: { status: 'PAST_DUE', amount: 18 },
    create: { studentId: sara.id, courseEnrollmentId: courseEnrollment.id, status: 'PAST_DUE', amount: 18, billingCycle: 'MONTHLY', startsAt: new Date() },
  });
  await prisma.invoice.upsert({
    where: { invoiceNumber: 'INV-2026-1001' },
    update: { status: 'PARTIALLY_PAID', dueAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), subscriptionId: subscription.id },
    create: {
      invoiceNumber: 'INV-2026-1001',
      payerId: parent.id,
      studentId: sara.id,
      subscriptionId: subscription.id,
      status: 'PARTIALLY_PAID',
      subtotal: 18,
      total: 18,
      dueAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      items: { create: [{ courseId: paidCourse.id, description: paidCourse.title, unitAmount: 18, lineTotal: 18 }] },
    },
  });
  await prisma.payment.upsert({
    where: { reference: 'PAY-2026-1001' },
    update: { status: 'SUCCEEDED', amount: 10 },
    create: { reference: 'PAY-2026-1001', payerId: parent.id, studentId: sara.id, subscriptionId: subscription.id, provider: 'MANUAL', status: 'SUCCEEDED', amount: 10, paidAt: new Date() },
  });
  const existingAssessment = await prisma.assessment.findFirst({ where: { studentId: sara.id, teacherId: teacher.id } });
  if (!existingAssessment) {
    await prisma.assessment.create({
      data: { studentId: sara.id, teacherId: teacher.id, sessionId: session.id, assessmentType: 'RECITATION', score: 92, gradeLabel: 'ممتاز', strengths: 'ضبط المدود', improvement: 'الوقف والابتداء', isPublished: true },
    });
  }
  await prisma.attendance.upsert({
    where: { sessionId_studentId: { sessionId: session.id, studentId: muhammad.id } },
    update: { status: 'ABSENT' },
    create: { sessionId: session.id, studentId: muhammad.id, status: 'ABSENT', markedById: teacher.id },
  });
  const contract = await prisma.teacherContract.findFirst({ where: { teacherUserId: teacher.id } });
  if (contract && !(await prisma.teacherPayout.findFirst({ where: { teacherUserId: teacher.id } }))) {
    await prisma.teacherPayout.create({ data: { teacherUserId: teacher.id, contractId: contract.id, periodStart: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), periodEnd: new Date(), sessionsCount: 8, hoursTaught: 6, grossAmount: 64, netAmount: 64, status: 'PAID', paidAt: new Date() } });
    await prisma.teacherPayout.create({ data: { teacherUserId: teacher.id, contractId: contract.id, periodStart: new Date(), periodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), sessionsCount: 4, hoursTaught: 3, grossAmount: 32, netAmount: 32, status: 'PENDING' } });
  }

  await prisma.enrollmentRequest.create({
    data: {
      requestNumber: 'AZ-2026-0142',
      studentName: 'ليان خالد السعدية',
      guardianName: 'خالد السعدي',
      guardianPhone: '91110001',
      status: 'NEW',
      programId: foundation.id,
      desiredLevelId: foundationLevel.id,
    },
  }).catch(() => undefined);

  await prisma.teacherApplication.create({
    data: {
      applicationNumber: 'TA-2026-0031',
      fullName: 'مريم بنت سالم الحارثية',
      phone: '92220001',
      qualifications: 'إجازة في التجويد',
      specializations: ['التجويد'],
      teachingPreference: 'VOLUNTEER',
      status: 'UNDER_REVIEW',
    },
  }).catch(() => undefined);

  console.log('Seed completed. Demo password for all seeded accounts:', PASSWORD);
  console.log('Admin 90000001 | Teacher 90000002 | Parent 90000003 | Student 90000004');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
