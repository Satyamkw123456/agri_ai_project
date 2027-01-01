-- Safe, purely additive migration for zero-cost email verification,
-- email OTP challenges, and persistent farmer onboarding progress.
-- Never drops tables, resets data, or marks unverified emails as verified.

ALTER TABLE "User" ALTER COLUMN "phone" DROP NOT NULL;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "emailVerified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "onboardingStep" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "onboardingCompletedAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "EmailOtp" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "purpose" TEXT NOT NULL DEFAULT 'verify_email',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT,

    CONSTRAINT "EmailOtp_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "EmailOtp_email_purpose_verified_expiresAt_idx"
  ON "EmailOtp"("email", "purpose", "verified", "expiresAt");

CREATE INDEX IF NOT EXISTS "EmailOtp_email_createdAt_idx"
  ON "EmailOtp"("email", "createdAt");

CREATE INDEX IF NOT EXISTS "EmailOtp_ipAddress_createdAt_idx"
  ON "EmailOtp"("ipAddress", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'EmailOtp_userId_fkey'
  ) THEN
    ALTER TABLE "EmailOtp"
      ADD CONSTRAINT "EmailOtp_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
