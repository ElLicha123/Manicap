'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { PERMISSIONS, EstadoCheque, estadoChequeLabels } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Can } from '@/components/can';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { useCheques, useUpdateChequeEstado } from './cheques.api';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const origenLabels: Record<string, string> = { RECIBIDO: 'Recibido', PROPIO: 'Propio' };

export default function ChequesPage() {
  const canRead = useHasPermission(PERMISSIONS.CHEQUES_READ);
  const [page, setPage] = useState(1);
  const [estado, setEstado] = useState('');
  const [origen, setOrigen] = useState('');

  const pageSize = 20;
  const list = useCheques({ page, pageSize, estado, origen });
  const updateEstado = useUpdateChequeEstado();

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;

  const cambiar = async (id: string, nuevo: EstadoCheque) => {
    try {
      await updateEstado.mutateAsync({ id, estado: nuevo });
      toast.success('Estado actualizado');
    } catch {
      toast.error('No se pudo actualizar');
    }
  };

  const rows = list.data?.data ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Cheques</h1>

      <div className="flex flex-wrap gap-2">
        <Select value={estado} onChange={(e) => { setEstado(e.target.value); setPage(1); }} className="max-w-[180px]">
          <option value="">Todos los estados</option>
          {Object.values(EstadoCheque).map((s) => (
            <option key={s} value={s}>{estadoChequeLabels[s]}</option>
          ))}
        </Select>
        <Select value={origen} onChange={(e) => { setOrigen(e.target.value); setPage(1); }} className="max-w-[160px]">
          <option value="">Todos</option>
          <option value="RECIBIDO">Recibidos</option>
          <option value="PROPIO">Propios</option>
        </Select>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>N°</Th>
            <Th>Banco</Th>
            <Th className="text-right">Importe</Th>
            <Th>Vencimiento</Th>
            <Th>Origen</Th>
            <Th>Tercero</Th>
            <Th>Estado</Th>
            <Th className="text-right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td className="font-mono text-xs">{row.numero}</Td>
              <Td>{row.banco ?? '-'}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(row.importe))}</Td>
              <Td>{row.fechaVencimiento ? new Date(row.fechaVencimiento).toLocaleDateString('es-AR') : '-'}</Td>
              <Td>{origenLabels[row.origen]}</Td>
              <Td>{row.businessEntity?.razonSocial ?? '-'}</Td>
              <Td>{estadoChequeLabels[row.estado]}</Td>
              <Td className="text-right">
                {(row.estado === 'EN_CARTERA' || row.estado === 'ENTREGADO') && (
                  <Can permission={PERMISSIONS.CHEQUES_UPDATE}>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => cambiar(row.id, EstadoCheque.DEPOSITADO)}>
                        Depositar
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => cambiar(row.id, EstadoCheque.RECHAZADO)}>
                        Rechazar
                      </Button>
                    </div>
                  </Can>
                )}
              </Td>
            </tr>
          ))}
          {!list.isLoading && rows.length === 0 && (
            <tr>
              <Td colSpan={8} className="py-6 text-center text-gray-500">
                Sin cheques
              </Td>
            </tr>
          )}
        </tbody>
      </Table>

      <Pagination page={page} pageSize={pageSize} total={list.data?.meta.total ?? 0} onPageChange={setPage} />
    </div>
  );
}
