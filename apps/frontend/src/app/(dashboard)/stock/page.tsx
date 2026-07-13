'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PERMISSIONS } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Can } from '@/components/can';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { useExistencias, type ExistenciaRow } from './stock.api';
import { MovimientoForm } from './movimiento-form';

export default function StockPage() {
  const canRead = useHasPermission(PERMISSIONS.STOCK_READ);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [soloBajoStock, setSoloBajoStock] = useState(false);
  const [movProducto, setMovProducto] = useState<ExistenciaRow | null>(null);

  const pageSize = 20;
  const list = useExistencias({ page, pageSize, search, soloBajoStock: soloBajoStock || undefined });

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;

  const rows = list.data?.data ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Stock / Existencias</h1>

      <div className="flex flex-wrap items-center gap-4">
        <Input
          placeholder="Buscar por codigo o nombre..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="max-w-xs"
        />
        <Checkbox
          id="bajo"
          label="Solo bajo stock"
          checked={soloBajoStock}
          onChange={(e) => { setSoloBajoStock(e.target.checked); setPage(1); }}
        />
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Codigo</Th>
            <Th>Producto</Th>
            <Th className="text-right">Stock</Th>
            <Th className="text-right">Minimo</Th>
            <Th className="text-right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={row.bajoStock ? 'bg-red-50' : ''}>
              <Td className="font-mono text-xs">{row.codigo}</Td>
              <Td className="font-medium text-gray-900">{row.nombre}</Td>
              <Td className={`text-right tabular-nums ${row.bajoStock ? 'font-bold text-red-600' : ''}`}>
                {Number(row.stock)} {row.unidadMedida}
              </Td>
              <Td className="text-right tabular-nums text-gray-500">{Number(row.stockMinimo)}</Td>
              <Td className="text-right">
                <div className="flex justify-end gap-2">
                  <Link href={`/stock/${row.id}`}>
                    <Button variant="ghost" size="sm">Kardex</Button>
                  </Link>
                  <Can permission={PERMISSIONS.STOCK_AJUSTAR}>
                    <Button variant="ghost" size="sm" onClick={() => setMovProducto(row)}>
                      Movimiento
                    </Button>
                  </Can>
                </div>
              </Td>
            </tr>
          ))}
          {!list.isLoading && rows.length === 0 && (
            <tr>
              <Td colSpan={5} className="py-6 text-center text-gray-500">Sin productos</Td>
            </tr>
          )}
        </tbody>
      </Table>

      <Pagination page={page} pageSize={pageSize} total={list.data?.meta.total ?? 0} onPageChange={setPage} />

      {movProducto && (
        <MovimientoForm open onClose={() => setMovProducto(null)} producto={movProducto} />
      )}
    </div>
  );
}
