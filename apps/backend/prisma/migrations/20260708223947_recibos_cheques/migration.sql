-- CreateEnum
CREATE TYPE "TipoRecibo" AS ENUM ('COBRO', 'PAGO');

-- CreateEnum
CREATE TYPE "EstadoRecibo" AS ENUM ('EMITIDO', 'ANULADO');

-- CreateEnum
CREATE TYPE "MedioPago" AS ENUM ('EFECTIVO', 'TRANSFERENCIA', 'CHEQUE');

-- CreateEnum
CREATE TYPE "EstadoCheque" AS ENUM ('EN_CARTERA', 'ENTREGADO', 'DEPOSITADO', 'RECHAZADO');

-- CreateEnum
CREATE TYPE "OrigenCheque" AS ENUM ('RECIBIDO', 'PROPIO');

-- AlterTable
ALTER TABLE "movimientos_cc" ADD COLUMN     "reciboId" TEXT;

-- CreateTable
CREATE TABLE "recibos" (
    "id" TEXT NOT NULL,
    "tipo" "TipoRecibo" NOT NULL,
    "estado" "EstadoRecibo" NOT NULL DEFAULT 'EMITIDO',
    "numero" INTEGER NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "businessEntityId" TEXT NOT NULL,
    "total" DECIMAL(14,2) NOT NULL,
    "observaciones" TEXT,
    "motivoAnulacion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "recibos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recibo_medios_pago" (
    "id" TEXT NOT NULL,
    "reciboId" TEXT NOT NULL,
    "medio" "MedioPago" NOT NULL,
    "importe" DECIMAL(14,2) NOT NULL,
    "chequeId" TEXT,

    CONSTRAINT "recibo_medios_pago_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recibo_imputaciones" (
    "id" TEXT NOT NULL,
    "reciboId" TEXT NOT NULL,
    "comprobanteId" TEXT NOT NULL,
    "importe" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "recibo_imputaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cheques" (
    "id" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "banco" TEXT,
    "importe" DECIMAL(14,2) NOT NULL,
    "fechaEmision" TIMESTAMP(3),
    "fechaVencimiento" TIMESTAMP(3),
    "estado" "EstadoCheque" NOT NULL,
    "origen" "OrigenCheque" NOT NULL,
    "businessEntityId" TEXT,
    "reciboIngresoId" TEXT,
    "reciboEgresoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "cheques_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recibo_sequences" (
    "tipo" "TipoRecibo" NOT NULL,
    "ultimoNumero" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "recibo_sequences_pkey" PRIMARY KEY ("tipo")
);

-- CreateIndex
CREATE INDEX "recibos_businessEntityId_idx" ON "recibos"("businessEntityId");

-- CreateIndex
CREATE INDEX "recibos_deletedAt_idx" ON "recibos"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "recibos_tipo_numero_key" ON "recibos"("tipo", "numero");

-- CreateIndex
CREATE INDEX "recibo_medios_pago_reciboId_idx" ON "recibo_medios_pago"("reciboId");

-- CreateIndex
CREATE INDEX "recibo_imputaciones_reciboId_idx" ON "recibo_imputaciones"("reciboId");

-- CreateIndex
CREATE INDEX "cheques_estado_idx" ON "cheques"("estado");

-- CreateIndex
CREATE INDEX "cheques_deletedAt_idx" ON "cheques"("deletedAt");

-- AddForeignKey
ALTER TABLE "movimientos_cc" ADD CONSTRAINT "movimientos_cc_reciboId_fkey" FOREIGN KEY ("reciboId") REFERENCES "recibos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recibos" ADD CONSTRAINT "recibos_businessEntityId_fkey" FOREIGN KEY ("businessEntityId") REFERENCES "business_entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recibo_medios_pago" ADD CONSTRAINT "recibo_medios_pago_reciboId_fkey" FOREIGN KEY ("reciboId") REFERENCES "recibos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recibo_medios_pago" ADD CONSTRAINT "recibo_medios_pago_chequeId_fkey" FOREIGN KEY ("chequeId") REFERENCES "cheques"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recibo_imputaciones" ADD CONSTRAINT "recibo_imputaciones_reciboId_fkey" FOREIGN KEY ("reciboId") REFERENCES "recibos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recibo_imputaciones" ADD CONSTRAINT "recibo_imputaciones_comprobanteId_fkey" FOREIGN KEY ("comprobanteId") REFERENCES "comprobantes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_businessEntityId_fkey" FOREIGN KEY ("businessEntityId") REFERENCES "business_entities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_reciboIngresoId_fkey" FOREIGN KEY ("reciboIngresoId") REFERENCES "recibos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_reciboEgresoId_fkey" FOREIGN KEY ("reciboEgresoId") REFERENCES "recibos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
