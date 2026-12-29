-- CreateEnum
CREATE TYPE "StudentAcademicStatus" AS ENUM ('ACTIVE', 'WARNED', 'EXCLUSION_RECOMMENDED', 'EXCLUDED');
CREATE TYPE "DailyWirdStatus" AS ENUM ('COMPLETED', 'MISSED', 'EXCUSED');
CREATE TYPE "CompanionPairStatus" AS ENUM ('ACTIVE', 'ENDED');
CREATE TYPE "ExcuseStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "SupportTicketCategory" AS ENUM ('GENERAL', 'ATTENDANCE_OBJECTION', 'GRADE_OBJECTION', 'TECHNICAL', 'COMPLAINT');
CREATE TYPE "SupportTicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED');
CREATE TYPE "ReenrollmentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "StudentProfile" ADD COLUMN "linkPin" TEXT;
ALTER TABLE "StudentProfile" ADD COLUMN "academicStatus" "StudentAcademicStatus" NOT NULL DEFAULT 'ACTIVE';

UPDATE "StudentProfile"
SET "linkPin" = LPAD((100000 + (('x' || substr(md5(id), 1, 5))::bit(20)::int % 900000))::text, 6, '0')
WHERE "linkPin" IS NULL;

-- Ensure uniqueness if hashes collide
WITH ranked AS (
  SELECT id, "linkPin", ROW_NUMBER() OVER (PARTITION BY "linkPin" ORDER BY id) AS rn
  FROM "StudentProfile"
)
UPDATE "StudentProfile" s
SET "linkPin" = LPAD((100000 + (ABS(HASHTEXT(s.id || ranked.rn::text)) % 900000))::text, 6, '0')
FROM ranked
WHERE s.id = ranked.id AND ranked.rn > 1;

ALTER TABLE "StudentProfile" ALTER COLUMN "linkPin" SET NOT NULL;
CREATE UNIQUE INDEX "StudentProfile_linkPin_key" ON "StudentProfile"("linkPin");

ALTER TABLE "EnrollmentRequest" ADD COLUMN "recitationFileId" TEXT;
ALTER TABLE "EnrollmentRequest" ADD COLUMN "termsAccepted" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "EnrollmentRequest" ADD COLUMN "termsVersion" TEXT;

-- CreateTable
CREATE TABLE "DailyWird" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "wirdDate" DATE NOT NULL,
    "newPortion" TEXT,
    "revisionPortion" TEXT,
    "recitationPortion" TEXT,
    "companionStudentId" TEXT,
    "recordedByUserId" TEXT NOT NULL,
    "parentConfirmedAt" TIMESTAMP(3),
    "notes" TEXT,
    "status" "DailyWirdStatus" NOT NULL DEFAULT 'COMPLETED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DailyWird_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CompanionPair" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "companionId" TEXT NOT NULL,
    "status" "CompanionPairStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    CONSTRAINT "CompanionPair_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExcuseRequest" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "groupId" TEXT,
    "sessionId" TEXT,
    "submittedById" TEXT NOT NULL,
    "excuseDate" TIMESTAMP(3) NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "ExcuseStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewNotes" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExcuseRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SupportTicket" (
    "id" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "studentId" TEXT,
    "category" "SupportTicketCategory" NOT NULL DEFAULT 'GENERAL',
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "SupportTicketStatus" NOT NULL DEFAULT 'OPEN',
    "staffReply" TEXT,
    "repliedById" TEXT,
    "repliedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReenrollmentRequest" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "ReenrollmentStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewNotes" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReenrollmentRequest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DailyWird_studentId_wirdDate_key" ON "DailyWird"("studentId", "wirdDate");
CREATE INDEX "DailyWird_wirdDate_status_idx" ON "DailyWird"("wirdDate", "status");
CREATE UNIQUE INDEX "CompanionPair_groupId_studentId_key" ON "CompanionPair"("groupId", "studentId");
CREATE INDEX "CompanionPair_companionId_status_idx" ON "CompanionPair"("companionId", "status");
CREATE INDEX "ExcuseRequest_studentId_status_excuseDate_idx" ON "ExcuseRequest"("studentId", "status", "excuseDate");
CREATE INDEX "ExcuseRequest_status_createdAt_idx" ON "ExcuseRequest"("status", "createdAt");
CREATE INDEX "SupportTicket_createdById_status_createdAt_idx" ON "SupportTicket"("createdById", "status", "createdAt");
CREATE INDEX "SupportTicket_status_createdAt_idx" ON "SupportTicket"("status", "createdAt");
CREATE INDEX "ReenrollmentRequest_studentId_status_idx" ON "ReenrollmentRequest"("studentId", "status");

ALTER TABLE "EnrollmentRequest" ADD CONSTRAINT "EnrollmentRequest_recitationFileId_fkey" FOREIGN KEY ("recitationFileId") REFERENCES "FileAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DailyWird" ADD CONSTRAINT "DailyWird_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DailyWird" ADD CONSTRAINT "DailyWird_companionStudentId_fkey" FOREIGN KEY ("companionStudentId") REFERENCES "StudentProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DailyWird" ADD CONSTRAINT "DailyWird_recordedByUserId_fkey" FOREIGN KEY ("recordedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CompanionPair" ADD CONSTRAINT "CompanionPair_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "LearningGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CompanionPair" ADD CONSTRAINT "CompanionPair_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CompanionPair" ADD CONSTRAINT "CompanionPair_companionId_fkey" FOREIGN KEY ("companionId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExcuseRequest" ADD CONSTRAINT "ExcuseRequest_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExcuseRequest" ADD CONSTRAINT "ExcuseRequest_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "LearningGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ExcuseRequest" ADD CONSTRAINT "ExcuseRequest_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ExcuseRequest" ADD CONSTRAINT "ExcuseRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_repliedById_fkey" FOREIGN KEY ("repliedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ReenrollmentRequest" ADD CONSTRAINT "ReenrollmentRequest_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReenrollmentRequest" ADD CONSTRAINT "ReenrollmentRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
