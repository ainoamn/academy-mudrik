import { prisma } from '@/lib/prisma';

function num(value: unknown) {
  return Number(value || 0);
}

function money(value: unknown) {
  return num(value).toFixed(3);
}

function sessionHours(session: { startedAt: Date | null; endedAt: Date | null; group?: { schedules: { durationMinutes: number }[] } | null }) {
  if (session.startedAt && session.endedAt) {
    return Math.max(0, (session.endedAt.getTime() - session.startedAt.getTime()) / 36e5);
  }
  const scheduled = session.group?.schedules?.[0]?.durationMinutes;
  return (scheduled || 45) / 60;
}

function attendanceSummary(rows: { status: string; session: { startedAt: Date | null; endedAt: Date | null; group?: { schedules: { durationMinutes: number }[] } | null } }[]) {
  const summary = { presentHours: 0, absentHours: 0, excusedHours: 0, lateHours: 0, present: 0, absent: 0, late: 0, excused: 0 };
  for (const row of rows) {
    const hours = sessionHours(row.session);
    if (row.status === 'PRESENT') { summary.present += 1; summary.presentHours += hours; }
    else if (row.status === 'LATE') { summary.late += 1; summary.lateHours += hours; summary.presentHours += hours; }
    else if (row.status === 'ABSENT') { summary.absent += 1; summary.absentHours += hours; }
    else { summary.excused += 1; summary.excusedHours += hours; }
  }
  return {
    ...summary,
    presentHours: Number(summary.presentHours.toFixed(2)),
    absentHours: Number(summary.absentHours.toFixed(2)),
    excusedHours: Number(summary.excusedHours.toFixed(2)),
    lateHours: Number(summary.lateHours.toFixed(2)),
  };
}

function financeSummary(invoices: { total: unknown; status: string; dueAt?: Date | string | null }[], payments: { amount: unknown; status: string }[]) {
  const billed = invoices.filter((row) => row.status !== 'DRAFT' && row.status !== 'VOID').reduce((sum, row) => sum + num(row.total), 0);
  const paid = payments.filter((row) => row.status === 'SUCCEEDED').reduce((sum, row) => sum + num(row.amount), 0);
  const due = Math.max(0, billed - paid);
  const now = Date.now();
  const overdue = invoices
    .filter((row) => row.status === 'OVERDUE' || row.status === 'PARTIALLY_PAID' || (row.status === 'ISSUED' && row.dueAt && new Date(row.dueAt).getTime() < now))
    .reduce((sum, row) => sum + num(row.total), 0);
  return { billed: money(billed), paid: money(paid), due: money(due), overdue: money(Math.min(due, overdue || (due > 0 && invoices.some((row) => row.status === 'OVERDUE') ? due : 0))) };
}

