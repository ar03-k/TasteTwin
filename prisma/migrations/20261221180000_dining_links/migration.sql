CREATE TABLE "DiningLink" (
 "id" TEXT PRIMARY KEY, "owner" TEXT NOT NULL, "guest" TEXT,
 "kind" TEXT NOT NULL, "status" TEXT NOT NULL, "created" TEXT NOT NULL,
 "proposal" TEXT, "proposer" TEXT, "agreed" BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX "DiningLink_owner_idx" ON "DiningLink"("owner");
CREATE INDEX "DiningLink_guest_idx" ON "DiningLink"("guest");
