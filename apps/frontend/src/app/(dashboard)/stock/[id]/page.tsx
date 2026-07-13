'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { PERMISSIONS, tipoMovimientoStockLabels } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Button } from '@/components/ui/button';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { useKardex } from '../stock.api';

export default function KardexPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const canRead = useHasPermission(PERMISSIONS.STOCK_READ);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const kardex = useKardex(id, { page, pageSize });

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;

  const rows = kardex.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/stock" className="text-sm text-green-700">
            &larr; Stock
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">
            Kardex — {kardex.data?.product.nombre ?? ''}
          </h1>
          <p className="text-sm text-gray-500">
            Stock actual: <span className="font-medium">{kardex.data?.product.stock}</span>
          </p>
        </div>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Fecha</Th>
            <Th>Tipo</Th>
            <Th>Motivo</Th>
            <Th className="text-right">Cantidad</Th>
            <Th className="text-right">Stock resultante</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => (
            <tr key={m.id}>
              <Td className="whitespace-nowrap">{new Date(m.fecha).toLocaleDateString('es-AR')}</Td>
              <Td>{tipoMovimientoStockLabels[m.tipo]}</Td>
              <Td>{m.descripcion}</Td>
              <Td className="text-right tabular-nums">{Number(m.cantidad)}</Td>
              <Td className="text-right tabular-nums font-medium">{Number(m.stockResultante)}</Td>
            </tr>
          ))}
          {!kardex.isLoading && rows.length === 0 && (
            <tr>
              <Td colSpan={5} className="py-6 text-center text-gray-500">Sin movimientos</Td>
            </tr>
          )}
        </tbody>
      </Table>

      <Pagination page={page} pageSize={pageSize} total={kardex.data?.meta.total ?? 0} onPageChange={setPage} />
    </div>
  );
}
