'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { PERMISSIONS, TIPO_COMPROBANTE_META } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Can } from '@/components/can';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  useComprobantes,
  useAnularComprobante,
  type ComprobanteRow,
} from './comprobantes.api';
import { comprobanteNumero } from './comprobantes.format';
import { ComprobanteForm } from './comprobante-form';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

export default function ComprobantesPage() {
  const canRead = useHasPermission(PERMISSIONS.COMPROBANTES_READ);
  const [page, setPage] = useState(1);
  const [tipo, setTipo] = useState('');
  const [estado, setEstado] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [toAnular, setToAnular] = useState<ComprobanteRow | null>(null);

  const pageSize = 20;
  const list = useComprobantes({ page, pageSize, tipo, estado });
  const anular = useAnularComprobante();

  if (!canRead) {
    return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;
  }

  const confirmAnular = async () => {
    if (!toAnular) return;
    try {
      await anular.mutateAsync({ id: toAnular.id });
      toast.success('Comprobante anulado');
      setToAnular(null);
    } catch {
      toast.error('No se pudo anular');
    }
  };

  const rows = list.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Comprobantes</h1>
        <Can permission={PERMISSIONS.COMPROBANTES_CREATE}>
          <Button onClick={() => setFormOpen(true)}>Nuevo</Button>
        </Can>
      </div>

      <div className="flex flex-wrap gap-2">
        <Select
          value={tipo}
          onChange={(e) => {
            setTipo(e.target.value);
            setPage(1);
          }}
          className="max-w-[200px]"
        >
          <option value="">Todos los tipos</option>
          {Object.entries(TIPO_COMPROBANTE_META).map(([v, m]) => (
            <option key={v} value={v}>
              {m.label}
            </option>
          ))}
        </Select>
        <Select
          value={estado}
          onChange={(e) => {
            setEstado(e.target.value);
            setPage(1);
          }}
          className="max-w-[160px]"
        >
          <option value="">Todos</option>
          <option value="EMITIDO">Emitidos</option>
          <option value="ANULADO">Anulados</option>
        </Select>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Fecha</Th>
            <Th>Comprobante</Th>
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
              <Td className="font-mono text-xs">{comprobanteNumero(row)}</Td>
              <Td>{row.businessEntity.razonSocial}</Td>
              <Td className="text-right tabular-nums">{money.format(Number(row.total))}</Td>
              <Td>
                <span className={row.estado === 'ANULADO' ? 'text-red-600' : 'text-green-700'}>
                  {row.estado}
                </span>
              </Td>
              <Td className="text-right">
                <div className="flex justify-end gap-2">
                  <Link href={`/comprobantes/${row.id}`}>
                    <Button variant="ghost" size="sm">
                      Ver
                    </Button>
                  </Link>
                  {row.estado === 'EMITIDO' && (
                    <Can permission={PERMISSIONS.COMPROBANTES_ANULAR}>
                      <Button variant="ghost" size="sm" onClick={() => setToAnular(row)}>
                        Anular
                      </Button>
                    </Can>
                  )}
                </div>
              </Td>
            </tr>
          ))}
          {!list.isLoading && rows.length === 0 && (
            <tr>
              <Td colSpan={6} className="py-6 text-center text-gray-500">
                Sin comprobantes
              </Td>
            </tr>
          )}
        </tbody>
      </Table>

      <Pagination
        page={page}
        pageSize={pageSize}
        total={list.data?.meta.total ?? 0}
        onPageChange={setPage}
      />

      {formOpen && <ComprobanteForm open={formOpen} onClose={() => setFormOpen(false)} />}

      <ConfirmDialog
        open={!!toAnular}
        title="Anular comprobante"
        message="El comprobante quedara anulado (no se elimina). Continuar?"
        confirmLabel="Anular"
        loading={anular.isPending}
        onConfirm={confirmAnular}
        onClose={() => setToAnular(null)}
      />
    </div>
  );
}
