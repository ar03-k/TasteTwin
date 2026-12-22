-- Retain pilot membership after accepting a host's invitation, even after the Blend is removed.
ALTER TABLE "TasteProfile" ADD COLUMN "invitedBy" TEXT;
CREATE INDEX "TasteProfile_invitedBy_idx" ON "TasteProfile" ("invitedBy");
-- Opt-in display name. Existing accounts keep their private generated alias.
ALTER TABLE "TasteProfile" ADD COLUMN "nickname" TEXT;
