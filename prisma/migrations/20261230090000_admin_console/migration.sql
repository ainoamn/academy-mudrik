-- CreateEnum
CREATE TYPE "CourseKind" AS ENUM ('COURSE', 'WORKSHOP');
CREATE TYPE "PackageStatus" AS ENUM ('DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED');
CREATE TYPE "SiteContentStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- AlterTable
ALTER TABLE "Course" ADD COLUMN "kind" "CourseKind" NOT NULL DEFAULT 'COURSE';

-- CreateTable
CREATE TABLE "AcademyPackage" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(10,3) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'OMR',
    "billingCycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY',
    "sessionsPerWeek" INTEGER,
    "status" "PackageStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademyPackage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SiteContent" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titleAr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "bodyAr" TEXT NOT NULL,
    "bodyEn" TEXT NOT NULL,
    "status" "SiteContentStatus" NOT NULL DEFAULT 'PUBLISHED',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteContent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AcademyPackage_code_key" ON "AcademyPackage"("code");
CREATE UNIQUE INDEX "SiteContent_slug_key" ON "SiteContent"("slug");
