ALTER TABLE "Program" ADD COLUMN "capacity" INTEGER;
ALTER TABLE "Program" ADD COLUMN "priceAmount" INTEGER;
ALTER TABLE "Program" ADD COLUMN "deliveryMode" "DeliveryMode";
ALTER TABLE "Program" ADD COLUMN "assignedTutorId" TEXT;
ALTER TABLE "Program" ADD CONSTRAINT "Program_assignedTutorId_fkey" FOREIGN KEY ("assignedTutorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Program_assignedTutorId_idx" ON "Program"("assignedTutorId");