export async function listParents() {
  const parents = await prisma.user.findMany({
    where: { role: 'PARENT' },
    include: {
      parentProfile: {
        include: {
          children: { include: { student: { include: { user: { select: { fullName: true } }, currentLevel: true } } } },
        },
      },
      paymentsMade: true,
      invoices: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  return parents.map((parent) => ({
    id: parent.id,
    fullName: parent.fullName,
    phone: parent.phone,
    email: parent.email,
    status: parent.status,
    occupation: parent.parentProfile?.occupation || null,
    children: parent.parentProfile?.children.map((link) => ({
      id: link.student.id,
      name: link.student.user.fullName,
      code: link.student.studentCode,
      relationship: link.relationship,
      verified: link.isVerified,
    })) || [],
    finance: financeSummary(parent.invoices, parent.paymentsMade),
  }));
}

export async function getStudentRecord(id: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { id },
    include: { user: true, currentLevel: true, requestedLevel: true },
  });
  if (!student) return null;
  const [
    parentLinks,
    enrollments,
    courseEnrollments,
    subscriptions,
    invoices,
    payments,
    attendance,
    assessments,
    records,
    certificates,
    homework,
    behaviorEvents,
    rewardEvents,
    plans,
    dailyWird,
    levelPlacements,
    consents,
  ] = await Promise.all([
    prisma.parentStudent.findMany({ where: { studentId: id }, include: { parent: { include: { user: true } } } }),
    prisma.enrollment.findMany({ where: { studentId: id }, include: { group: { include: { teacher: true, schedules: true, learningLevel: true } } } }),
    prisma.courseEnrollment.findMany({ where: { studentId: id }, include: { course: true, subscription: true } }),
    prisma.subscription.findMany({ where: { studentId: id }, include: { courseEnrollment: { include: { course: true } } } }),
    prisma.invoice.findMany({ where: { studentId: id }, include: { payer: true }, orderBy: { createdAt: 'desc' } }),
    prisma.payment.findMany({ where: { studentId: id }, include: { payer: true }, orderBy: { createdAt: 'desc' } }),
    prisma.attendance.findMany({ where: { studentId: id }, include: { session: { include: { teacher: true, group: { include: { schedules: true } } } } }, orderBy: { markedAt: 'desc' }, take: 200 }),
    prisma.assessment.findMany({ where: { studentId: id }, include: { teacher: true }, orderBy: { assessedAt: 'desc' } }),
    prisma.memorizationRecord.findMany({ where: { studentId: id }, include: { teacher: true }, orderBy: { recordedAt: 'desc' }, take: 40 }),
    prisma.certificate.findMany({ where: { studentId: id } }),
    prisma.homework.findMany({ where: { studentId: id }, include: { teacher: true }, orderBy: { createdAt: 'desc' }, take: 30 }),
    prisma.behaviorEvent.findMany({ where: { studentId: id }, orderBy: { createdAt: 'desc' }, take: 30 }),
    prisma.rewardEvent.findMany({ where: { studentId: id }, orderBy: { awardedAt: 'desc' }, take: 20 }),
    prisma.memorizationPlan.findMany({ where: { studentId: id }, orderBy: { weekStart: 'desc' }, take: 8 }),
    prisma.dailyWird.findMany({ where: { studentId: id }, orderBy: { wirdDate: 'desc' }, take: 14 }),
    prisma.levelPlacement.findMany({ where: { studentId: id }, include: { requestedLevel: true, recommendedLevel: true, approvedLevel: true }, orderBy: { createdAt: 'desc' } }),
    prisma.consentRecord.findMany({ where: { studentId: id } }),
  ]);
  const full = {
    ...student,
    parentLinks, enrollments, courseEnrollments, subscriptions, invoices, payments, attendance,
    assessments, records, certificates, homework, behaviorEvents, rewardEvents, plans, dailyWird,
    levelPlacements, consents,
  };
  const teachers = [...new Map(full.enrollments.map((row) => [row.group.teacher.id, row.group.teacher])).values()];
  return {
    id: student.id,
    code: student.studentCode,
    pin: student.linkPin,
    fullName: student.user.fullName,
    phone: student.user.phone,
    email: student.user.email,
    accountStatus: student.user.status,
    academicStatus: student.academicStatus,
    dateOfBirth: student.dateOfBirth,
    gender: student.gender,
    governorate: student.governorate,
    wilayat: student.wilayat,
    notes: student.learningNotes,
    currentLevel: student.currentLevel?.name || null,
    requestedLevel: student.requestedLevel?.name || null,
    parents: full.parentLinks.map((link) => ({
      id: link.parent.user.id,
      name: link.parent.user.fullName,
      phone: link.parent.user.phone,
      email: link.parent.user.email,
      relationship: link.relationship,
      primary: link.isPrimary,
      verified: link.isVerified,
    })),
    teachers: teachers.map((teacher) => ({ id: teacher.id, name: teacher.fullName, phone: teacher.phone })),
    groups: full.enrollments.map((row) => ({
      id: row.group.id,
      name: row.group.name,
      status: row.status,
      teacher: row.group.teacher.fullName,
      teacherId: row.group.teacher.id,
      level: row.group.learningLevel?.name || null,
    })),
    courses: full.courseEnrollments.map((row) => ({
      id: row.id,
      title: row.course.title,
      kind: row.course.kind,
      status: row.status,
      outcome: row.outcome,
      score: row.finalScore ? String(row.finalScore) : null,
      subscription: row.subscription ? { status: row.subscription.status, amount: money(row.subscription.amount), cycle: row.subscription.billingCycle } : null,
    })),
    subscriptions: full.subscriptions.map((row) => ({
      id: row.id,
      status: row.status,
      amount: money(row.amount),
      cycle: row.billingCycle,
      course: row.courseEnrollment.course.title,
      nextBillingAt: row.nextBillingAt,
    })),
    finance: financeSummary(full.invoices, full.payments),
    invoices: full.invoices.map((row) => ({
      id: row.id,
      number: row.invoiceNumber,
      total: money(row.total),
      status: row.status,
      payer: row.payer.fullName,
      dueAt: row.dueAt,
    })),
    payments: full.payments.map((row) => ({
      id: row.id,
      reference: row.reference,
      amount: money(row.amount),
      status: row.status,
      payer: row.payer.fullName,
      paidAt: row.paidAt,
    })),
    attendance: attendanceSummary(full.attendance),
    attendanceLog: full.attendance.slice(0, 20).map((row) => ({
      id: row.id,
      status: row.status,
      session: row.session.title,
      teacher: row.session.teacher.fullName,
      at: row.session.scheduledAt,
    })),
    assessments: full.assessments.map((row) => ({
      id: row.id,
      type: row.assessmentType,
      score: row.score ? String(row.score) : null,
      grade: row.gradeLabel,
      teacher: row.teacher.fullName,
      at: row.assessedAt,
    })),
    progress: full.records.map((row) => ({
      id: row.id,
      type: row.recordType,
      surah: row.surahNumber,
      from: row.startVerse,
      to: row.endVerse,
      teacher: row.teacher.fullName,
      at: row.recordedAt,
    })),
    latestProgress: full.records[0] ? `سورة ${full.records[0].surahNumber} · ${full.records[0].startVerse}-${full.records[0].endVerse}` : null,
    certificates: full.certificates.map((row) => ({ id: row.id, title: row.title, status: row.status, number: row.certificateNo })),
    homework: full.homework.map((row) => ({ id: row.id, title: row.title, status: row.status, teacher: row.teacher.fullName })),
    alerts: full.behaviorEvents.map((row) => ({ id: row.id, title: row.title, type: row.type, severity: row.severity, at: row.createdAt })),
    rewards: full.rewardEvents.map((row) => ({ id: row.id, title: row.title, points: row.points })),
    plans: full.plans.map((row) => ({ id: row.id, title: row.title, progress: row.progressPct, newTarget: row.newTarget })),
    wird: full.dailyWird.map((row) => ({ id: row.id, date: row.wirdDate, status: row.status, confirmed: Boolean(row.parentConfirmedAt) })),
    placements: full.levelPlacements.map((row) => ({
      id: row.id,
      status: row.status,
      requested: row.requestedLevel.name,
      recommended: row.recommendedLevel?.name || null,
      approved: row.approvedLevel?.name || null,
    })),
    consents: full.consents.map((row) => ({ id: row.id, type: row.type, granted: row.granted })),
  };
}

export async function getTeacherRecord(id: string) {
  const teacher = await prisma.user.findFirst({
    where: { id, role: 'TEACHER' },
    include: {
      teacherProfile: { include: { contracts: { include: { payouts: true }, orderBy: { createdAt: 'desc' } } } },
      teachingGroups: {
        include: {
          enrollments: { include: { student: { include: { user: true, assessments: true } } } },
          schedules: true,
          sessions: { include: { attendance: true } },
        },
      },
      assessmentsCreated: true,
      notifications: { orderBy: { createdAt: 'desc' }, take: 20 },
      payouts: { orderBy: { createdAt: 'desc' } },
      teacherContracts: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!teacher) return null;
  const contract = teacher.teacherContracts.find((row) => row.isActive) || teacher.teacherContracts[0] || null;
  const studentsMap = new Map<string, {
    id: string; name: string; code: string; hours: number; sessions: number; avgScore: number | null; groups: string[];
  }>();
  for (const group of teacher.teachingGroups) {
    for (const enrollment of group.enrollments) {
      const current = studentsMap.get(enrollment.student.id) || {
        id: enrollment.student.id,
        name: enrollment.student.user.fullName,
        code: enrollment.student.studentCode,
        hours: 0,
        sessions: 0,
        avgScore: null,
        groups: [],
      };
      current.groups.push(group.name);
      for (const session of group.sessions) {
        const mark = session.attendance.find((row) => row.studentId === enrollment.student.id);
        if (mark && (mark.status === 'PRESENT' || mark.status === 'LATE')) {
          current.sessions += 1;
          current.hours += sessionHours({ ...session, group });
        }
      }
      const scores = enrollment.student.assessments.map((row) => num(row.score)).filter((score) => score > 0);
      current.avgScore = scores.length ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)) : current.avgScore;
      studentsMap.set(enrollment.student.id, current);
    }
  }
  const students = [...studentsMap.values()].map((row) => ({ ...row, hours: Number(row.hours.toFixed(2)) }));
  const ranked = [...students].sort((a, b) => (b.avgScore || 0) - (a.avgScore || 0));
  const payouts = teacher.payouts;
  const earned = payouts.reduce((sum, row) => sum + num(row.netAmount), 0);
  const paid = payouts.filter((row) => row.status === 'PAID').reduce((sum, row) => sum + num(row.netAmount), 0);
  const teacherScores = teacher.assessmentsCreated.map((row) => num(row.score)).filter((score) => score > 0);
  return {
    id: teacher.id,
    fullName: teacher.fullName,
    phone: teacher.phone,
    email: teacher.email,
    status: teacher.status,
    staffCode: teacher.teacherProfile?.staffCode || null,
    qualifications: teacher.teacherProfile?.qualifications || null,
    specializations: teacher.teacherProfile?.specializations || [],
    biography: teacher.teacherProfile?.biography || null,
    employmentStatus: teacher.teacherProfile?.employmentStatus || null,
    preference: teacher.teacherProfile?.teachingPreference || null,
    contract: contract ? {
      id: contract.id,
      payModel: contract.payModel,
      rateAmount: contract.rateAmount ? money(contract.rateAmount) : null,
      preference: contract.preference,
      notes: contract.notes,
      startsAt: contract.startsAt,
    } : null,
    groups: teacher.teachingGroups.map((group) => ({
      id: group.id,
      name: group.name,
      students: group.enrollments.length,
      status: group.status,
    })),
    students: ranked.map((row, index) => ({ ...row, rank: index + 1 })),
    evaluation: teacherScores.length ? Number((teacherScores.reduce((a, b) => a + b, 0) / teacherScores.length).toFixed(1)) : null,
    alerts: teacher.notifications.map((row) => ({ id: row.id, title: row.title, body: row.body, at: row.createdAt, read: Boolean(row.readAt) })),
    finance: { earned: money(earned), paid: money(paid), remaining: money(Math.max(0, earned - paid)) },
    payouts: payouts.map((row) => ({
      id: row.id,
      periodStart: row.periodStart,
      periodEnd: row.periodEnd,
      hours: String(row.hoursTaught),
      sessions: row.sessionsCount,
      net: money(row.netAmount),
      status: row.status,
      paidAt: row.paidAt,
    })),
  };
}

export async function getParentRecord(id: string) {
  const parent = await prisma.user.findFirst({
    where: { id, role: 'PARENT' },
    include: {
      parentProfile: {
        include: {
          children: {
            include: {
              student: {
                include: {
                  user: true,
                  currentLevel: true,
                  subscriptions: true,
                  invoices: true,
                  payments: true,
                  enrollments: { include: { group: true } },
                },
              },
            },
          },
        },
      },
      paymentsMade: { include: { student: { include: { user: true } } }, orderBy: { createdAt: 'desc' } },
      invoices: { include: { student: { include: { user: true } } }, orderBy: { createdAt: 'desc' } },
      notifications: { orderBy: { createdAt: 'desc' }, take: 15 },
    },
  });
  if (!parent) return null;
  return {
    id: parent.id,
    fullName: parent.fullName,
    phone: parent.phone,
    email: parent.email,
    status: parent.status,
    nationalId: parent.parentProfile?.nationalId || null,
    occupation: parent.parentProfile?.occupation || null,
    lastLoginAt: parent.lastLoginAt,
    children: parent.parentProfile?.children.map((link) => ({
      id: link.student.id,
      name: link.student.user.fullName,
      code: link.student.studentCode,
      level: link.student.currentLevel?.name || null,
      relationship: link.relationship,
      verified: link.isVerified,
      groups: link.student.enrollments.map((row) => row.group.name),
      finance: financeSummary(link.student.invoices, link.student.payments),
      subscription: link.student.subscriptions[0] ? { status: link.student.subscriptions[0].status, amount: money(link.student.subscriptions[0].amount) } : null,
    })) || [],
    finance: financeSummary(parent.invoices, parent.paymentsMade),
    invoices: parent.invoices.map((row) => ({
      id: row.id,
      number: row.invoiceNumber,
      student: row.student?.user.fullName || '—',
      total: money(row.total),
      status: row.status,
    })),
    payments: parent.paymentsMade.map((row) => ({
      id: row.id,
      reference: row.reference,
      student: row.student?.user.fullName || '—',
      amount: money(row.amount),
      status: row.status,
    })),
    alerts: parent.notifications.map((row) => ({ id: row.id, title: row.title, body: row.body, at: row.createdAt })),
  };
}

export async function getAccountRecord(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      studentProfile: true,
      parentProfile: true,
      teacherProfile: true,
      notifications: { orderBy: { createdAt: 'desc' }, take: 15 },
      sessions: { orderBy: { createdAt: 'desc' }, take: 8 },
    },
  });
  if (!user) return null;
  if (user.role === 'STUDENT' && user.studentProfile) return { kind: 'student', record: await getStudentRecord(user.studentProfile.id) };
  if (user.role === 'TEACHER') return { kind: 'teacher', record: await getTeacherRecord(user.id) };
  if (user.role === 'PARENT') return { kind: 'parent', record: await getParentRecord(user.id) };
  return {
    kind: 'staff',
    record: {
      id: user.id,
      fullName: user.fullName,
      phone: user.phone,
      email: user.email,
      role: user.role,
      status: user.status,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      alerts: user.notifications.map((row) => ({ id: row.id, title: row.title, body: row.body, at: row.createdAt })),
      sessions: user.sessions.map((row) => ({ id: row.id, ip: row.ipAddress, at: row.createdAt, revoked: Boolean(row.revokedAt) })),
    },
  };
}

