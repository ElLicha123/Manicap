-- CreateTable
CREATE TABLE "movimientos_cc" (
    "id" TEXT NOT NULL,
    "businessEntityId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "descripcion" TEXT NOT NULL,
    "debe" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "haber" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "comprobanteId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimientos_cc_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "movimientos_cc_businessEntityId_fecha_idx" ON "movimientos_cc"("businessEntityId", "fecha");

-- AddForeignKey
ALTER TABLE "movimientos_cc" ADD CONSTRAINT "movimientos_cc_businessEntityId_fkey" FOREIGN KEY ("businessEntityId") REFERENCES "business_entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_cc" ADD CONSTRAINT "movimientos_cc_comprobanteId_fkey" FOREIGN KEY ("comprobanteId") REFERENCES "comprobantes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
