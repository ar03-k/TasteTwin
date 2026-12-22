-- Each friend explicitly chooses a pick for this link. Bookmarks are private.
ALTER TABLE "TasteProfile" ADD COLUMN "savedPicks" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
                           ADD COLUMN "recapYear" INTEGER;
ALTER TABLE "DiningLink" ADD COLUMN "ownerPick" TEXT, ADD COLUMN "guestPick" TEXT;
