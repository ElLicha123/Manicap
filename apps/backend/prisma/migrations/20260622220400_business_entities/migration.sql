-- CreateEnum
CREATE TYPE "TipoDocumento" AS ENUM ('CUIT', 'CUIL', 'DNI');

-- CreateEnum
CREATE TYPE "CondicionIva" AS ENUM ('RESPONSABLE_INSCRIPTO', 'MONOTRIBUTO', 'EXENTO', 'CONSUMIDOR_FINAL', 'NO_RESPONSABLE');

-- CreateTable
CREATE TABLE "business_entities" (
    "id" TEXT NOT NULL,
    "razonSocial" TEXT NOT NULL,
    "nombreFantasia" TEXT,
    "tipoDocumento" "TipoDocumento" NOT NULL,
    "numeroDocumento" TEXT NOT NULL,
    "condicionIva" "CondicionIva" NOT NULL,
    "esCliente" BOOLEAN NOT NULL DEFAULT false,
    "esProveedor" BOOLEAN NOT NULL DEFAULT false,
    "email" TEXT,
    "telefono" TEXT,
    "direccion" TEXT,
    "localidad" TEXT,
    "provincia" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "business_entities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "business_entities_deletedAt_idx" ON "business_entities"("deletedAt");

-- CreateIndex
CREATE INDEX "business_entities_razonSocial_idx" ON "business_entities"("razonSocial");

-- CreateIndex
CREATE UNIQUE INDEX "business_entities_tipoDocumento_numeroDocumento_key" ON "business_entities"("tipoDocumento", "numeroDocumento");
