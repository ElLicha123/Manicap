'use client';

import { PERMISSIONS, tipoCuentaLabels } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Button } from '@/components/ui/button';
import { Table, Th, Td } from '@/components/ui/table';
import { useBalance } from '../contabilidad.api';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

export default function BalancePage() {
  const canRead = useHasPermission(PERMISSIONS.CONTABILIDAD_READ);
  const balance = useBalance();

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;

  const data = balance.data;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <h1 className="text-2xl font-bold text-gray-900">Balance de sumas y saldos</h1>
        <Button size="sm" onClick={() => window.print()}>Imprimir / PDF</Button>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Codigo</Th>
            <Th>Cuenta</Th>
            <Th>Tipo</Th>
            <Th className="text-right">Debe</Th>
            <Th className="text-right">Haber</Th>
            <Th className="text-right">Saldo</Th>
          </tr>
        </thead>
        <tbody>
          {data?.filas.map((f) => (
            <tr key={f.id}>
              <Td className="font-mono text-xs">{f.codigo}</Td>
              <Td className="font-medium text-gray-900">{f.nombre}</Td>
              <Td className="text-xs text-gray-500">{tipoCuentaLabels[f.tipo]}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(f.debe))}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(f.haber))}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(f.saldo))}</Td>
            </tr>
          ))}
          {data && data.filas.length === 0 && (
            <tr><Td colSpan={6} className="py-6 text-center text-gray-500">Sin movimientos</Td></tr>
          )}
        </tbody>
        {data && (
          <tfoot>
            <tr className="font-bold">
              <Td colSpan={3} className="text-right">Totales</Td>
              <Td className="text-right tabular-nums">{money.format(Number(data.totalDebe))}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(data.totalHaber))}</Td>
              <Td />
            </tr>
          </tfoot>
        )}
      </Table>
    </div>
  );
}
