'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { PERMISSIONS } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Can } from '@/components/can';
import { Button } from '@/components/ui/button';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { puntosVentaHooks, type PuntoVentaRow } from './puntos-venta.api';
import { PuntoVentaForm } from './punto-venta-form';

export default function PuntosVentaPage() {
  const canRead = useHasPermission(PERMISSIONS.PUNTOS_VENTA_READ);
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PuntoVentaRow | null>(null);
  const [toDelete, setToDelete] = useState<PuntoVentaRow | null>(null);

  const pageSize = 20;
  const list = puntosVentaHooks.useList({ page, pageSize });
  const remove = puntosVentaHooks.useRemove();

  if (!canRead) {
    return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;
  }

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success('Eliminado');
      setToDelete(null);
    } catch {
      toast.error('No se pudo eliminar');
    }
  };

  const rows = list.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Puntos de venta</h1>
        <Can permission={PERMISSIONS.PUNTOS_VENTA_CREATE}>
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            Nuevo
          </Button>
        </Can>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Numero</Th>
            <Th>Nombre</Th>
            <Th>Estado</Th>
            <Th className="text-right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td className="font-mono">{row.numero}</Td>
              <Td className="font-medium text-gray-900">{row.nombre}</Td>
              <Td>
                <span className={row.activo ? 'text-green-700' : 'text-gray-400'}>
                  {row.activo ? 'Activo' : 'Inactivo'}
                </span>
              </Td>
              <Td className="text-right">
                <div className="flex justify-end gap-2">
                  <Can permission={PERMISSIONS.PUNTOS_VENTA_UPDATE}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(row);
                        setFormOpen(true);
                      }}
                    >
                      Editar
                    </Button>
                  </Can>
                  <Can permission={PERMISSIONS.PUNTOS_VENTA_DELETE}>
                    <Button variant="ghost" size="sm" onClick={() => setToDelete(row)}>
                      Eliminar
                    </Button>
                  </Can>
                </div>
              </Td>
            </tr>
          ))}
          {!list.isLoading && rows.length === 0 && (
            <tr>
              <Td colSpan={4} className="py-6 text-center text-gray-500">
                Sin resultados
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

      {formOpen && (
        <PuntoVentaForm open={formOpen} onClose={() => setFormOpen(false)} puntoVenta={editing} />
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Eliminar"
        message={`Eliminar el punto de venta "${toDelete?.nombre}"?`}
        confirmLabel="Eliminar"
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
