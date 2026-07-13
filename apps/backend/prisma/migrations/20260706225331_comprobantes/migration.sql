-- CreateTable
CREATE TABLE "comprobantes" (
    "id" TEXT NOT NULL,
    "tipo" "TipoComprobante" NOT NULL,
    "clase" "ClaseComprobante" NOT NULL,
    "estado" "EstadoComprobante" NOT NULL DEFAULT 'EMITIDO',
    "puntoDeVentaId" TEXT,
    "numero" INTEGER,
    "numeroExterno" TEXT,
    "fecha" TIMESTAMP(3) NOT NULL,
    "businessEntityId" TEXT NOT NULL,
    "comprobanteAsociadoId" TEXT,
    "subtotal" DECIMAL(14,2) NOT NULL,
    "iva" DECIMAL(14,2) NOT NULL,
    "total" DECIMAL(14,2) NOT NULL,
    "observaciones" TEXT,
    "motivoAnulacion" TEXT,
    "cae" TEXT,
    "caeVencimiento" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "comprobantes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comprobante_items" (
    "id" TEXT NOT NULL,
    "comprobanteId" TEXT NOT NULL,
    "productId" TEXT,
    "descripcion" TEXT NOT NULL,
    "cantidad" DECIMAL(14,3) NOT NULL,
    "precioUnitario" DECIMAL(14,4) NOT NULL,
    "alicuotaIva" DECIMAL(5,2) NOT NULL,
    "subtotal" DECIMAL(14,2) NOT NULL,
    "ivaImporte" DECIMAL(14,2) NOT NULL,
    "total" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "comprobante_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "remitos_viaje" (
    "id" TEXT NOT NULL,
    "comprobanteId" TEXT NOT NULL,
    "numero" INTEGER,
    "transportista" TEXT,
    "patente" TEXT,
    "destino" TEXT,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "remitos_viaje_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "comprobantes_businessEntityId_idx" ON "comprobantes"("businessEntityId");

-- CreateIndex
CREATE INDEX "comprobantes_fecha_idx" ON "comprobantes"("fecha");

-- CreateIndex
CREATE INDEX "comprobantes_deletedAt_idx" ON "comprobantes"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "comprobantes_puntoDeVentaId_tipo_numero_key" ON "comprobantes"("puntoDeVentaId", "tipo", "numero");

-- CreateIndex
CREATE INDEX "comprobante_items_comprobanteId_idx" ON "comprobante_items"("comprobanteId");

-- CreateIndex
CREATE UNIQUE INDEX "remitos_viaje_comprobanteId_key" ON "remitos_viaje"("comprobanteId");

-- AddForeignKey
ALTER TABLE "comprobantes" ADD CONSTRAINT "comprobantes_puntoDeVentaId_fkey" FOREIGN KEY ("puntoDeVentaId") REFERENCES "puntos_venta"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comprobantes" ADD CONSTRAINT "comprobantes_businessEntityId_fkey" FOREIGN KEY ("businessEntityId") REFERENCES "business_entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comprobantes" ADD CONSTRAINT "comprobantes_comprobanteAsociadoId_fkey" FOREIGN KEY ("comprobanteAsociadoId") REFERENCES "comprobantes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comprobante_items" ADD CONSTRAINT "comprobante_items_comprobanteId_fkey" FOREIGN KEY ("comprobanteId") REFERENCES "comprobantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comprobante_items" ADD CONSTRAINT "comprobante_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "remitos_viaje" ADD CONSTRAINT "remitos_viaje_comprobanteId_fkey" FOREIGN KEY ("comprobanteId") REFERENCES "comprobantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
