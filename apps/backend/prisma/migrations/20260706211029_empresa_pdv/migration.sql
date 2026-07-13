-- CreateEnum
CREATE TYPE "TipoComprobante" AS ENUM ('FACTURA_A', 'REMITO_B', 'NOTA_CREDITO_A', 'NOTA_DEBITO_A', 'FACTURA_COMPRA');

-- CreateEnum
CREATE TYPE "ClaseComprobante" AS ENUM ('VENTA', 'COMPRA');

-- CreateEnum
CREATE TYPE "EstadoComprobante" AS ENUM ('EMITIDO', 'ANULADO');

-- CreateTable
CREATE TABLE "company" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "razonSocial" TEXT NOT NULL,
    "cuit" TEXT NOT NULL,
    "condicionIva" "CondicionIva" NOT NULL,
    "domicilio" TEXT,
    "ingresosBrutos" TEXT,
    "inicioActividades" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "puntos_venta" (
    "id" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "puntos_venta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comprobante_sequences" (
    "puntoDeVentaId" TEXT NOT NULL,
    "tipo" "TipoComprobante" NOT NULL,
    "ultimoNumero" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "comprobante_sequences_pkey" PRIMARY KEY ("puntoDeVentaId","tipo")
);

-- CreateIndex
CREATE UNIQUE INDEX "puntos_venta_numero_key" ON "puntos_venta"("numero");

-- CreateIndex
CREATE INDEX "puntos_venta_deletedAt_idx" ON "puntos_venta"("deletedAt");
