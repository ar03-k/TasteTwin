-- CreateTable
CREATE TABLE "TasteProfile" (
    "id" TEXT NOT NULL,
    "clerkId" TEXT NOT NULL,
    "preferences" JSONB NOT NULL,
    "adult" BOOLEAN NOT NULL,
    "discoverable" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TasteProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TasteProfile_clerkId_key" ON "TasteProfile"("clerkId");
