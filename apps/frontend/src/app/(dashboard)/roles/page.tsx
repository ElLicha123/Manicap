'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { PERMISSIONS } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Can } from '@/components/can';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { rolesHooks, type RoleRow } from './roles.api';
import { RoleForm } from './role-form';

export default function RolesPage() {
  const canRead = useHasPermission(PERMISSIONS.ROLES_READ);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RoleRow | null>(null);
  const [toDelete, setToDelete] = useState<RoleRow | null>(null);

  const pageSize = 20;
  const list = rolesHooks.useList({ page, pageSize, search });
  const remove = rolesHooks.useRemove();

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
        <h1 className="text-2xl font-bold text-gray-900">Roles</h1>
        <Can permission={PERMISSIONS.ROLES_CREATE}>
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

      <Input
        placeholder="Buscar por nombre..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
        className="max-w-sm"
      />

      <Table>
        <thead>
          <tr>
            <Th>Nombre</Th>
            <Th>Descripcion</Th>
            <Th className="text-right">Permisos</Th>
            <Th className="text-right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td className="font-medium text-gray-900">{row.name}</Td>
              <Td>{row.description ?? '-'}</Td>
              <Td className="text-right">{row.permissions.length}</Td>
              <Td className="text-right">
                <div className="flex justify-end gap-2">
                  <Can permission={PERMISSIONS.ROLES_UPDATE}>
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
                  <Can permission={PERMISSIONS.ROLES_DELETE}>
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

      {formOpen && <RoleForm open={formOpen} onClose={() => setFormOpen(false)} role={editing} />}

      <ConfirmDialog
        open={!!toDelete}
        title="Eliminar"
        message={`Eliminar el rol "${toDelete?.name}"?`}
        confirmLabel="Eliminar"
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
