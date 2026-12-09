-- Newsletter double opt-in, unsubscribe and one-time sending.

-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "newsletterSentAt" TIMESTAMP(3);

-- AlterTable: add token as nullable first so existing rows can be backfilled.
ALTER TABLE "Subscriber" ADD COLUMN     "confirmationSentAt" TIMESTAMP(3),
ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "token" TEXT,
ADD COLUMN     "unsubscribedAt" TIMESTAMP(3);

-- Existing subscribers signed up before double opt-in, so there is no proof
-- they want email. They stay unconfirmed (and are never sent stories) until
-- they sign up again and click the confirmation link. Give each a random
-- token (two v4 UUIDs, ~244 random bits) so the column can be required.
UPDATE "Subscriber"
SET "token" = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
WHERE "token" IS NULL;

ALTER TABLE "Subscriber" ALTER COLUMN "token" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Subscriber_token_key" ON "Subscriber"("token");

-- CreateIndex
CREATE INDEX "Subscriber_confirmedAt_unsubscribedAt_idx" ON "Subscriber"("confirmedAt", "unsubscribedAt");
