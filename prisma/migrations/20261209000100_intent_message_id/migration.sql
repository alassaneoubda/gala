-- AlterTable
ALTER TABLE "VoteIntent" ADD COLUMN     "waMessageId" VARCHAR(100);

-- CreateIndex
CREATE UNIQUE INDEX "VoteIntent_waMessageId_key" ON "VoteIntent"("waMessageId");
