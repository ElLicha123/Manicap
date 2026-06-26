-- CreateEnum
CREATE TYPE "UnidadMedida" AS ENUM ('KG', 'UNIDAD', 'LITRO', 'TONELADA');

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "unidadMedida" "UnidadMedida" NOT NULL,
    "precioUnitario" DECIMAL(14,2) NOT NULL,
    "alicuotaIva" DECIMAL(5,2) NOT NULL DEFAULT 21,
    "rnpa" TEXT,
    "codigoBarras" TEXT,
    "valorNutricional" JSONB,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "products_codigo_key" ON "products"("codigo");

-- CreateIndex
CREATE INDEX "products_deletedAt_idx" ON "products"("deletedAt");

-- CreateIndex
CREATE INDEX "products_nombre_idx" ON "products"("nombre");
