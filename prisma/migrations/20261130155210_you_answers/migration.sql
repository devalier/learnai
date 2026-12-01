-- The "You" diagnostic answers. Both nullable: expand-only, safe for the previous code.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "youAnsweredAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "youAnswers" JSONB;