export async function getGroupRecord(id: string) {
  const group = await prisma.learningGroup.findUnique({
    where: { id },
    include: {
      teacher: true,
      program: true,
      learningLevel: true,
      schedules: true,
      enrollments: { include: { student: { include: { user: true, currentLevel: true } } } },
      sessions: { orderBy: { scheduledAt: 'desc' }, take: 20, include: { attendance: true } },
    },
  });
  if (!group) return null;
  return {
    id: group.id,
    name: group.name,
    code: group.code,
    status: group.status,
    capacity: group.capacity,
    teacher: { id: group.teacher.id, name: group.teacher.fullName, phone: group.teacher.phone },
    program: group.program.name,
    level: group.learningLevel?.name || null,
    schedules: group.schedules,
    students: group.enrollments.map((row) => ({
      id: row.student.id,
      name: row.student.user.fullName,
      code: row.student.studentCode,
      status: row.status,
      level: row.student.currentLevel?.name || null,
    })),
    sessions: group.sessions.map((row) => ({
      id: row.id,
      title: row.title,
      at: row.scheduledAt,
      status: row.status,
      present: row.attendance.filter((item) => item.status === 'PRESENT' || item.status === 'LATE').length,
      absent: row.attendance.filter((item) => item.status === 'ABSENT').length,
    })),
  };
}

