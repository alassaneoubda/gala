-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "VoteMethod" AS ENUM ('WHATSAPP', 'CODE');

-- CreateEnum
CREATE TYPE "VoteMode" AS ENUM ('WHATSAPP', 'CODE', 'BOTH');

-- CreateEnum
CREATE TYPE "IntentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'DUPLICATE', 'EXPIRED', 'REJECTED');

-- CreateTable
CREATE TABLE "Vote" (
    "id" UUID NOT NULL,
    "participant" SMALLINT NOT NULL,
    "method" "VoteMethod" NOT NULL,
    "phoneHash" VARCHAR(64),
    "voterCodeId" UUID,
    "intentId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Vote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoteIntent" (
    "id" UUID NOT NULL,
    "reference" VARCHAR(12) NOT NULL,
    "participant" SMALLINT NOT NULL,
    "clientTokenHash" VARCHAR(64) NOT NULL,
    "status" "IntentStatus" NOT NULL DEFAULT 'PENDING',
    "phoneHash" VARCHAR(64),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "resolvedAt" TIMESTAMPTZ(3),

    CONSTRAINT "VoteIntent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoterCode" (
    "id" UUID NOT NULL,
    "codeHash" VARCHAR(64) NOT NULL,
    "batch" VARCHAR(40) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usedAt" TIMESTAMPTZ(3),
    "revokedAt" TIMESTAMPTZ(3),

    CONSTRAINT "VoterCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" UUID NOT NULL,
    "content" VARCHAR(500) NOT NULL,
    "authorHash" VARCHAR(64) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMPTZ(3),
    "deletedById" UUID,
    "deleteReason" VARCHAR(200),

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" UUID NOT NULL,
    "username" VARCHAR(40) NOT NULL,
    "passwordHash" VARCHAR(100) NOT NULL,
    "passwordChangedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastLoginAt" TIMESTAMPTZ(3),

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminSession" (
    "id" UUID NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "adminId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "lastSeenAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userAgent" VARCHAR(200),

    CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "adminId" UUID,
    "action" VARCHAR(60) NOT NULL,
    "details" JSONB,
    "ipHash" VARCHAR(64),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventSettings" (
    "id" SMALLINT NOT NULL DEFAULT 1,
    "eventTitle" VARCHAR(80) NOT NULL DEFAULT 'Gala des Adolescents',
    "theme" VARCHAR(120) NOT NULL DEFAULT 'Adolescent, Visionnaire et Responsable',
    "dates" VARCHAR(80) NOT NULL DEFAULT '24 – 25 décembre',
    "hours" VARCHAR(80) NOT NULL DEFAULT '20h – 06h',
    "venue" VARCHAR(120) NOT NULL DEFAULT 'Salle Royale de Grand-Bassam',
    "whatsappChannelUrl" VARCHAR(300) NOT NULL DEFAULT '',
    "galaWhatsappNumber" VARCHAR(20) NOT NULL DEFAULT '',
    "maxParticipants" SMALLINT NOT NULL DEFAULT 30,
    "voteOpen" BOOLEAN NOT NULL DEFAULT false,
    "voteMode" "VoteMode" NOT NULL DEFAULT 'WHATSAPP',
    "reviewsOpen" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "EventSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" VARCHAR(120) NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Vote_phoneHash_key" ON "Vote"("phoneHash");

-- CreateIndex
CREATE UNIQUE INDEX "Vote_voterCodeId_key" ON "Vote"("voterCodeId");

-- CreateIndex
CREATE UNIQUE INDEX "Vote_intentId_key" ON "Vote"("intentId");

-- CreateIndex
CREATE INDEX "Vote_participant_idx" ON "Vote"("participant");

-- CreateIndex
CREATE UNIQUE INDEX "VoteIntent_reference_key" ON "VoteIntent"("reference");

-- CreateIndex
CREATE INDEX "VoteIntent_clientTokenHash_idx" ON "VoteIntent"("clientTokenHash");

-- CreateIndex
CREATE INDEX "VoteIntent_status_expiresAt_idx" ON "VoteIntent"("status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "VoterCode_codeHash_key" ON "VoterCode"("codeHash");

-- CreateIndex
CREATE INDEX "VoterCode_batch_idx" ON "VoterCode"("batch");

-- CreateIndex
CREATE INDEX "Review_deletedAt_createdAt_idx" ON "Review"("deletedAt", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Review_authorHash_createdAt_idx" ON "Review"("authorHash", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_username_key" ON "AdminUser"("username");

-- CreateIndex
CREATE UNIQUE INDEX "AdminSession_tokenHash_key" ON "AdminSession"("tokenHash");

-- CreateIndex
CREATE INDEX "AdminSession_adminId_idx" ON "AdminSession"("adminId");

-- CreateIndex
CREATE INDEX "AdminSession_expiresAt_idx" ON "AdminSession"("expiresAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_voterCodeId_fkey" FOREIGN KEY ("voterCodeId") REFERENCES "VoterCode"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_intentId_fkey" FOREIGN KEY ("intentId") REFERENCES "VoteIntent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_deletedById_fkey" FOREIGN KEY ("deletedById") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminSession" ADD CONSTRAINT "AdminSession_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
