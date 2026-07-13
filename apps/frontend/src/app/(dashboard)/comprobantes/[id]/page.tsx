'use client';

import { use } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { PERMISSIONS, TIPO_COMPROBANTE_META } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { apiFetch } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { useComprobante } from '../comprobantes.api';
import { comprobanteNumero } from '../comprobantes.format';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

interface Company {
  razonSocial: string;
  cuit: string;
  domicilio: string | null;
  condicionIva: string;
}

export default function ComprobanteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const canRead = useHasPermission(PERMISSIONS.COMPROBANTES_READ);
  const { data, isLoading } = useComprobante(canRead ? id : null);
  const company = useQuery({
    queryKey: ['empresa'],
    queryFn: () => apiFetch<Company | null>('/empresa'),
    enabled: canRead,
  });

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;
  if (isLoading || !data) return <p className="text-gray-500">Cargando...</p>;

  const meta = TIPO_COMPROBANTE_META[data.tipo];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/comprobantes">
          <Button variant="secondary" size="sm">
            &larr; Volver
          </Button>
        </Link>
        <Button size="sm" onClick={() => window.print()}>
          Imprimir / PDF
        </Button>
      </div>

      <div className="mx-auto max-w-3xl rounded-lg border border-gray-200 bg-white p-8">
        {/* Encabezado */}
        <div className="flex items-start justify-between border-b border-gray-200 pb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {company.data?.razonSocial ?? 'Empresa'}
            </h2>
            {company.data && (
              <p className="text-sm text-gray-500">
                CUIT {company.data.cuit}
                {company.data.domicilio ? ` · ${company.data.domicilio}` : ''}
              </p>
            )}
          </div>
          <div className="text-right">
            <div className="inline-block rounded border border-gray-400 px-3 py-1 text-2xl font-bold">
              {meta.letra}
            </div>
            <p className="mt-1 text-sm font-semibold">{meta.label}</p>
            <p className="font-mono text-sm">{comprobanteNumero(data)}</p>
            {data.estado === 'ANULADO' && (
              <p className="mt-1 text-sm font-bold text-red-600">ANULADO</p>
            )}
          </div>
        </div>

        {/* Datos del tercero */}
        <div className="grid grid-cols-2 gap-4 py-4 text-sm">
          <div>
            <p className="text-gray-500">
              {meta.clase === 'VENTA' ? 'Cliente' : 'Proveedor'}
            </p>
            <p className="font-medium">{data.businessEntity.razonSocial}</p>
            <p className="text-gray-600">
              {data.businessEntity.tipoDocumento} {data.businessEntity.numeroDocumento}
            </p>
          </div>
          <div className="text-right">
            <p className="text-gray-500">Fecha</p>
            <p className="font-medium">{new Date(data.fecha).toLocaleDateString('es-AR')}</p>
          </div>
        </div>

        {/* Items */}
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-300 text-left text-xs text-gray-500">
              <th className="py-1">Descripcion</th>
              <th className="py-1 text-right">Cant.</th>
              <th className="py-1 text-right">Precio</th>
              <th className="py-1 text-right">IVA%</th>
              <th className="py-1 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((it) => (
              <tr key={it.id} className="border-b border-gray-100">
                <td className="py-1">{it.descripcion}</td>
                <td className="py-1 text-right tabular-nums">{Number(it.cantidad)}</td>
                <td className="py-1 text-right tabular-nums">{money.format(Number(it.precioUnitario))}</td>
                <td className="py-1 text-right tabular-nums">{Number(it.alicuotaIva)}%</td>
                <td className="py-1 text-right tabular-nums">{money.format(Number(it.subtotal))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totales */}
        <div className="mt-4 flex flex-col items-end gap-1 text-sm">
          <div>Subtotal: <span className="tabular-nums">{money.format(Number(data.subtotal))}</span></div>
          <div>IVA: <span className="tabular-nums">{money.format(Number(data.iva))}</span></div>
          <div className="text-lg font-bold">
            Total: <span className="tabular-nums">{money.format(Number(data.total))}</span>
          </div>
        </div>

        {data.remitoViaje && (
          <div className="mt-4 border-t border-gray-200 pt-3 text-sm text-gray-600">
            <p className="font-medium text-gray-700">Remito de viaje</p>
            <p>
              Transportista: {data.remitoViaje.transportista ?? '-'} · Patente:{' '}
              {data.remitoViaje.patente ?? '-'} · Destino: {data.remitoViaje.destino ?? '-'}
            </p>
          </div>
        )}

        {data.observaciones && (
          <p className="mt-4 text-sm text-gray-600">Obs: {data.observaciones}</p>
        )}
        {data.motivoAnulacion && (
          <p className="mt-2 text-sm text-red-600">Motivo de anulacion: {data.motivoAnulacion}</p>
        )}
      </div>
    </div>
  );
}
