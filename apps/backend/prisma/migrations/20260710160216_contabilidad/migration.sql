-- CreateEnum
CREATE TYPE "TipoCuenta" AS ENUM ('ACTIVO', 'PASIVO', 'PATRIMONIO', 'INGRESO', 'EGRESO');

-- CreateEnum
CREATE TYPE "OrigenAsiento" AS ENUM ('MANUAL', 'COMPROBANTE', 'RECIBO');

-- CreateTable
CREATE TABLE "cuentas_contables" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoCuenta" NOT NULL,
    "imputable" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "cuentas_contables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asientos_contables" (
    "id" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "descripcion" TEXT NOT NULL,
    "origen" "OrigenAsiento" NOT NULL DEFAULT 'MANUAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "asientos_contables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asiento_lineas" (
    "id" TEXT NOT NULL,
    "asientoId" TEXT NOT NULL,
    "cuentaContableId" TEXT NOT NULL,
    "debe" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "haber" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "descripcion" TEXT,

    CONSTRAINT "asiento_lineas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asiento_sequences" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "ultimoNumero" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "asiento_sequences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cuentas_contables_codigo_key" ON "cuentas_contables"("codigo");

-- CreateIndex
CREATE INDEX "cuentas_contables_deletedAt_idx" ON "cuentas_contables"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "asientos_contables_numero_key" ON "asientos_contables"("numero");

-- CreateIndex
CREATE INDEX "asientos_contables_fecha_idx" ON "asientos_contables"("fecha");

-- CreateIndex
CREATE INDEX "asientos_contables_deletedAt_idx" ON "asientos_contables"("deletedAt");

-- CreateIndex
CREATE INDEX "asiento_lineas_asientoId_idx" ON "asiento_lineas"("asientoId");

-- CreateIndex
CREATE INDEX "asiento_lineas_cuentaContableId_idx" ON "asiento_lineas"("cuentaContableId");

-- AddForeignKey
ALTER TABLE "asiento_lineas" ADD CONSTRAINT "asiento_lineas_asientoId_fkey" FOREIGN KEY ("asientoId") REFERENCES "asientos_contables"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asiento_lineas" ADD CONSTRAINT "asiento_lineas_cuentaContableId_fkey" FOREIGN KEY ("cuentaContableId") REFERENCES "cuentas_contables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
