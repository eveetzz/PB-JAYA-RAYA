-- CreateTable
CREATE TABLE "TAntropometriTesFisik" (
    "uidAntropometri" VARCHAR(36) NOT NULL,
    "uidPeriodeTes" VARCHAR(36) NOT NULL,
    "uidAtlet" VARCHAR(36) NOT NULL,
    "tinggiBadan" DOUBLE PRECISION,
    "beratBadan" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdBy" VARCHAR(36) NOT NULL,
    "updatedBy" VARCHAR(36) NOT NULL,
    "deletedBy" VARCHAR(36),

    CONSTRAINT "TAntropometriTesFisik_pkey" PRIMARY KEY ("uidAntropometri")
);

-- CreateIndex
CREATE UNIQUE INDEX "TAntropometriTesFisik_uidPeriodeTes_uidAtlet_key" ON "TAntropometriTesFisik"("uidPeriodeTes", "uidAtlet");

-- CreateIndex
CREATE INDEX "TAntropometriTesFisik_uidPeriodeTes_idx" ON "TAntropometriTesFisik"("uidPeriodeTes");

-- CreateIndex
CREATE INDEX "TAntropometriTesFisik_uidAtlet_idx" ON "TAntropometriTesFisik"("uidAtlet");

-- AddForeignKey
ALTER TABLE "TAntropometriTesFisik" ADD CONSTRAINT "TAntropometriTesFisik_uidPeriodeTes_fkey" FOREIGN KEY ("uidPeriodeTes") REFERENCES "MPeriodeTes"("uidPeriodeTes") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TAntropometriTesFisik" ADD CONSTRAINT "TAntropometriTesFisik_uidAtlet_fkey" FOREIGN KEY ("uidAtlet") REFERENCES "MAtlet"("uidAtlet") ON DELETE RESTRICT ON UPDATE CASCADE;
