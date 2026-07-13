'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { PERMISSIONS, TipoRecibo, tipoReciboLabels } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Can } from '@/components/can';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useRecibos, useAnularRecibo, type ReciboRow } from './recibos.api';
import { ReciboForm } from './recibo-form';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

export default function RecibosPage() {
  const canRead = useHasPermission(PERMISSIONS.RECIBOS_READ);
  const [page, setPage] = useState(1);
  const [tipo, setTipo] = useState('');
  const [estado, setEstado] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [toAnular, setToAnular] = useState<ReciboRow | null>(null);

  const pageSize = 20;
  const list = useRecibos({ page, pageSize, tipo, estado });
  const anular = useAnularRecibo();

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;

  const confirmAnular = async () => {
    if (!toAnular) return;
    try {
      await anular.mutateAsync({ id: toAnular.id });
      toast.success('Recibo anulado');
      setToAnular(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo anular');
    }
  };

  const rows = list.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Recibos (cobros y pagos)</h1>
        <Can permission={PERMISSIONS.RECIBOS_CREATE}>
          <Button onClick={() => setFormOpen(true)}>Nuevo</Button>
        </Can>
      </div>

      <div className="flex flex-wrap gap-2">
        <Select value={tipo} onChange={(e) => { setTipo(e.target.value); setPage(1); }} className="max-w-[200px]">
          <option value="">Todos</option>
          {Object.values(TipoRecibo).map((t) => (
            <option key={t} value={t}>{tipoReciboLabels[t]}</option>
          ))}
        </Select>
        <Select value={estado} onChange={(e) => { setEstado(e.target.value); setPage(1); }} className="max-w-[160px]">
          <option value="">Todos</option>
          <option value="EMITIDO">Emitidos</option>
          <option value="ANULADO">Anulados</option>
        </Select>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Fecha</Th>
            <Th>Tipo</Th>
            <Th>N°</Th>
            <Th>Cliente / Proveedor</Th>
            <Th className="text-right">Total</Th>
            <Th>Estado</Th>
            <Th className="text-right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td className="whitespace-nowrap">{new Date(row.fecha).toLocaleDateString('es-AR')}</Td>
              <Td>{tipoReciboLabels[row.tipo]}</Td>
              <Td className="font-mono text-xs">{row.numero}</Td>
              <Td>{row.businessEntity.razonSocial}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(row.total))}</Td>
              <Td>
                <span className={row.estado === 'ANULADO' ? 'text-red-600' : 'text-green-700'}>
                  {row.estado}
                </span>
              </Td>
              <Td className="text-right">
                {row.estado === 'EMITIDO' && (
                  <Can permission={PERMISSIONS.RECIBOS_ANULAR}>
                    <Button variant="ghost" size="sm" onClick={() => setToAnular(row)}>
                      Anular
                    </Button>
                  </Can>
                )}
              </Td>
            </tr>
          ))}
          {!list.isLoading && rows.length === 0 && (
            <tr>
              <Td colSpan={7} className="py-6 text-center text-gray-500">
                Sin recibos
              </Td>
            </tr>
          )}
        </tbody>
      </Table>

      <Pagination page={page} pageSize={pageSize} total={list.data?.meta.total ?? 0} onPageChange={setPage} />

      {formOpen && <ReciboForm open={formOpen} onClose={() => setFormOpen(false)} />}

      <ConfirmDialog
        open={!!toAnular}
        title="Anular recibo"
        message="El recibo quedara anulado y se revertira su impacto en la cuenta corriente y los cheques. Continuar?"
        confirmLabel="Anular"
        loading={anular.isPending}
        onConfirm={confirmAnular}
        onClose={() => setToAnular(null)}
      />
    </div>
  );
}