export async function getSubscriptionRecord(id: string) {
  const row = await prisma.subscription.findUnique({
    where: { id },
    include: {
      student: { include: { user: true, parentLinks: { include: { parent: { include: { user: true } } } }, invoices: true, payments: true } },
      courseEnrollment: { include: { course: true } },
      invoices: { include: { payer: true } },
      payments: { include: { payer: true } },
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    status: row.status,
    amount: money(row.amount),
    cycle: row.billingCycle,
    startsAt: row.startsAt,
    nextBillingAt: row.nextBillingAt,
    currentPeriodEnd: row.currentPeriodEnd,
    course: row.courseEnrollment.course.title,
    courseKind: row.courseEnrollment.course.kind,
    student: { id: row.student.id, name: row.student.user.fullName, code: row.student.studentCode, phone: row.student.user.phone },
    parents: row.student.parentLinks.map((link) => ({ id: link.parent.user.id, name: link.parent.user.fullName, phone: link.parent.user.phone })),
    finance: financeSummary(row.invoices.length ? row.invoices : row.student.invoices, row.payments.length ? row.payments : row.student.payments),
    invoices: row.invoices.map((item) => ({ id: item.id, number: item.invoiceNumber, total: money(item.total), status: item.status, payer: item.payer.fullName })),
    payments: row.payments.map((item) => ({ id: item.id, reference: item.reference, amount: money(item.amount), status: item.status, payer: item.payer.fullName })),
  };
}

export async function getPackageRecord(id: string) {
  const pack = await prisma.academyPackage.findUnique({ where: { id } });
  if (!pack) return null;
  const subscriptions = await prisma.subscription.findMany({
    where: { amount: pack.price, billingCycle: pack.billingCycle },
    include: { student: { include: { user: true } }, courseEnrollment: { include: { course: true } } },
    take: 80,
  });
  return {
    id: pack.id,
    code: pack.code,
    name: pack.name,
    description: pack.description,
    price: money(pack.price),
    currency: pack.currency,
    billingCycle: pack.billingCycle,
    sessionsPerWeek: pack.sessionsPerWeek,
    status: pack.status,
    subscribers: subscriptions.map((row) => ({
      id: row.id,
      studentId: row.student.id,
      student: row.student.user.fullName,
      course: row.courseEnrollment.course.title,
      status: row.status,
    })),
  };
}

export async function getWorkshopRecord(id: string) {
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      level: true,
      program: true,
      enrollments: { include: { student: { include: { user: true } }, subscription: true } },
    },
  });
  if (!course) return null;
  return {
    id: course.id,
    code: course.code,
    title: course.title,
    description: course.description,
    kind: course.kind,
    feeType: course.feeType,
    price: money(course.price),
    status: course.status,
    capacity: course.capacity,
    level: course.level?.name || null,
    program: course.program?.name || null,
    students: course.enrollments.map((row) => ({
      id: row.student.id,
      name: row.student.user.fullName,
      code: row.student.studentCode,
      status: row.status,
      outcome: row.outcome,
      score: row.finalScore ? String(row.finalScore) : null,
      subscription: row.subscription ? { status: row.subscription.status, amount: money(row.subscription.amount) } : null,
    })),
  };
}

