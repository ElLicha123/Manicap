'use client';

import { useState } from 'react';
import { PERMISSIONS } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Can } from '@/components/can';
import { Button } from '@/components/ui/button';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { useAsientos } from '../contabilidad.api';
import { AsientoForm } from './asiento-form';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

export default function AsientosPage() {
  const canRead = useHasPermission(PERMISSIONS.CONTABILIDAD_READ);
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);

  const pageSize = 20;
  const list = useAsientos({ page, pageSize });

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;

  const rows = list.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Asientos contables</h1>
        <Can permission={PERMISSIONS.CONTABILIDAD_ASIENTOS}>
          <Button onClick={() => setFormOpen(true)}>Nuevo asiento</Button>
        </Can>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>N°</Th>
            <Th>Fecha</Th>
            <Th>Descripcion</Th>
            <Th>Origen</Th>
            <Th className="text-right">Importe</Th>
            <Th>Detalle</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => {
            const total = a.lineas.reduce((s, l) => s + Number(l.debe), 0);
            return (
              <tr key={a.id}>
                <Td className="font-mono text-xs">{a.numero}</Td>
                <Td className="whitespace-nowrap">{new Date(a.fecha).toLocaleDateString('es-AR')}</Td>
                <Td>{a.descripcion}</Td>
                <Td className="text-xs text-gray-500">{a.origen}</Td>
                <Td className="text-right tabular-nums">{money.format(total)}</Td>
                <Td>
                  <details>
                    <summary className="cursor-pointer text-xs text-green-700">ver</summary>
                    <table className="mt-1 text-xs">
                      <tbody>
                        {a.lineas.map((l) => (
                          <tr key={l.id}>
                            <td className="pr-3">{l.cuenta.codigo} {l.cuenta.nombre}</td>
                            <td className="pr-3 text-right tabular-nums">{Number(l.debe) ? money.format(Number(l.debe)) : ''}</td>
                            <td className="text-right tabular-nums">{Number(l.haber) ? money.format(Number(l.haber)) : ''}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                </Td>
              </tr>
            );
          })}
          {!list.isLoading && rows.length === 0 && (
            <tr><Td colSpan={6} className="py-6 text-center text-gray-500">Sin asientos</Td></tr>
          )}
        </tbody>
      </Table>

      <Pagination page={page} pageSize={pageSize} total={list.data?.meta.total ?? 0} onPageChange={setPage} />

      {formOpen && <AsientoForm open={formOpen} onClose={() => setFormOpen(false)} />}
    </div>
  );
}
