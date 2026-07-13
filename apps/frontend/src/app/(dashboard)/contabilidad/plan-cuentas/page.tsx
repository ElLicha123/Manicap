'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { PERMISSIONS, tipoCuentaLabels } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Can } from '@/components/can';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { cuentasHooks, type CuentaRow } from '../contabilidad.api';
import { CuentaForm } from './cuenta-form';

export default function PlanCuentasPage() {
  const canRead = useHasPermission(PERMISSIONS.CONTABILIDAD_READ);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CuentaRow | null>(null);
  const [toDelete, setToDelete] = useState<CuentaRow | null>(null);

  const pageSize = 50;
  const list = cuentasHooks.useList({ page, pageSize, search });
  const remove = cuentasHooks.useRemove();

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success('Eliminada');
      setToDelete(null);
    } catch {
      toast.error('No se pudo eliminar');
    }
  };

  const rows = list.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Plan de cuentas</h1>
        <Can permission={PERMISSIONS.CONTABILIDAD_CUENTAS}>
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>Nueva cuenta</Button>
        </Can>
      </div>

      <Input
        placeholder="Buscar por codigo o nombre..."
        value={search}
        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        className="max-w-sm"
      />

      <Table>
        <thead>
          <tr>
            <Th>Codigo</Th>
            <Th>Nombre</Th>
            <Th>Tipo</Th>
            <Th className="text-right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td className="font-mono text-xs">{row.codigo}</Td>
              <Td className="font-medium text-gray-900">{row.nombre}</Td>
              <Td>{tipoCuentaLabels[row.tipo]}</Td>
              <Td className="text-right">
                <div className="flex justify-end gap-2">
                  <Link href={`/contabilidad/mayor?cuenta=${row.id}`}>
                    <Button variant="ghost" size="sm">Mayor</Button>
                  </Link>
                  <Can permission={PERMISSIONS.CONTABILIDAD_CUENTAS}>
                    <Button variant="ghost" size="sm" onClick={() => { setEditing(row); setFormOpen(true); }}>Editar</Button>
                    <Button variant="ghost" size="sm" onClick={() => setToDelete(row)}>Eliminar</Button>
                  </Can>
                </div>
              </Td>
            </tr>
          ))}
          {!list.isLoading && rows.length === 0 && (
            <tr><Td colSpan={4} className="py-6 text-center text-gray-500">Sin cuentas</Td></tr>
          )}
        </tbody>
      </Table>

      <Pagination page={page} pageSize={pageSize} total={list.data?.meta.total ?? 0} onPageChange={setPage} />

      {formOpen && <CuentaForm open={formOpen} onClose={() => setFormOpen(false)} cuenta={editing} />}
      <ConfirmDialog
        open={!!toDelete}
        title="Eliminar cuenta"
        message={`Eliminar la cuenta "${toDelete?.nombre}"?`}
        confirmLabel="Eliminar"
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