export async function getEvaluationRecord(id: string) {
  const row = await prisma.assessment.findUnique({
    where: { id },
    include: {
      student: { include: { user: true, currentLevel: true } },
      teacher: true,
      session: true,
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    type: row.assessmentType,
    score: row.score ? String(row.score) : null,
    maxScore: String(row.maxScore),
    grade: row.gradeLabel,
    strengths: row.strengths,
    improvement: row.improvement,
    published: row.isPublished,
    at: row.assessedAt,
    student: { id: row.student.id, name: row.student.user.fullName, code: row.student.studentCode, level: row.student.currentLevel?.name || null },
    teacher: { id: row.teacher.id, name: row.teacher.fullName },
    session: row.session?.title || null,
  };
}

export async function getAdmissionRecord(id: string) {
  const row = await prisma.enrollmentRequest.findUnique({
    where: { id },
    include: { program: true, desiredLevel: true, requestedCourse: true, createdBy: true, reviewedBy: true },
  });
  if (!row) return null;
  return {
    id: row.id,
    requestNumber: row.requestNumber,
    studentName: row.studentName,
    guardianName: row.guardianName,
    guardianPhone: row.guardianPhone,
    guardianEmail: row.guardianEmail,
    ageBand: row.ageBand,
    notes: row.notes,
    status: row.status,
    reviewNotes: row.reviewNotes,
    submittedAt: row.submittedAt,
    reviewedAt: row.reviewedAt,
    program: row.program?.name || null,
    desiredLevel: row.desiredLevel?.name || null,
    requestedCourse: row.requestedCourse?.title || null,
    createdBy: row.createdBy?.fullName || null,
    reviewedBy: row.reviewedBy?.fullName || null,
  };
}

export async function getSiteContentRecord(id: string) {
  const row = await prisma.siteContent.findUnique({ where: { id } });
  if (!row) return null;
  return row;
}

export async function getAdminRecord(section: string, id: string) {
  if (section === 'students' || section === 'placement') {
    const record = await getStudentRecord(id);
    return record ? { kind: 'student', record } : null;
  }
  if (section === 'teachers') {
    const record = await getTeacherRecord(id);
    return record ? { kind: 'teacher', record } : null;
  }
  if (section === 'parents') {
    const record = await getParentRecord(id);
    return record ? { kind: 'parent', record } : null;
  }
  if (section === 'accounts' || section === 'supervisors') return getAccountRecord(id);
  if (section === 'groups' || section === 'schedules') {
    const record = await getGroupRecord(id);
    return record ? { kind: 'group', record } : null;
  }
  if (section === 'subscriptions' || section === 'finance') {
    const record = await getSubscriptionRecord(id);
    return record ? { kind: 'subscription', record } : null;
  }
  if (section === 'packages') {
    const record = await getPackageRecord(id);
    return record ? { kind: 'package', record } : null;
  }
  if (section === 'workshops') {
    const record = await getWorkshopRecord(id);
    return record ? { kind: 'workshop', record } : null;
  }
  if (section === 'evaluations') {
    const record = await getEvaluationRecord(id);
    return record ? { kind: 'evaluation', record } : null;
  }
  if (section === 'admissions') {
    const record = await getAdmissionRecord(id);
    return record ? { kind: 'admission', record } : null;
  }
  if (section === 'website') {
    const record = await getSiteContentRecord(id);
    return record ? { kind: 'website', record } : null;
  }
  return null;
}
