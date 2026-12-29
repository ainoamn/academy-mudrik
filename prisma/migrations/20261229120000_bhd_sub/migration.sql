ALTER TABLE "User" ADD COLUMN "bhdSub" TEXT;
CREATE UNIQUE INDEX "User_bhdSub_key" ON "User"("bhdSub");
