'use client';

import { useState } from 'react';
import { PERMISSIONS, TIPO_COMPROBANTE_META, type TipoComprobante } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, Th, Td } from '@/components/ui/table';
import { useLibroIva } from '../contabilidad.api';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

export default function LibroIvaPage() {
  const canRead = useHasPermission(PERMISSIONS.CONTABILIDAD_READ);
  const [tipo, setTipo] = useState<'VENTAS' | 'COMPRAS'>('VENTAS');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const libro = useLibroIva({ tipo, desde, hasta });

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;

  const data = libro.data;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <h1 className="text-2xl font-bold text-gray-900">Libro IVA</h1>
        <Button size="sm" onClick={() => window.print()}>Imprimir / PDF</Button>
      </div>

      <div className="flex flex-wrap items-end gap-2 print:hidden">
        <div className="inline-flex overflow-hidden rounded-md border border-gray-300">
          {(['VENTAS', 'COMPRAS'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTipo(t)}
              className={`px-4 py-2 text-sm ${tipo === t ? 'bg-green-700 text-white' : 'bg-white text-gray-700'}`}
            >
              {t === 'VENTAS' ? 'Ventas' : 'Compras'}
            </button>
          ))}
        </div>
        <div>
          <Label htmlFor="desde">Desde</Label>
          <Input id="desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="hasta">Hasta</Label>
          <Input id="hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </div>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Fecha</Th>
            <Th>Comprobante</Th>
            <Th>Tercero</Th>
            <Th className="text-right">Neto</Th>
            <Th className="text-right">IVA</Th>
            <Th className="text-right">Total</Th>
          </tr>
        </thead>
        <tbody>
          {data?.filas.map((f, i) => (
            <tr key={i}>
              <Td className="whitespace-nowrap">{new Date(f.fecha).toLocaleDateString('es-AR')}</Td>
              <Td className="text-xs">
                {TIPO_COMPROBANTE_META[f.tipo as TipoComprobante]?.label ?? f.tipo} {f.numero ?? f.numeroExterno ?? ''}
              </Td>
              <Td>
                {f.razonSocial}
                <span className="ml-1 text-xs text-gray-400">{f.documento}</span>
              </Td>
              <Td className="text-right tabular-nums">{money.format(Number(f.neto))}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(f.iva))}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(f.total))}</Td>
            </tr>
          ))}
          {data && data.filas.length === 0 && (
            <tr><Td colSpan={6} className="py-6 text-center text-gray-500">Sin comprobantes en el periodo</Td></tr>
          )}
        </tbody>
        {data && (
          <tfoot>
            <tr className="font-bold">
              <Td colSpan={3} className="text-right">Totales</Td>
              <Td className="text-right tabular-nums">{money.format(Number(data.totalNeto))}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(data.totalIva))}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(data.totalTotal))}</Td>
            </tr>
          </tfoot>
        )}
      </Table>
    </div>
  );
}
